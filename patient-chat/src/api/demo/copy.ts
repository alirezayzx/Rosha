import { CLINIC } from '../../config/clinic';
import { toman } from '../../lib/digits';
import type { Banner, Chip, Identity, Message, Session, Starter } from '../types';
import { DOCTOR, PRICE, SLOTS } from './cards';

let n = 0;
const id = () => `d${++n}`;
type Bot = Extract<Message, { kind: 'bot' }>;
export const bot = (text: string, o: Partial<Bot> = {}): Message => ({ id: id(), kind: 'bot', sender: 'rosha', text, ...o });
export const human = (text: string) => bot(text, { sender: 'human' });
export const user = (text: string, o: Partial<Extract<Message, { kind: 'user' }>> = {}): Message => ({ id: id(), kind: 'user', text, ...o });
export const sys = (text: string): Message => ({ id: id(), kind: 'system', text });
export const day = (text: string): Message => ({ id: id(), kind: 'day', text });
export const voice = (seconds: number, transcript: string, lowConfidence = false): Message => ({ id: id(), kind: 'voice', seconds, transcript, lowConfidence });
export const file = (name: string, bytes: number, o: Partial<Extract<Message, { kind: 'file' }>> = {}): Message => ({ id: id(), kind: 'file', name, bytes, ...o });

export const WELCOME = `سلام، به ${CLINIC.name} خوش آمدید. پاسخ‌های این گفتگو خودکار است و هر زمان بخواهید، منشی کلینیک پاسخ می‌دهد. چطور کمکتان کنم؟`;
export const PRICE_ANSWER = `مبلغ ویزیت حضوری ${DOCTOR} ${toman(PRICE)} است و هنگام ثبت نوبت پرداخت می‌شود. می‌خواهید نزدیک‌ترین زمان‌های خالی را ببینید؟`;
export const PRICE_SOURCE = 'منبع: سامانه‌ی نوبت‌دهی کلینیک · مبلغ نمونه است';
export const ADDRESS_LINKS = [{ label: 'باز کردن در نشان', href: 'https://neshan.org' }, { label: 'باز کردن در گوگل‌مپ', href: 'https://maps.google.com' }];
export const emergency = (): Message => ({ id: id(), kind: 'emergency', phone: '02100000000', text: 'اگر خونریزی شدید، تنگی نفس، درد قفسه‌ی سینه یا تورم ناگهانی دارید، همین حالا با ۱۱۵ تماس بگیرید یا به نزدیک‌ترین مرکز درمانی بروید.' });
export const WAITING: Banner = { tone: 'warn', text: 'در انتظار منشی · روشا تا پاسخ منشی پاسخ نمی‌دهد' };

export const BOOK: Chip = { label: 'دریافت نوبت', intent: 'book' };
export const PRICES: Chip = { label: 'هزینه و خدمات', intent: 'prices' };
export const ADDRESS: Chip = { label: 'آدرس کلینیک', intent: 'address' };
export const HOURS: Chip = { label: 'ساعات کاری', intent: 'hours' };
export const MINE: Chip = { label: 'نوبت‌های من', intent: 'appointments' };
export const MOVE: Chip = { label: 'جابه‌جایی نوبت', intent: 'reschedule' };

const BASE: Starter[] = [
  { intent: 'prices', label: 'هزینه و خدمات', sub: 'ویزیت و خدمات کلینیک', icon: 'cost' },
  { intent: 'address', label: 'آدرس کلینیک', sub: 'نشانی و مسیر', icon: 'pin' },
  { intent: 'hours', label: 'ساعات کاری', sub: 'روزها و ساعت‌ها', icon: 'clock' },
];
const OWN: Record<Identity, Starter> = {
  anonymous: { intent: 'login', label: 'ورود با شماره همراه', sub: 'نوبت‌ها و پرونده‌ی شما', icon: 'login' },
  phone: { intent: 'profile', label: 'تکمیل پرونده', sub: 'نام و کد ملی', icon: 'file' },
  named: { intent: 'appointments', label: 'نوبت‌های من', sub: 'مشاهده، جابه‌جایی، لغو', icon: 'list' },
};

export const session = (identity: Identity): Session => ({
  identity,
  patientName: identity === 'named' ? 'سارا نمونه' : undefined,
  nextSlotAt: SLOTS[0].startsAt,
  starters: [...BASE, OWN[identity]],
  sampleQuestions: ['هزینه‌ی ویزیت چقدر است؟', 'نزدیک‌ترین نوبت خالی کی است؟', 'آدرس کلینیک کجاست؟'],
  features: { voice: true, dictation: true, liveVoice: false, upload: { accept: 'image/*,application/pdf', maxBytes: 10 * 1048576 } },
  sample: true,
});
