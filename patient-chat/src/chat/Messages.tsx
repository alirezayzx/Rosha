import { memo, useEffect, useRef, useState } from 'react';
import type { Message } from '../api/types';
import { mmss, toFa } from '../lib/digits';
import { AiBadge, Icon, Orb, Wave } from './icons';

const size = (b: number) =>
  b >= 1048576 ? `${toFa((b / 1048576).toFixed(1).replace('.', '٫'))} مگابایت` : `${toFa(Math.max(1, Math.round(b / 1024)))} کیلوبایت`;

function Who({ human }: { human?: boolean }) {
  return <div className="who">{human ? 'منشی' : <><Orb size="sm" />روشا<AiBadge /></>}</div>;
}

function Voice({ m }: { m: Extract<Message, { kind: 'voice' }> }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setPlaying(false)); else a.pause();
  };
  return (
    <>
      <div className="b vb">
        <button type="button" className="pl" aria-label={playing ? 'توقف پیام صوتی' : 'پخش پیام صوتی'} disabled={!m.url} onClick={toggle}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z'} /></svg>
        </button>
        <Wave live={playing} />
        <span className="dur">{mmss(m.seconds)}</span>
        {m.url && <audio ref={audio} src={m.url} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />}
      </div>
      {m.transcript && <div className="tr"><b>متن ویس</b>{m.lowConfidence && <span className="tag warn">نامطمئن</span>}<span dir="auto">{m.transcript}</span></div>}
      {m.state === 'failed' && <div className="meta err"><span>ارسال نشد. دوباره ضبط کنید یا بنویسید.</span></div>}
    </>
  );
}

function Emergency({ text, phone }: { text: string; phone?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <section className="emg" role="alert">
      <h3><Icon name="warn" size={18} />هشدار ایمنی</h3>
      <p>{text}</p>
      {phone && (shown
        ? <a className="btn danger" href={`tel:${phone}`}>تماس با <span className="num">{toFa(phone)}</span></a>
        : <button type="button" className="btn danger" onClick={() => setShown(true)}>نمایش شماره‌ی دستیار پیگیری کلینیک</button>)}
    </section>
  );
}

export const MessageRow = memo(function MessageRow({ m, label, onRetry }: { m: Message; label: boolean; onRetry(m: Message): void }) {
  const enter = m.quiet ? '' : ' in';
  switch (m.kind) {
    case 'bot':
      return (
        <div className={`row r${m.sender === 'human' ? ' hu' : ''}${enter}`}>
          {label && <Who human={m.sender === 'human'} />}
          <div className="b" dir="auto">
            {m.text}
            {!!m.items?.length && <ul className="ul">{m.items.map((t) => <li key={t}>{t}</li>)}</ul>}
            {!!m.links?.length && (
              <div className="lks">{m.links.map((l) => <a key={l.label} className="lk" href={l.href} target="_blank" rel="noreferrer"><span>{l.label}</span><Icon name="out" size={16} /></a>)}</div>
            )}
          </div>
          {m.source && <div className="src"><Icon name="check" size={12} stroke={2.5} /><span>{m.source}</span></div>}
        </div>
      );
    case 'user': {
      const meta = m.state === 'queued' ? 'در صف ارسال' : m.state === 'failed' ? 'ارسال نشد' : '';
      return (
        <div className={`row u${enter}`}>
          <div className="b" dir="auto">{m.text}</div>
          {meta && <div className={`meta${m.state === 'failed' ? ' err' : ''}`}><span>{meta}</span>{m.state === 'failed' && <button type="button" className="retry" onClick={() => onRetry(m)}>تلاش دوباره</button>}</div>}
        </div>
      );
    }
    case 'voice':
      return <div className={`row u${enter}`}><Voice m={m} /></div>;
    case 'file': {
      const pct = m.progress == null ? null : Math.round(m.progress * 100);
      return (
        <div className={`row u${enter}`}>
          <div className="b fb"><Icon name="file" size={22} /><span className="fx"><b dir="auto">{m.name}</b><i>{size(m.bytes)}</i>
            {pct != null && <span className="pbar" role="progressbar" aria-label="بارگذاری فایل" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></span>}
          </span></div>
          {(m.error || pct != null) && <div className={`meta${m.error ? ' err' : ''}`}><span>{m.error ?? `در حال بارگذاری · ${toFa(pct!)}٪`}</span></div>}
        </div>
      );
    }
    case 'system':
      return <div className={`sys${enter}`}>{m.text}</div>;
    case 'day':
      return <div className="day">{m.text}</div>;
    case 'emergency':
      return <Emergency text={m.text} phone={m.phone} />;
  }
});

export function StreamRow({ text, label }: { text: string; label: boolean }) {
  return (
    <div className="row r">
      {label && <Who />}
      <div className="b" dir="auto">{text.split(/(?<= )/).map((w, i) => <span key={i} className="w">{w}</span>)}<span className="caret" /></div>
    </div>
  );
}

export const Typing = ({ text }: { text: string }) => (
  <div className="typing" role="status"><Orb size="sm" /><span className="scan" /><span>{text}</span></div>
);

export const Skeleton = () => (
  <div className="skl" role="status" aria-label="در حال بارگذاری گفتگو">
    {[70, 88, 52].map((w) => <span key={w} className="sk" style={{ width: `${w}%` }} />)}
    <span className="sk u" style={{ width: '38%' }} />
    {[80, 60].map((w) => <span key={w} className="sk" style={{ width: `${w}%` }} />)}
  </div>
);

/** The sender label shows when the sender changes or after the patient wrote. */
export function labelled(messages: Message[]) {
  let prev: string | null = null;
  const flags = messages.map((m) => {
    if (m.kind === 'bot') { const show = prev !== m.sender; prev = m.sender; return show; }
    if (m.kind === 'user' || m.kind === 'voice' || m.kind === 'file') prev = null;
    return false;
  });
  return { flags, last: prev };
}

/** Keeps the newest message in view unless the patient scrolled up. */
export function useStickToEnd(signals: unknown[], startAway = false) {
  const ref = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(startAway);
  const awayRef = useRef(startAway);
  const onScroll = () => {
    const el = ref.current!;
    const a = el.scrollHeight - el.scrollTop - el.clientHeight > 140;
    if (a !== awayRef.current) { awayRef.current = a; setAway(a); }
  };
  const toEnd = (smooth: boolean) => {
    const el = ref.current;
    if (!el) return;
    awayRef.current = false; setAway(false);
    el.scrollTo?.({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  };
  useEffect(() => { if (!awayRef.current) toEnd(false); }, signals);
  useEffect(() => {
    // the sheet, the keyboard and the composer change the height of the thread
    if (!ref.current || typeof ResizeObserver === 'undefined') return;
    const o = new ResizeObserver(() => { if (!awayRef.current) toEnd(false); });
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return { ref, away, onScroll, toEnd };
}
