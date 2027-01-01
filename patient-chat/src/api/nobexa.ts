import type { RoshaApi } from './types';

export class MissingApiError extends Error {
  constructor(readonly api: string) {
    super(`Nobexa API is not connected: ${api}`);
    this.name = 'MissingApiError';
  }
}

const missing = (api: string) => async (): Promise<never> => { throw new MissingApiError(api); };

/**
 * Production adapter. No endpoint is connected: the repository has no Nobexa API contract.
 * The names are the proposals in the Rosha product spec, not confirmed endpoints.
 * Until a method is connected it fails, and the page shows "service not available". It never shows sample data.
 */
export const nobexaApi: RoshaApi = {
  // TODO(api): session + clinic settings (identity, starters, features, running thread)
  open: missing('session / clinic settings'),
  // TODO(api): start a new thread
  newConversation: missing('new thread'),
  // TODO(api): list of the patient's earlier threads
  history: missing('thread history'),
  // TODO(api): conversation starter; 'book' needs get_booking_flow, 'appointments' needs get_appointments
  start: missing('get_booking_flow / get_appointments'),
  // TODO(api): send message + streamed answer
  send: missing('send message (stream)'),
  // TODO(api): voice message with transcript and confidence
  sendVoice: missing('voice message + speech-to-text'),
  // TODO(api): dictation
  transcribe: missing('speech-to-text'),
  // TODO(api): upload_to_record
  upload: missing('upload_to_record'),
  // TODO(api): send_otp, verify_otp, verify_national_code, get_account_patients, update_patient_info, submit_booking_step,
  // get_slots, create_booking, send_payment_link, check_payment, reschedule_appointment, preview_cancel_refund, cancel_appointment, join_waitlist
  submit: missing('submit_booking_step and the action APIs'),
  // TODO(api): escalate
  escalate: missing('escalate'),
  // TODO(api): push channel (SSE or WebSocket) for secretary messages, thread status and payment result
  subscribe: () => () => {},
};
