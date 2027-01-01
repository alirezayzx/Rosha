import { useState } from 'react';
import type { Banner, RoshaApi } from '../api/types';
import { mmss } from '../lib/digits';
import { prefersLite, reducedMotion, useMedia, useNow } from '../lib/env';
import { Composer } from './Composer';
import { Header } from './Header';
import { Icon } from './icons';
import { labelled, MessageRow, Skeleton, StreamRow, Typing, useStickToEnd } from './Messages';
import { Sheet } from './Sheet';
import { DesktopIntro, MobileStart } from './Start';
import type { ChatState } from './state';
import { useChat } from './useChat';

const THEME_KEY = 'rosha-theme';
const savedTheme = () => { try { return localStorage.getItem(THEME_KEY); } catch { return null; } };

function useTheme() {
  const system = useMedia('(prefers-color-scheme: dark)');
  const [own, setOwn] = useState(savedTheme);
  const dark = own ? own === 'dark' : system;
  const toggle = () => { const t = dark ? 'light' : 'dark'; setOwn(t); try { localStorage.setItem(THEME_KEY, t); } catch { /* private mode */ } };
  return { dark, toggle };
}

interface Props {
  api: RoshaApi;
  /** Starts from a given state instead of api.open(). Used by the demo states and the tests. */
  initial?: Partial<ChatState>;
  /** The view starts at the top, not at the newest message */
  scrolledUp?: boolean;
  forceOffline?: boolean;
}

export function ChatPage({ api, initial, scrolledUp, forceOffline }: Props) {
  const chat = useChat(api, initial);
  const { state: s, actions } = chat;
  const online = chat.online && !forceOffline;
  const desktop = useMedia('(min-width: 1024px)');
  const reducedTransparency = useMedia('(prefers-reduced-transparency: reduce)');
  const [lite] = useState(prefersLite);
  const { dark, toggle } = useTheme();
  const now = useNow(!!s.limitedUntil);

  const atStart = s.phase === 'ready' && !s.messages.length && !s.busy && s.stream == null;
  const view = useStickToEnd([s.messages.length, s.busy, s.stream, s.card], scrolledUp);
  const { flags, last } = labelled(s.messages);
  const working = !!s.busy || s.stream != null;

  const left = s.limitedUntil ? Math.ceil((Date.parse(s.limitedUntil) - now) / 1000) : 0;
  const banner: Banner | null = !online ? { tone: 'err', text: 'بدون اتصال · پیام‌ها پس از اتصال فرستاده می‌شوند' }
    : left > 0 ? { tone: 'warn', text: `تعداد پیام‌ها زیاد است. ${mmss(left)} دیگر دوباره بنویسید.` }
    : s.dictated ? { tone: 'info', text: 'دیکته · متن را پیش از ارسال اصلاح کنید' }
    : s.banner;
  const statusText = !online ? 'بدون اتصال' : s.status === 'waiting' ? 'در انتظار منشی' : s.status === 'human' ? 'منشی پاسخ می‌دهد' : 'روشا · پذیرش هوشمند';

  const root = ['rosha', desktop ? 'is-desktop' : 'is-mobile', dark ? 't-dark' : 't-light',
    (lite || reducedTransparency) && 'lite', !online && 'st-off', online && s.status === 'waiting' && 'st-wait is-human', online && s.status === 'human' && 'st-human',
    s.card && 'has-sheet', atStart && !s.card && 'at-start', working && 'is-busy'].filter(Boolean).join(' ');

  return (
    <div className={root} dir="rtl" lang="fa">
      <div className="au" aria-hidden="true"><i /><i /><i /></div>
      {desktop && <DesktopIntro session={s.session} hidden={!!s.card} busy={working} actions={actions} />}
      <main className="conv">
        <Header statusText={statusText} dark={dark} onTheme={toggle} onHuman={actions.escalate} onNew={actions.newConversation} onHistory={actions.showHistory} />
        <div className="thread" role="log" aria-live="polite" aria-busy={working} aria-label="گفتگو" tabIndex={0} ref={view.ref} onScroll={view.onScroll}>
          {s.phase === 'loading' && <Skeleton />}
          {s.phase === 'unavailable' && (
            <>
              <div className="al err" role="alert">گفتگو در حال حاضر در دسترس نیست.</div>
              <button type="button" className="btn ghost" onClick={actions.reload}>تلاش دوباره</button>
            </>
          )}
          {atStart && !desktop && s.session && <MobileStart session={s.session} actions={actions} />}
          {s.messages.map((m, i) => <MessageRow key={m.id} m={m} label={flags[i]} onRetry={actions.retry} />)}
          {s.stream != null && <StreamRow text={s.stream} label={last !== 'rosha'} />}
          {s.busy && <Typing text={s.busy} />}
        </div>
        <div className="fabw">{view.away && <button type="button" className="fab raised" aria-label="رفتن به آخرین پیام" onClick={() => view.toEnd(!reducedMotion())}><Icon name="down" size={18} /></button>}</div>
      </main>
      {s.card && <Sheet card={s.card} mini={s.cardMini && !desktop} busy={s.cardBusy} error={s.cardError} desktop={desktop} sample={s.session?.sample} accept={s.session?.features.upload?.accept} actions={actions} />}
      <div className="dock">
        {banner && <div className={`bn ${banner.tone}`} role="status">{banner.text}</div>}
        {!!s.chips.length && !working && !s.card && (
          <div className="rail" role="group" aria-label="پیشنهادها">{s.chips.map((c, i) => <button key={c.label} type="button" className={`chip${i ? '' : ' pri'}`} onClick={() => actions.chip(c)}>{c.label}</button>)}</div>
        )}
        {s.phase !== 'unavailable' && <Composer state={s} online={online} atStart={atStart} lite={lite} actions={actions} />}
        {!desktop && <div className="power">قدرت گرفته از نوبکسا</div>}
      </div>
    </div>
  );
}
