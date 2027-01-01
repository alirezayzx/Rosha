import { useRef, useState } from 'react';
import type { Session, Starter } from '../api/types';
import { CLINIC } from '../config/clinic';
import { slotLabel } from '../lib/date';
import { buzz, reducedMotion } from '../lib/env';
import { AiBadge, Icon, Orb } from './icons';
import type { ChatActions } from './useChat';

const Words = ({ text }: { text: string }) => <>{text.split(' ').map((w, i) => <span key={i}>{w} </span>)}</>;

const hello = (s: Session) => (s.identity === 'named' && s.patientName ? `${s.patientName}، خوش آمدید` : s.identity === 'anonymous' ? 'سلام، چطور کمکتان کنم؟' : 'خوش آمدید');

function Entry({ session, size, actions, disabled }: { session: Session; size: number; actions: ChatActions; disabled: boolean }) {
  const [tapped, setTapped] = useState<string | null>(null);
  const lock = useRef(false);
  // the tapped choice answers first, then becomes the patient's message
  const tap = (s: Pick<Starter, 'intent' | 'label'>) => {
    if (lock.current) return;
    lock.current = true; buzz(8); setTapped(s.intent);
    setTimeout(() => { lock.current = false; setTapped(null); void actions.start(s.intent, s.label); }, reducedMotion() ? 0 : 190);
  };
  const cls = (base: string, id: string) => base + (tapped === id ? ' picked' : tapped ? ' dim' : '');
  return (
    <>
      <button type="button" className={cls('cta', 'book')} disabled={disabled} onClick={() => tap({ intent: 'book', label: 'دریافت نوبت' })}>
        <span className="tx"><b>دریافت نوبت</b>{session.nextSlotAt && <small><i className="live" />نزدیک‌ترین زمان خالی: {slotLabel(session.nextSlotAt)}</small>}</span>
        <span className="go"><Icon name="arrow" size={size} /></span>
      </button>
      <div className="bento">{session.starters.map((s) => (
        <button key={s.intent} type="button" className={cls('bt', s.intent)} disabled={disabled} onClick={() => tap(s)}><Icon name={s.icon} size={size} /><b>{s.label}</b><i>{s.sub}</i></button>
      ))}</div>
    </>
  );
}

export function MobileStart({ session, actions }: { session: Session; actions: ChatActions }) {
  return (
    <>
      <div className="hero">
        <div className="me"><Orb /><span>روشا</span><AiBadge /></div>
        <h1><Words text={hello(session)} /></h1>
        <p>پذیرش هوشمند {CLINIC.name}. پاسخ‌های این گفتگو خودکار است و هر زمان بخواهید، منشی کلینیک پاسخ می‌دهد.</p>
      </div>
      <Entry session={session} size={20} actions={actions} disabled={false} />
    </>
  );
}

export function DesktopIntro({ session, hidden, busy, actions }: { session: Session | null; hidden: boolean; busy: boolean; actions: ChatActions }) {
  return (
    <section className="work" aria-label="معرفی" inert={hidden}>
      <div className="me"><Orb size="xl" /><span>روشا</span><AiBadge /><span>· {CLINIC.name}</span></div>
      <h1><Words text="پذیرش هوشمند ۲۴ ساعته" /></h1>
      <p>پرسش‌های خود را درباره‌ی خدمات، هزینه و زمان‌های خالی بپرسید و در همین گفتگو نوبت بگیرید. پاسخ‌ها خودکار است و هر زمان بخواهید، منشی کلینیک پاسخ می‌دهد.</p>
      {session && <Entry session={session} size={22} actions={actions} disabled={busy} />}
      <div className="power" style={{ textAlign: 'start', marginTop: 8 }}>قدرت گرفته از نوبکسا</div>
    </section>
  );
}
