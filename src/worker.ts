import { apply, empty, check, type Queue, type Action } from "./queue";
type Env = { SHOPS: DurableObjectNamespace; ASSETS: Fetcher };
export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) {
      const res = await env.ASSETS.fetch(req).then(
        (r) => new Response(r.body, r),
      );
      res.headers.set(
        "Content-Security-Policy",
        "default-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      );
      res.headers.set("Referrer-Policy", "no-referrer");
      return res;
    }
    if (req.headers.get("Origin") !== url.origin)
      return new Response(null, { status: 403 });
    const key = url.pathname.slice(5);
    if (!/^[a-f0-9]{32}$/.test(key)) return new Response(null, { status: 404 });
    return env.SHOPS.get(env.SHOPS.idFromName(key)).fetch(req);
  },
};
type Shop = { name: string; q: Queue };
export class ShopQueue {
  constructor(private ctx: DurableObjectState) {
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS data(k TEXT PRIMARY KEY,v TEXT)",
    );
  }
  read<T>(key: string): T | undefined {
    const row = this.ctx.storage.sql
      .exec("SELECT v FROM data WHERE k=?", key)
      .toArray()[0];
    return row && JSON.parse(String(row.v));
  }
  write(key: string, value: unknown) {
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO data VALUES(?,?)",
      key,
      JSON.stringify(value),
    );
  }
  async fetch(req: Request) {
    try {
      if (req.headers.get("Upgrade") === "websocket") {
        const s = this.read<Shop>("shop");
        check(s);
        const [client, ws] = Object.values(new WebSocketPair());
        this.ctx.acceptWebSocket(ws);
        ws.send(JSON.stringify(s));
        return new Response(null, { status: 101, webSocket: client });
      }
      const a = await req.json<
        Action & { id: string; name: string; count: number }
      >();
      check(typeof a.id === "string");
      const s = this.ctx.storage.transactionSync(() => {
        let shop = this.read<Shop>("shop");
        if (this.read(a.id)) return shop;
        if (!shop) {
          check(a.action === "create" && a.count >= 1 && a.count <= 5);
          shop = { name: a.name, q: empty(a.count) };
        } else apply(shop.q, a, Date.now());
        this.write("shop", shop);
        this.write(a.id, true);
        return shop;
      });
      for (const ws of this.ctx.getWebSockets()) ws.send(JSON.stringify(s));
      return Response.json(s);
    } catch {
      return Response.json({ error: "invalid" }, { status: 400 });
    }
  }
  webSocketMessage(ws: WebSocket) {
    ws.close(1008);
  }
  webSocketClose(ws: WebSocket) {
    ws.close();
  }
}
