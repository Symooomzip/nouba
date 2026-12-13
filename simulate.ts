import { predict, seeded } from "./src/eta.ts";
const rand = seeded(20261213);
let total = 0,
  model = 0,
  baseline = 0,
  inside = 0;
for (let day = 0; day < 2100; day++) {
  const desks = 1 + (day % 3),
    usual = 6 + Math.floor(rand() * 18),
    pace = 0.7 + rand() * 0.65;
  const free = Array<number>(desks).fill(0);
  const visits: { start: number; end: number; desk: number; show: boolean }[] =
    [];
  let time = 0;
  for (let i = 0; i < 36; i++) {
    time += (usual / desks) * (i < 8 ? 2.8 : i < 24 ? 0.8 : 1.9) * rand();
    const ahead = visits.filter((v) => v.start > time).length;
    const elapsed = free.map((_, j) => {
      const v = visits.find(
        (v) => v.desk === j && v.start <= time && v.end > time,
      );
      return v ? time - v.start : null;
    });
    const history = visits
      .filter((v) => v.show && v.end <= time)
      .sort((a, b) => a.end - b.end)
      .map((v) => v.end - v.start);
    const [lo, hi] = predict(history, usual, elapsed, ahead + 1, day * 100 + i)[
      ahead
    ];
    const desk = free.indexOf(Math.min(...free)),
      start = Math.max(time, free[desk]),
      show = rand() > 0.08;
    const end =
      start +
      (show
        ? usual * pace * (0.45 + rand() * 1.1) * (rand() < 0.07 ? 2.5 : 1)
        : 0.6);
    visits.push({ start, end, desk, show });
    free[desk] = end;
    if (show) {
      const wait = start - time;
      model += Math.abs(wait - (lo + hi) / 2);
      baseline += Math.abs(wait - (ahead * usual) / desks);
      total++;
      if (lo <= wait && wait <= hi) inside++;
    }
  }
}
console.log(
  "Simulated 2,100 days.",
  total,
  "served. Midpoint MAE",
  (model / total).toFixed(2),
  "min. Baseline MAE",
  (baseline / total).toFixed(2),
  "min. Coverage",
  ((100 * inside) / total).toFixed(2) + "%.",
);
