# Project memory

## Product intent & audience

- "Mini Cookies" Agency Admin Portal + Creator (Model) Portal — internal admin tool plus a creator-facing portal for a talent/creator agency; not public-facing.
- All 9 Admin sections complete: Dashboard, Statistics, Payouts, Schedule, Staff, Onboarding, Competitions, Library, Tasks.
- Model Portal: 9 routes; `/model/onboarding` now fully built (first completed Model page). Remaining placeholders awaiting build one by one: `/model/streaming`, `/off-platform`, `/subscriptions`, `/statistics`, `/credentials`, `/competitions`, `/library`, `/settings`.
- Model drawer has a "Viewing as" creator selector pill (Dashboard roster, defaults to Guest empty state) and a `Meetings` entry opening the persistent slide-over from any Model page.
- Strictly no fabricated data — all states start zero/empty; derived figures come from real data, never hardcoded.

## Brand personality & voice

- Minimalist, modern dark-mode SaaS aesthetic; crisp and understated rather than decorative.
- Wordmark "Mini Cookies." with the trailing period accented in pink.

## Visual design & UX direction

- Palette: pure black (#000000) canvas; elevated cards #0A0A0A / #111111 with thin subtle borders; deep pink (#FF1493) accent for active states, primary actions, highlights, pills, progress bars; white primary text; muted gray (#888888) secondary labels.
- **Model Portal UX standard (established on `/model/onboarding`, apply to all future Model pages):** mobile-first, single-column centered layout (`max-w-xl mx-auto`, generous padding/spacing); body text 16–18px, headings 24–28px bold; all buttons/inputs/cards ≥48–56px tall (thumb-friendly); no dense tables, tiny text, or multi-column clutter. Feels like a modern mobile app on phones, scales cleanly on desktop.
- Model Onboarding structure: welcome/progress card (pink progress bar, "n of 7 steps done") → Step 1: 3 big tappable path cards (Brand New Accounts / Already Have Accounts / Hybrid; pink border + checkmark when active, choice persists) → Step 2: 7 expandable checklist cards each opening a single-focus bottom-sheet form (stage name/@handle; country picker with geo-blocking toggle; ID/selfie upload OR existing handles form depending on Step 1 path; photo upload; video upload ≤25 MB/file; "I've Reviewed My Scripts" confirm; shift date/time picker with jump to `/model/streaming`) → bottom "Talk to My Manager" help card opening the Meetings slide-over. Checklist items show green "Done" / "Pending" badges.
- Top header: left — Menu toggle beside brand wordmark; right — `Admin`/`Model` role switcher pill (active = pink) + Logout; switcher navigates between `/dashboard` and `/model/onboarding`.
- Left slide-out drawer: same shell in both modes; model mode swaps contents for creator selector + model page list; X close, backdrop click-to-close, smooth slide animation, pink active highlight, page icons.
- Established Admin page pattern (Admin pages only): header with pink primary action + secondary config action → filter bar card → KPI box row → main breakdown/ledger cards → detail drawer/modal editor.
- Modal pattern reused across configurators/importers/booking: clean dark modal, immediate label updates on save, drag-and-drop multi-CSV + manual entry side by side; per-row delete + CSV export in ledger.
- Platform rosters: Streaming = Stripchat, Chaturbate, MyFreeCams + 2 optional; Off-Platform = WhatsApp, Telegram, Snapchat + 2 optional; Subscription = OnlyFans, Fansly + 2 optional; optional names sync from Statistics config.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind classes, lucide-react icons, `@/` path alias (per `.bolt/prompt` global instructions).
- React Router; Admin pages each in `src/pages/`; Model pages in their own files. `/` → `/dashboard`; mode gating: Model mode redirects non-model routes to model onboarding and vice versa.
- Dashboard (`Dashboard.tsx`) is locked — do not alter; its creator roster (Sara, Amy) drives model pills/filters/assignments/leaderboards, Tasks assignee picker, Meetings participants, and the Model drawer creator selector.
- Never modify completed Admin pages when building new ones — Model Portal built entirely via new files + drawer/router updates.
- Role switcher and creator preview pill are interface-level only (no auth); role gating is route-based navigation, not access control.
- Model Onboarding data persists to Supabase per selected creator (each creator in "Viewing as" has independent onboarding progress); if no creator selected, page shows a friendly prompt to choose one first.
- Tasks, meetings, and other data persist in Supabase (dedicated tables via migrations): statistics entries, platform names, CSV audit files, payouts, shifts, staff, onboarding, competitions, library resources; all computed figures come from DB records, never hardcoded.
- Competitions progress table: added missing `created_at` timestamp column via migration.
- Optional platform names are admin-editable and persist; saved labels propagate to filters, breakdowns, forms, staff platform pickers.
- Agency split percentage is editable; splits calculated at entry/CSV ingest; Payouts derives Net Payout from Statistics; competitions apply a uniform split badge.
- Payout statuses default to "Funds Processing"; payment cards show "No payment details saved yet" until configured.
- Admin Onboarding "Approve & Activate on Roster" adds the applicant to the Dashboard roster as Active at 100% via callback.

## Open questions & assumptions

- Logout is a placeholder; no authentication flow — role switcher and creator preview pill are UI-only.
- Remaining 8 Model pages are empty placeholders; Model statistics/payout visibility scope (what a model may see vs admin data) is undefined.
- Creator selector only lists Dashboard roster names; no per-model data segregation beyond the onboarding-per-creator pattern.
- Payment proof verification is manual; no automated payout processing.
- Shift status lifecycle beyond Scheduled/Completed/Missed is undefined; coverage-gap heuristics may need refinement.
- Competition reward fulfillment is manual; no vendor integration.
- Onboarding verification file uploads are checklist toggles only; actual file storage/verification workflow undefined.
- Library file size limit (10 MB) and preview/download behavior for non-PDF files may need user confirmation.
- Model onboarding uploads (photos/videos/ID) currently capped ~25 MB/file; real file storage/backend handling TBD.
- Watch: transient browser error re: missing Supabase address seen once at startup (config verified present).