import { randomInt } from "node:crypto";
import { stats } from "./owner";
import { predict, samples } from "./eta";
import { clock } from "./queue";
import { authorize, makeKeys, pushable, type Keys } from "./push";
import {
  apply,
  empty,
  check,
  type Queue,
  type Action,
  type Ticket,
} from "./queue";
import {
  hash,
  secret,
  pin,
  verify,
  derive,
  period,
  acceptsCode,
  code,
  scan,
  scans,
  network,
} from "./security";
type Env = {
  SHOPS: DurableObjectNamespace;
  ASSETS: Fetcher;
  PUSH_TEST?: string; // local tests only: accept this push address too
};
const internal = "https://internal/";
const address = (req: Request) =>
  network(req.headers.get("CF-Connecting-IP") || "local");
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      const r = await env.ASSETS.fetch(req),
        res = new Response(r.body, r);
      res.headers.set(
        "Content-Security-Policy",
        "default-src 'self'; connect-src 'self' " +
          url.origin.replace(/^http/, "ws") +
          "; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      );
      res.headers.set("Referrer-Policy", "no-referrer");
      res.headers.set("X-Content-Type-Options", "nosniff");
      return res;
    }
    if (req.headers.get("Origin") !== url.origin) return fail("denied", 403);
    const key = url.pathname.slice(5);
    const stub = (name: string) => env.SHOPS.get(env.SHOPS.idFromName(name));
    const limit = (kind: string) =>
      stub("limit-" + hash(address(req))).fetch(internal + kind, {
        method: "POST",
      });
    if (key === "tv" && req.headers.get("Upgrade") === "websocket") {
      const res = await limit("tv");
      if (!res.ok) return res;
      const number = String(randomInt(1000000)).padStart(6, "0");
      const headers = new Headers(req.headers);
      headers.set("X-Pairing", number);
      return stub("tv-" + number).fetch(new Request(req, { headers }));
    }
    if (!/^[a-f0-9]{32}$/.test(key)) return fail("missing", 404);
    if (req.method === "POST") {
      if (
        req.headers.get("content-type") !== "application/json" ||
        Number(req.headers.get("Content-Length") ?? 9999) > 2048
      )
        return fail("invalid");
      const a = await req
        .clone()
        .json<Cmd>()
        .catch(() => null);
      if (
        !a ||
        typeof a.action !== "string" ||
        !uuid.test(a.id) ||
        typeof a.id !== "string"
      )
        return fail("invalid");
      if (a.action === "create") {
        const res = await limit("create");
        if (!res.ok) return res;
      }
    } else if (req.headers.get("Upgrade") !== "websocket")
      return fail("invalid");
    return stub(key).fetch(req);
  },
};
const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const valid = (s: unknown): s is string =>
  typeof s === "string" && /^[0-9a-f]{64}$/.test(s);
type Cmd = Action & {
  id: string;
  name: string;
  type: string;
  count: number;
  minutes: number;
  credential: string;
  code: string;
  day: number;
  endpoint: string;
};
type Shop = {
  name: string;
  type: string;
  minutes: number;
  q: Queue;
  key: string;
  salt: string;
  pin: string;
  recovery: string;
  sessions: Record<string, number>;
  room?: string;
  undo?: { q: Queue; until: number };
  history: Ticket[];
  ranges?: number[][];
  learning?: boolean;
  alerts?: Record<number, string>;
};
type Peer = { role: string; auth: string; until?: number };
const day = 86400000;
const deskActions = [
  "open",
  "close",
  "pause",
  "resume",
  "next",
  "absent",
  "add",
  "undo",
  "remove",
];
const pairing = 600000;
const limits = {
  codes: 20, // wrong typed room codes per address, every five minutes
  tickets: 10, // new tickets per address, every five minutes
  held: 20, // unfinished tickets per address
  pins: 6, // wrong PINs per address, every five minutes
  allPins: 60, // wrong PINs per shop, from all addresses together
};
function hasSpace(q: Queue, addressHash: string) {
  return (
    Object.values(q.tickets).filter(
      (t) => t.from === addressHash && ["waiting", "called"].includes(t.state),
    ).length < limits.held
  );
}
export class ShopQueue {
  constructor(
    private ctx: DurableObjectState,
    private env: Env,
  ) {
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS data(k TEXT PRIMARY KEY,v TEXT,expires INTEGER); CREATE INDEX IF NOT EXISTS expiry ON data(expires);CREATE TABLE IF NOT EXISTS timings(at INTEGER,v TEXT);CREATE INDEX IF NOT EXISTS arrival ON timings(at)",
    );
  }
  read<T>(key: string): T | undefined {
    const row = this.ctx.storage.sql
      .exec("SELECT v FROM data WHERE k=?", key)
      .toArray()[0];
    return row && JSON.parse(String(row.v));
  }
  write(key: string, value: unknown, expires: number | null = null) {
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO data VALUES(?,?,?)",
      key,
      JSON.stringify(value),
      expires,
    );
  }
  count(key: string, span: number, now: number) {
    return this.read<number>(key + ":" + Math.floor(now / span)) || 0;
  }
  bump(key: string, span: number, now: number) {
    this.write(
      key + ":" + Math.floor(now / span),
      this.count(key, span, now) + 1,
      now + span,
    );
  }
  limit(key: string, max: number, span: number, now: number) {
    if (this.count(key, span, now) >= max) return false;
    this.bump(key, span, now);
    return true;
  }
  // A TV waits here, in an object named after its code, until staff type it.
  tv(number: string) {
    const now = Date.now();
    if (this.waiting()) return fail("stale", 409);
    const [client, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({ role: "tv", auth: "", until: now + pairing });
    ws.send(JSON.stringify({ code: number }));
    void this.ctx.storage.setAlarm(now + pairing);
    return new Response(null, {
      status: 101,
      webSocket: client,
      headers: { "Sec-WebSocket-Protocol": "tv" },
    });
  }
  waiting() {
    return this.ctx.getWebSockets().find((w) => {
      const p = w.deserializeAttachment() as Peer;
      return (
        p.role === "tv" &&
        p.until! > Date.now() &&
        w.readyState === WebSocket.OPEN
      );
    });
  }
  async connect(a: Cmd, s: Shop, session: string, now: number, path: string) {
    check(s.sessions[session] > now, "denied");
    if (!this.limit("connect", 20, period, now)) return fail("limited", 429);
    check(typeof a.code === "string" && /^\d{6}$/.test(a.code), "tvcode");
    const tv = this.env.SHOPS.get(this.env.SHOPS.idFromName("tv-" + a.code));
    const receipt = "cmd" + a.id;
    if (this.read(receipt)) return Response.json({ duplicate: true });
    const room = secret();
    // A successful send can immediately trigger a room handshake. Hold that
    // handshake until the credential commits, without revoking on failed delivery.
    const delivered = await this.ctx.blockConcurrencyWhile(async () => {
      const sent = await tv
        .fetch(internal + "deliver", {
          method: "POST",
          body: JSON.stringify({ key: path.slice(5), room }),
        })
        .catch(() => null);
      if (!sent?.ok) return false;
      this.ctx.storage.transactionSync(() => {
        s.room = hash(room);
        this.write("shop", s);
        this.write(receipt, true, now + 90 * day);
      });
      return true;
    });
    check(delivered, "tvcode");
    this.broadcast(s);
    this.schedule(s);
    return Response.json({});
  }
  async fetch(req: Request) {
    try {
      if (req.url === internal + "deliver") {
        const message = await req.text();
        const ws = this.waiting();
        if (!ws) return fail("missing", 404);
        ws.send(message);
        ws.close(1000);
        return Response.json({});
      }
      if (req.url.startsWith(internal + "push")) {
        // One object holds the private key that signs alerts for every shop.
        const keys = await this.ctx.blockConcurrencyWhile(async () => {
          const saved = this.read<Keys>("keys") ?? (await makeKeys());
          this.write("keys", saved);
          return saved;
        });
        if (req.url === internal + "pushkey")
          return Response.json({ pub: keys.pub });
        const { audience, site } = await req.json<{
          audience: string;
          site: string;
        }>();
        return Response.json({
          authorization: await authorize(keys, audience, site),
        });
      }
      if (req.url.startsWith(internal)) {
        const kind = req.url.slice(internal.length);
        const ok = this.limit(
          kind,
          kind === "tv" ? 30 : 8,
          3600000,
          Date.now(),
        );
        await this.ctx.storage.setAlarm(Date.now() + 7200000);
        return ok ? Response.json({}) : fail("limited", 429);
      }
      const number = req.headers.get("X-Pairing");
      if (number && new URL(req.url).pathname === "/api/tv")
        return this.tv(number);
      const session = hash(
        req.headers
          .get("cookie")
          ?.match(/(?:^|; )desk=([a-f0-9]{64})(?:;|$)/)?.[1] || "",
      );
      if (req.headers.get("Upgrade") === "websocket") {
        const s = this.read<Shop>("shop");
        check(s, "missing");
        const [role, token] =
          req.headers.get("Sec-WebSocket-Protocol")?.split(/, */) || [];
        check(["desk", "room", "ticket", "join", "owner"].includes(role));
        const peer = {
          role,
          auth:
            role === "room" || role === "ticket"
              ? hash(valid(token) ? token : "")
              : session,
        };
        const [client, ws] = Object.values(new WebSocketPair());
        this.ctx.acceptWebSocket(ws);
        ws.serializeAttachment(peer);
        this.send(ws, s, Date.now());
        if (
          ["desk", "room"].includes(role) &&
          this.allowed(s, peer, Date.now())
        )
          this.schedule(s);
        return new Response(null, {
          status: 101,
          webSocket: client,
          headers: { "Sec-WebSocket-Protocol": role },
        });
      }
      const a = await req.json<Cmd>(),
        now = Date.now();
      const shop = this.read<Shop>("shop"),
        path = new URL(req.url).pathname;
      // Only mistakes count, and only against the address that makes them.
      const from = shop ? hash(shop.key + address(req)) : "";
      const count = (kind: string) => this.count(kind, period, now);
      let mistakes: string[] = [];
      if (a.action === "login" && shop) {
        const isPin = String(a.credential).length === 6;
        mistakes = isPin ? ["pin" + from, "pin"] : ["backup" + from];
        if (
          count(mistakes[0]) >= limits.pins ||
          (isPin && count("pin") >= limits.allPins)
        )
          return fail("limited", 429);
      }
      if (a.action === "join") {
        check(shop && valid(a.browser));
        // A scanned secret cannot be guessed, so it stays open on shared Wi-Fi.
        if (!scans(String(a.code))) {
          mistakes = ["code" + from];
          if (count(mistakes[0]) >= limits.codes) return fail("limited", 429);
        }
      }
      if (["peek", "pushkey", "subscribe"].includes(a.action)) {
        check(shop && valid(a.token), "denied");
        return await this.ticket(a, shop, now);
      }
      if (a.action === "connect") {
        check(shop, "missing");
        return await this.connect(a, shop, session, now, path);
      }
      let result;
      try {
        result = this.ctx.storage.transactionSync(() =>
          this.command(a, shop, session, now, path, from),
        );
      } catch (e) {
        if (e instanceof Error && ["wrong", "expired"].includes(e.message))
          for (const kind of mistakes) this.bump(kind, period, now);
        throw e;
      }
      if (result.s) {
        this.broadcast(result.s);
        this.schedule(result.s);
        if (result.due?.length)
          this.ctx.waitUntil(this.alert(result.due, new URL(req.url).origin));
      }
      return result.response;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "invalid";
      return fail(
        [
          "missing",
          "denied",
          "active",
          "stale",
          "expired",
          "full",
          "paused",
          "closed",
          "wrong",
          "duplicate",
          "crowded",
          "tvcode",
        ].includes(msg)
          ? msg
          : "invalid",
      );
    }
  }
  command(
    a: Cmd,
    s: Shop | undefined,
    session: string,
    now: number,
    path: string,
    from = "",
  ): { s?: Shop; response: Response; due?: string[] } {
    const out: Record<string, unknown> = {},
      headers = new Headers({ "Cache-Control": "no-store" });
    const receipt = "cmd" + a.id;
    if (this.read(receipt))
      return { response: Response.json({ duplicate: true }) };
    let login = false;
    const due: string[] = [];
    if (!s) {
      check(a.action === "create", "missing");
      check(
        typeof a.name === "string" &&
          a.name.trim() &&
          a.name.length <= 60 &&
          !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(a.name),
      );
      check(
        ["barber", "clinic", "office", "other"].includes(a.type) &&
          Number.isInteger(a.minutes) &&
          a.minutes >= 1 &&
          a.minutes <= 180 &&
          Number.isInteger(a.count) &&
          a.count >= 1 &&
          a.count <= 5,
      );
      const password = pin(),
        recovery = secret().slice(0, 32),
        salt = secret();
      s = {
        name: a.name.trim(),
        minutes: a.minutes,
        type: a.type,
        q: empty(a.count),
        key: secret(),
        salt,
        pin: derive(password, salt),
        recovery: derive(recovery, salt),
        sessions: {},
        history: [],
      };
      Object.assign(out, { pin: password, recovery });
      login = true;
    } else if (a.action === "login") {
      check(
        typeof a.credential === "string" &&
          /^(\d{6}|[a-f0-9]{32})$/.test(a.credential),
        "wrong",
      );
      const recovery = a.credential.length === 32;
      check(
        verify(a.credential, s.salt, recovery ? s.recovery : s.pin),
        "wrong",
      );
      if (recovery) {
        const password = pin(),
          backup = secret().slice(0, 32);
        s.sessions = {};
        delete s.room;
        s.salt = secret();
        s.pin = derive(password, s.salt);
        s.recovery = derive(backup, s.salt);
        Object.assign(out, { pin: password, recovery: backup });
      }
      login = true;
    } else {
      const q = s.q;
      if (["join", "pass", "cancel", "rejoin"].includes(a.action)) {
        check(valid(a.token), "denied");
        const token = hash(a.token);
        if (a.action === "join" && valid(a.browser)) {
          const browser = hash(a.browser);
          if (
            Object.values(q.tickets).some(
              (x) => x.token === token && x.browser === browser,
            )
          )
            return { response: Response.json({ duplicate: true }) };
        }
        if (a.action === "join") {
          check(
            typeof a.code === "string" && acceptsCode(s.key, now, a.code),
            "expired",
          );
          check(
            valid(a.browser) &&
              !Object.values(q.tickets).some((t) => t.token === token),
          );
          check(
            hasSpace(q, from) &&
              this.limit("tickets" + from, limits.tickets, period, now),
            "crowded",
          );
          apply(
            q,
            { action: "join", token, browser: hash(a.browser), from },
            now,
          );
        } else {
          const ticket = Object.values(q.tickets).find(
            (t) => t.token === token,
          );
          check(ticket, "denied");
          if (a.action === "rejoin" && ticket.from)
            check(hasSpace(q, ticket.from), "crowded");
          apply(q, { action: a.action, n: ticket.n }, now);
        }
        delete s.undo;
      } else {
        check(s.sessions[session] > now, "denied");
        if (a.action === "pair") {
          const token = secret();
          s.room = hash(token);
          out.room = token;
          out.roomVersion = s.room.slice(0, 16);
        } else if (a.action === "unpair") delete s.room;
        else if (a.action === "logout") s.sessions = {};
        else {
          check(deskActions.includes(a.action) && a.day === q.day, "stale");
          if (a.action === "undo") {
            check(s.undo && s.undo.until >= now, "stale");
            const prior = s.undo.q;
            if (prior.open) prior.serial = q.serial;
            s.q = prior;
            delete s.undo;
          } else {
            s.undo = { q: structuredClone(q), until: now + 120000 };
            // Removed or sent home by staff: the customer may be far away.
            for (const n of a.action === "close" ? q.line : [a.n])
              if (
                ["close", "remove"].includes(a.action) &&
                q.line.includes(n!) &&
                s.alerts?.[n!]
              )
                due.push(s.alerts[n!]);
            out.number = apply(
              q,
              {
                action: a.action,
                desk: a.desk,
                current: a.current,
                n: a.action === "remove" && Number.isInteger(a.n) ? a.n : 0,
              },
              now,
            );
            if (a.action === "close") {
              this.cache = undefined;
              delete s.undo;
              delete s.alerts;
              for (const {
                arrival,
                start,
                ended,
                called,
                state,
                range,
              } of Object.values(q.tickets)) {
                const record = { arrival, start, ended, called, state, range };
                this.ctx.storage.sql.exec(
                  "INSERT INTO timings VALUES(?,?)",
                  arrival,
                  JSON.stringify(record),
                );
                if (state === "done") s.history.push(record as Ticket);
              }
              s.history = s.history.slice(-100);
              s.q = empty(q.slots.length, q.day);
            }
          }
        }
      }
    }
    if (login) {
      const value = secret();
      s.sessions[hash(value)] = now + 7 * day;
      headers.set(
        "Set-Cookie",
        "desk=" +
          value +
          "; Path=" +
          path +
          "; HttpOnly; Secure; SameSite=Strict; Max-Age=604800",
      );
    }
    this.prune(s, now);
    this.forecast(s, now);
    due.push(...this.calls(s));
    this.write("shop", s);
    this.write(receipt, true, now + 90 * day);
    if (login || (s.sessions[session] > now && deskActions.includes(a.action)))
      Object.assign(out, this.view(s, { role: "desk", auth: session }, now));
    return { s, response: Response.json(out, { headers }), due };
  }
  // Who must be told now. Each customer hears "soon" once and "called" once.
  calls(s: Shop) {
    const due: string[] = [];
    for (const [k, endpoint] of Object.entries(s.alerts ?? {})) {
      const t = s.q.tickets[Number(k)];
      if (!t || t.state === "done" || t.state === "cancelled") {
        delete s.alerts![Number(k)];
        continue;
      }
      const ahead = s.q.line.indexOf(t.n);
      const news =
        t.state === "called"
          ? "called"
          : t.state === "waiting" && ahead <= 2 && !t.told
            ? "soon"
            : t.told;
      if (news !== t.told) due.push(endpoint);
      t.told = news;
    }
    return due;
  }
  async ticket(a: Cmd, s: Shop, now: number) {
    const peer = { role: "ticket", auth: hash(a.token!) };
    if (a.action === "peek") return Response.json(this.view(s, peer, now));
    const t = Object.values(s.q.tickets).find((x) => x.token === peer.auth);
    check(t && ["waiting", "called", "no_show"].includes(t.state), "stale");
    if (a.action === "pushkey") return await this.signer("pushkey");
    check(pushable(a.endpoint, this.env.PUSH_TEST));
    s.alerts = { ...s.alerts, [t.n]: a.endpoint };
    // Already close: the page says so, no need to send it again.
    this.calls(s);
    this.write("shop", s);
    return Response.json({});
  }
  signer(path: string, body?: object) {
    return this.env.SHOPS.get(this.env.SHOPS.idFromName("push-keys")).fetch(
      internal + path,
      { method: "POST", body: JSON.stringify(body ?? {}) },
    );
  }
  async alert(due: string[], origin: string) {
    const site = origin.startsWith("https:") ? origin : "https://localhost";
    const signed: Record<string, string> = {};
    // The free plan allows 50 outgoing requests for each command.
    for (const endpoint of due.slice(0, 40)) {
      const audience = new URL(endpoint).origin;
      try {
        signed[audience] ??= (
          await (
            await this.signer("pushsign", { audience, site })
          ).json<{ authorization: string }>()
        ).authorization;
        const r = await fetch(endpoint, {
          method: "POST",
          headers: {
            Authorization: signed[audience],
            TTL: "900",
            Urgency: "high",
          },
          redirect: "manual",
          signal: AbortSignal.timeout(10000),
        });
        await r.body?.cancel();
        // The phone removed its permission.
        if (r.status === 404 || r.status === 410) this.forget(endpoint);
        else if (!r.ok) console.warn("alert refused", r.status);
      } catch (e) {
        console.warn("alert failed", e instanceof Error ? e.name : "");
      }
    }
  }
  forget(endpoint: string) {
    const s = this.read<Shop>("shop");
    if (!s?.alerts) return;
    for (const [k, v] of Object.entries(s.alerts))
      if (v === endpoint) delete s.alerts[Number(k)];
    this.write("shop", s);
  }
  forecast(s: Shop, now: number) {
    const q = s.q;
    const history = samples([...s.history, ...Object.values(q.tickets)]);
    s.learning = history.length < 20;
    s.ranges = q.paused
      ? []
      : predict(
          history,
          s.minutes,
          q.slots.map((n) =>
            n ? (clock(q, now) - q.tickets[n].called!) / 60000 : null,
          ),
          q.line.length,
        );
    if (!q.paused)
      q.line.forEach((n, i) => (q.tickets[n].range ??= s.ranges![i]));
  }
  prune(s: Shop, now: number) {
    s.history = s.history.filter((t) => t.arrival > now - 90 * day);
    for (const [k, v] of Object.entries(s.sessions))
      if (v <= now) delete s.sessions[k];
    if (s.undo && s.undo.until < now) delete s.undo;
  }
  allowed(s: Shop, p: Peer, now: number) {
    return p.role === "room"
      ? s.room === p.auth
      : p.role === "join" || p.role === "ticket" || s.sessions[p.auth] > now;
  }
  private cache?: { rows: Ticket[]; until: number };
  archived(now: number) {
    if (!this.cache || this.cache.until <= now) {
      const rows = this.ctx.storage.sql
        .exec("SELECT v FROM timings WHERE at>? ORDER BY at", now - 90 * day)
        .toArray()
        .map((r) => JSON.parse(String(r.v)) as Ticket);
      this.cache = { rows, until: (rows[0]?.arrival ?? now) + 90 * day };
    }
    return this.cache.rows;
  }
  view(s: Shop, p: Peer, now: number) {
    const { q, name } = s;
    const base = { name, open: q.open, paused: !!q.paused };
    if (p.role === "owner") {
      const records = this.archived(now);
      return {
        ...base,
        report: stats([...records, ...Object.values(q.tickets)]),
      };
    }
    if (p.role === "join") return base;
    if (p.role === "ticket") {
      const t = Object.values(q.tickets).find((x) => x.token === p.auth);
      if (!t) return { ...base, state: "closed" };
      const ahead = q.line.indexOf(t.n);
      return {
        ...base,
        range: s.ranges?.[ahead],
        learning: s.learning,
        n: t.n,
        state: t.state,
        ahead,
        desk: q.slots.indexOf(t.n) + 1,
        pass: ahead >= 0 && ahead < q.line.length - 1 && t.passes < 2,
        rejoin:
          t.state === "no_show" && !t.rejoined && now - t.missedAt! <= 1800000,
      };
    }
    const display = {
      ...base,
      slots: q.slots,
      line: q.line.slice(0, 5),
      code: code(s.key, now),
    };
    if (p.role === "room") return { ...display, scan: scan(s.key, now) };
    return {
      ...display,
      line: q.line,
      day: q.day,
      total: q.line.length,
      undo: !!s.undo && s.undo.until >= now,
      paired: !!s.room,
      roomVersion: s.room?.slice(0, 16),
    };
  }
  send(ws: WebSocket, s: Shop, now: number) {
    try {
      const peer = ws.deserializeAttachment() as Peer;
      if (!this.allowed(s, peer, now)) {
        ws.send(JSON.stringify({ error: "denied" }));
        ws.close(4003);
        return;
      }
      ws.send(JSON.stringify(this.view(s, peer, now)));
    } catch {
      ws.close(1011);
    }
  }
  broadcast(s: Shop) {
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) this.send(ws, s, now);
  }
  schedule(s: Shop) {
    const now = Date.now();
    const live = this.ctx
      .getWebSockets()
      .some((w) => ["desk", "room"].includes(w.deserializeAttachment()?.role));
    const next = Math.min(
      s.undo ? s.undo.until + 1 : Infinity,
      ...Object.values(s.q.tickets)
        .filter(
          (t) =>
            t.state === "no_show" &&
            !t.rejoined &&
            t.missedAt! + 1800000 >= now,
        )
        .map((t) => t.missedAt! + 1800001),
      live ? (Math.floor(now / period) + 1) * period : now + day,
      Number(
        this.ctx.storage.sql.exec("SELECT min(at) AS oldest FROM timings").one()
          .oldest || now,
      ) +
        90 * day,
    );
    void this.ctx.storage.setAlarm(Math.max(next, now + 1));
  }
  alarm() {
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets())
      if ((ws.deserializeAttachment() as Peer).role === "tv") ws.close(1000);
    this.ctx.storage.sql.exec(
      "DELETE FROM timings WHERE at<=?",
      now - 90 * day,
    );
    this.ctx.storage.sql.exec("DELETE FROM data WHERE expires<=?", now);
    const s = this.read<Shop>("shop");
    if (s) {
      this.prune(s, now);
      this.forecast(s, now);
      this.write("shop", s);
      this.broadcast(s);
      this.schedule(s);
    }
  }
  webSocketMessage(ws: WebSocket) {
    ws.close(1008);
  }
  webSocketClose(ws: WebSocket) {
    ws.close();
  }
}
