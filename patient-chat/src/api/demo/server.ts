/** In-memory demo backend. It plays the role of Nobexa, so the booking order lives here and not in the page. */
import { slotLabel } from '../../lib/date';
import { toFa, toLatin, toman } from '../../lib/digits';
import type { Card, CardValues, Identity, Reply, RoshaApi, Slot } from '../types';
import { CARDS, CODE, PAST_VISIT, PRICE, REFUND, SLOTS } from './cards';
import * as c from './copy';

export const DEFAULT_ORDER = ['phone', 'otp', 'nid', 'who', 'info', 'service', 'topic', 'visit', 'triage', 'docs', 'doctor', 'slot', 'confirm', 'paylink', 'done'] as const;
type Step = (typeof DEFAULT_ORDER)[number];

const SAY: Partial<Record<Step, string>> = {
  phone: 'برای نگه داشتن زمان و ثبت نوبت، شماره‌ی همراه خود را وارد کنید.', otp: 'کد تأیید به شماره‌ی شما پیامک شد. (در نسخه‌ی نمایشی: ۱۲۳۴۵۶)', nid: 'برای تشکیل پرونده، کد ملی خود را وارد کنید.',
  who: 'این نوبت برای چه کسی است؟', info: 'اطلاعات بیمار را بررسی و تأیید کنید.', service: 'کدام خدمت را می‌خواهید؟', topic: 'موضوع مراجعه چیست؟', visit: 'نوع ویزیت را انتخاب کنید.',
  triage: 'یک پرسش کوتاه پیش از نوبت. آیا پیش‌تر در همین ناحیه جراحی داشته‌اید؟', docs: 'اگر عکس یا مدرکی دارید، بفرستید. این مرحله اختیاری است.', doctor: 'پزشک را انتخاب کنید.',
  slot: 'این زمان‌های خالی موجود است. کدام را انتخاب می‌کنید؟', confirm: 'این زمان تا ۱۰ دقیقه برای شما نگه داشته می‌شود. جزئیات را بررسی و تأیید کنید.',
  paylink: 'لینک پرداخت امن نوبکسا آماده است. اطلاعات کارت فقط در درگاه وارد می‌شود، نه در این گفتگو.', done: 'نوبت شما ثبت شد. زمان و کد پیگیری در برگه‌ی نوبت آمده است.',
};
const EMERGENCY = /خونریزی|تنگی نفس|نفسم|درد قفسه|بیهوش/;

interface Options { order?: readonly Step[]; identity?: Identity; delay?: number; /** secretary joins after this time */ joinAfter?: number }

export function createDemoApi({ order = DEFAULT_ORDER, identity = 'anonymous', delay = 700, joinAfter = 6000 }: Options = {}): RoshaApi {
  let who = identity, slot: Slot = SLOTS[1], visit: Slot | null = SLOTS[1], tries = 0, waiting = false, only: 'login' | 'profile' | null = null;
  let files: { id: string; name: string; detail: string }[] = [];
  let push: ((r: Reply) => void) | null = null;
  const wait = (ms = delay) => new Promise<void>((r) => setTimeout(r, ms));

  const card = (s: Step): Card => {
    switch (s) {
      case 'docs': return CARDS.docs(files);
      case 'confirm': return CARDS.confirm(slot);
      case 'done': return CARDS.done(slotLabel(slot.startsAt));
      default: return CARDS[s]();
    }
  };
  const show = (s: Step, before: Reply['messages'] = []): Reply => ({ messages: [...before, c.bot(SAY[s]!)], card: card(s) });
  const after = (s: string, before: Reply['messages'] = []): Reply => show(order[order.indexOf(s as Step) + 1], before);
  const known: Step[] = ['phone', 'otp', 'nid'];
  const begin = (): Reply => show(order.find((s) => (who === 'named' ? !known.includes(s) : who === 'phone' ? s !== 'phone' && s !== 'otp' : true))!);
  const appointments = (): Reply => (visit
    ? { messages: [c.bot('این نوبت‌ها در پرونده‌ی شما ثبت است.')], card: CARDS.appts(slotLabel(visit.startsAt), slotLabel(PAST_VISIT)) }
    : { messages: [c.bot('نوبت فعالی در پرونده‌ی شما نیست.')], card: null, chips: [c.BOOK] });
  const reschedule = (): Reply => (visit ? { messages: [c.bot('زمان تازه را انتخاب کنید. همان نوبت جابه‌جا می‌شود.')], card: CARDS.resched(slotLabel(visit.startsAt)) } : appointments());
  const escalate = (): Reply => {
    waiting = true;
    setTimeout(() => {
      if (!waiting) return;
      push?.({ status: 'human', banner: null, messages: [c.sys('منشی به گفتگو پیوست'), c.human('سلام، منشی کلینیک هستم. درخواست شما را دیدم؛ چطور کمک کنم؟')] });
    }, joinAfter);
    return { messages: [c.sys('گفتگو به منشی سپرده شد')], status: 'waiting', banner: c.WAITING, card: null };
  };
  const stream = async (text: string, onDelta: (t: string) => void) => {
    for (const w of text.split(/(?<= )/)) { onDelta(w); await wait(Math.min(delay, 60)); }
  };

  const selected = (id: string, v: CardValues) => {
    const list = CARDS[id as 'who']().blocks.flatMap((b) => (b.kind === 'options' ? b.list : []));
    return [c.user(list.find((o) => o.id === v.choice)?.title ?? '')];
  };

  async function submit(id: string, action: string, v: CardValues): Promise<Reply> {
    await wait();
    if (action === 'human') return escalate();
    if (action === 'hold-expired') return { messages: [c.bot('مهلت نگه‌داشت این زمان تمام شد. پاسخ‌های قبلی شما حفظ شده است؛ فقط زمان را دوباره انتخاب کنید.')], card: CARDS.slot(false, 'مهلت ۱۰ دقیقه تمام شد.') };
    switch (id) {
      case 'phone': {
        const p = String(v.phone);
        if (!/^09\d{9}$/.test(p)) { const k = CARDS.phone('شماره همراه درست نیست. شماره با ۰۹ شروع می‌شود و ۱۱ رقم دارد.'); return { card: withValues(k, v) }; }
        tries = 0;
        return after(id, [c.sys(`کد تأیید به ${toFa(`\u2066${p.slice(0, 4)}•••${p.slice(-4)}\u2069`)} فرستاده شد`)]);
      }
      case 'otp': case 'cancelotp': {
        const make = CARDS[id];
        if (action === 'resend') { tries = 0; return { messages: [c.sys('کد تازه فرستاده شد')], card: make('ok') }; }
        if (v.code !== CODE) return { card: make(++tries >= 3 ? 'max' : 'wrong') };
        tries = 0;
        if (id === 'cancelotp') return { messages: [c.sys('هویت با کد تأیید تازه بررسی شد'), c.bot('مبلغ بازگشتی طبق قوانین کلینیک محاسبه شده است. دلیل لغو را انتخاب و تأیید کنید.')], card: CARDS.cancel(slotLabel(visit!.startsAt)) };
        if (who === 'anonymous') who = 'phone';
        return { ...after(id, [c.sys('شماره همراه تأیید شد')]), identity: who };
      }
      case 'nid': {
        const t = String(v.idType);
        if (t === 'nid' && !validNationalId(String(v.nationalId))) return { card: CARDS.nid('کد ملی واردشده معتبر نیست.', String(v.nationalId), t) };
        who = 'named';
        const ok = c.sys('هویت شما تأیید شد');
        if (only) { only = null; return { messages: [ok, c.bot('ورود انجام شد. چطور کمکتان کنم؟')], card: null, identity: who, chips: [c.BOOK, c.MINE] }; }
        return { ...after(id, [ok]), identity: who };
      }
      case 'info': return after(id, [c.sys('اطلاعات بیمار تأیید شد')]);
      case 'docs': return after(id, files.length ? [c.sys(`${toFa(files.length)} فایل در پرونده ثبت شد`)] : []);
      case 'slot':
        if (action === 'more') return { messages: [c.user('زمان‌های دیگر')], card: CARDS.slot(true) };
        slot = SLOTS.find((s) => s.id === v.slot)!;
        return after(id, [c.user(slotLabel(slot.startsAt))]);
      case 'waitlist': return { messages: [c.sys('در فهرست انتظار ثبت شدید')], card: null, chips: [c.PRICES, c.ADDRESS] };
      case 'confirm': return after(id, [c.user('تأیید می‌کنم')]);
      case 'paylink': visit = slot; return after(id, [c.sys(`پرداخت ${toman(PRICE)} تأیید شد`)]);
      case 'appts':
        if (action === 'reschedule') return reschedule();
        return { messages: [c.user('لغو نوبت'), c.bot('برای لغو، کد تأیید تازه به شماره‌ی شما پیامک شد. (در نسخه‌ی نمایشی: ۱۲۳۴۵۶)')], card: CARDS.cancelotp() };
      case 'resched': slot = SLOTS.find((s) => s.id === v.slot)!; return { messages: [c.user(slotLabel(slot.startsAt))], card: CARDS.reschedc(slotLabel(visit!.startsAt), slotLabel(slot.startsAt)) };
      case 'reschedc': visit = slot; return { ...appointments(), messages: [c.sys('نوبت جابه‌جا شد')] };
      case 'cancel': visit = null; return { messages: [c.bot('نوبت شما لغو شد و مبلغ بازگشتی به کیف پول شما برگشت.')], card: CARDS.canceled(`${toman(REFUND)} به کیف پول برگشت`) };
      case 'canceled': return begin();
      default: return after(id, selected(id, v));
    }
  }

  return {
    async open() { await wait(); return c.session(who); },
    async newConversation() { await wait(200); waiting = false; files = []; only = null; return c.session(who); },
    async history() { await wait(200); return [{ id: 'h1', title: 'نوبت ویزیت حضوری', sub: '۲ دی · نوبت ثبت شد' }, { id: 'h2', title: 'هزینه و خدمات', sub: '۲۵ آذر · پاسخ داده شد' }, { id: 'h3', title: 'پرسش از منشی', sub: '۱۸ آذر · در انتظار پاسخ منشی' }]; },
    async start(intent, onDelta) {
      await wait();
      only = null;
      switch (intent) {
        case 'book': return begin();
        case 'login': only = 'login'; return show('phone');
        case 'profile': only = 'profile'; return show('nid');
        case 'appointments': return who === 'named' ? appointments() : (only = 'login', show(who === 'phone' ? 'nid' : 'phone'));
        case 'reschedule': return who === 'named' ? reschedule() : (only = 'login', show(who === 'phone' ? 'nid' : 'phone'));
        case 'prices': await stream(c.PRICE_ANSWER, onDelta); return { messages: [c.bot(c.PRICE_ANSWER, { source: c.PRICE_SOURCE })], chips: [c.BOOK, c.ADDRESS, c.HOURS] };
        case 'address': return { messages: [c.bot('نشانی کلینیک در سامانه ثبت شده است. مسیر را در نقشه باز کنید:', { links: c.ADDRESS_LINKS, source: 'منبع: اطلاعات کلینیک در نوبکسا' })], chips: [c.BOOK, c.HOURS] };
        case 'hours': return { messages: [c.bot('شنبه تا چهارشنبه، ساعت ۱۴ تا ۲۰ (ساعت نمونه).', { source: 'منبع: اطلاعات کلینیک در نوبکسا' })], chips: [c.BOOK, c.ADDRESS] };
      }
    },
    async send(text, _id, onDelta) {
      await wait();
      if (EMERGENCY.test(text)) { waiting = true; return { messages: [c.emergency(), c.sys('این گفتگو با اولویت فوری به کلینیک ارجاع شد')], status: 'waiting', card: null }; }
      if (waiting) return {};
      const t = toLatin(text);
      if (/هزینه|قیمت|مبلغ|چند/.test(t)) return this.start('prices', onDelta);
      if (/آدرس|نشانی|کجا/.test(t)) return this.start('address', onDelta);
      if (/ساعت/.test(t)) return this.start('hours', onDelta);
      if (/نوبت|وقت/.test(t)) return { messages: [c.bot('برای دریافت نوبت، دکمه‌ی زیر را بزنید.')], chips: [c.BOOK, c.MINE] };
      if (/منشی/.test(t)) return escalate();
      return { messages: [c.bot('متوجه منظورتان نشدم. درباره‌ی کدام مورد می‌پرسید؟')], chips: [c.BOOK, c.PRICES, c.ADDRESS] };
    },
    async sendVoice() {
      await wait(1200);
      return { voice: { transcript: 'سلام، برای هفته‌ی آینده نوبت ویزیت حضوری می‌خواهم. (متن نمونه)' }, messages: waiting ? [] : [c.bot('برای ویزیت حضوری هفته‌ی آینده زمان خالی هست. نوبت را شروع کنم؟')], chips: waiting ? [] : [{ label: 'بله، شروع کنید', intent: 'book' }] };
    },
    async transcribe() { await wait(1000); return 'برای هفته‌ی آینده نوبت ویزیت می‌خواهم'; },
    async upload(f, onProgress) {
      for (let i = 1; i <= 8; i++) { await wait(Math.min(delay, 120)); onProgress(i / 8); }
      files = [...files, { id: `f${files.length}`, name: f.name, detail: 'بارگذاری شد' }];
      return { messages: [c.sys('فایل دریافت شد')] };
    },
    submit,
    async escalate() { await wait(); return escalate(); },
    subscribe(fn) { push = fn; return () => { push = null; }; },
  };
}

/** Keeps what the patient typed when the server returns the same card with an error */
function withValues(card: Card, v: CardValues): Card {
  return { ...card, blocks: card.blocks.map((b) => (b.kind === 'fields' ? { ...b, list: b.list.map((f) => ({ ...f, value: String(v[f.name] ?? '') })) } : b.kind === 'checks' ? { ...b, list: b.list.map((x) => ({ ...x, checked: !!v[x.name] })) } : b)) };
}

function validNationalId(s: string) {
  if (!/^\d{10}$/.test(s) || /^(\d)\1{9}$/.test(s)) return false;
  const r = [...s.slice(0, 9)].reduce((a, d, i) => a + +d * (10 - i), 0) % 11;
  return +s[9] === (r < 2 ? r : 11 - r);
}
