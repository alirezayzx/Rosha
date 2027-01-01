import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Action, Block, Card, CardValues, Field } from '../api/types';
import { jalali, slotLabel } from '../lib/date';
import { mmss, toFa, toLatin, toman } from '../lib/digits';
import { buzz, useNow } from '../lib/env';
import { CodeInput } from './CodeInput';
import { Icon } from './icons';

const RING = 94.25;

function startValues(card: Card): CardValues {
  const v: CardValues = {};
  for (const b of card.blocks) {
    if (b.kind === 'fields') for (const f of b.list) v[f.name] = toLatin(f.value ?? '');
    if (b.kind === 'checks') for (const c of b.list) v[c.name] = !!c.checked;
    if (b.kind === 'segment') v[b.name] = b.value;
    if (b.kind === 'code') v[b.name] = '';
  }
  return v;
}

/** Only completeness, from the API definition. The server owns every other validation. */
function complete(card: Card, v: CardValues) {
  return card.blocks.every((b) => {
    if (b.kind === 'fields') return b.list.every((f) => !f.required || String(v[f.name] ?? '').trim());
    if (b.kind === 'checks') return b.list.every((c) => !c.required || v[c.name]);
    if (b.kind === 'code') return b.disabled || String(v[b.name] ?? '').length === b.length;
    return true;
  });
}

interface Props { card: Card; busy: string | null; error: string | null; onSubmit(action: string, values: CardValues): void; onUpload(): void }

/** Draws whatever blocks the API sends, in the order it sends them. */
export function Blocks({ card, busy, error, onSubmit, onUpload }: Props) {
  const [values, setValues] = useState(() => startValues(card));
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => { if (!busy) setPicked(null); }, [busy]);
  const set = (name: string, v: string | boolean) => setValues((old) => ({ ...old, [name]: v }));
  const ready = complete(card, values);
  const primary = card.blocks.flatMap((b) => (b.kind === 'actions' ? b.list : [])).find((a) => a.variant === 'primary' && !a.href && !a.upload);
  const enter = () => { if (primary && ready && !busy) onSubmit(primary.id, values); };
  const choose = (name: string, id: string) => {
    if (busy) return;
    buzz(10); setPicked(id); onSubmit('select', { ...values, [name]: id });
  };
  const ctx: Ctx = { values, set, ready, busy, picked, choose, enter, act: (a) => (a.upload ? onUpload() : onSubmit(a.id, values)) };
  return (
    <>
      {error && <div className="al err" role="alert">{error}</div>}
      {card.blocks.map((b, i) => <BlockView key={i} b={b} ctx={ctx} />)}
    </>
  );
}

interface Ctx {
  values: CardValues; set(n: string, v: string | boolean): void; ready: boolean; busy: string | null; picked: string | null;
  choose(name: string, id: string): void; enter(): void; act(a: Action): void;
}

function BlockView({ b, ctx }: { b: Block; ctx: Ctx }) {
  const { values, set, busy, picked } = ctx;
  const mark = (id: string) => (picked === id ? ' on' : picked ? ' off' : '');
  switch (b.kind) {
    case 'note': return <div className={`al ${b.tone}`} role={b.tone === 'err' ? 'alert' : 'status'}>{b.text}</div>;
    case 'success': return <div className="okrow"><span className="okbig"><Icon name="check" size={26} /></span><div><h3>{b.title}</h3>{b.sub && <div className="hs">{b.sub}</div>}</div></div>;
    case 'pick': return <div className="pickrow"><Icon name="cal" size={18} /><span>{slotLabel(b.startsAt)}</span></div>;
    case 'row': return <div className="kv"><span>{b.label}</span><b>{b.value}</b></div>;
    case 'separator': return <div className="sep" />;
    case 'amount': return <div className="kv" style={{ alignItems: 'center' }}><span>{b.label}</span><b className="amount">{toman(b.toman)}</b></div>;
    case 'hold': return <Hold b={b} onEnd={() => ctx.act({ id: 'hold-expired', label: '', variant: 'ghost' })} />;
    case 'options':
      return (
        <div className="opts">{b.list.map((o) => {
          const body = <><span className="ot"><b>{o.title}</b>{o.sub && <i>{o.sub}</i>}</span><span className="mk" /></>;
          return b.readOnly
            ? <div key={o.id} className="opt ro">{body}</div>
            : <button key={o.id} type="button" className={`opt${mark(o.id)}`} disabled={!!busy} onClick={() => ctx.choose(b.name, o.id)}>{body}</button>;
        })}</div>
      );
    case 'slots':
      return (
        <div className="sgrid">{b.list.map((s) => {
          const { day, date, time } = jalali(s.startsAt);
          return (
            <button key={s.id} type="button" className={`stile${s.taken ? ' taken' : mark(s.id)}`} disabled={!!busy || s.taken} aria-label={`${slotLabel(s.startsAt)}${s.taken ? '، پر شده' : ''}`} onClick={() => ctx.choose(b.name, s.id)}>
              <span className="ck"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg></span>
              <span>{day}</span><b>{date}</b><span className="t">{time}</span>
            </button>
          );
        })}</div>
      );
    case 'fields': return <div className="flds">{b.list.map((f) => <FieldView key={f.name} f={f} value={String(values[f.name] ?? '')} disabled={!!busy} onChange={(v) => set(f.name, v)} onEnter={ctx.enter} />)}</div>;
    case 'segment':
      return <div className="seg" role="radiogroup" aria-label="نوع شناسه">{b.list.map((o) => <button key={o.id} type="button" role="radio" aria-checked={values[b.name] === o.id} className={`sg${values[b.name] === o.id ? ' on' : ''}`} disabled={!!busy} onClick={() => set(b.name, o.id)}>{o.title}</button>)}</div>;
    case 'code':
      return (
        <>
          <CodeInput length={b.length} value={String(values[b.name] ?? '')} error={b.error} disabled={b.disabled || !!busy} onChange={(v) => set(b.name, v)} onEnter={ctx.enter} />
          {b.resendAt && <Resend at={b.resendAt} disabled={!!busy} onResend={() => ctx.act({ id: 'resend', label: '', variant: 'ghost' })} />}
        </>
      );
    case 'checks':
      return <div className="chks">{b.list.map((c) => <button key={c.name} type="button" role="checkbox" aria-checked={!!values[c.name]} className="chk" disabled={!!busy} onClick={() => set(c.name, !values[c.name])}><span className={`box${values[c.name] ? ' on' : ''}`}><Icon name="check" size={14} stroke={2.5} /></span><span>{c.label}</span></button>)}</div>;
    case 'files': return <div className="opts">{b.list.map((f) => <div key={f.id} className="ur"><Icon name="file" /><span className="ot"><b dir="auto">{f.name}</b><i>{f.detail}</i></span></div>)}</div>;
    case 'tracking': return <Tracking code={b.code} />;
    case 'text': return <p className="pt">{b.text}</p>;
    case 'link': return <button type="button" className="link" disabled={!!busy} onClick={() => ctx.act({ id: b.action, label: b.label, variant: 'ghost' })}>{b.label}</button>;
    case 'actions':
      return (
        <div className="acts">{b.list.map((a) => {
          const loading = busy === a.id;
          const cls = `btn${a.variant === 'primary' ? '' : ` ${a.variant}`}${loading ? ' is-load' : ''}`;
          if (a.href) return <a key={a.id} className={cls} href={a.href} style={{ textDecoration: 'none' }}>{a.label}</a>;
          return (
            <button key={a.id} type="button" className={cls} aria-busy={loading} disabled={!!busy || (a.variant !== 'ghost' && !ctx.ready)} onClick={() => ctx.act(a)}>
              {loading && <span className="sp" />}{loading && a.busyLabel ? a.busyLabel : a.label}
            </button>
          );
        })}</div>
      );
  }
}

/** Shows Persian digits, keeps Latin digits. The caret stays where the patient types. */
function FieldView({ f, value, disabled, onChange, onEnter }: { f: Field; value: string; disabled: boolean; onChange(v: string): void; onEnter(): void }) {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const [touched, setTouched] = useState(false);
  const numeric = f.type === 'numeric';
  const err = touched ? undefined : f.error;
  const id = `f-${f.name}`;
  useLayoutEffect(() => {
    if (caret.current != null && document.activeElement === ref.current) ref.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });
  const common = { id, disabled, 'aria-invalid': !!err, 'aria-describedby': err ? `${id}-e` : undefined };
  return (
    <div className={`fld${f.full ? ' full' : ''}`}>
      <span><label htmlFor={id}>{f.label}</label></span>
      {f.type === 'select'
        ? <select {...common} className={`fin${err ? ' err' : ''}`} value={value} onChange={(e) => { setTouched(true); onChange(e.target.value); }}>{f.options?.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</select>
        : <input
            {...common} ref={ref} type="text" className={`fin${numeric ? ' ltr' : ''}${err ? ' err' : ''}`} inputMode={numeric ? 'numeric' : 'text'} autoComplete={f.autoComplete ?? 'off'}
            placeholder={toFa(f.placeholder ?? '')} value={numeric ? toFa(value) : value}
            onChange={(e) => {
              setTouched(true);
              if (!numeric) return onChange(e.target.value.slice(0, f.maxLength));
              const clean = (s: string) => toLatin(s).replace(/\D/g, '');
              const next = clean(e.target.value).slice(0, f.maxLength);
              caret.current = Math.min(next.length, clean(e.target.value.slice(0, e.target.selectionStart ?? undefined)).length);
              onChange(next);
            }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } }}
          />}
      {err && <em id={`${id}-e`} role="alert">{err}</em>}
    </div>
  );
}

/** At zero it asks the server. Only the server decides that the hold is over. */
function Hold({ b, onEnd }: { b: Extract<Block, { kind: 'hold' }>; onEnd(): void }) {
  const left = Math.max(0, (Date.parse(b.expiresAt) - useNow(true)) / 1000);
  const sent = useRef(false);
  const over = left <= 0;
  useEffect(() => { if (over && !sent.current) { sent.current = true; onEnd(); } });
  return (
    <div className="holdrow">
      <svg className="ring" viewBox="0 0 36 36" aria-hidden="true"><circle className="tr" cx="18" cy="18" r="15" /><circle className="pg" cx="18" cy="18" r="15" strokeDashoffset={RING * (1 - Math.min(1, left / b.totalSeconds))} /></svg>
      <span>این زمان برای شما نگه داشته شده است</span><b role="timer">{mmss(Math.ceil(left))}</b>
    </div>
  );
}

function Resend({ at, disabled, onResend }: { at: string; disabled: boolean; onResend(): void }) {
  const left = Math.ceil((Date.parse(at) - useNow(true)) / 1000);
  return left > 0
    ? <p className="pt">ارسال دوباره‌ی کد تا {mmss(left)} دیگر</p>
    : <button type="button" className="link" disabled={disabled} onClick={onResend}>ارسال دوباره‌ی کد</button>;
}

function Tracking({ code }: { code: string }) {
  const [copied, setCopied] = useState<boolean | null>(null);
  useEffect(() => { if (copied == null) return; const t = setTimeout(() => setCopied(null), 1600); return () => clearTimeout(t); }, [copied]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); buzz(8); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div className="kv" style={{ alignItems: 'center' }}>
      <span role="status">{copied == null ? 'کد پیگیری' : copied ? <span className="tag ok">کپی شد</span> : <span className="tag warn">کپی نشد</span>}</span>
      <button type="button" className="digits" aria-label={`کپی کد پیگیری ${toFa(code)}`} onClick={copy}>{[...code].map((d, i) => <span key={i} className="dg">{toFa(d)}</span>)}</button>
    </div>
  );
}
