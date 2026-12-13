import { test, expect, type Page } from "@playwright/test";
const action = (p: Page, a: string) => p.locator('[data-action="' + a + '"]');
async function snap(p: Page, name: string, width: number) {
  await p.setViewportSize({ width, height: width === 1920 ? 1080 : 800 });
  await p.mouse.move(0, 0);
  await p.evaluate(() => document.fonts.ready);
  if (width === 1920)
    expect(
      await p.evaluate(() => document.documentElement.scrollHeight),
      name,
    ).toBeLessThanOrEqual(1080);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
    name,
  ).toBeLessThanOrEqual(width);
  await p.screenshot({
    path:
      (process.env.CAPTURE ? "screenshots/" : "test-results/") + name + ".png",
    fullPage: true,
  });
}
test("full day with three browsers, paired screen, outages and RTL", async ({
  browser,
  page: d,
}) => {
  const errors: string[] = [];
  const other = async () => {
    const p = await browser.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    return p;
  };
  d.on("pageerror", (e) => errors.push(e.message));
  let typed = "";
  d.on("dialog", (x) => x.accept(x.type() === "prompt" ? typed : undefined));
  await d.goto("/");
  await snap(d, "home-en", 1280);
  await d.locator(".hero a.primary").click();
  await d.locator("[name=name]").fill("Nouba Test");
  await d.locator("form button").click();
  await expect(d.locator(".pin")).toBeVisible({ timeout: 50000 });
  const pin = await d.locator(".pin").innerText();
  const recovery = await d.locator("code").innerText();
  await d.emulateMedia({ media: "print" });
  await expect(d.locator(".pin")).toBeHidden();
  await expect(d.locator(".poster canvas")).toBeVisible();
  await d.emulateMedia({ media: "screen" });
  const joinPath = (await d.locator("canvas").getAttribute("data-qr"))!;
  expect(joinPath).not.toContain("#");
  await d.locator("main a.primary").click();
  // The first visit explains every button, in order, then never again.
  const guide = d.locator("#guide");
  await expect(guide).toBeVisible();
  await snap(d, "tour-en-desktop", 1280);
  for (let i = 1; i <= 11; i++) {
    await expect(guide.locator("[dir=ltr]").first()).toHaveText(i + " / 11");
    await guide.locator('[data-go="1"]').click();
  }
  await expect(guide).toBeHidden();
  await d.reload();
  await expect(action(d, "open")).toBeVisible();
  await expect(guide).toBeHidden();
  await action(d, "how").click();
  await expect(guide).toBeVisible();
  await guide.locator('[data-go="end"]').click();
  await expect(guide).toBeHidden();
  await action(d, "open").click();
  await expect(action(d, "next")).toBeVisible();
  await action(d, "pair").click();
  const room = await other();
  await room.goto(
    (await d.locator(".private").getAttribute("href", { timeout: 30000 }))!,
  );
  await action(room, "sound").click();
  const path = (await room.locator("canvas").getAttribute("data-qr"))!;
  // The room QR carries a secret that cannot be guessed, not the typed code.
  expect(path).toMatch(/#[a-f0-9]{32}$/);
  const customers: Page[] = [];
  for (let i = 1; i <= 3; i++) {
    const p = await other();
    customers.push(p);
    await p.goto(i === 1 ? joinPath : path);
    if (i === 1)
      await p.locator("[name=code]").fill(await d.locator("#code").innerText());
    await p.locator("form button").click();
    await expect(p.locator(".number")).toHaveText("A" + i);
  }
  const [a, b, c] = customers;
  await c.reload();
  await expect(c.locator(".stats strong").first()).toHaveText("2");
  await d.context().setOffline(true);
  await expect(action(d, "next")).toBeDisabled();
  await expect(d.locator("#signal")).toContainText("Offline");
  await d.context().setOffline(false);
  await expect(action(d, "next")).toBeEnabled();
  await c.context().setOffline(true);
  await action(d, "next").click();
  await expect(room.locator(".calls b")).toHaveText("A1");
  await expect(a.locator(".called")).toBeVisible();
  await c.context().setOffline(false);
  await expect(c.locator(".stats strong").first()).toHaveText("1");
  const privateUrl = d.url();
  await d.reload();
  await expect(action(d, "next")).toBeEnabled();
  const owner = await d.context().newPage();
  await owner.goto(privateUrl.replace("/desk/", "/owner/"));
  await expect(owner.locator(".report")).toBeVisible();
  for (const [p, name, ready] of [
    [d, "desk", "#code"],
    [room, "room", ".calls"],
    [c, "ticket", ".number"],
    [owner, "owner", ".report"],
  ] as const) {
    for (const lang of ["en", "fr", "ar", "ar-MA"]) {
      if (lang !== "en") {
        await p.locator('[data-lang="' + lang + '"]').click();
        await expect(p.locator("html")).toHaveAttribute("lang", lang);
      }
      await expect(p.locator(ready)).toBeVisible();
      await snap(
        p,
        name + "-" + lang + "-desktop",
        name === "room" ? 1920 : 1280,
      );
      await snap(
        p,
        name + "-" + lang + "-mobile",
        lang.startsWith("ar") ? 320 : 390,
      );
    }
  }
  const extra = await other();
  await extra.goto("/");
  await extra.locator("[data-lang=ar]").click();
  await expect(extra.locator("html")).toHaveAttribute("dir", "rtl");
  await snap(extra, "home-ar", 320);
  await extra.goto("/create");
  await snap(extra, "create-ar", 320);
  await extra.goto(joinPath);
  await expect(extra.locator("form")).toBeVisible();
  await snap(extra, "join-ar", 320);
  // An old scan falls back to typing the code.
  await extra.goto(joinPath + "#" + "a".repeat(32));
  await extra.reload();
  await expect(extra.locator("[name=code]")).toHaveCount(0);
  await extra.locator("form button").click();
  await expect(extra.locator("[name=code]")).toBeVisible();
  await extra.goto(privateUrl);
  await extra.locator("[name=credential]").fill(pin);
  await extra.locator("form button").click();
  await extra.locator('#guide [data-go="end"]').click();
  await expect(action(extra, "next")).toBeVisible();
  await action(d, "next").click();
  await expect(b.locator(".called")).toBeVisible();
  await action(d, "absent").click();
  await expect(c.locator(".called")).toBeVisible();
  await action(b, "rejoin").click();
  await expect(b.locator(".stats")).toBeVisible();
  await action(d, "next").click();
  await expect(b.locator(".called")).toBeVisible();
  await action(d, "next").click();
  await expect(action(d, "next")).toBeDisabled();
  await action(d, "add").click();
  await expect(d.locator("dialog strong")).toHaveText("A4");
  await action(d, "dismiss").click();
  await action(d, "add").click();
  await expect(d.locator("dialog strong")).toHaveText("A5");
  await action(d, "dismiss").click();
  await d.locator('[data-action="remove"][data-n="5"]').click();
  await expect(action(d, "remove")).toHaveCount(1);
  await action(d, "undo").click();
  await expect(action(d, "remove")).toHaveCount(2);
  await action(d, "close").click();
  await expect(action(d, "open")).toBeVisible();
  await expect(owner.locator("dd").first()).toHaveText("3");
  await expect(c.locator(".number")).toHaveText("—");
  await action(d, "unpair").click();
  await expect(room.locator(".calls")).toHaveCount(0);
  const tv = await other();
  await tv.goto("/tv");
  await expect(tv.locator(".tv .pin")).toHaveText(/^\d{6}$/);
  await snap(tv, "tv-en-desktop", 1920);
  await tv.evaluate(() => (localStorage.lang = "ar"));
  await tv.reload();
  await expect(tv.locator(".tv .pin")).toHaveText(/^\d{6}$/);
  await snap(tv, "tv-ar-mobile", 320);
  await action(d, "pair").click();
  await expect(d.locator(".private")).toBeVisible();
  await action(extra, "pair").click();
  await expect(extra.locator(".private")).toBeVisible();
  typed = await tv.locator(".tv .pin").innerText();
  await action(d, "connect").click();
  await expect(tv.locator(".calls")).toBeVisible();
  await expect(d.locator(".private")).toHaveCount(0, { timeout: 3000 });
  await expect(extra.locator(".private")).toHaveCount(0, { timeout: 3000 });
  // Switched off at night: the short address finds the shop again.
  await tv.goto("/tv");
  await expect(tv.locator(".calls")).toBeVisible();
  await action(d, "logout").click();
  await expect(extra.locator("[name=credential]")).toBeVisible();
  await extra.locator("[name=credential]").fill(recovery);
  await extra.locator("form button").click();
  await expect(extra.locator(".pin")).toBeVisible();
  expect(await extra.locator("code").innerText()).not.toBe(recovery);
  expect(errors).toEqual([]);
});

test("a locked phone is told in Darija when its turn comes", async ({
  browser,
}) => {
  const errors: string[] = [];
  const open = async (locale: string) => {
    const ctx = await browser.newContext({
      locale,
      permissions: ["notifications"],
      reducedMotion: "reduce",
      viewport: { width: 390, height: 800 },
    });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    return p;
  };
  const d = await open("ar-MA");
  await d.goto("/create");
  await expect(d.locator("html")).toHaveAttribute("lang", "ar-MA");
  await expect(d.locator("html")).toHaveAttribute("dir", "rtl");
  await d.locator("[name=name]").fill("حلاق الحومة");
  await d.locator("form button").click();
  await expect(d.locator(".pin")).toBeVisible({ timeout: 50000 });
  const join = (await d.locator("canvas").getAttribute("data-qr"))!;
  await d.locator("main a.primary").click();
  for (let i = 1; i <= 11; i++) {
    await snap(d, "tour-ar-MA-" + i, 320);
    await d.locator('#guide [data-go="1"]').click();
  }
  await action(d, "open").click();
  const c = await open("ar");
  // Chromium under test has no push service, so only that part is pretended.
  await c.addInitScript(() => {
    PushManager.prototype.subscribe = async () =>
      ({ endpoint: "http://127.0.0.1:9/phone" }) as PushSubscription;
  });
  await c.goto(join);
  await c.locator("[name=code]").fill(await d.locator("#code").innerText());
  await c.locator("form button").click();
  await expect(c.locator(".number")).toHaveText("A1");
  await snap(c, "alerts-off-ar-MA", 320);
  await action(c, "notify").click();
  await expect(c.locator(".told")).toBeVisible();
  await snap(c, "alerts-on-ar-MA", 320);
  const shown = () =>
    c.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return (await reg.getNotifications()).map((n) => [n.title, n.body]);
    });
  expect(await shown()).toHaveLength(1);
  // Deliver a push exactly as the browser would.
  const cdp = await c.context().newCDPSession(c);
  let registrationId = "";
  cdp.on("ServiceWorker.workerRegistrationUpdated", (e) => {
    registrationId = e.registrations[0]?.registrationId ?? registrationId;
  });
  await cdp.send("ServiceWorker.enable");
  await expect.poll(() => registrationId).not.toBe("");
  await action(d, "next").click();
  await expect(c.locator(".called")).toBeVisible();
  await cdp.send("ServiceWorker.deliverPushMessage", {
    origin: new URL(c.url()).origin,
    registrationId,
    data: "",
  });
  await expect
    .poll(shown)
    .toEqual([["A1 · نوبتك وصلات!", "حلاق الحومة · البلاصة 1"]]);
  // Safari on iPhone has no alerts before Nouba is on the home screen.
  const phone = await browser.newContext({
    locale: "ar",
    viewport: { width: 390, height: 800 },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  });
  await phone.addInitScript(() => {
    Reflect.deleteProperty(window, "PushManager");
  });
  const i = await phone.newPage();
  i.on("pageerror", (e) => errors.push(e.message));
  await i.goto(join);
  await i.locator("[name=code]").fill(await d.locator("#code").innerText());
  await i.locator("form button").click();
  await expect(i.locator(".number")).toHaveText("A2");
  await expect(i.locator("link[rel=manifest]")).toHaveAttribute(
    "href",
    "/page.webmanifest",
  );
  await action(i, "notify").click();
  await expect(i.locator("#guide li")).toHaveCount(3);
  await snap(i, "iphone-ar-MA", 320);
  // The home screen icon opens the ticket.
  await c.goto("/?app");
  await expect(c.locator(".number")).toHaveText("A1");
  expect(errors).toEqual([]);
});
