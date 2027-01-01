/**
 * The contract between this page and the backend. It is NOT a list of existing endpoints.
 * nobexa.ts maps each method to the missing API. docs/API-GAPS.md has the full table.
 *
 * Main rule: the server sends the next card. The page never knows the booking order, the fields or the validations.
 */

export type Identity = 'anonymous' | 'phone' | 'named';
export type AgentStatus = 'rosha' | 'waiting' | 'human';
export type Tone = 'info' | 'warn' | 'err' | 'ok';
export type Intent = 'book' | 'login' | 'profile' | 'appointments' | 'reschedule' | 'prices' | 'address' | 'hours';

export type Message = { id: string; /** true: part of the first paint, no entrance motion */ quiet?: boolean } & (
  | { kind: 'bot'; sender: 'rosha' | 'human'; text: string; source?: string; items?: string[]; links?: { label: string; href: string }[] }
  | { kind: 'user'; text: string; state?: 'sending' | 'sent' | 'queued' | 'failed' }
  | { kind: 'voice'; seconds: number; url?: string; transcript?: string; lowConfidence?: boolean; state?: 'sending' | 'sent' | 'failed' }
  | { kind: 'file'; name: string; bytes: number; progress?: number; error?: string }
  | { kind: 'system' | 'day'; text: string }
  /** Fixed text from the clinic settings. Shown exactly as received. */
  | { kind: 'emergency'; text: string; phone?: string }
);

export interface Option { id: string; title: string; sub?: string }
export interface Slot { id: string; startsAt: string; taken?: boolean }
export interface Field {
  name: string;
  label: string;
  value?: string;
  placeholder?: string;
  /** numeric: Persian and Latin digits are accepted, Latin is submitted */
  type: 'text' | 'numeric' | 'select';
  options?: Option[];
  required?: boolean;
  full?: boolean;
  maxLength?: number;
  error?: string;
  autoComplete?: string;
}
export interface Action {
  id: string;
  label: string;
  variant: 'primary' | 'ghost' | 'danger';
  busyLabel?: string;
  /** Nobexa payment link. Card data is entered only there. */
  href?: string;
  /** Opens the file picker instead of a submit */
  upload?: boolean;
}

export type Block =
  | { kind: 'note'; tone: Tone; text: string }
  | { kind: 'success'; title: string; sub?: string }
  | { kind: 'pick'; startsAt: string }
  | { kind: 'row'; label: string; value: string }
  | { kind: 'separator' }
  | { kind: 'amount'; label: string; toman: number }
  | { kind: 'hold'; expiresAt: string; totalSeconds: number }
  | { kind: 'options'; name: string; list: Option[]; readOnly?: boolean }
  | { kind: 'slots'; name: string; list: Slot[] }
  | { kind: 'fields'; list: Field[] }
  | { kind: 'segment'; name: string; list: Option[]; value: string }
  | { kind: 'code'; name: string; length: number; error?: boolean; disabled?: boolean; resendAt?: string }
  | { kind: 'checks'; list: { name: string; label: string; checked?: boolean; required?: boolean }[] }
  | { kind: 'files'; list: { id: string; name: string; detail: string }[] }
  | { kind: 'tracking'; code: string }
  | { kind: 'text'; text: string }
  | { kind: 'link'; action: string; label: string }
  | { kind: 'actions'; list: Action[] };

/** What the card collects. The page uses it only to decide the composer lock. */
export type CardRole = 'phone' | 'code' | 'national-id' | 'who' | 'patient-data' | 'general';

export interface Card {
  id: string;
  role: CardRole;
  title: string;
  stages?: { labels: string[]; current: number };
  blocks: Block[];
  /** Text in the locked composer */
  lockText?: string;
  /** Status text while the next card loads */
  busyText?: string;
}

export interface Chip { label: string; intent?: Intent }
export interface Banner { tone: 'info' | 'warn' | 'err'; text: string }

/** undefined = no change, null = remove */
export interface Reply {
  messages?: Message[];
  card?: Card | null;
  chips?: Chip[];
  status?: AgentStatus;
  banner?: Banner | null;
  identity?: Identity;
  closed?: boolean;
  /** Rate limit: the composer opens again at this time */
  limitedUntil?: string;
  /** Result of speech-to-text for the voice message just sent */
  voice?: { transcript: string; lowConfidence?: boolean };
}

export interface Starter { intent: Intent; label: string; sub: string; icon: 'cost' | 'pin' | 'clock' | 'login' | 'file' | 'list' }

export interface Session {
  identity: Identity;
  patientName?: string;
  /** First free slot, if the API gives one. Empty: the line is hidden. */
  nextSlotAt?: string;
  starters: Starter[];
  sampleQuestions: string[];
  features: { voice: boolean; dictation: boolean; liveVoice: boolean; upload: { accept: string; maxBytes: number } | null };
  /** The running conversation, or a return from the payment gateway */
  current?: Reply;
  /** Demo data: the page shows a "sample data" tag */
  sample?: boolean;
}

export type OnDelta = (text: string) => void;
export type CardValues = Record<string, string | boolean>;

export interface RoshaApi {
  open(): Promise<Session>;
  newConversation(): Promise<Session>;
  history(): Promise<Option[]>;
  start(intent: Intent, onDelta: OnDelta): Promise<Reply>;
  /** `clientId` makes a retry safe: the same id never creates a second message */
  send(text: string, clientId: string, onDelta: OnDelta): Promise<Reply>;
  sendVoice(audio: Blob, seconds: number, clientId: string): Promise<Reply>;
  transcribe(audio: Blob): Promise<string>;
  upload(file: File, onProgress: (ratio: number) => void): Promise<Reply>;
  /** Server validates and returns the next card, or the same card with errors */
  submit(cardId: string, action: string, values: CardValues): Promise<Reply>;
  escalate(): Promise<Reply>;
  /** Server push: secretary messages, thread status, payment result. Returns the unsubscribe function. */
  subscribe(onReply: (reply: Reply) => void): () => void;
}
