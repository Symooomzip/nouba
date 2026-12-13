import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 240000,
  expect: { timeout: 30000 },
  use: {
    channel: "chromium", // the small headless build always blocks alerts
    baseURL: "http://127.0.0.1:8998",
    viewport: { width: 1280, height: 800 },
    contextOptions: { reducedMotion: "reduce" },
  },
  webServer: {
    command:
      "npm run build && wrangler dev --local --port 8998 --inspector-port 0 --var PUSH_TEST:http://127.0.0.1:9/ --persist-to work/e2e-" +
      Date.now(),
    url: "http://127.0.0.1:8998/",
    timeout: 120000,
    env: { WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true" },
  },
});
