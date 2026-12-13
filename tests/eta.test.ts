import { expect, test } from "vitest";
import { samples, predict } from "../src/eta";
import { apply, empty } from "../src/queue";
test("deterministic, monotone and accounts for busy desks", () => {
  const run = () => predict([], 10, [null, null], 10);
  expect(run()).toEqual(run());
  expect(run().slice(0, 2)).toEqual([
    [0, 0],
    [0, 0],
  ]);
  expect(run()[6][0]).toBeGreaterThan(run()[2][0]);
  expect(predict(Array(30).fill(10), 10, [8], 1)[0]).toEqual([2, 2]);
});
test("excludes pauses, missed calls and accidental taps", () => {
  const q = empty(1);
  for (const [action, t] of [
    ["open", 1],
    ["add", 2],
    ["next", 3],
    ["pause", 4],
    ["resume", 60004],
    ["next", 120003],
  ] as const)
    apply(q, { action, desk: 1, current: t === 3 ? 0 : 1 }, t);
  expect(
    samples([
      ...Object.values(q.tickets),
      { state: "no_show", called: 0, ended: 100000 },
      { state: "done", called: 0, ended: 500 },
    ]),
  ).toEqual([1]);
});
