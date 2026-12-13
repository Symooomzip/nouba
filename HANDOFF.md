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

## Changes after the first handoff

Five problems found in an outside review were fixed, each with a test that failed before the fix.

1. Wrong room codes blocked joining for the whole shop. Limits now apply to the address that makes mistakes, codes have six digits and the room QR uses an unguessable secret.
2. One device could take unlimited tickets. Tickets are limited per address and staff can remove a waiting number, with undo.
3. Six wrong PINs locked out staff everywhere. They now pause only one address.
4. The private room link was too long to type on a TV. Open /tv and connect it with a six-digit code.
5. Closing the day counted the customer being served as left. They now count as served.

Vitest passes 38 tests in six files. The browser test also covers the TV, removal with undo and an expired scan. Not verified: a real TV, real shared Wi-Fi, and these limits on deployed Cloudflare.

A later review fixed three more: the return limit, a working TV lost on failed pairing, and old room links still shown.

## Darija, alerts and guide

Darija was added everywhere, with a home screen icon, push alerts (src/push.ts, src/alerts.ts, public/sw.js) and a first-visit guide for staff (src/tour.ts). Vitest passes 43 tests and Playwright 2. Deployed on 2026-12-13 at https://nouba.m-fakir.workers.dev. A short day, PIN login and a real push alert in desktop Chrome passed there. Not verified: alerts on real phones.

The earlier sections describe the first version. The project now lives in D:\nouba, where node_modules is a junction to D:\Nouba-local-9cea7766\node_modules.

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

The local loopback QR is only usable on the host machine. Use the live address for a trial with phones. Test the poster, screen, connectivity and alert volume at the shop before relying on them. Locked phones can miss or delay alerts. There is no SMS. Sound needs a tap. Device vibration, wake locks, physical printing, actual five-metre readability, Cloudflare quotas and a week of real usage were not verified.

Close each day explicitly. Closing destroys access to all tickets and is irreversible. All configured desks count as staffed. Undo is invalid after intervening queue changes. Statistics include cancelled and missing tickets in departures. Early forecasts may be poor. Local storage identifies a browser, so resetting it bypasses the one-ticket guard. Keep ticket and room links private.

The initial npm installation filled C:. Dependencies and the npm cache for the original checkout were placed under D:\Nouba-local-9cea7766. The project uses a local node_modules junction there. Neither a junction nor an absolute dependency path is part of the source archive.
