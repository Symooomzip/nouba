export type View = {
  name: string;
  day: number;
  open: boolean;
  paused: boolean;
  slots: number[];
  line: number[];
  code: string;
  total: number;
  undo: boolean;
  paired: boolean;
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
export const token = fragment || storage(role);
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
    signal: AbortSignal.timeout(12000),
  });
  const data = (await res.json()) as View & {
    room?: string;
    pin?: string;
    recovery?: string;
    number?: number;
  };
  if (!res.ok) throw Error(data.error || "invalid");
  return { ...data, key };
}
export async function join(code: string) {
  if (!storage("browser")) save("browser", random());
  const next = storage("pending") || random();
  save("pending", next);
  await command("join", { code, browser: storage("browser"), token: next });
  save("ticket", next);
  save("pending", "");
  location.href = "/ticket/" + shop + "#" + next;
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
    if (denied || !navigator.onLine || (ws && ws.readyState < 2)) return;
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
