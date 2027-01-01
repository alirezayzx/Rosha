import { useEffect, useRef, useState } from 'react';
import { CLINIC } from '../config/clinic';
import { AiBadge, Icon } from './icons';

interface Props { statusText: string; dark: boolean; onTheme(): void; onHuman(): void; onNew(): void; onHistory(): void }

export function Header({ statusText, dark, onTheme, onHuman, onNew, onHistory }: Props) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector('button')?.focus();
    const away = (e: PointerEvent) => { if (!menu.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); button.current?.focus(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const items = [...menu.current!.querySelectorAll('button')];
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);

  const pick = (fn: () => void) => () => { setOpen(false); button.current?.focus(); fn(); };
  return (
    <>
      <header className="bar">
        <button ref={button} type="button" className="ib" aria-label="منو" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="19" r="1.6" /></svg>
        </button>
        <div className="id">
          <div className="hn">{CLINIC.logo && <img src={CLINIC.logo} alt="" height={18} />}{CLINIC.name}</div>
          <div className="hs" role="status"><span className="dot" /><span>{statusText}</span><AiBadge /></div>
        </div>
        <button type="button" className="sec" onClick={onHuman}><Icon name="user" size={16} />منشی</button>
      </header>
      {open && (
        <div className="menu raised" role="menu" ref={menu}>
          <button type="button" className="mi" role="menuitem" onClick={pick(onNew)}>گفتگوی جدید</button>
          <button type="button" className="mi" role="menuitem" onClick={pick(onHistory)}>گفتگوهای قبلی</button>
          <button type="button" className="mi" role="menuitem" onClick={pick(onTheme)}>{dark ? 'تم روشن' : 'تم تیره‌ی سرمه‌ای'}</button>
        </div>
      )}
    </>
  );
}
