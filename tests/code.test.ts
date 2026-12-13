import { test, expect } from "vitest";
import { period, code } from "../src/security";
test("only this and previous five minute windows", () => {
  const key = "seed",
    now = 3 * period;
  const ok = [code(key, now), code(key, now - period)];
  expect(ok).toContain(code(key, now - 1));
  expect(ok).not.toContain(code(key, now - period - 1));
});
