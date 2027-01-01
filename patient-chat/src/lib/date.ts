import { toFa } from './digits';

const TZ = 'Asia/Tehran';
const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: TZ, ...o });
const weekday = part({ weekday: 'long' });
const dayMonth = part({ day: 'numeric', month: 'long' });
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

/** API dates are ISO; the patient always sees Jalali dates in Tehran time. */
export function jalali(iso: string) {
  const d = new Date(iso);
  return { day: weekday.format(d), date: dayMonth.format(d), time: toFa(clock.format(d)) };
}

export function slotLabel(iso: string) {
  const { day, date, time } = jalali(iso);
  return `${day} ${date} · ساعت ${time}`;
}
