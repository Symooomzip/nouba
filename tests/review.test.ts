import { expect, test } from "vitest";
import { randomUUID } from "node:crypto";
import { ShopQueue } from "../src/worker";
import { empty, apply } from "../src/queue";
import { hash, period, code, secret } from "../src/security";

// Use the real command path with a controlled clock and deterministic TV replies.
function setup() {
  const now = period * 100;
  const q = empty(1);
  apply(q, { action: "open" }, now);
  const state: Parameters<ShopQueue["connect"]>[1] = {
    name: "Test",
    type: "barber",
    salt: secret(),
    pin: secret(),
    recovery: secret(),
    q,
    room: hash("existing screen"),
    sessions: { desk: now + 100 * period },
    key: secret(),
    history: [],
    minutes: 10,
  };
  const rows = new Map<string, unknown>([["shop", structuredClone(state)]]);
  const ctx = {
    storage: { sql: { exec() {} }, transactionSync: (f: () => unknown) => f() },
    blockConcurrencyWhile: async (f: () => Promise<unknown>) => f(),
  };
  const tv = {
    fetch: async (url: string) =>
      new Response(null, { status: url.endsWith("/waiting") ? 200 : 404 }),
  };
  const env = { SHOPS: { idFromName: () => "", get: () => tv } };
  const worker = new ShopQueue(
    ctx as unknown as DurableObjectState,
    env as unknown as ConstructorParameters<typeof ShopQueue>[1],
  );
  Object.assign(worker, {
    read: (key: string) => structuredClone(rows.get(key)),
    write: (key: string, value: unknown) =>
      rows.set(key, structuredClone(value)),
    broadcast() {},
    schedule() {},
  });
  const read = () => worker.read<typeof state>("shop")!;
  const cmd = (action: string, fields: Record<string, unknown> = {}) =>
    ({ action, id: randomUUID(), day: 1, ...fields }) as Parameters<
      ShopQueue["command"]
    >[0];
  function send(
    time: number,
    action: string,
    fields: Record<string, unknown> = {},
    from = "address",
  ) {
    return worker.command(
      cmd(action, fields),
      read(),
      "desk",
      time,
      "/api/test",
      from,
    );
  }
  return { now, read, worker, cmd, send };
}
test("a return must respect the original address's twenty unfinished tickets", () => {
  const { now, read, send } = setup();
  const token = secret();
  function take(time: number, value = secret()) {
    send(time, "join", {
      code: code(read().key, time),
      token: value,
      browser: secret(),
    });
  }
  take(now, token);
  send(now, "next", { desk: 1, current: 0 });
  send(now, "absent", { desk: 1, current: 1 });
  for (let i = 0; i < 20; i++) take(now + (1 + Math.floor(i / 10)) * period);
  const later = now + 2 * period;
  expect(read().q.line).toHaveLength(20);
  expect(() => send(later, "rejoin", { token }, "another address")).toThrow(
    "crowded",
  );
  send(later, "remove", { n: 2 });
  send(later, "rejoin", { token }, "another address");
  expect(read().q.line).toHaveLength(20);
  expect(read().q.line[2]).toBe(1);
});
test("a TV disappearing after lookup must leave the current room paired", async () => {
  const { now, read, worker, cmd } = setup();
  const previous = read().room;
  const a = cmd("connect", { code: "123456" });
  await expect(
    worker.connect(a, read(), "desk", now, "/api/test"),
  ).rejects.toThrow("tvcode");
  expect(read().room).toBe(previous);
  expect(worker.read("cmd" + a.id)).toBeUndefined();
});
