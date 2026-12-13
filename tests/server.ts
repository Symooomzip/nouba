import { resolve } from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
// A real local Worker. Its storage survives stop() and boot().
export function server(port: number, dir: string, ...extra: string[]) {
  let proc: ChildProcess;
  async function boot() {
    proc = spawn(
      process.execPath,
      [
        resolve("node_modules/wrangler/wrangler-dist/cli.js"),
        "dev",
        "--local",
        "--port",
        String(port),
        "--persist-to",
        dir,
        "--inspector-port",
        "0",
        ...extra,
      ],
      {
        env: {
          ...process.env,
          WRANGLER_SEND_METRICS: "false",
          CI: "true",
          WRANGLER_HIDE_BANNER: "true",
        },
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
  return { boot, stop };
}
