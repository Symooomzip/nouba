import type { Ticket } from "./queue";
const hour = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Casablanca",
  hour: "2-digit",
  hourCycle: "h23",
});
export function stats(
  tickets: Pick<Ticket, "state" | "arrival" | "start" | "called" | "range">[],
) {
  const waits: number[] = [],
    hours: Record<string, number> = {};
  let left = 0,
    inside = 0,
    scored = 0;
  for (const t of tickets) {
    const h = hour.format(t.arrival);
    hours[h] = (hours[h] || 0) + 1;
    if (t.state === "cancelled" || t.state === "no_show") left++;
    if (t.state !== "done" || t.called === undefined) continue;
    const minutes = (t.called - t.start) / 60000;
    waits.push(minutes);
    if (t.range) {
      scored++;
      if (minutes >= t.range[0] && minutes <= t.range[1]) inside++;
    }
  }
  waits.sort((a, b) => a - b);
  const n = waits.length;
  return {
    served: n,
    left,
    median: n
      ? Math.round(
          (waits[Math.floor((n - 1) / 2)] + waits[Math.floor(n / 2)]) / 2,
        )
      : null,
    hours:
      tickets.length < 5
        ? []
        : Object.entries(hours)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3),
    scored,
    inside,
  };
}
export type Report = ReturnType<typeof stats>;
