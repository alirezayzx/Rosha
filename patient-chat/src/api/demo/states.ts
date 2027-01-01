/** The 61 states of the handoff bundle, same ids. SAMPLE DATA, demo build only. */
import type { ChatState } from '../../chat/state';
import { emptyState } from '../../chat/state';
import { slotLabel } from '../../lib/date';
import { toman } from '../../lib/digits';
import type { Identity } from '../types';
import { CARDS, PAST_VISIT, REFUND, SLOTS } from './cards';
import * as c from './copy';

export interface DemoState { id: string; title: string; identity?: Identity; offline?: boolean; scrolledUp?: boolean; build(): Partial<ChatState> }
const S = (id: string, title: string, build: () => Partial<ChatState>, o: Partial<DemoState> = {}): DemoState => ({ id, title, build, ...o });
const priceTalk = () => [c.bot(c.WELCOME), c.user('هزینه و خدمات'), c.bot(c.PRICE_ANSWER, { source: c.PRICE_SOURCE })];
const label = (i: number) => slotLabel(SLOTS[i].startsAt);
const old = () => slotLabel(PAST_VISIT);
const named = { identity: 'named' as const };
const ASK_CODE = 'کد تأیید به شماره‌ی شما پیامک شد. (در نسخه‌ی نمایشی: ۱۲۳۴۵۶)';
const ASK_NID = 'برای تشکیل پرونده، کد ملی خود را وارد کنید.';
const FREE = 'این زمان‌های خالی موجود است. کدام را انتخاب می‌کنید؟';

export const GROUPS: { title: string; list: DemoState[] }[] = [
  { title: '۱ · ورود', list: [
    S('start', 'اولین ورود (ناشناس)', () => ({})),
    S('start-phone', 'شماره دارد', () => ({}), { identity: 'phone' }),
    S('start-name', 'نام دارد', () => ({}), named),
    S('returning', 'بازگشت بیمار', () => ({ messages: [c.day('دیروز'), c.user('هزینه و خدمات'), c.bot(c.PRICE_ANSWER, { source: c.PRICE_SOURCE }), c.day('گفتگوی جدید · امروز'), c.bot('سارا نمونه، خوش آمدید. پاسخ‌های این گفتگو خودکار است و هر زمان بخواهید، منشی کلینیک پاسخ می‌دهد.')], chips: [c.BOOK, c.MINE] }), named),
    S('history', 'گفتگوهای قبلی', () => ({ card: { id: 'history', role: 'general', title: 'گفتگوهای قبلی', blocks: [{ kind: 'options', name: 'thread', readOnly: true, list: [{ id: '1', title: 'نوبت ویزیت حضوری', sub: '۲ دی · نوبت ثبت شد' }, { id: '2', title: 'هزینه و خدمات', sub: '۲۵ آذر · پاسخ داده شد' }, { id: '3', title: 'پرسش از منشی', sub: '۱۸ آذر · در انتظار پاسخ منشی' }] }, { kind: 'text', text: 'گفتگوهای قبلی فقط خواندنی‌اند.' }, { kind: 'actions', list: [{ id: 'close', label: 'بستن', variant: 'ghost' }] }] } }), named),
    S('newconv', 'گفتگوی جدید', () => ({ messages: [c.day('گفتگوی جدید · امروز'), c.bot(c.WELCOME)], chips: [c.BOOK, c.PRICES, c.ADDRESS, c.HOURS] })),
  ] },
  { title: '۲ · گفتگو', list: [
    S('typing', 'در حال بررسی', () => ({ messages: [c.bot(c.WELCOME), c.user('هزینه و خدمات')], busy: 'در حال بررسی هزینه‌ها…' })),
    S('mid', 'پاسخ در حال نوشتن', () => ({ messages: [c.bot(c.WELCOME), c.user('هزینه و خدمات')], stream: c.PRICE_ANSWER.split(' ').slice(0, 9).join(' ') + ' ' })),
    S('long', 'پاسخ بلند', () => ({ messages: [c.user('برای ویزیت چه چیزهایی همراه داشته باشم؟'), c.bot('برای ویزیت حضوری این موارد را همراه داشته باشید:', { items: ['کارت ملی یا مدرک شناسایی', 'مدارک پزشکی و آزمایش‌های قبلی، اگر دارید', 'فهرست داروهایی که مصرف می‌کنید', 'کد پیگیری نوبت'], source: 'منبع: راهنمای کلینیک · متن نمونه' }), c.bot('ده دقیقه پیش از زمان نوبت در کلینیک باشید. اگر نمی‌توانید بیایید، نوبت را از همین گفتگو جابه‌جا کنید.')], chips: [c.BOOK, c.MOVE] }), named),
    S('links', 'پیوندها', () => ({ messages: [c.user('آدرس کلینیک'), c.bot('نشانی کلینیک در سامانه ثبت شده است. مسیر را در نقشه باز کنید:', { links: c.ADDRESS_LINKS, source: 'منبع: اطلاعات کلینیک در نوبکسا' })] })),
    S('quick', 'پاسخ‌های سریع', () => ({ messages: priceTalk(), chips: [c.BOOK, c.ADDRESS, c.HOURS] })),
    S('scrollup', 'رفتن به آخرین پیام', () => ({ messages: [...priceTalk(), c.user('برای ویزیت چه چیزهایی همراه داشته باشم؟'), c.bot('برای ویزیت حضوری کارت ملی، مدارک پزشکی قبلی و کد پیگیری نوبت را همراه داشته باشید.'), c.user('آدرس کلینیک'), c.bot('نشانی کلینیک در سامانه ثبت شده است.', { links: c.ADDRESS_LINKS }), c.user('ساعات کاری'), c.bot('شنبه تا چهارشنبه، ساعت ۱۴ تا ۲۰ (ساعت نمونه).')] }), { scrolledUp: true }),
    S('fail', 'ارسال ناموفق و تلاش دوباره', () => ({ messages: [c.bot(c.WELCOME), c.user('فردا نوبت خالی دارید؟', { state: 'failed' })] })),
    S('unclear', 'پیام نامشخص', () => ({ messages: [c.bot(c.WELCOME), c.user('اون یکی'), c.bot('متوجه منظورتان نشدم. درباره‌ی کدام مورد می‌پرسید؟')], chips: [c.BOOK, c.PRICES, c.ADDRESS] })),
    S('noanswer', 'پاسخ خارج از منابع', () => ({ status: 'waiting', banner: c.WAITING, messages: [c.user('بعد از عمل بینی تا چند روز ورم طبیعی است؟'), c.bot('پاسخ این پرسش با منشی کلینیک است و من آن را حدس نمی‌زنم. گفتگو را به منشی سپردم و پاسخ را همین‌جا دریافت می‌کنید.'), c.sys('به منشی ارجاع شد')] })),
  ] },
  { title: '۳ · صدا و فایل', list: [
    S('rec', 'ضبط پیام صوتی', () => ({ messages: [c.bot(c.WELCOME)], recording: true })),
    S('dict', 'دیکته به متن قابل ویرایش', () => ({ messages: [c.bot(c.WELCOME)], draft: 'برای هفته‌ی آینده نوبت ویزیت می‌خواهم', dictated: true })),
    S('voice', 'پیام صوتی با متن', () => ({ messages: [c.bot(c.WELCOME), c.voice(12, 'سلام، برای هفته‌ی آینده نوبت ویزیت حضوری می‌خواهم.'), c.bot('برای ویزیت حضوری هفته‌ی آینده زمان خالی هست. نوبت را شروع کنم؟')], chips: [{ label: 'بله، شروع کنید', intent: 'book' }] })),
    S('voicelow', 'صدای نامفهوم', () => ({ messages: [c.bot(c.WELCOME), c.voice(8, '… نوبت … سه‌شنبه …', true), c.bot('صدای شما واضح نبود و روی آن کاری انجام نشد. لطفاً دوباره بگویید یا بنویسید.')] })),
    S('upload', 'بارگذاری فایل', () => ({ messages: [c.bot('عکس یا مدرک خود را بفرستید.'), c.file('آزمایش-خون.pdf', 1258291, { progress: 0.62 })] })),
    S('uploadbad', 'نوع یا حجم نادرست', () => ({ messages: [c.bot('عکس یا مدرک خود را بفرستید.'), c.file('ویدیو.mov', 88080384, { error: 'این فایل فرستاده نشد. فقط تصویر یا PDF تا ۱۰ مگابایت پذیرفته می‌شود.' })] })),
  ] },
  { title: '۴ · هویت', list: [
    S('phone', 'شماره همراه', () => ({ messages: [c.user('دریافت نوبت'), c.bot('برای نگه داشتن زمان و ثبت نوبت، شماره‌ی همراه خود را وارد کنید.')], card: CARDS.phone() })),
    S('otp', 'کد تأیید', () => ({ messages: [c.bot(ASK_CODE)], card: CARDS.otp() })),
    S('otpwrong', 'کد نادرست', () => ({ messages: [c.bot(ASK_CODE)], card: CARDS.otp('wrong') })),
    S('otpexp', 'کد منقضی', () => ({ messages: [c.bot(ASK_CODE)], card: CARDS.otp('expired') })),
    S('otpmax', 'تلاش بیش از حد', () => ({ messages: [c.bot(ASK_CODE)], card: CARDS.otp('max') })),
    S('nid', 'کد ملی', () => ({ messages: [c.sys('شماره همراه تأیید شد'), c.bot(ASK_NID)], card: CARDS.nid() }), { identity: 'phone' }),
    S('nidbad', 'کد ملی نامعتبر', () => ({ messages: [c.bot(ASK_NID)], card: CARDS.nid('کد ملی واردشده معتبر نیست.', '0012345670') }), { identity: 'phone' }),
  ] },
  { title: '۵ · نوبت', list: [
    S('who', 'نوبت برای چه کسی؟', () => ({ messages: [c.user('دریافت نوبت'), c.bot('این نوبت برای چه کسی است؟')], card: CARDS.who() }), named),
    S('info', 'اطلاعات بیمار', () => ({ messages: [c.user('سارا نمونه'), c.bot('اطلاعات بیمار را بررسی و تأیید کنید.')], card: CARDS.info() }), named),
    S('service', 'خدمت', () => ({ messages: [c.sys('اطلاعات بیمار تأیید شد'), c.bot('کدام خدمت را می‌خواهید؟')], card: CARDS.service() }), named),
    S('topic', 'موضوع', () => ({ messages: [c.bot('موضوع مراجعه چیست؟')], card: CARDS.topic() }), named),
    S('visit', 'نوع ویزیت', () => ({ messages: [c.bot('نوع ویزیت را انتخاب کنید.')], card: CARDS.visit() }), named),
    S('triage', 'پرسش‌های تریاژ', () => ({ messages: [c.bot('یک پرسش کوتاه پیش از نوبت. آیا پیش‌تر در همین ناحیه جراحی داشته‌اید؟')], card: CARDS.triage() }), named),
    S('docs', 'مدارک', () => ({ messages: [c.bot('اگر عکس یا مدرکی دارید، بفرستید. این مرحله اختیاری است.')], card: CARDS.docs([{ id: 'f0', name: 'عکس-نیم‌رخ.jpg', detail: '۲٫۱ مگابایت · بارگذاری شد' }]) }), named),
    S('doctor', 'پزشک', () => ({ messages: [c.bot('پزشک را انتخاب کنید.')], card: CARDS.doctor() }), named),
    S('slot', 'زمان', () => ({ messages: [c.bot(FREE)], card: CARDS.slot() }), named),
    S('slotmore', 'زمان‌های دیگر', () => ({ messages: [c.bot(FREE), c.user('زمان‌های دیگر')], card: CARDS.slot(true) }), named),
    S('confirm', 'کارت تأیید و نگه‌داشت ۱۰ دقیقه', () => ({ messages: [c.user(label(1)), c.bot('این زمان تا ۱۰ دقیقه برای شما نگه داشته می‌شود. جزئیات را بررسی و تأیید کنید.')], card: CARDS.confirm() }), named),
    S('paylink', 'لینک پرداخت', () => ({ messages: [c.user('تأیید می‌کنم'), c.bot('لینک پرداخت امن نوبکسا آماده است. اطلاعات کارت فقط در درگاه وارد می‌شود، نه در این گفتگو.')], card: CARDS.paylink() }), named),
    S('done', 'پرداخت‌شده با کد پیگیری', () => ({ messages: [c.sys('پرداخت تأیید شد'), c.bot('نوبت شما ثبت شد. زمان و کد پیگیری در برگه‌ی نوبت آمده است.')], card: CARDS.done(label(1)) }), named),
  ] },
  { title: '۶ · استثناهای نوبت', list: [
    S('slottaken', 'زمان پر شد', () => ({ messages: [c.bot('این زمان در این فاصله پر شد و مبلغی کسر نشده است. زمان دیگری انتخاب کنید.')], card: CARDS.slot(false, 'زمان انتخابی شما پر شد.', 1) }), named),
    S('payfail', 'پرداخت ناموفق', () => ({ messages: [c.bot('پرداخت انجام نشد و مبلغی کسر نشده است. تا پایان مهلت نگه‌داشت می‌توانید دوباره پرداخت کنید.')], card: CARDS.payfail() }), named),
    S('holdexp', 'پایان مهلت نگه‌داشت', () => ({ messages: [c.bot('مهلت نگه‌داشت این زمان تمام شد. پاسخ‌های قبلی شما حفظ شده است؛ فقط زمان را دوباره انتخاب کنید.')], card: CARDS.slot(false, 'مهلت ۱۰ دقیقه تمام شد.') }), named),
    S('unpaid', 'پرداخت نیمه‌کاره', () => ({ messages: [c.day('امروز'), c.bot('نوبت شما هنوز پرداخت نشده است. تا پایان مهلت نگه‌داشت می‌توانید پرداخت را کامل کنید.')], card: CARDS.unpaid() }), named),
    S('waitlist', 'بدون ظرفیت و فهرست انتظار', () => ({ messages: [c.bot('در حال حاضر زمان خالی برای این خدمت نیست. می‌خواهید در فهرست انتظار ثبت شوید؟')], card: CARDS.waitlist() }), named),
  ] },
  { title: '۷ · پس از نوبت', list: [
    S('appts', 'مشاهده‌ی نوبت‌ها', () => ({ messages: [c.user('نوبت‌های من'), c.bot('این نوبت‌ها در پرونده‌ی شما ثبت است.')], card: CARDS.appts(label(1), old()) }), named),
    S('resched', 'جابه‌جایی نوبت', () => ({ messages: [c.user('جابه‌جایی نوبت'), c.bot('زمان تازه را انتخاب کنید. همان نوبت جابه‌جا می‌شود.')], card: CARDS.resched(label(1)) }), named),
    S('reschedc', 'تأیید جابه‌جایی', () => ({ messages: [c.bot('زمان تازه را انتخاب کنید. همان نوبت جابه‌جا می‌شود.'), c.user(label(2))], card: CARDS.reschedc(label(1), label(2)) }), named),
    S('cancel', 'لغو با تأیید', () => ({ messages: [c.user('لغو نوبت'), c.sys('هویت با کد تأیید تازه بررسی شد'), c.bot('مبلغ بازگشتی طبق قوانین کلینیک محاسبه شده است. دلیل لغو را انتخاب و تأیید کنید.')], card: CARDS.cancel(label(1)) }), named),
    S('canceled', 'نوبت لغو شد', () => ({ messages: [c.bot('نوبت شما لغو شد و مبلغ بازگشتی به کیف پول شما برگشت.')], card: CARDS.canceled(`${toman(REFUND)} به کیف پول برگشت`) }), named),
  ] },
  { title: '۸ · منشی', list: [
    S('handover', 'سپرده به منشی (روشا ساکت)', () => ({ status: 'waiting', banner: c.WAITING, messages: [...priceTalk(), c.user('می‌خواهم با منشی صحبت کنم'), c.sys('گفتگو به منشی سپرده شد')] })),
    S('joined', 'منشی پیوست', () => ({ status: 'human', messages: [c.user('می‌خواهم با منشی صحبت کنم'), c.sys('گفتگو به منشی سپرده شد'), c.sys('منشی به گفتگو پیوست'), c.human('سلام، منشی کلینیک هستم. درخواست شما را دیدم؛ چطور کمک کنم؟')] })),
    S('afterhours', 'خارج از ساعت کاری', () => ({ status: 'waiting', banner: { tone: 'info', text: 'پاسخ منشی: تا ساعت ۱۰ صبح فردا' }, messages: [c.user('می‌خواهم با منشی صحبت کنم'), c.bot('الان خارج از ساعت کاری کلینیک است. درخواست شما ثبت شد و منشی تا ساعت ۱۰ صبح فردا همین‌جا پاسخ می‌دهد.'), c.sys('درخواست برای منشی ثبت شد')] })),
    S('back', 'بازگشت به روشا', () => ({ messages: [c.human('نوبت شما را بررسی کردم و مشکلی ندارد.'), c.sys('گفتگو به روشا برگشت'), c.bot('اگر پرسش دیگری دارید، بنویسید.')], chips: [c.BOOK, c.MINE] }), named),
  ] },
  { title: '۹ · ایمنی و سامانه', list: [
    S('emergency', 'متن اورژانس', () => ({ status: 'waiting', messages: [c.user('از دیروز خونریزی شدید دارم و نفسم تنگ شده'), c.emergency(), c.sys('این گفتگو با اولویت فوری به کلینیک ارجاع شد')] })),
    S('offline', 'بدون اتصال', () => ({ messages: [c.bot(c.WELCOME), c.user('ساعات کاری', { state: 'queued' })] }), { offline: true }),
    S('down', 'سرویس در دسترس نیست', () => ({ status: 'waiting', banner: { tone: 'warn', text: 'پاسخ خودکار موقتاً در دسترس نیست' }, messages: [c.bot(c.WELCOME), c.user('هزینه و خدمات'), c.bot('پاسخ خودکار در حال حاضر در دسترس نیست. گفتگو را به منشی سپردم و پاسخ را همین‌جا دریافت می‌کنید.'), c.sys('به منشی ارجاع شد')] })),
    S('limit', 'محدودیت تعداد پیام', () => ({ messages: priceTalk(), limitedUntil: new Date(Date.now() + 30000).toISOString() })),
    S('loading', 'در حال بارگذاری', () => ({ phase: 'loading' })),
    S('closed', 'گفتگوی بسته', () => ({ messages: [...priceTalk(), c.sys('این گفتگو بسته شد')], closed: true })),
  ] },
];

export const STATES = GROUPS.flatMap((g) => g.list);

export function initialOf(s: DemoState): Partial<ChatState> {
  const b = s.build();
  return { ...emptyState, phase: 'ready', session: c.session(s.identity ?? 'anonymous'), ...b, messages: b.messages?.map((m) => ({ ...m, quiet: true })) ?? [] };
}
