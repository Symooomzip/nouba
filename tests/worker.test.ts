import { request } from "node:http";
import { test, expect, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { server } from "./server";
const dir = mkdtempSync(join(tmpdir(), "nouba-"));
const { boot, stop } = server(8976, dir);
afterAll(stop);
const origin = "http://127.0.0.1:8976",
  url = origin + "/api/" + randomUUID().replaceAll("-", "");
let cookie = "",
  day = 0;
async function send(action: string, extra: Record<string, unknown> = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { origin, cookie, "content-type": "application/json" },
    body: JSON.stringify({ action, id: randomUUID(), day, ...extra }),
  });
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie")!.split(";")[0];
  const body = (await res.json()) as {
    slots: number[];
    line: number[];
    day: number;
    pin: string;
    error?: string;
    code: string;
    duplicate?: boolean;
  };
  if (body.day !== undefined) day = body.day;
  return body;
}
test("restart, concurrency, undo, auth and limits", async () => {
  await boot();
  const created = await send("create", {
    name: "Test",
    count: 2,
    minutes: 10,
    type: "clinic",
  });
  expect(created).toHaveProperty("pin");
  await send("open");
  expect((await send("undo")).day).toBe(0);
  await send("open");
  await send("add");
  expect((await send("undo")).line).toEqual([]);
  const id = randomUUID();
  await send("add", { id });
  expect((await send("add", { id })).duplicate).toBe(true);
  expect((await send("add")).line).toEqual([2, 3]);
  await stop();
  await boot();
  await Promise.all([1, 2].map((desk) => send("next", { desk, current: 0 })));
  const paused = await send("pause");
  expect(paused.slots.slice().sort()).toEqual([2, 3]);
  expect(await send("undo")).toMatchObject({ paused: false });
  await send("pause");
  await send("resume");
  expect(await send("undo")).toMatchObject({ paused: true });
  await send("resume");
  expect((await send("next", { desk: 1, current: 0 })).error).toBe("stale");
  for (const act of ["next", "absent"]) {
    await send(act, { desk: 1, current: paused.slots[0] });
    expect((await send("undo")).slots).toEqual(paused.slots);
  }
  expect((await send("cancel", { token: "b".repeat(64) })).error).toBe(
    "denied",
  );
  const args = { browser: "a".repeat(64), token: "c".repeat(64) };
  expect((await send("join", { ...args, code: "bad" })).error).toBe("expired");
  expect(
    (await send("join", { ...args, code: paused.code })).error,
  ).toBeUndefined();
  expect(
    (await send("join", { ...args, token: "d".repeat(64), code: paused.code }))
      .error,
  ).toBe("active");
  expect((await send("undo")).error).toBe("stale");
  await send("close");
  expect((await send("undo")).error).toBe("stale");
  await send("open");
  expect((await send("add")).line).toEqual([1]);
  expect(
    await new Promise((ok) =>
      request(
        url,
        {
          headers: {
            origin: "https://invalid.example",
            Connection: "Upgrade",
            Upgrade: "websocket",
            "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==",
            "Sec-WebSocket-Version": "13",
          },
        },
        (r) => {
          r.resume();
          ok(r.statusCode);
        },
      ).end(),
    ),
  ).toBe(403);
  await send("logout");
  expect((await send("add")).error).toBe("denied");
  for (let i = 0; i < 6; i++)
    expect((await send("login", { credential: "000000" })).error).toBe("wrong");
  expect((await send("login", { credential: created.pin })).error).toBe(
    "limited",
  );
}, 90000);
