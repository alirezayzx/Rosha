/** SAMPLE DATA. Loaded only when VITE_ROSHA_API=demo. Every name, price, time, code and phone number here is invented. */
import type { Action, Block, Card, Field, Option, Slot } from '../types';

export const DOCTOR = 'دکتر نمونه';
export const PRICE = 450000;
export const REFUND = 405000;
export const TRACKING = '482916';
/** The demo accepts only this code */
export const CODE = '123456';
const SERVICE = 'ویزیت جراحی پلاستیک و زیبایی';
const LABELS = ['ورود', 'خدمت', 'زمان', 'پرداخت'];
const HOLD = 600;

const later = (sec: number) => new Date(Date.now() + sec * 1000).toISOString();
/** Tehran is UTC+03:30 all year */
function at(days: number, time: string) {
  const d = new Date(Date.now() + days * 86400000 + 3.5 * 3600000).toISOString().slice(0, 10);
  return new Date(`${d}T${time}:00+03:30`).toISOString();
}
export const PAST_VISIT = at(-12, '10:00');
export const SLOTS: Slot[] = [[2, '14:30'], [4, '11:30'], [4, '16:00'], [9, '13:30'], [11, '12:00'], [11, '17:00']].map(([d, t], i) => ({ id: `s${i}`, startsAt: at(d as number, t as string) }));

const acts = (...list: Action[]): Block => ({ kind: 'actions', list });
const pri = (id: string, label: string, busyLabel?: string): Action => ({ id, label, variant: 'primary', busyLabel });
const ghost = (id: string, label: string): Action => ({ id, label, variant: 'ghost' });
const row = (label: string, value: string): Block => ({ kind: 'row', label, value });
const note = (tone: 'info' | 'warn' | 'err', text: string): Block => ({ kind: 'note', tone, text });
const opts = (...list: [string, string?][]): Block => ({ kind: 'options', name: 'choice', list: list.map(([title, sub], i) => ({ id: `o${i}`, title, sub })) });
const stage = (current: number) => ({ labels: LABELS, current });
const amount: Block = { kind: 'amount', label: 'مبلغ ویزیت', toman: PRICE };
const hold = (used = 0): Block => ({ kind: 'hold', expiresAt: later(HOLD - used), totalSeconds: HOLD });
const slots = (n: number, taken?: number): Block => ({ kind: 'slots', name: 'slot', list: SLOTS.slice(0, n).map((s, i) => ({ ...s, taken: i === taken })) });
const moreTimes: Block = { kind: 'link', action: 'more', label: 'زمان‌های دیگر' };
const idTypes: Option[] = [{ id: 'nid', title: 'کد ملی' }, { id: 'passport', title: 'گذرنامه' }, { id: 'foreign', title: 'اتباع' }];
const LOCK_CODE = 'کد تأیید را در برگه‌ی بالا وارد کنید';
const pick = (slot?: Slot): Block => ({ kind: 'pick', startsAt: (slot ?? SLOTS[1]).startsAt });

export type CodeState = 'ok' | 'wrong' | 'expired' | 'max';
function code(id: string, stages: Card['stages'], st: CodeState): Card {
  const block: Block = { kind: 'code', name: 'code', length: 6, error: st === 'wrong', disabled: st === 'expired' || st === 'max', resendAt: st === 'ok' || st === 'wrong' ? later(108) : undefined };
  const rest: Record<CodeState, Block[]> = {
    ok: [acts(pri('verify', 'تأیید', 'در حال بررسی…'))],
    wrong: [note('err', 'کد واردشده درست نیست. دوباره وارد کنید.'), acts(pri('verify', 'تأیید', 'در حال بررسی…'))],
    expired: [note('warn', 'مهلت این کد تمام شد.'), acts(pri('resend', 'ارسال کد تازه', 'در حال ارسال…'))],
    max: [note('err', 'تعداد تلاش‌ها بیش از حد مجاز شد. کمی بعد دوباره تلاش کنید یا از منشی کمک بگیرید.'), acts(ghost('human', 'گفتگو با منشی'))],
  };
  return { id, role: 'code', title: 'کد تأیید', stages, lockText: st === 'max' ? 'ورود با کد فعلاً ممکن نیست' : LOCK_CODE, busyText: 'در حال بررسی کد…', blocks: [block, ...rest[st]] };
}

const info: Field[] = [
  { name: 'first', label: 'نام', type: 'text', value: 'سارا', required: true },
  { name: 'last', label: 'نام خانوادگی', type: 'text', value: 'نمونه', required: true },
  { name: 'city', label: 'شهر', type: 'text', value: 'تهران', required: true, full: true },
  { name: 'base', label: 'بیمه‌ی پایه', type: 'select', value: 'tamin', options: [{ id: 'tamin', title: 'تأمین اجتماعی' }, { id: 'salamat', title: 'سلامت' }, { id: 'none', title: 'ندارم' }] },
  { name: 'extra', label: 'بیمه‌ی تکمیلی', type: 'select', value: 'none', options: [{ id: 'none', title: 'ندارم' }, { id: 'sample', title: 'بیمه‌ی نمونه' }] },
];

export const CARDS = {
  phone: (error?: string): Card => ({ id: 'phone', role: 'phone', title: 'ورود با شماره همراه', stages: stage(0), lockText: 'شماره را در برگه‌ی بالا وارد کنید', busyText: 'در حال ارسال کد تأیید…', blocks: [
    { kind: 'fields', list: [{ name: 'phone', label: 'شماره همراه', type: 'numeric', placeholder: '0912 000 0000', full: true, required: true, maxLength: 11, autoComplete: 'tel-national', error }] },
    { kind: 'checks', list: [{ name: 'terms', label: 'قوانین و شرایط نوبکسا را می‌پذیرم', required: true }, { name: 'voice', label: 'با ضبط صدا برای ارائه‌ی خدمات درمانی بهتر موافقم' }] },
    acts(pri('send-code', 'ارسال کد تأیید', 'در حال ارسال…')),
  ] }),
  otp: (st: CodeState = 'ok') => code('otp', stage(0), st),
  cancelotp: (st: CodeState = 'ok') => code('cancelotp', undefined, st),
  nid: (error?: string, value = '', type = 'nid'): Card => ({ id: 'nid', role: 'national-id', title: 'شناسه‌ی بیمار', stages: stage(0), lockText: 'کد ملی را در برگه‌ی بالا وارد کنید', busyText: 'در حال بررسی هویت…', blocks: [
    { kind: 'segment', name: 'idType', list: idTypes, value: type },
    { kind: 'fields', list: [{ name: 'nationalId', label: 'شناسه', type: 'numeric', placeholder: '۱۰ رقم', value, full: true, required: true, maxLength: 12, error }] },
    acts(pri('next', 'ادامه', 'در حال بررسی…')),
  ] }),
  who: (): Card => ({ id: 'who', role: 'who', title: 'نوبت برای چه کسی؟', stages: stage(0), lockText: 'بیمار را در برگه‌ی بالا انتخاب کنید', busyText: 'در حال خواندن پرونده…', blocks: [opts(['سارا نمونه', 'خودم'], ['علی نمونه', 'زیر همین حساب'], ['بیمار جدید', 'افزودن بیمار به این حساب'])] }),
  info: (): Card => ({ id: 'info', role: 'patient-data', title: 'اطلاعات بیمار', stages: stage(0), lockText: 'اطلاعات را در برگه‌ی بالا تأیید کنید', busyText: 'در حال خواندن خدمات…', blocks: [{ kind: 'fields', list: info }, acts(pri('next', 'تأیید اطلاعات', 'در حال ثبت…'))] }),
  service: (): Card => ({ id: 'service', role: 'general', title: 'خدمت', stages: stage(1), busyText: 'در حال خواندن موضوع‌ها…', blocks: [opts([SERVICE], ['مشاوره‌ی لیفت صورت'], ['مشاوره‌ی جراحی بینی'])] }),
  topic: (): Card => ({ id: 'topic', role: 'general', title: 'موضوع مراجعه', stages: stage(1), busyText: 'در حال خواندن انواع ویزیت…', blocks: [opts(['مشاوره‌ی اولیه'], ['پیگیری پس از عمل'], ['مشاهده‌ی نتیجه‌ی آزمایش'])] }),
  visit: (): Card => ({ id: 'visit', role: 'general', title: 'نوع ویزیت', stages: stage(1), busyText: 'در حال خواندن پرسش‌ها…', blocks: [opts(['حضوری', 'در کلینیک'], ['آنلاین', 'تماس تصویری · پرداخت کامل آنلاین'], ['تلفنی', 'پرداخت کامل آنلاین'])] }),
  triage: (): Card => ({ id: 'triage', role: 'general', title: 'پرسش ۱ از ۱', stages: stage(1), busyText: 'در حال ذخیره‌ی پاسخ…', blocks: [opts(['بله'], ['خیر']), { kind: 'text', text: 'پاسخ‌ها فقط برای اولویت‌بندی کلینیک است؛ تصمیم نهایی با پزشک است.' }] }),
  docs: (files: { id: string; name: string; detail: string }[] = []): Card => ({ id: 'docs', role: 'general', title: 'عکس و مدارک', stages: stage(1), busyText: 'در حال خواندن پزشکان…', blocks: [
    ...(files.length ? [{ kind: 'files', list: files } as Block] : []), acts(pri('next', 'ادامه'), { id: 'add-file', label: 'افزودن فایل', variant: 'ghost', upload: true }),
  ] }),
  doctor: (): Card => ({ id: 'doctor', role: 'general', title: 'پزشک', stages: stage(1), busyText: 'در حال بررسی زمان‌های خالی…', blocks: [opts([DOCTOR, 'تخصص نمونه'])] }),
  slot: (more = false, warn?: string, taken?: number): Card => ({ id: 'slot', role: 'general', title: 'زمان نوبت', stages: stage(2), busyText: 'در حال نگه داشتن زمان…', blocks: [...(warn ? [note('warn', warn)] : []), slots(more ? 6 : 3, taken), ...(more ? [] : [moreTimes])] }),
  waitlist: (): Card => ({ id: 'waitlist', role: 'general', title: 'فهرست انتظار', stages: stage(2), blocks: [note('info', 'با آزاد شدن زمان، همین‌جا و با پیامک خبر می‌دهیم.'), row('خدمت', SERVICE), row('پزشک', DOCTOR), acts(pri('join', 'ثبت در فهرست انتظار', 'در حال ثبت…'), ghost('close', 'فعلاً نه'))] }),
  confirm: (slot?: Slot): Card => ({ id: 'confirm', role: 'general', title: 'تأیید نوبت', stages: stage(3), busyText: 'در حال ثبت نوبت…', blocks: [
    pick(slot), row('بیمار', 'سارا نمونه'), row('خدمت', SERVICE), row('نوع ویزیت', 'حضوری'), row('پزشک', DOCTOR), { kind: 'separator' }, amount, hold(), acts(pri('confirm', 'تأیید و دریافت لینک پرداخت', 'در حال ثبت…')),
  ] }),
  // production: the action carries `href` = the Nobexa payment link
  paylink: (): Card => ({ id: 'paylink', role: 'general', title: 'پرداخت', stages: stage(3), busyText: 'در حال بررسی پرداخت…', blocks: [amount, hold(40), note('info', 'پس از پرداخت به همین گفتگو برمی‌گردید.'), acts(pri('pay', 'رفتن به درگاه پرداخت', 'در حال بررسی پرداخت…'))] }),
  payfail: (): Card => ({ id: 'paylink', role: 'general', title: 'پرداخت', stages: stage(3), busyText: 'در حال بررسی پرداخت…', blocks: [note('err', 'پرداخت ناموفق بود.'), amount, hold(220), acts(pri('pay', 'پرداخت دوباره', 'در حال بررسی پرداخت…'))] }),
  unpaid: (): Card => ({ id: 'paylink', role: 'general', title: 'پرداخت', stages: stage(3), busyText: 'در حال بررسی پرداخت…', blocks: [pick(), amount, hold(220), acts(pri('pay', 'ادامه‌ی پرداخت', 'در حال بررسی پرداخت…'))] }),
  done: (slotText: string): Card => ({ id: 'done', role: 'general', title: 'نوبت ویزیت حضوری', stages: stage(3), blocks: [{ kind: 'success', title: 'نوبت ثبت شد', sub: slotText }, { kind: 'separator' }, { kind: 'tracking', code: TRACKING }, row('پزشک', DOCTOR), acts(ghost('close', 'بستن'))] }),
  appts: (first: string, old: string): Card => ({ id: 'appts', role: 'general', title: 'نوبت‌های من', busyText: 'در حال بررسی نوبت…', blocks: [
    { kind: 'options', name: 'visit', readOnly: true, list: [{ id: 'v1', title: first, sub: `حضوری · ${DOCTOR} · تأییدشده` }, { id: 'v0', title: old, sub: `حضوری · ${DOCTOR} · انجام‌شده` }] },
    acts(ghost('reschedule', 'جابه‌جایی'), ghost('cancel', 'لغو نوبت')), { kind: 'link', action: 'close', label: 'بستن' },
  ] }),
  resched: (now: string): Card => ({ id: 'resched', role: 'general', title: 'جابه‌جایی نوبت', busyText: 'در حال بررسی زمان…', blocks: [row('زمان فعلی', now), slots(3, 1), { kind: 'link', action: 'close', label: 'انصراف' }] }),
  reschedc: (now: string, next: string): Card => ({ id: 'reschedc', role: 'general', title: 'جابه‌جایی نوبت', busyText: 'در حال جابه‌جایی نوبت…', blocks: [row('زمان فعلی', now), row('زمان تازه', next), note('info', 'پزشک، خدمت و نوع ویزیت تغییر نمی‌کند.'), acts(pri('confirm', 'تأیید جابه‌جایی', 'در حال ثبت…'), ghost('close', 'انصراف'))] }),
  cancel: (visit: string): Card => ({ id: 'cancel', role: 'general', title: 'لغو نوبت', busyText: 'در حال لغو نوبت…', blocks: [
    row('نوبت', visit), { kind: 'amount', label: 'بازگشت به کیف پول', toman: REFUND },
    { kind: 'checks', list: [{ name: 'r1', label: 'زمان مناسب نیست', checked: true }, { name: 'r2', label: 'به پزشک دیگری مراجعه می‌کنم' }, { name: 'r3', label: 'دلیل دیگر' }] },
    note('warn', 'پس از لغو، این زمان برای بیماران دیگر آزاد می‌شود.'), acts({ id: 'confirm', label: 'لغو نوبت', variant: 'danger', busyLabel: 'در حال لغو…' }, ghost('close', 'انصراف')),
  ] }),
  canceled: (refund: string): Card => ({ id: 'canceled', role: 'general', title: 'لغو نوبت', blocks: [{ kind: 'success', title: 'نوبت لغو شد', sub: refund }, acts(pri('rebook', 'دریافت نوبت تازه'), ghost('close', 'بستن'))] }),
};
