import type { AgentStatus, Banner, Card, CardRole, Chip, Message, Reply, Session } from '../api/types';

export interface ChatState {
  phase: 'loading' | 'ready' | 'unavailable';
  session: Session | null;
  messages: Message[];
  card: Card | null;
  cardMini: boolean;
  /** Action id that runs now. The card does not accept a second submit. */
  cardBusy: string | null;
  cardError: string | null;
  chips: Chip[];
  status: AgentStatus;
  banner: Banner | null;
  /** Status text while Rosha works */
  busy: string | null;
  /** Streamed answer so far */
  stream: string | null;
  recording: boolean;
  draft: string;
  dictated: boolean;
  closed: boolean;
  limitedUntil: string | null;
}

export const emptyState: ChatState = {
  phase: 'loading', session: null, messages: [], card: null, cardMini: false, cardBusy: null, cardError: null, chips: [],
  status: 'rosha', banner: null, busy: null, stream: null, recording: false, draft: '', dictated: false, closed: false, limitedUntil: null,
};

const LOCKED: ReadonlySet<CardRole> = new Set<CardRole>(['phone', 'code', 'national-id', 'who', 'patient-data']);

/** Card mode: phone, code, national code, "who" and patient data are never read from chat text. */
export const isLocked = (s: Pick<ChatState, 'card'>) => !!s.card && LOCKED.has(s.card.role);

export const canCompose = (s: ChatState, now = Date.now()) =>
  s.phase === 'ready' && !isLocked(s) && !s.closed && !(s.limitedUntil && Date.parse(s.limitedUntil) > now);

export type Event =
  | { type: 'opened'; session: Session }
  | { type: 'unavailable' }
  | { type: 'add'; message: Message; busy?: string }
  | { type: 'patch'; id: string; patch: Partial<Message> }
  | { type: 'busy'; text: string | null }
  | { type: 'delta'; text: string }
  | { type: 'reply'; reply: Reply; messageId?: string }
  | { type: 'submitting'; action: string; busy: string }
  | { type: 'submit-failed' }
  | { type: 'set'; patch: Partial<Pick<ChatState, 'cardMini' | 'recording' | 'draft' | 'dictated' | 'card' | 'chips' | 'limitedUntil' | 'banner'>> };

function applyReply(s: ChatState, r: Reply): ChatState {
  let add = r.messages ?? [];
  if (s.stream != null) {
    // the text is already on screen: no second entrance
    const i = add.findIndex((m) => m.kind === 'bot');
    add = add.map((m, k) => (k === i ? { ...m, quiet: true } : m));
  }
  const cardChanged = r.card !== undefined;
  return {
    ...s,
    session: r.identity && s.session ? { ...s.session, identity: r.identity } : s.session,
    messages: [...s.messages, ...add],
    card: cardChanged ? r.card! : s.card,
    cardMini: cardChanged ? false : s.cardMini,
    cardBusy: null,
    cardError: null,
    chips: r.chips ?? (add.length || cardChanged ? [] : s.chips),
    status: r.status ?? s.status,
    banner: r.banner !== undefined ? r.banner : s.banner,
    closed: r.closed ?? s.closed,
    limitedUntil: r.limitedUntil ?? s.limitedUntil,
    busy: null,
    stream: null,
  };
}

export function reduce(s: ChatState, e: Event): ChatState {
  switch (e.type) {
    case 'opened': {
      const ready: ChatState = { ...emptyState, phase: 'ready', session: e.session };
      const cur = e.session.current;
      return cur ? applyReply(ready, { ...cur, messages: cur.messages?.map((m) => ({ ...m, quiet: true })) }) : ready;
    }
    case 'unavailable':
      return { ...emptyState, phase: 'unavailable' };
    case 'add':
      return { ...s, messages: [...s.messages, e.message], chips: [], busy: e.busy ?? s.busy };
    case 'patch':
      return { ...s, messages: s.messages.map((m) => (m.id === e.id ? ({ ...m, ...e.patch } as Message) : m)) };
    case 'busy':
      return { ...s, busy: e.text, stream: e.text ? s.stream : null };
    case 'delta':
      return { ...s, busy: null, stream: (s.stream ?? '') + e.text };
    case 'reply': {
      const { voice } = e.reply;
      const base = e.messageId
        ? reduce(s, { type: 'patch', id: e.messageId, patch: { state: 'sent', ...(voice ?? {}) } as Partial<Message> })
        : s;
      return applyReply(base, e.reply);
    }
    case 'submitting':
      return { ...s, cardBusy: e.action, cardError: null, busy: e.busy };
    case 'submit-failed':
      return { ...s, cardBusy: null, busy: null, cardError: 'این مرحله ثبت نشد. اتصال را بررسی کنید و دوباره تلاش کنید.' };
    case 'set':
      return { ...s, ...e.patch };
  }
}
