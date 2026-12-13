import { test, expect, beforeAll, afterAll } from "vitest";
import { createServer } from "node:http";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { server } from "./server";
import { pushable, makeKeys, authorize } from "../src/push";

test("only real push services are accepted", () => {
  for (const good of [
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://web.push.apple.com/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://db5p.notify.windows.com/w/?token=abc",
  ])
    expect(pushable(good), good).toBe(true);
  for (const bad of [
    "http://fcm.googleapis.com/x",
    "https://fcm.googleapis.com.evil.example/x",
    "https://evilpush.apple.com/x",
    "https://fcm.googleapis.com@127.0.0.1/x",
    "https://fcm.googleapis.com:8443/x",
    "https://127.0.0.1/x",
    "nonsense",
    "https://fcm.googleapis.com/" + "a".repeat(1100),
    7,
  ])
    expect(pushable(bad), String(bad)).toBe(false);
});
test("the signature can be checked with the public key", async () => {
  const keys = await makeKeys();
  const value = await authorize(
    keys,
    "https://push.example",
    "https://n.example",
  );
  const [, jwt, k] = /^vapid t=(\S+), k=(\S+)$/.exec(value)!;
  expect(k).toBe(keys.pub);
  const [head, body, signature] = jwt.split(".");
  expect(JSON.parse(String(Buffer.from(body, "base64url")))).toMatchObject({
    aud: "https://push.example",
    sub: "https://n.example",
  });
  const pub = await crypto.subtle.importKey(
    "raw",
    Buffer.from(k, "base64url"),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"],
  );
  expect(
    await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      pub,
      Buffer.from(signature, "base64url"),
      Buffer.from(head + "." + body),
    ),
  ).toBe(true);
});

// A pretend push service that writes down what each phone receives.
const got: string[] = [];
let sizes = 0,
  signed = 0;
const service = createServer((req, res) => {
  got.push(req.url!.slice(1));
  if (/^vapid t=.+, k=.+/.test(req.headers.authorization ?? "")) signed++;
  req.on("data", (b) => (sizes += b.length));
  req.on("end", () => {
    res.statusCode = req.url!.includes("gone") ? 410 : 201;
    res.end();
  });
});
const push = "http://127.0.0.1:8979/";
const { boot, stop } = server(
  8978,
  mkdtempSync(join(tmpdir(), "nouba-")),
  "--var",
  "PUSH_TEST:" + push,
);
beforeAll(async () => {
  service.listen(8979, "127.0.0.1");
  await boot();
}, 60000);
afterAll(async () => {
  await stop();
  service.close();
});
const origin = "http://127.0.0.1:8978",
  hex = () => randomBytes(32).toString("hex");
test("each customer is told when close, when called and when sent home", async () => {
  const url = origin + "/api/" + randomUUID().replaceAll("-", "");
  let cookie = "",
    day = 0,
    code = "";
  async function send(action: string, extra: Record<string, unknown> = {}) {
    const res = await fetch(url, {
      method: "POST",
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify({ action, id: randomUUID(), day, ...extra }),
    });
    cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    const r = (await res.json()) as Record<string, any>;
    if (r.day !== undefined) day = r.day;
    if (r.code) code = r.code;
    return r;
  }
  const news = async () => {
    await sleep(600);
    return got.splice(0).sort();
  };
  await send("create", { name: "T", type: "barber", minutes: 10, count: 1 });
  await send("open");
  const tokens: string[] = [];
  for (let i = 1; i <= 7; i++) {
    const token = hex();
    tokens.push(token);
    await send("join", { code, browser: hex(), token });
    expect((await send("pushkey", { token })).pub).toMatch(/^[\w-]{87}$/);
    expect(
      (await send("subscribe", { token, endpoint: push + "p" + i })).error,
    ).toBeUndefined();
  }
  expect(await news()).toEqual([]);
  await send("next", { desk: 1, current: 0 });
  expect(await news()).toEqual(["p1", "p4"]);
  expect(await send("peek", { token: tokens[0] })).toMatchObject({
    state: "called",
    n: 1,
    desk: 1,
  });
  await send("undo");
  expect(await news()).toEqual([]);
  await send("next", { desk: 1, current: 0 });
  expect(await news()).toEqual(["p1", "p4"]);
  await send("pause");
  await send("resume");
  expect(await news()).toEqual([]);
  // Nobody can attach a phone to someone else's ticket or a private address.
  expect(
    (await send("subscribe", { token: hex(), endpoint: push + "x" })).error,
  ).toBe("stale");
  expect(
    (
      await send("subscribe", {
        token: tokens[4],
        endpoint: "http://169.254.169.254/",
      })
    ).error,
  ).toBe("invalid");
  await send("remove", { n: 7 });
  expect(await news()).toEqual(["p7"]);
  expect((await send("peek", { token: tokens[6] })).state).toBe("cancelled");
  // A phone that took back its permission is forgotten.
  await send("subscribe", { token: tokens[1], endpoint: push + "gone" });
  await send("next", { desk: 1, current: 1 });
  expect(await news()).toEqual(["gone", "p5"]);
  await send("close");
  expect(await news()).toEqual(["p3", "p4", "p5", "p6"]);
  expect((await send("peek", { token: tokens[3] })).state).toBe("closed");
  expect(sizes).toBe(0);
  expect(signed).toBeGreaterThan(8);
}, 90000);
