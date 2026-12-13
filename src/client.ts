export type View = {
  report?: import("./owner").Report;
  name: string;
  day: number;
  open: boolean;
  paused: boolean;
  slots: number[];
  line: number[];
  code: string;
  scan?: string;
  total: number;
  undo: boolean;
  paired: boolean;
  roomVersion?: string;
  n: number;
  state: string;
  desk: number;
  ahead: number;
  pass: boolean;
  rejoin: boolean;
  error?: string;
  range?: number[];
  learning?: boolean;
};
export const [, role = "", shop = ""] = location.pathname.split("/");
export const fragment = location.hash.slice(1);
const random = () =>
  crypto.randomUUID().replaceAll("-", "") +
  crypto.randomUUID().replaceAll("-", "");
export const storage = (k: string) => localStorage.getItem(shop + k) || "";
export function save(k: string, v: string) {
  localStorage.setItem(shop + k, v);
}
export const token =
  fragment || storage(role) || (role === "ticket" ? storage("pending") : "");
export async function command(
  action: string,
  fields: Record<string, unknown> = {},
) {
  const key = shop || random().slice(0, 32);
  const body = { action, id: crypto.randomUUID(), ...fields };
  const res = await fetch("/api/" + key, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  const data = (await res.json()) as View & {
    room?: string;
    pin?: string;
    recovery?: string;
    pub?: string;
    number?: number;
  };
  if (!res.ok) throw Error(data.error || "invalid");
  return { ...data, key };
}
export async function join(code: string) {
  if (!storage("browser")) save("browser", random());
  const next = storage("pending") || random();
  save("pending", next);
  try {
    await command("join", { code, browser: storage("browser"), token: next });
  } catch (e) {
    if (e instanceof Error && e.message === "active" && storage("ticket")) {
      location.href = "/ticket/" + shop;
      return;
    }
    throw e;
  }
  save("ticket", next);
  save("pending", "");
  location.href = "/ticket/" + shop + "#" + next;
}
// The TV shows a short code. When staff type it, the private room link arrives here.
export function tv(show: (code: string) => void) {
  let delay = 1000;
  const ws = () => {
    const sock = new WebSocket(
      location.origin.replace(/^http/, "ws") + "/api/tv",
      ["tv"],
    );
    sock.onmessage = (e) => {
      const r = JSON.parse(e.data) as {
        code?: string;
        key?: string;
        room?: string;
      };
      if (r.code) {
        delay = 1000;
        show(r.code);
      } else {
        localStorage.tv = "/room/" + r.key + "#" + r.room;
        sock.onclose = null;
        location.replace(localStorage.tv);
      }
    };
    sock.onclose = () => {
      show("");
      setTimeout(ws, delay);
      delay = Math.min(delay * 2, 300000);
    };
  };
  ws();
}
export function live(
  update: (s: View) => void,
  connection: (online: boolean) => void,
) {
  let delay = 500,
    ws: WebSocket | undefined,
    timer: number,
    denied = false;
  function connect() {
    clearTimeout(timer);
    if (!navigator.onLine) {
      connection(false);
      return;
    }
    if (denied || (ws && ws.readyState < 2)) return;
    const sock = (ws = new WebSocket(
      location.origin.replace(/^http/, "ws") + "/api/" + shop,
      [
        role,
        ...(["ticket", "room"].includes(role) && /^[a-f0-9]{64}$/.test(token)
          ? [token]
          : []),
      ],
    ));
    sock.onmessage = (e) => {
      if (ws !== sock) return;
      const s = JSON.parse(e.data) as View;
      denied = !!s.error;
      delay = 500;
      connection(!denied);
      update(s);
    };
    sock.onclose = () => {
      if (ws !== sock || denied) return;
      connection(false);
      timer = window.setTimeout(connect, delay);
      delay = Math.min(delay * 2, 20000);
    };
  }
  window.addEventListener("offline", () => {
    connection(false);
    ws?.close();
  });
  window.addEventListener("online", connect);
  window.addEventListener("pageshow", connect);
  window.addEventListener("pagehide", () => ws?.close());
  connect();
}
