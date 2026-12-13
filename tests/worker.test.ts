import { test, expect, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "nouba-"));
let proc: ChildProcess;
async function boot() {
  proc = spawn(
    process.execPath,
    [
      resolve("node_modules/wrangler/wrangler-dist/cli.js"),
      "dev",
      "--local",
      "--port",
      "8976",
      "--persist-to",
      dir,
      "--inspector-port",
      "0",
    ],
    {
      env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "true" },
      windowsHide: true,
    },
  );
  proc.stderr?.on("data", (b) => console.warn(String(b)));
  await new Promise<void>((ok, fail) => {
    proc.stdout?.on("data", (b) => {
      if (String(b).includes("Ready on")) ok();
    });
    proc.once("exit", () => fail(Error("worker stopped")));
  });
}
async function stop() {
  if (proc?.exitCode === null && !proc.killed) {
    const done = once(proc, "exit");
    proc.kill();
    await done;
  }
}
afterAll(stop);
const origin = "http://127.0.0.1:8976",
  url = origin + "/api/" + randomUUID().replaceAll("-", "");
async function send(action: string, extra: Record<string, unknown> = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ action, id: randomUUID(), ...extra }),
  });
  return (await res.json()) as {
    q: { slots: number[]; line: number[] };
    error?: string;
  };
}
test("persistent atomic queue and duplicate commands", async () => {
  await boot();
  await send("create", { name: "Test", count: 2 });
  await send("open");
  const id = randomUUID();
  await send("add", { id });
  await send("add", { id });
  expect((await send("add")).q.line).toEqual([1, 2]);
  await stop();
  await boot();
  await Promise.all([1, 2].map((desk) => send("next", { desk, current: 0 })));
  expect((await send("pause")).q.slots.sort()).toEqual([1, 2]);
  await send("resume");
  expect((await send("next", { desk: 1, current: 0 })).error).toBeTruthy();
}, 60000);
