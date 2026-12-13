import { test, expect } from "vitest";
import { stats } from "../src/owner";
test("median, first range and departures", () => {
  expect(stats([]).median).toBeNull();
  expect(
    stats([
      { state: "done", arrival: 1, start: 1, called: 60001, range: [0, 2] },
      { state: "done", arrival: 1, start: 1, called: 180001, range: [0, 2] },
      { state: "no_show", arrival: 1, start: 1 },
    ]),
  ).toMatchObject({ served: 2, median: 2, left: 1, inside: 1, scored: 2 });
});
