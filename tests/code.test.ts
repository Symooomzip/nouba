import { test, expect } from "vitest";
import { period, acceptsCode, code } from "../src/security";
test("only this and previous five minute windows", () => {
  const key = "seed",
    now = 3 * period;
  const ok = (delta: number) => acceptsCode(key, now, code(key, now - delta));
  expect(ok(0)).toBe(true);
  expect(ok(1)).toBe(true);
  expect(ok(period + 1)).toBe(false);
});
