import { command } from "./client";
import { lang, t } from "./lang";
// Home screen icon and alerts that arrive with the phone locked.
export const standalone =
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;
export const iphone =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1);
const able =
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
if ("serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js").catch(() => {});
export type Alerts = "on" | "off" | "iphone" | "blocked" | "missing";
let chosen = "";
export function alerts(token: string): Alerts {
  if (!able) return iphone && !standalone ? "iphone" : "missing";
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" &&
    (chosen || localStorage.alerts) === token
    ? "on"
    : "off";
}
export async function enable(key: string, token: string, name: string) {
  // Ask first: phones only allow this question right after a tap.
  if ((await Notification.requestPermission()) !== "granted") return;
  const { pub } = await command("pushkey", { token });
  const reg = await navigator.serviceWorker.ready;
  const options = {
    userVisibleOnly: true,
    applicationServerKey: Uint8Array.from(
      atob(pub!.replaceAll("-", "+").replaceAll("_", "/")),
      (c) => c.charCodeAt(0),
    ),
  };
  const sub = await reg.pushManager.subscribe(options).catch(async () => {
    // An old subscription made with another key blocks a new one.
    await (await reg.pushManager.getSubscription())?.unsubscribe();
    return reg.pushManager.subscribe(options);
  });
  const note: Record<string, string> = { key, token, name, lang };
  for (const k of [
    "soon",
    "called",
    "cancelled",
    "closed",
    "no_show",
    "desk",
    "ahead",
    "openit",
  ])
    note[k] = t(k);
  await (
    await caches.open("nouba")
  ).put("/__ticket", new Response(JSON.stringify(note)));
  await command("subscribe", { token, endpoint: sub.endpoint });
  chosen = localStorage.alerts = token;
  await reg.showNotification(name, {
    body: t("testalert"),
    icon: "/icon-192.png",
    badge: "/badge.png",
    tag: "nouba",
    lang,
  });
}
