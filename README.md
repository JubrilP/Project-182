# Project 182

A personal operating system for a 182-day arc. Plan time, track evidence, make space for recovery, and keep long-term goals visible.

## Open the browser-local app

No dependencies are required for the local interface:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. When no secure backend exists, sync reports local-only mode and retains changes in browser storage.

## Cloud sync

The private hosted edition includes authenticated, per-user D1 storage and optimistic revisions. It merges independent device changes and retries after connectivity returns. Conflicting edits to the same value prefer that device's changed value. Device notification intervals and permissions stay local.

```sh
node scripts/build.mjs
node scripts/test.mjs
node scripts/test-push.mjs
```

The Worker requires a trusted authentication gateway injecting a validated user ID, and a D1 binding named DB with the migration in `drizzle/` applied. The private Sites deployment owns that configuration. Do not deploy the Worker publicly with a spoofable identity header. No host identity, secrets, browser data or personal messages are stored here.

## Notifications

The active browser checks wall-clock deadlines, restores overdue signals on return, and keeps an inbox. Request native device alerts using the in-app test. Screen wake lock and an optional chime are available when supported. On iPhone, install the web app to the Home Screen. Browser suspension, closing, OS settings and lock-screen restrictions can prevent local delivery. Notification preferences stay on each device. Enable cloud alerts on a receiving device to receive encrypted Web Push from another active Project 182 session. The hosted backend needs a private runtime secret named PROJECT182_VAPID (a JSON object with public P-256 base64url key and private P-256 JWK). Never commit that key. Connect this device and test cloud delivery from the Signal Room.

## Features

- Interactive scheduler and focus timer
- Signal inbox, random prompts, reminders and notification diagnostics
- Thea local rule-based planning assistant
- Identity compass, reset room, time capsules, financial and reflection archive
- Private cross-device sync, local data fallback, and backup import/export

The public copy has generic personal names and financial defaults. The private site is unaffected.
