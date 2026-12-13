import { test, expect } from "vitest";
import { apply, empty, states, transition } from "../src/queue";
for (const a of states)
  for (const b of states)
    test(a + " → " + b, () => {
      const f = () => transition(a, b);
      if (
        [
          "waiting called",
          "waiting cancelled",
          "called done",
          "called no_show",
          "called cancelled",
          "no_show waiting",
        ].includes(a + " " + b)
      )
        expect(f()).toBe(b);
      else expect(f).toThrow();
    });
test("desks, stale tap, pass, no-show, rejoin, close and restart", () => {
  const q = empty(2);
  const act = (action: string, current = 0, desk = 1, n = 1, time = 100) =>
    apply(q, { action, current, desk, n }, time);
  act("open");
  for (let i = 0; i < 6; i++) act("add");
  act("pass");
  act("pass");
  expect(() => act("pass")).toThrow();
  act("next");
  act("next", 0, 2);
  expect(q.slots).toEqual([2, 3]);
  expect(() => act("next")).toThrow();
  act("absent", 2);
  expect(() => act("rejoin", 0, 1, 2, 1800101)).toThrow();
  act("rejoin", 0, 1, 2);
  expect(q.line).toEqual([4, 5, 2, 6]);
  act("close");
  act("open");
  expect(act("add")).toBe(1);
});
test("seeded random ordering and conservation", () => {
  let seed = 31;
  const pick = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
  for (let run = 0; run < 30; run++) {
    const q = empty(1 + pick(5)),
      line: number[] = [],
      slots = [...q.slots],
      finished = new Set<number>();
    apply(q, { action: "open" }, 1);
    for (let i = 1; i <= 250; i++) {
      const d = pick(slots.length),
        j = pick(line.length || 1),
        n = line[j],
        k = pick(6);
      if (!line.length || k < 2) {
        apply(q, { action: "add" }, i);
        line.push(q.serial);
      } else if (k === 2) {
        apply(q, { action: "cancel", n }, i);
        finished.add(n);
        line.splice(j, 1);
      } else if (k === 3 && j + 1 < line.length && q.tickets[n].passes < 2) {
        apply(q, { action: "pass", n }, i);
        [line[j], line[j + 1]] = [line[j + 1], line[j]];
      } else {
        apply(
          q,
          {
            action: k === 4 && slots[d] ? "absent" : "next",
            current: slots[d],
            desk: d + 1,
          },
          i,
        );
        if (slots[d]) finished.add(slots[d]);
        slots[d] = line.shift()!;
        if (finished.has(slots[d])) throw Error("duplicate");
      }
      if (
        String(q.line) !== String(line) ||
        String(q.slots) !== String(slots) ||
        new Set([...line, ...slots.filter(Boolean), ...finished]).size !==
          q.serial ||
        Object.keys(q.tickets).length !== q.serial
      )
        throw Error("invariant");
    }
  }
});
