import { test, expect, afterAll, beforeAll, beforeEach } from "vitest";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { server } from "./server";
import { period } from "../src/security";
import { setTimeout as sleep } from "node:timers/promises";
// These integration assertions compare counts within one fixed period. Give
// each test its full timeout before the next server-side reset.
beforeEach(async ({ task }) => {
  const left = period - (Date.now() % period);
  if (left < task.timeout + 1000) await sleep(left + 100);
}, 125000);
const { boot, stop } = server(8977, mkdtempSync(join(tmpdir(), "nouba-")));
beforeAll(boot, 60000);
afterAll(stop);
const origin = "http://127.0.0.1:8977";
const hex = () => randomBytes(32).toString("hex");
type Reply = {
  error?: string;
  code: string;
  line: number[];
  slots: number[];
  day: number;
  pin: string;
  recovery: string;
  room?: string;
  scan?: string;
  key?: string;
  state?: string;
  report?: { served: number; left: number };
};
// Cloudflare sets this header itself in production, so a visitor cannot choose it there.
let made = 0;
async function shop() {
  const key = randomUUID().replaceAll("-", "");
  let cookie = "",
    day = 0;
  async function send(
    action: string,
    extra: Record<string, unknown> = {},
    ip = "10.0.0.1",
    staff = true,
  ) {
    const res = await fetch(origin + "/api/" + key, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "CF-Connecting-IP": ip,
        ...(staff ? { cookie } : {}),
      },
      body: JSON.stringify({ action, id: randomUUID(), day, ...extra }),
    });
    const set = res.headers.get("set-cookie");
    if (set && staff) cookie = set.split(";")[0];
    const body = (await res.json()) as Reply;
    if (staff && body.day !== undefined) day = body.day;
    return body;
  }
  const created = await send(
    "create",
    { name: "T", type: "barber", minutes: 10, count: 1 },
    "10.9.0." + ++made,
  );
  const { code } = await send("open");
  const take = (code: string, ip: string) =>
    send("join", { code, browser: hex(), token: hex() }, ip, false);
  async function owner() {
    const o = socket("/api/" + key, ["owner"], cookie);
    const view = await o.next();
    o.ws.close();
    return view;
  }
  return { key, send, take, code, created, owner };
}
function socket(path: string, protocols: string[], cookie = "") {
  const ws = new WebSocket(origin.replace("http", "ws") + path, {
    protocols,
    headers: { origin, cookie },
  } as unknown as string[]);
  const seen: Reply[] = [];
  let wake = () => {};
  ws.onmessage = (e) => {
    seen.push(JSON.parse(String(e.data)));
    wake();
  };
  return {
    ws,
    async next() {
      if (!seen.length) await new Promise<void>((ok) => (wake = ok));
      return seen.shift()!;
    },
  };
}
const wrong = (code: string) => (code === "123456" ? "123457" : "123456");

test("wrong room codes stop only the address that sends them", async () => {
  const s = await shop();
  expect(s.code).toMatch(/^\d{6}$/);
  let refused = 0;
  for (let i = 0; i < 320; i++)
    if ((await s.take(wrong(s.code), "10.0.1.1")).error === "limited")
      refused++;
  expect(refused).toBe(300);
  expect((await s.take(s.code, "10.0.1.2")).error).toBeUndefined();
  // Same Wi-Fi as the attacker: typing is paused, scanning the room screen still works.
  expect((await s.take(s.code, "10.0.1.1")).error).toBe("limited");
  const { room } = await s.send("pair");
  const tv = socket("/api/" + s.key, ["room", room!]);
  const { scan } = await tv.next();
  tv.ws.close();
  expect(scan).toMatch(/^[a-f0-9]{32}$/);
  expect((await s.take(scan!, "10.0.1.1")).error).toBeUndefined();
}, 90000);

test("addresses in one IPv6 network count together", async () => {
  const s = await shop();
  for (let i = 0; i < 20; i++)
    await s.take(wrong(s.code), "2001:db8:1:2::" + (i + 1));
  expect((await s.take(s.code, "2001:db8:1:2:ffff::9")).error).toBe("limited");
  expect((await s.take(s.code, "2001:db8:1:3::9")).error).toBeUndefined();
}, 60000);

test("one address cannot fill the queue and staff can remove a ticket", async () => {
  const s = await shop();
  let taken = 0;
  for (let i = 0; i < 40; i++)
    if (!(await s.take(s.code, "10.0.2.1")).error) taken++;
  expect(taken).toBe(10);
  expect((await s.take(s.code, "10.0.2.2")).error).toBeUndefined();
  const after = await s.send("remove", { n: 3 });
  expect(after.line).toEqual([1, 2, 4, 5, 6, 7, 8, 9, 10, 11]);
  expect((await s.send("undo")).line).toContain(3);
  expect((await s.send("remove", { n: 3 }, "10.0.2.1", false)).error).toBe(
    "denied",
  );
  expect((await s.send("remove", { n: "constructor" })).error).toBeDefined();
  expect((await s.send("remove", { n: 99 })).error).toBe("stale");
}, 60000);

test("wrong PINs lock out only their own address", async () => {
  const s = await shop();
  const login = (credential: string, ip: string) =>
    s.send("login", { credential }, ip, false);
  for (let i = 0; i < 6; i++)
    expect((await login("000000", "10.0.3.1")).error).toBe("wrong");
  expect((await login(s.created.pin, "10.0.3.1")).error).toBe("limited");
  expect((await login(s.created.pin, "10.0.3.2")).error).toBeUndefined();
  // Many addresses together: PINs pause for the shop, the recovery code does not.
  for (let i = 0; i < 54; i++) await login("000000", "10.0.4." + (i % 11));
  expect((await login(s.created.pin, "10.0.3.3")).error).toBe("limited");
  expect((await login(s.created.recovery, "10.0.3.3")).error).toBeUndefined();
}, 120000);

test("a TV is connected with a short code", async () => {
  const s = await shop();
  const tv = socket("/api/tv", ["tv"]);
  const { code } = await tv.next();
  expect(code).toMatch(/^\d{6}$/);
  expect((await s.send("connect", { code }, "10.0.5.1", false)).error).toBe(
    "denied",
  );
  expect((await s.send("connect", { code: wrong(code) })).error).toBe("tvcode");
  expect((await s.send("connect", { code })).error).toBeUndefined();
  const given = await tv.next();
  expect(given.key).toBe(s.key);
  const room = socket("/api/" + s.key, ["room", given.room!]);
  expect((await room.next()).code).toBe(s.code);
  room.ws.close();
  expect((await s.send("connect", { code })).error).toBe("tvcode");
}, 60000);

test("closing counts the customer in the chair as served", async () => {
  const s = await shop();
  await s.send("add");
  await s.send("add");
  await s.send("next", { desk: 1, current: 0 });
  await s.send("close");
  const { report } = await s.owner();
  expect(report).toMatchObject({ served: 1, left: 1 });
}, 60000);
