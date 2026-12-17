# Project 182

A private-by-design, browser-local personal operating system for a 182-day arc: plan time, track evidence, make space for recovery, and keep long-term goals visible.

## Run locally

No build step or dependencies are required:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080 from the directory containing these files.

Use a secure HTTPS origin for device notifications and service-worker functionality. Browser behavior may restrict background reminders. Thea is a local rule-based planning companion, not a connected language model.

## What's included

- Editable calendar/time blocks, agenda, repeats, suggested days, and next-action reminders
- Focus timer, campaign milestones, daily check-ins, and evidence archive
- Signal inbox and configurable randomized reminders
- Local planning assistant, identity compass, guided reset room, and date-locked letters
- Vision board, repayment tracking and housing tracking
- Local browser storage with JSON backup import/export

This source export excludes real user data, backups, private messages, browser storage, deployment identity and credentials. Public-copy names and financial defaults are genericized. The private deployed version is unaffected.

## Structure

- `index.html` — core interface and original focus/archive logic
- `expansion.js` and `expansion.css` — scheduling, signals, assistant and interactive systems
- `assets/` — vision board images
- `manifest.webmanifest`, `sw.js`, icons — installable web app and notifications
