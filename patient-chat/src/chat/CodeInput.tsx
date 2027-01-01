import { useEffect, useRef, useState } from 'react';
import { onlyDigits, toFa } from '../lib/digits';

interface Props { length: number; value: string; error?: boolean; disabled?: boolean; onChange(v: string): void; onEnter?(): void }

/** One real input (SMS autofill, paste, screen reader). The cells are display only. */
export function CodeInput({ length, value, error, disabled, onChange, onEnter }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  // after a wrong code the cells stay red until the patient types
  const [touched, setTouched] = useState(false);
  useEffect(() => setTouched(false), [error]);
  const bad = error && !touched;
  return (
    <div className="otp">
      {Array.from({ length }, (_, i) => (
        <span key={i} aria-hidden="true" className={`ob${disabled ? ' dis' : bad ? ' err' : i === Math.min(value.length, length - 1) ? ' cur' : ''}`}>{toFa(value[i] ?? '')}</span>
      ))}
      <input
        ref={ref} className="otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" aria-label={`کد تأیید ${toFa(length)} رقمی`} aria-invalid={!!bad}
        value={value} disabled={disabled}
        onChange={(e) => { setTouched(true); onChange(onlyDigits(e.target.value).slice(0, length)); }}
        onSelect={(e) => { const el = e.currentTarget; if (el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter?.(); } }}
      />
    </div>
  );
}
