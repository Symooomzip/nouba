# Nouba · نوبة

A live paper-ticket queue for a barber, clinic or office. Customers scan a QR, take a number and follow it in their browser. No customer account, phone number or name. In English, French, Arabic and Darija.

**Live: https://nouba.m-fakir.workers.dev**

![Local English home screen](screenshots/home-en.png)

## Run on Windows

Use Node.js 24 LTS with npm and Git. In PowerShell, from the repository root, run

```powershell
npm.cmd ci
npm.cmd start
```

Open the address printed by Wrangler in a current browser. It defaults to http://127.0.0.1:8787 and can choose another port if that one is taken. Use the same host throughout. Press Ctrl+C to stop. Start builds the site first. Restart after editing the site. Local shop data lives in .wrangler/state. Clearing that directory loses local shops.

1. Create a queue. Store the PIN and the one-time recovery code privately. Print the A4 poster. Save the desk URL for staff on other devices.
2. Open the day at the desk. Select a different desk number per staffed position. Choose **Create private room link**, copy it privately to the display, then tap **Enable sound**. Creating a replacement revokes the old link. For a TV, open `/tv` on it, choose **Connect a TV** at the desk and type the six digits the TV shows. The TV remembers the shop, so `/tv` is enough the next morning.
3. Open the room QR link in another browser profile for a customer. Scanning the room QR needs no typing. The poster needs the six digits from the screen. The local addresses work on this computer only. For a local trial, use separate browser contexts here. A physical phone cannot reach a laptop’s loopback address.
4. Next calls the first person. Press again when service is complete. Not here calls the next ticket and gives the missing customer one chance to return within 30 minutes. Tap a waiting number to remove it. Close the day to end outstanding tickets and erase their credentials. The next day starts at A1.
5. Queue statistics uses the same staff access. Sign out all desks to revoke staff sessions. To replace a lost PIN, use the recovery code in the sign-in field. Save the new pair of codes.

![Desk during the automated local day](screenshots/desk-en-desktop.png)
![Paired room in French](screenshots/room-fr-desktop.png)
![Arabic ticket on a 320 px screen](screenshots/ticket-ar-mobile.png)

## Alerts on a locked phone

A customer taps **Notify me when it's my turn** and allows alerts. The phone then gets one alert when two or fewer people are ahead, one when called, and one if staff remove the number or close the day. Alerts use Web Push with VAPID signatures and an empty body: the phone wakes up and asks the shop for its own ticket, so Google, Apple or Mozilla never see the shop or the number. Android works in the browser. On iPhone, Nouba must first be added to the home screen, and the page shows the three steps. Phones need internet and can delay an alert.

The desk explains every button on the first visit. **How it works** opens the guide again.

## Inside

```text
customer    desk    room    owner
    |        |       |        |
    +--- HTTPS and WebSocket -+
                |
         Cloudflare Worker ---- Vite assets
                |
       one Durable Object per shop
                |
        SQLite queue + receipts
           anonymous timings
```

A POST carries a random command ID. One synchronous SQLite transaction checks permissions, applies the queue rules and records success. Next and Not here must match the current ticket and day. Connected pages receive filtered snapshots over hibernating sockets. A reconnect sends the full view again. No polling. Durable alarms rotate codes for connected displays and clean up expired records. The browser reconnects with increasing delays and disables controls when disconnected.

A separate counter per hashed network address limits creation to eight shops per hour. All other limits use five-minute windows and count per address, with an IPv6 /64 as one address. Six wrong PINs pause one address. Sixty wrong PINs from all addresses pause PIN login for the shop, and the recovery code still works. Twenty wrong room codes pause typing for one address. The room QR holds a 128-bit rotating secret, so scanning keeps working even on the same Wi-Fi as an attacker. One address can take ten tickets per window and hold twenty unfinished ones. Ticket addresses are stored only as keyed hashes and erased when the day closes. Codes use server five-minute windows and allow the preceding window. Session cookies last seven days. PIN and recovery checks use a random salt and six sequential 100,000-round PBKDF2-SHA256 derivations. The PIN has limited entropy. Keep SQLite and the running computer private. Ticket and room links are bearer secrets.

## Waiting time

The estimator samples up to 60 recent completed service durations. It excludes pauses, missed calls, services below 30 seconds and those above four hours. Early predictions blend in the shop’s usual duration. Each of 160 paths starts with the remaining service at each occupied desk. The display rounds the 20th and 80th percentiles outwards. The first available interval is compared with active waiting time until the successful call. Owner results use Casablanca arrival hours.

**Simulated only** · In 2,100 synthetic days, the midpoint missed by 11.08 minutes on average. The simple baseline missed by 14.49 minutes. The interval covered 53.95% of actual waits. See [the simulation report](SIMULATION.md) for assumptions.

## Test

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd run simulate
npx.cmd playwright install chromium
npm.cmd run e2e
```

Vitest builds the site and starts a separate local Wrangler runtime on port 8976. It restarts it against temporary SQLite storage. Playwright starts another local Worker on port 8998. Keep both ports available. Tests use synthetic shops. To refresh the README screenshots set `$env:CAPTURE='1'` before running the browser test.

## Dependencies

All dependencies are installed for local development or bundling. Vite bundles the website, Wrangler runs the Worker, TypeScript checks strict types, and the Cloudflare and Node type packages describe their runtimes. Vitest checks logic and API behavior. Playwright drives Chromium. The qrcode library and its type package draw the QR codes. Fontsource bundles Archivo and Noto Sans Arabic locally. Prettier formats the source. No UI framework, analytics or external font requests.

## Limits before a real trial

- Alerts were tested on the live site in desktop Chrome, with the ticket page closed, not yet on a real phone. Battery savers can delay them. Without alerts, keep the ticket page open, unlocked and online, and tap to enable audio. One command sends at most 40 alerts. No SMS.
- Bookmark the private ticket link. Private browsing, clearing storage, copying a link or using a second device can bypass the browser restriction, up to the address limits. Many real customers on one Wi-Fi can reach those limits in a rush. Staff then add them at the desk. Room codes deter remote joins but cannot prove presence. Revocation cannot take back a code someone already saw.
- The estimate changes on snapshots, not every minute. Staff should set the number of desks to the actual staffed count. Pauses affect every desk. A day allows 500 numbers. Close it explicitly. Undo cannot reopen a closed day. A customer still at a desk when the day closes counts as served, without a service time.
- Offline detection depends on browser network and socket events. A silent network failure can take time to detect. If a command response is lost, check the refreshed state before acting again. A lost creation response may require creating a different shop.
- No real shop data, production load test, formal accessibility audit, physical device or printer verification is included.

## Deploy to Cloudflare

The live site runs on the Workers Free plan. No deployment is required for local use. To deploy your own copy, choose a unique Worker name in wrangler.jsonc, retain the SQLite migration and binding, and use an authorized Cloudflare account. From a clean checkout run the tests above, then `npx.cmd wrangler login`, `npm.cmd run build` and `npx.cmd wrangler deploy`. Use the resulting HTTPS address to create the shop and print a new poster. Local SQLite data does not transfer. Never expose the development server publicly.

Check [SQLite storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/), [WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), [asset routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/), [limits](https://developers.cloudflare.com/durable-objects/platform/limits/) and [free quotas](https://developers.cloudflare.com/durable-objects/platform/pricing/) before use. SQLite and hibernation are available on Free. Account quotas still apply, including 100,000 Durable Object requests and 100,000 written rows per day. This design targets small shops. Actual Cloudflare usage has not been measured.

