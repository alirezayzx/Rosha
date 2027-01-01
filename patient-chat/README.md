# Rosha patient chat

React + TypeScript page for the patient chat. Persian, RTL, light and dark, mobile first, desktop layout from 1024 px.

| Command | Result |
|---|---|
| `npm install` | install |
| `npm run dev` | demo with sample data and the list of 61 states (`#otp` opens one state) |
| `npm test` | tests |
| `npm run build:demo` | demo build in `dist-demo/` |
| `npm run build` | production build in `dist/`; shows "not available" until the API is connected |

The demo OTP is `123456`. Add `?lite` before the `#` for the lite mode (no blur, no background motion).

- Clinic name and logo: `src/config/clinic.ts` (`VITE_CLINIC_NAME`, `VITE_CLINIC_LOGO`).
- Tokens, local to this page: `src/styles/tokens.css`.
- Backend contract: `src/api/types.ts`. Connect it in `src/api/nobexa.ts`. Missing APIs: `docs/API-GAPS.md`.
- Sample data exists only in `src/api/demo/`. The production build does not contain it.
