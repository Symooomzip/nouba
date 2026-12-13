export const states = [
  "waiting",
  "called",
  "done",
  "no_show",
  "cancelled",
] as const;
export type State = (typeof states)[number];
export function check(ok: unknown, error = "invalid"): asserts ok {
  if (!ok) throw Error(error);
}
export function transition(from: State, to: State) {
  const edges: Record<State, State[]> = {
    waiting: ["called", "cancelled"],
    called: ["done", "no_show", "cancelled"],
    no_show: ["waiting"],
    done: [],
    cancelled: [],
  };
  check(edges[from].includes(to), "stale");
  return to;
}
export type Ticket = {
  n: number;
  state: State;
  start: number;
  arrival: number;
  passes: number;
  rejoined: boolean;
  called?: number;
  missedAt?: number;
  ended?: number;
  token?: string;
  browser?: string;
  from?: string;
  told?: string;
  range?: number[];
};
export function empty(count: number, day = 0) {
  return {
    day,
    open: false,
    serial: 0,
    slots: Array<number>(count).fill(0),
    line: [] as number[],
    tickets: {} as Record<number, Ticket>,
    paused: 0,
    offset: 0,
  };
}
export type Queue = ReturnType<typeof empty>;
export type Action = {
  action: string;
  desk?: number;
  current?: number;
  n?: number;
  token?: string;
  browser?: string;
  from?: string;
};
export function clock(q: Queue, now: number) {
  return (q.paused || now) - q.offset;
}
export function active(q: Queue, browser: string) {
  return Object.values(q.tickets).find(
    (x) => x.browser === browser && ["waiting", "called"].includes(x.state),
  );
}
export function apply(q: Queue, a: Action, now: number) {
  let time = clock(q, now);
  if (a.action === "open") {
    check(!q.open, "stale");
    Object.assign(q, empty(q.slots.length, q.day + 1), { open: true });
    return;
  }
  check(q.open, "closed");
  const t = q.tickets[a.n ?? 0];
  switch (a.action) {
    case "close":
      for (const x of Object.values(q.tickets)) {
        if (["called", "waiting"].includes(x.state)) {
          // Someone in the chair was served. Their end time is unknown, so it
          // stays empty and never becomes a service duration.
          if (x.state === "waiting") x.ended = time;
          x.state = transition(
            x.state,
            x.state === "called" ? "done" : "cancelled",
          );
        }
        delete x.token;
        delete x.browser;
        delete x.from;
        delete x.told;
      }
      q.line = [];
      q.slots.fill(0);
      q.open = false;
      q.paused = 0;
      break;
    case "pause":
      check(!q.paused, "stale");
      q.paused = now;
      break;
    case "resume":
      check(q.paused, "stale");
      q.offset += now - q.paused;
      q.paused = 0;
      break;
    case "join":
    case "add": {
      check(q.serial < 500, "full");
      if (a.browser) check(!active(q, a.browser), "active");
      const n = ++q.serial;
      q.tickets[n] = {
        n,
        state: "waiting",
        start: time,
        arrival: now,
        passes: 0,
        rejoined: false,
        token: a.token,
        browser: a.browser,
        from: a.from,
      };
      q.line.push(n);
      return n;
    }
    case "next":
    case "absent": {
      check(!q.paused, "paused");
      check(typeof a.desk === "number" && Number.isInteger(a.desk));
      const i = a.desk - 1;
      check(
        Number.isInteger(i) &&
          i >= 0 &&
          i < q.slots.length &&
          q.slots[i] === a.current,
        "stale",
      );
      const old = q.tickets[q.slots[i]];
      check(old || (a.action === "next" && q.line.length), "stale");
      if (old) {
        old.state = transition(
          old.state,
          a.action === "next" ? "done" : "no_show",
        );
        old.ended = time;
        if (a.action === "absent") old.missedAt = now;
      }
      const n = q.line.shift() ?? 0;
      q.slots[i] = n;
      if (n) {
        const x = q.tickets[n];
        x.state = transition(x.state, "called");
        x.called = time;
      }
      break;
    }
    case "cancel":
    case "remove":
      check(t?.state === "waiting", "stale");
      t.state = transition(t.state, "cancelled");
      t.ended = time;
      q.line.splice(q.line.indexOf(t.n), 1);
      break;
    case "pass": {
      const i = q.line.indexOf(t?.n);
      check(i >= 0 && i + 1 < q.line.length && t.passes < 2, "stale");
      t.passes++;
      q.line.splice(i, 2, q.line[i + 1], t.n);
      break;
    }
    case "rejoin":
      check(
        t?.state === "no_show" &&
          !t.rejoined &&
          now - (t.missedAt ?? -Infinity) <= 1800000,
        "expired",
      );
      if (t.browser) check(!active(q, t.browser), "active");
      t.state = transition(t.state, "waiting");
      t.rejoined = true;
      delete t.called;
      delete t.ended;
      delete t.told;
      q.line.splice(2, 0, t.n);
      break;
    default:
      throw Error("invalid");
  }
}
