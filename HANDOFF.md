# Nouba handoff

## Run

In the repository root on Windows with Node.js 24 LTS and npm, run

```powershell
npm.cmd ci
npm.cmd start
```

Open the local URL printed by Wrangler. It used http://127.0.0.1:8788 in the clean-clone check because the default 8787 was occupied. Create a shop and save the PIN, recovery code and desk URL. Use **Open the day**, then create a private room link. Use separate browser profiles for customers. Print the poster only from the address customers will actually reach. Press Ctrl+C to stop. On this machine the original checkout already has dependencies, so `npm.cmd start` is sufficient.

## What is here

One Worker serves the built site and API. Each shop has its own SQLite Durable Object. The queue, desk permissions, command deduplication, rotating room codes and anonymous history live there. The customer, room, desk and owner screens use role-specific snapshots. The UI includes English, French, Arabic RTL and A4 print styles. See README.md for operation, architecture and deployment instructions, DECISIONS.md for assumptions, and SIMULATION.md for the benchmark.

## Verification

- Windows, Node 24.15.0, npm 11.12.1. Strict TypeScript and Vite build passed.
- Cloned the step-six commit locally from a Git bundle. In that copy npm.cmd ci installed 161 packages, start returned HTTP 200 with the Nouba page, and check, test, build and the Chromium run passed. Chromium was already installed. The Playwright test also checked print-mode visibility and replacement of recovery credentials.
- Vitest passed 32 tests in five files. Coverage includes all 25 state pairs, 7,500 seeded random actions, restart against the same SQLite directory, simultaneous desk calls, duplicate and stale requests, reversible actions, closed days, PIN throttling, rejected tokens, room-code windows, foreign WebSocket origin, wait forecasts and owner figures.
- Playwright ran a full synthetic day with isolated Chromium sessions. A desk, a paired screen and three customers were open together. The test disconnected and reconnected the desk and a waiting customer, reloaded a ticket, called all three, rejoined a missed turn, added a walk-in, closed, checked totals and revoked access. Arabic screens passed the 320 px horizontal overflow checks. The TV passed the 1920 × 1080 height check.
- Inspected real screenshots of the desk, room, ticket and owner pages on phone and desktop in each language. The screenshots are from a local test shop.
- Simulated 2,100 days with 69,527 served customers. Mean absolute error was 11.08 minutes versus 14.49 for the baseline. Coverage was 53.95%. These are synthetic results only.

## Repeat checks

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run simulate
npx.cmd playwright install chromium
npm.cmd run e2e
```

## Trial limits

No deployment, push or online account creation. The loopback QR is only usable on the host machine. A real multi-phone trial needs a reachable HTTPS origin. Test the poster, screen, connectivity and alert volume at the shop before relying on them. Locked or background phones can miss alerts. There is no SMS or push. Sound needs a tap. Device vibration, wake locks, physical printing, actual five-metre readability, Cloudflare quotas and a week of real usage were not verified.

Close each day explicitly. Closing destroys access to all tickets and is irreversible. All configured desks count as staffed. Undo is invalid after intervening queue changes. Statistics include cancelled and missing tickets in departures. Early forecasts may be poor. Local storage identifies a browser, so resetting it bypasses the one-ticket guard. Keep ticket and room links private.

The initial npm installation filled C:. Dependencies and the npm cache for the original checkout were placed under D:\Nouba-local-9cea7766. The project uses a local node_modules junction there. Neither a junction nor an absolute dependency path is part of the source archive.
