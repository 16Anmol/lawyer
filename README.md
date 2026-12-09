# LexNLand — Lawyer Panel (Phase 2)

React + Vite web portal where verified advocates receive, accept, and work
property-legal cases from the LexNLand app. Built to the v1.0 Legal Service
Module spec.

## Run it now (no backend needed)

The panel ships with a full in-memory mock, so you can see everything working
before the API is deployed:

```bash
npm install
VITE_MOCK=true npm run dev      # http://localhost:5174
```

Sign in with **any** email + password. Two requests are waiting with live
countdowns — one has ~11 minutes left, one is under 2 minutes so you can watch
the maroon → brass → red shift and the window close on its own.

## Run against the real backend

```bash
npm run dev                     # proxies /api → http://localhost:5000
# or point at Render:
VITE_API_BASE_URL=https://<your-backend>.onrender.com/api npm run build
```

## What's here (mapped to the spec)

| Spec section | Where |
|---|---|
| §4 Lawyer registration | `pages/Register.jsx` — 4-step form, every field + 3 uploads |
| §4 Statuses (pending/verified/rejected/suspended) | `pages/Pending.jsx` + route guards in `App.jsx` |
| §5 Dashboard (6 sections) | `components/Layout.jsx` rail |
| §5 Case info + actions | `pages/CaseDetail.jsx` |
| §6 First-to-accept + 15-min window | `pages/Requests.jsx` + `AcceptWindow` in `components/ui.jsx` |
| §6 "Available for new work" | availability toggle in the rail + capacity cap |
| §7 Customer statuses | `StatusPill` |
| §8 In-app chat, contacts hidden | `pages/Chat.jsx` — shows a warning when masking fires |
| §9 Escrow split, commission | `pages/Earnings.jsx` + payment panel |
| §11 Notifications | `Lawyers.notifications` (wired, rail badges) |

## Design

Palette and type are inherited from the Flutter app's theme (maroon `#AA3D67`,
paper `#FAF6F8`), so the panel reads as the same product — not a second brand.
The one deliberate signature is the **accept window**: a depleting rule that
shifts colour as the 15 minutes run down. That's the mechanic no other
marketplace panel has, so it gets the visual weight; everything else stays
quiet. Cases are a **cause list** (rows + docket numbers), not a card grid,
because that's how advocates actually scan work.

The countdown syncs to the server clock (`serverTime` from the API), so a
lawyer with a skewed system clock still sees the deadline the server enforces.

## Notes

- No `localStorage` beyond the auth token; all state is React state.
- Responsive to mobile, keyboard focus visible, reduced-motion respected.
- The client guard is cosmetic — the server's `requireVerified` is the real
  gate, so a tampered client still can't touch case routes.
