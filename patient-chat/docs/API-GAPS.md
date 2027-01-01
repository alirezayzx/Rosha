# API gaps

The page is complete on the UI side. No Nobexa endpoint is connected, because this repository has no API contract.
`src/api/types.ts` is what the page needs. `src/api/nobexa.ts` is the place to connect it. The API names below are the
proposals of the product spec, not confirmed endpoints.

**All 61 states open in the demo build. In production all of them are blocked until the APIs below exist.**

| States | Needs | Method |
|---|---|---|
| start, start-phone, start-name, returning, newconv, loading, closed | session + clinic settings (identity, starters, first free slot, features), new thread | `open`, `newConversation` |
| history | list of earlier threads | `history` |
| typing, mid, long, links, quick, unclear, noanswer, down, limit | message endpoint with a streamed answer, source, links, rate-limit time | `send`, `start` |
| fail, offline, scrollup | page logic; `send` must be idempotent on `clientId` | `send` |
| rec, voice, voicelow | voice message, speech-to-text with confidence | `sendVoice` |
| dict | speech-to-text | `transcribe` |
| upload, uploadbad | `upload_to_record`, allowed types and size | `upload` |
| phone, otp, otpwrong, otpexp, otpmax | `send_otp`, `verify_otp`, resend time, attempt cap | `submit` |
| nid, nidbad | `verify_national_code` | `submit` |
| who, info | `get_account_patients`, `update_patient_info` | `submit` |
| service, topic, visit, triage, docs, doctor | `get_booking_flow`, `submit_booking_step`, `get_triage_form` | `start`, `submit` |
| slot, slotmore, slottaken | `get_slots` | `submit` |
| confirm, holdexp | `create_booking` with `expiresAt` of the hold | `submit` |
| paylink, payfail, unpaid, done | `send_payment_link`, `check_payment`; the gateway must return to this thread (`Session.current`) | `submit`, `open`, `subscribe` |
| waitlist | `join_waitlist` | `submit` |
| appts | `get_appointments` | `start` |
| resched, reschedc | `reschedule_appointment` | `submit` |
| cancel, canceled | fresh OTP, `preview_cancel_refund`, cancel reasons, `cancel_appointment` | `submit` |
| handover, joined, afterhours, back | `escalate`, push channel for thread status and secretary messages | `escalate`, `subscribe` |
| emergency | fixed clinic-approved text and phone, checked on the server before any other logic | `send`, `sendVoice` |

Also missing: live voice conversation. Its button is visible and disabled until `features.liveVoice` is true.

## Rules for the backend

1. The server sends the next `Card`. The page shows its blocks in the order received. It does not know the booking order,
   fields or validations.
2. `Card.role` decides the composer lock: `phone`, `code`, `national-id`, `who` and `patient-data` lock it.
3. Times are ISO 8601. Amounts are toman. Submitted digits are Latin.
4. `submit` returns success only after Nobexa confirms. Every write must be idempotent.
5. The booking order, fields and texts in `src/api/demo/` are samples. Do not use them as the specification.
