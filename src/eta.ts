export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function samples(
  history: { state: string; called?: number; ended?: number }[],
) {
  return history
    .filter(
      (t) =>
        t.state === "done" && t.called !== undefined && t.ended !== undefined,
    )
    .sort((a, b) => a.ended! - b.ended!)
    .map((t) => (t.ended! - t.called!) / 60000)
    .filter((x) => x >= 0.5 && x <= 240)
    .slice(-60);
}
// null denotes a free desk. Each path produces a forecast for every queue position.
export function predict(
  history: number[],
  usual: number,
  elapsed: (number | null)[],
  count: number,
  seed = 42,
  paths = 160,
) {
  const rand = seeded(seed);
  const result = Array.from({ length: count }, () => [] as number[]);
  function draw() {
    if (rand() < Math.min(0.95, history.length / 20))
      return history[Math.floor(rand() * history.length)];
    return usual * (0.45 + rand() * 1.1);
  }
  for (let i = 0; i < paths; i++) {
    const free = elapsed.map((t) => {
      if (t === null) return 0;
      for (let j = 0; j < 10; j++) {
        const d = draw();
        if (d > t) return d - t;
      }
      return draw() * 0.45;
    });
    for (const waits of result) {
      let j = 0;
      for (let k = 1; k < free.length; k++) if (free[k] < free[j]) j = k;
      waits.push(free[j]);
      free[j] += draw();
    }
  }
  return result.map((values) => {
    values.sort((a, b) => a - b);
    return [
      Math.floor(values[Math.floor(paths * 0.2)]),
      Math.ceil(values[Math.floor(paths * 0.8)]),
    ];
  });
}
