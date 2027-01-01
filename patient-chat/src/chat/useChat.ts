import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Card, CardValues, Chip, Intent, Message, Reply, RoshaApi } from '../api/types';
import { toFa } from '../lib/digits';
import { canCompose, emptyState, reduce, type ChatState } from './state';
import { useRecorder } from './useRecorder';

let seq = 0;
const newId = () => `c${Date.now().toString(36)}-${++seq}`;
const WORKING = 'در حال بررسی…';

/** All chat behaviour. Components get state and callbacks only. */
export function useChat(api: RoshaApi, initial?: Partial<ChatState>) {
  const [state, dispatch] = useReducer(reduce, { ...emptyState, ...initial });
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  const ref = useRef(state);
  ref.current = state;
  /** Grows when the conversation is replaced: late answers of the old one are ignored */
  const epoch = useRef(0);
  const submitting = useRef(false);
  const escalating = useRef(false);
  const recorder = useRecorder();
  /** The card under the history sheet: closing history returns to the same booking step */
  const under = useRef<Card | null>(null);

  const open = useCallback(async (call: () => ReturnType<RoshaApi['open']>) => {
    const mine = ++epoch.current;
    submitting.current = false;
    try {
      const session = await call();
      if (mine === epoch.current) dispatch({ type: 'opened', session });
    } catch {
      if (mine === epoch.current) dispatch({ type: 'unavailable' });
    }
  }, []);

  useEffect(() => {
    if (!initial) void open(() => api.open());
  }, [api, initial, open]);

  useEffect(() => api.subscribe((reply) => dispatch({ type: 'reply', reply })), [api]);

  /** Runs a call that answers in the thread. Returns false when it failed. */
  const ask = useCallback(async (call: (onDelta: (t: string) => void) => Promise<Reply>, messageId?: string) => {
    const mine = epoch.current;
    try {
      const reply = await call((text) => { if (mine === epoch.current) dispatch({ type: 'delta', text }); });
      if (mine === epoch.current) dispatch({ type: 'reply', reply, messageId });
      return true;
    } catch {
      if (mine === epoch.current) dispatch({ type: 'busy', text: null });
      return false;
    }
  }, []);

  const deliver = useCallback(async (id: string, text: string) => {
    dispatch({ type: 'patch', id, patch: { state: 'sending' } });
    if (ref.current.status === 'rosha') dispatch({ type: 'busy', text: WORKING });
    if (!(await ask((d) => api.send(text, id, d), id))) dispatch({ type: 'patch', id, patch: { state: 'failed' } });
  }, [api, ask]);

  const send = useCallback((text: string) => {
    const t = text.trim();
    // second guard: the locked composer has no text box, and this function also refuses
    if (!t || !canCompose(ref.current)) return false;
    const id = newId();
    const queued = !navigator.onLine;
    dispatch({ type: 'add', message: { id, kind: 'user', text: t, state: queued ? 'queued' : 'sending' } });
    dispatch({ type: 'set', patch: { draft: '', dictated: false } });
    if (!queued) void deliver(id, t);
    return true;
  }, [deliver]);

  const retry = useCallback((m: Message) => { if (m.kind === 'user') void deliver(m.id, m.text); }, [deliver]);

  useEffect(() => {
    const up = () => {
      setOnline(true);
      void (async () => {
        for (const m of ref.current.messages) if (m.kind === 'user' && m.state === 'queued') await deliver(m.id, m.text);
      })();
    };
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, [deliver]);

  const start = useCallback(async (intent: Intent, label: string) => {
    if (ref.current.busy) return;
    const id = newId();
    dispatch({ type: 'add', message: { id, kind: 'user', text: label }, busy: WORKING });
    if (!(await ask((d) => api.start(intent, d)))) {
      dispatch({ type: 'reply', reply: { messages: [{ id: newId(), kind: 'system', text: 'این درخواست انجام نشد. دوباره تلاش کنید.' }], chips: [{ label, intent }] } });
    }
  }, [api, ask]);

  const chip = useCallback((c: Chip) => { if (c.intent) void start(c.intent, c.label); else send(c.label); }, [send, start]);

  const submit = useCallback(async (action: string, values: CardValues = {}) => {
    const card = ref.current.card;
    if (!card || submitting.current) return;
    if (action === 'close') {
      dispatch({ type: 'set', patch: { card: card.id === 'history' ? under.current : null } });
      under.current = null;
      return;
    }
    submitting.current = true;
    const mine = epoch.current;
    dispatch({ type: 'submitting', action, busy: card.busyText ?? WORKING });
    try {
      const reply = await api.submit(card.id, action, values);
      if (mine === epoch.current) dispatch({ type: 'reply', reply });
    } catch {
      if (mine === epoch.current) dispatch({ type: 'submit-failed' });
    } finally {
      if (mine === epoch.current) submitting.current = false;
    }
  }, [api]);

  /** Leaves card mode. Nothing is submitted; the chat opens again. */
  const cancelCard = useCallback(() => {
    epoch.current++;
    submitting.current = false;
    dispatch({ type: 'reply', reply: { card: null, chips: [{ label: 'دریافت نوبت', intent: 'book' }, { label: 'هزینه و خدمات', intent: 'prices' }, { label: 'آدرس کلینیک', intent: 'address' }] } });
  }, []);

  const escalate = useCallback(async () => {
    const s = ref.current;
    if (s.status !== 'rosha' || escalating.current || s.phase !== 'ready') return;
    escalating.current = true;
    if (!(await ask(() => api.escalate()))) {
      dispatch({ type: 'reply', reply: { messages: [{ id: newId(), kind: 'system', text: 'درخواست شما برای منشی ثبت نشد. دوباره تلاش کنید.' }] } });
    }
    escalating.current = false;
  }, [api, ask]);

  const showHistory = useCallback(async () => {
    if (ref.current.card?.id === 'history' || submitting.current) return;
    try {
      const list = await api.history();
      under.current = ref.current.card;
      dispatch({ type: 'reply', reply: { messages: [], card: { id: 'history', role: 'general', title: 'گفتگوهای قبلی', blocks: [{ kind: 'options', name: 'thread', list, readOnly: true }, { kind: 'text', text: list.length ? 'گفتگوهای قبلی فقط خواندنی‌اند.' : 'گفتگوی قبلی ندارید.' }, { kind: 'actions', list: [{ id: 'close', label: 'بستن', variant: 'ghost' }] }] } } });
    } catch {
      dispatch({ type: 'set', patch: { banner: { tone: 'err', text: 'گفتگوهای قبلی باز نشد. دوباره تلاش کنید.' } } });
    }
  }, [api]);

  const attach = useCallback(async (file: File) => {
    const limits = ref.current.session?.features.upload;
    if (!limits) return;
    const id = newId();
    const okType = limits.accept.split(',').some((a) => {
      const t = a.trim().toLowerCase();
      return t.startsWith('.') ? file.name.toLowerCase().endsWith(t) : t.endsWith('/*') ? file.type.startsWith(t.slice(0, -1)) : file.type === t;
    });
    if (!okType || file.size > limits.maxBytes) {
      const mb = toFa(Math.round(limits.maxBytes / 1048576));
      dispatch({ type: 'add', message: { id, kind: 'file', name: file.name, bytes: file.size, error: `این فایل فرستاده نشد. فقط تصویر یا PDF تا ${mb} مگابایت پذیرفته می‌شود.` } });
      return;
    }
    dispatch({ type: 'add', message: { id, kind: 'file', name: file.name, bytes: file.size, progress: 0 } });
    const mine = epoch.current;
    try {
      const reply = await api.upload(file, (progress) => { if (mine === epoch.current) dispatch({ type: 'patch', id, patch: { progress } }); });
      if (mine !== epoch.current) return;
      dispatch({ type: 'patch', id, patch: { progress: undefined } });
      dispatch({ type: 'reply', reply });
    } catch {
      if (mine === epoch.current) dispatch({ type: 'patch', id, patch: { progress: undefined, error: 'بارگذاری انجام نشد. دوباره تلاش کنید.' } });
    }
  }, [api]);

  const record = useCallback(async () => {
    if (!canCompose(ref.current)) return;
    if (await recorder.start()) dispatch({ type: 'set', patch: { recording: true, banner: null } });
    else dispatch({ type: 'set', patch: { banner: { tone: 'err', text: 'میکروفون در دسترس نیست. اجازه‌ی میکروفون را بدهید یا پیام را بنویسید.' } } });
  }, [recorder]);

  const stopRecording = useCallback(async (then: 'cancel' | 'send' | 'text') => {
    dispatch({ type: 'set', patch: { recording: false } });
    const clip = await recorder.stop();
    if (then === 'cancel' || !clip) return;
    if (then === 'text') {
      dispatch({ type: 'busy', text: 'در حال تبدیل صدا به متن…' });
      try {
        const draft = await api.transcribe(clip.blob);
        dispatch({ type: 'set', patch: { draft, dictated: true } });
      } catch {
        dispatch({ type: 'set', patch: { banner: { tone: 'err', text: 'صدا به متن تبدیل نشد. دوباره تلاش کنید یا بنویسید.' } } });
      }
      dispatch({ type: 'busy', text: null });
      return;
    }
    const id = newId();
    dispatch({ type: 'add', message: { id, kind: 'voice', seconds: clip.seconds, url: URL.createObjectURL(clip.blob), state: 'sending' }, busy: 'در حال شنیدن پیام…' });
    if (!(await ask(() => api.sendVoice(clip.blob, clip.seconds, id), id))) dispatch({ type: 'patch', id, patch: { state: 'failed' } });
  }, [api, ask, recorder]);

  const newConversation = useCallback(() => open(() => api.newConversation()), [api, open]);
  const reload = useCallback(() => open(() => api.open()), [api, open]);
  const set = useCallback((patch: Extract<Parameters<typeof dispatch>[0], { type: 'set' }>['patch']) => dispatch({ type: 'set', patch }), []);

  const actions = useMemo(
    () => ({ send, retry, start, chip, submit, cancelCard, escalate, showHistory, attach, record, stopRecording, newConversation, reload, set }),
    [send, retry, start, chip, submit, cancelCard, escalate, showHistory, attach, record, stopRecording, newConversation, reload, set],
  );
  return { state, online, actions };
}

export type ChatActions = ReturnType<typeof useChat>['actions'];
