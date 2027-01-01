import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ChatActions } from './useChat';
import type { ChatState } from './state';
import { isLocked } from './state';
import { mmss } from '../lib/digits';
import { reducedMotion, useNow } from '../lib/env';
import { Equalizer, Icon, Wave } from './icons';

const PLACEHOLDER = 'پیام خود را بنویسید…';
const MAX_SECONDS = 120;

function Recording({ actions }: { actions: ChatActions }) {
  const started = useRef(Date.now());
  const sec = Math.min(MAX_SECONDS, Math.floor((useNow(true) - started.current) / 1000));
  useEffect(() => { if (sec >= MAX_SECONDS) void actions.stopRecording('send'); }, [sec, actions]);
  return (
    <div className="composer g2 rec">
      <button type="button" className="ib" aria-label="لغو ضبط" onClick={() => actions.stopRecording('cancel')}><Icon name="trash" /></button>
      <span className="recdot" aria-hidden="true" /><b className="rect" role="timer" aria-label="زمان ضبط">{mmss(sec)}</b><Wave live />
      <button type="button" className="rec-text" onClick={() => actions.stopRecording('text')}>به متن</button>
      <button type="button" className="send" aria-label="ارسال پیام صوتی" onClick={() => actions.stopRecording('send')}><Icon name="up" /></button>
    </div>
  );
}

/** On the start screen the placeholder shows sample questions, letter by letter. */
function useAskPlaceholder(ref: React.RefObject<HTMLTextAreaElement | null>, questions: string[], active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !active || !questions.length || reducedMotion()) return;
    let q = 0, n = 0, dir = 1, wait = 28;
    const t = setInterval(() => {
      if (document.activeElement === el) { el.placeholder = PLACEHOLDER; n = 0; dir = 1; wait = 20; return; }
      if (wait-- > 0) return;
      n = Math.max(0, n + dir);
      el.placeholder = questions[q].slice(0, n) || PLACEHOLDER;
      if (dir > 0 && n >= questions[q].length) { dir = -2; wait = 30; } else if (dir < 0 && n === 0) { dir = 1; q = (q + 1) % questions.length; wait = 8; }
    }, 60);
    return () => { clearInterval(t); el.placeholder = PLACEHOLDER; };
  }, [ref, questions, active]);
}

export function Composer({ state, online, atStart, lite, actions }: { state: ChatState; online: boolean; atStart: boolean; lite: boolean; actions: ChatActions }) {
  if (state.closed) return <button type="button" className="btn" onClick={actions.newConversation}>گفتگوی جدید</button>;
  if (isLocked(state)) {
    return (
      <div className="lockbar">
        <Icon name="lock" size={16} /><span>{state.card!.lockText ?? 'برای ادامه، برگه‌ی بالا را کامل کنید'}</span>
        <button type="button" onClick={actions.cancelCard}>انصراف</button>
      </div>
    );
  }
  if (state.recording) return <Recording actions={actions} />;
  return <TextComposer state={state} online={online} atStart={atStart} lite={lite} actions={actions} />;
}

function TextComposer({ state, online, atStart, lite, actions }: { state: ChatState; online: boolean; atStart: boolean; lite: boolean; actions: ChatActions }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const limit = state.limitedUntil ? Date.parse(state.limitedUntil) : 0;
  const disabled = useNow(limit > Date.now()) < limit || state.phase !== 'ready';
  const f = state.session?.features;
  const hasText = !!state.draft.trim();
  useAskPlaceholder(ta, state.session?.sampleQuestions ?? [], atStart && !state.draft && !lite);

  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = '';
    if (state.draft && el.scrollHeight > el.clientHeight) el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [state.draft]);

  const send = () => actions.send(state.draft);
  return (
    <div className={`composer g2${disabled ? ' dis' : ''}`}>
      <textarea
        ref={ta} className="inp" rows={1} aria-label="پیام" placeholder={PLACEHOLDER} value={state.draft} disabled={disabled} enterKeyHint="send"
        onChange={(e) => actions.set({ draft: e.target.value })}
        onKeyDown={(e) => {
          // isComposing / 229: Enter belongs to the input method, not to us
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); }
        }}
      />
      <div className="tools">
        <input ref={file} type="file" hidden accept={f?.upload?.accept} onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; if (x) void actions.attach(x); }} />
        <button type="button" className="ib" aria-label="افزودن فایل" disabled={disabled || !f?.upload} onClick={() => file.current?.click()}><Icon name="plus" /></button>
        {f?.voice && <button type="button" className={`ib${state.dictated ? ' micon' : ''}`} aria-label="پیام صوتی" disabled={disabled || !online} onClick={actions.record}><Icon name="mic" /></button>}
        {hasText
          ? <button type="button" className="send" aria-label="ارسال" disabled={disabled} onClick={send}><Icon name="up" /></button>
          // TODO(api): live voice conversation (speech-to-text → agent → text-to-speech)
          : <button type="button" className={`voice${f?.liveVoice && online ? '' : ' off'}`} aria-label={f?.liveVoice && online ? 'گفتگوی صوتی' : 'گفتگوی صوتی در دسترس نیست'} disabled={!f?.liveVoice || !online}><Equalizer /></button>}
      </div>
    </div>
  );
}
