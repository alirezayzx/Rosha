import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createDemoApi, DEFAULT_ORDER } from '../api/demo/server';
import { initialOf, STATES } from '../api/demo/states';
import { nobexaApi } from '../api/nobexa';
import type { Reply, RoshaApi } from '../api/types';
import { ChatPage } from '../chat/ChatPage';
import { canCompose } from '../chat/state';

const LOCKED = ['phone', 'otp', 'otpwrong', 'otpexp', 'otpmax', 'nid', 'nidbad', 'who', 'info'];
const byId = (id: string) => STATES.find((s) => s.id === id)!;
const show = (id: string, api: RoshaApi = createDemoApi({ delay: 0 })) => {
  const s = byId(id);
  return render(<ChatPage api={api} initial={initialOf(s)} forceOffline={s.offline} />);
};
const spy = (over: Partial<RoshaApi>) => ({ ...createDemoApi({ delay: 0 }), ...over });
const sheet = (name: string) => screen.findByRole('region', { name });

describe('states', () => {
  it('has the 61 states of the handoff bundle', () => {
    expect(STATES).toHaveLength(61);
    expect(new Set(STATES.map((s) => s.id)).size).toBe(61);
  });

  it.each(STATES.map((s) => s.id))('%s renders with the AI badge and the secretary button', (id) => {
    const { container } = show(id);
    const header = within(container.querySelector('header')!);
    expect(header.getByText('AI')).toBeInTheDocument();
    expect(header.getByRole('button', { name: 'منشی' })).toBeInTheDocument();
  });
});

describe('composer lock', () => {
  it.each(STATES.map((s) => s.id))('%s: locked only for phone, code, national code, who and patient data', (id) => {
    show(id);
    const locked = LOCKED.includes(id);
    expect(!!screen.queryByRole('button', { name: 'انصراف' }) && !screen.queryByRole('textbox', { name: 'پیام' })).toBe(locked);
    if (locked) {
      expect(screen.queryByRole('button', { name: 'پیام صوتی' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'افزودن فایل' })).toBeNull();
      expect(canCompose({ ...initialOf(byId(id)) } as never)).toBe(false);
    }
  });

  it('opens again after cancel, and submits nothing', async () => {
    const submit = vi.fn();
    show('otp', spy({ submit }));
    await userEvent.click(screen.getByRole('button', { name: 'انصراف' }));
    expect(screen.getByRole('textbox', { name: 'پیام' })).toBeEnabled();
    expect(screen.queryByRole('region', { name: 'کد تأیید' })).toBeNull();
    expect(submit).not.toHaveBeenCalled();
  });

  it('locks when the server sends a card while the patient has a draft', async () => {
    let push!: (r: Reply) => void;
    const send = vi.fn();
    show('quick', spy({ send, subscribe: (f) => { push = f; return () => {}; } }));
    await userEvent.type(screen.getByRole('textbox', { name: 'پیام' }), '09120000000');
    act(() => push({ card: initialOf(byId('phone')).card! }));
    expect(screen.queryByRole('textbox', { name: 'پیام' })).toBeNull();
    expect(send).not.toHaveBeenCalled();
  });
});

describe('code input', () => {
  const input = () => screen.getByRole('textbox', { name: /کد تأیید/ });

  it('is one real input with SMS autofill', () => {
    show('otp');
    expect(input()).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input()).toHaveAttribute('inputmode', 'numeric');
  });

  it.each([['Latin', '482916'], ['Persian', '۴۸۲۹۱۶'], ['Arabic', '٤٨٢٩١٦'], ['mixed SMS text', 'کد: 48۲9-16 نوبکسا']])('accepts pasted %s digits and submits Latin', async (_n, text) => {
    const submit = vi.fn().mockResolvedValue({});
    const { container } = show('otp', spy({ submit }));
    await userEvent.click(input());
    await userEvent.paste(text);
    expect([...container.querySelectorAll('.ob')].map((x) => x.textContent).join('')).toBe('۴۸۲۹۱۶');
    await userEvent.click(screen.getByRole('button', { name: 'تأیید' }));
    expect(submit).toHaveBeenCalledWith('otp', 'verify', { code: '482916' });
  });

  it('does not submit an incomplete code, and ignores letters and extra digits', async () => {
    const submit = vi.fn().mockResolvedValue({});
    show('otp', spy({ submit }));
    await userEvent.type(input(), '12a3{Enter}');
    expect(screen.getByRole('button', { name: 'تأیید' })).toBeDisabled();
    expect(submit).not.toHaveBeenCalled();
    await userEvent.type(input(), '۴۵۶۷۸{Enter}');
    expect(submit).toHaveBeenCalledExactlyOnceWith('otp', 'verify', { code: '123456' });
  });

  it('shows wrong code, then blocks after the server says so', async () => {
    show('otp');
    for (const last of [false, false, true]) {
      await userEvent.type(input(), '000000{Enter}');
      await screen.findByText(last ? /تعداد تلاش‌ها/ : 'کد واردشده درست نیست. دوباره وارد کنید.');
      if (!last) await waitFor(() => expect(input()).toHaveValue(''));
    }
    expect(input()).toBeDisabled();
  });
});

describe('booking', () => {
  const TITLES: Record<string, string> = { service: 'خدمت', topic: 'موضوع مراجعه', visit: 'نوع ویزیت', triage: 'پرسش ۱ از ۱', doctor: 'پزشک', who: 'نوبت برای چه کسی؟' };
  const PICKS = ['who', 'service', 'topic', 'visit', 'triage', 'doctor'] as const;

  it.each([['default', [...PICKS]], ['changed by the server', ['doctor', 'visit', 'who', 'topic']]] as const)('follows the %s order', async (_n, steps) => {
    const user = userEvent.setup();
    render(<ChatPage api={createDemoApi({ delay: 0, identity: 'named', order: [...steps, 'slot'] as never })} />);
    await user.click(await screen.findByRole('button', { name: /^دریافت نوبت/ }));
    for (const s of steps) {
      const r = await sheet(TITLES[s]);
      await user.click(r.querySelector('.opt')!);
    }
    await sheet('زمان نوبت');
  });

  it('goes from first visit to the tracking code', async () => {
    const user = userEvent.setup();
    render(<ChatPage api={createDemoApi({ delay: 0 })} />);
    await user.click(await screen.findByRole('button', { name: /^دریافت نوبت/ }));
    await sheet('ورود با شماره همراه');
    await user.type(screen.getByLabelText('شماره همراه'), '۰۹۱۲۰۰۰۰۰۰۰');
    expect(screen.getByRole('button', { name: 'ارسال کد تأیید' })).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: /قوانین/ }));
    await user.click(screen.getByRole('button', { name: 'ارسال کد تأیید' }));
    await sheet('کد تأیید');
    await user.type(screen.getByRole('textbox', { name: /کد تأیید/ }), '123456{Enter}');
    await sheet('شناسه‌ی بیمار');
    await user.type(screen.getByLabelText('شناسه'), '0012345679{Enter}');
    await user.click((await sheet('نوبت برای چه کسی؟')).querySelector('.opt')!);
    await sheet('اطلاعات بیمار');
    await user.click(screen.getByRole('button', { name: 'تأیید اطلاعات' }));
    for (const t of ['خدمت', 'موضوع مراجعه', 'نوع ویزیت', 'پرسش ۱ از ۱']) await user.click((await sheet(t)).querySelector('.opt')!);
    await sheet('عکس و مدارک');
    await user.click(screen.getByRole('button', { name: 'ادامه' }));
    await user.click((await sheet('پزشک')).querySelector('.opt')!);
    await user.click((await sheet('زمان نوبت')).querySelector('.stile')!);
    await sheet('تأیید نوبت');
    await user.click(screen.getByRole('button', { name: 'تأیید و دریافت لینک پرداخت' }));
    await sheet('پرداخت');
    await user.click(screen.getByRole('button', { name: 'رفتن به درگاه پرداخت' }));
    expect(await screen.findByText('نوبت ثبت شد')).toBeInTheDocument();
  }, 15000);

  it('keeps the payment step last among the patient steps in the sample order', () => {
    expect(DEFAULT_ORDER.slice(-3)).toEqual(['confirm', 'paylink', 'done']);
  });

  it('shows "done" only after the API answers, and accepts one submit', async () => {
    let finish!: (r: Reply) => void;
    const submit = vi.fn(() => new Promise<Reply>((r) => { finish = r; }));
    show('paylink', spy({ submit }));
    const b = screen.getByRole('button', { name: 'رفتن به درگاه پرداخت' });
    await userEvent.dblClick(b);
    expect(submit).toHaveBeenCalledOnce();
    expect(screen.queryByText('نوبت ثبت شد')).toBeNull();
    await act(async () => finish({ card: initialOf(byId('done')).card! }));
    expect(screen.getByText('نوبت ثبت شد')).toBeInTheDocument();
  });

  it('never shows "done" when the API fails, and the step can run again', async () => {
    show('paylink', spy({ submit: vi.fn().mockRejectedValue(new Error('network')) }));
    await userEvent.click(screen.getByRole('button', { name: 'رفتن به درگاه پرداخت' }));
    expect(await screen.findByText(/این مرحله ثبت نشد/)).toBeInTheDocument();
    expect(screen.queryByText('نوبت ثبت شد')).toBeNull();
    expect(screen.getByRole('button', { name: 'رفتن به درگاه پرداخت' })).toBeEnabled();
  });

  it('cancel asks for a fresh code first', async () => {
    show('appts');
    await userEvent.click(screen.getByRole('button', { name: 'لغو نوبت' }));
    await sheet('کد تأیید');
    expect(screen.queryByRole('textbox', { name: 'پیام' })).toBeNull();
    await userEvent.type(screen.getByRole('textbox', { name: /کد تأیید/ }), '123456{Enter}');
    await sheet('لغو نوبت');
  });
});

describe('chat', () => {
  it('ignores a late answer after a new conversation', async () => {
    let finish!: (r: Reply) => void;
    show('quick', spy({ send: () => new Promise<Reply>((r) => { finish = r; }) }));
    await userEvent.type(screen.getByRole('textbox', { name: 'پیام' }), 'سلام{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'منو' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'گفتگوی جدید' }));
    await screen.findByRole('button', { name: /^دریافت نوبت/ });
    await act(async () => finish({ messages: [{ id: 'late', kind: 'bot', sender: 'rosha', text: 'پاسخ دیرهنگام' }] }));
    expect(screen.queryByText('پاسخ دیرهنگام')).toBeNull();
  });

  it('retries a failed message with the same id', async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValue({});
    show('quick', spy({ send }));
    await userEvent.type(screen.getByRole('textbox', { name: 'پیام' }), 'سلام{Enter}');
    await userEvent.click(await screen.findByRole('button', { name: 'تلاش دوباره' }));
    await waitFor(() => expect(screen.queryByText('ارسال نشد')).toBeNull());
    expect(send.mock.calls[0][1]).toBe(send.mock.calls[1][1]);
  });

  it('queues offline messages and sends them when the connection returns', async () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const send = vi.fn().mockResolvedValue({});
    show('quick', spy({ send }));
    await userEvent.type(screen.getByRole('textbox', { name: 'پیام' }), 'سلام{Enter}');
    expect(screen.getByText('در صف ارسال')).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
    online.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event('online')));
    await waitFor(() => expect(send).toHaveBeenCalledOnce());
    online.mockRestore();
  });

  it('closing history returns to the same booking step', async () => {
    show('slot');
    await userEvent.click(screen.getByRole('button', { name: 'منو' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'گفتگوهای قبلی' }));
    await sheet('گفتگوهای قبلی');
    await userEvent.click(screen.getByRole('button', { name: 'بستن' }));
    await sheet('زمان نوبت');
  });

  it('shows the emergency phone only after a tap, and the text as received', async () => {
    const { container } = show('emergency');
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /نمایش شماره/ }));
    expect(container.querySelector('a[href^="tel:"]')).not.toBeNull();
  });

  it('the unconnected production adapter shows "not available", not sample data', async () => {
    render(<ChatPage api={nobexaApi} />);
    expect(await screen.findByText('گفتگو در حال حاضر در دسترس نیست.')).toBeInTheDocument();
  });
});
