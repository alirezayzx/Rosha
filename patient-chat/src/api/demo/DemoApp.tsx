/** Demo build only: the real page, the demo backend and a list of the 61 states. `#otp` opens a state; no hash is the live flow. */
import { useEffect, useMemo, useState } from 'react';
import { ChatPage } from '../../chat/ChatPage';
import './demo.css';
import { createDemoApi } from './server';
import { GROUPS, initialOf, STATES } from './states';

const read = () => location.hash.slice(1);

export default function DemoApp() {
  const [hash, setHash] = useState(read);
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setHash(read()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const view = useMemo(() => {
    const state = STATES.find((s) => s.id === hash);
    return { state, api: createDemoApi({ identity: state?.identity }), initial: state && initialOf(state) };
  }, [hash]);
  return (
    <>
      <ChatPage key={hash} api={view.api} initial={view.initial} scrolledUp={view.state?.scrolledUp} forceOffline={view.state?.offline} />
      <button type="button" className="demo-tab" aria-expanded={open} onClick={() => setOpen(!open)}>حالت‌ها</button>
      {open && (
        <nav className="demo-list" dir="rtl" aria-label="حالت‌های نمایشی">
          <p>نسخه‌ی نمایشی. همه‌ی داده‌ها نمونه است. کد تأیید: ۱۲۳۴۵۶</p>
          <a href="#" className={view.state ? '' : 'on'} onClick={() => setOpen(false)}>جریان زنده از اول</a>
          {GROUPS.map((g) => <section key={g.title}><h4>{g.title}</h4>{g.list.map((s) => <a key={s.id} href={`#${s.id}`} className={s.id === hash ? 'on' : ''} onClick={() => setOpen(false)}>{s.title}</a>)}</section>)}
        </nav>
      )}
    </>
  );
}
