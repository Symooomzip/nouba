import "@fontsource-variable/archivo";
import "@fontsource-variable/noto-sans-arabic";
import "./style.css";
import QR from "qrcode";
import {
  role,
  shop,
  command,
  join,
  live,
  tv,
  token,
  fragment,
  save,
  storage,
  type View,
} from "./client";
import { t, lang, languages } from "./lang";
import { art, mark } from "./art";
import { alerts, enable, iphone, standalone } from "./alerts";
import { tour, iphoneSteps } from "./tour";
const main = document.querySelector("main")!,
  statusBar = document.querySelector("aside")!,
  header = document.querySelector("header")!;
const valid = /^[a-f0-9]{32}$/;
const key = valid.test(shop) ? shop : "";
const last = valid.test(localStorage.last) ? localStorage.last : "";
const mine = valid.test(localStorage.mine) ? localStorage.mine : "";
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const url = (page: string) => "/" + page + "/" + key;
const num = (n: number) => (n ? "A" + n : "—");
const link = (a: string, path: string, style = "") =>
  `<a class="${style}" href="${escape(path)}">${t(a)}</a>`;
const button = (a: string, style = "", disabled = false) =>
  `<button data-action="${a}" class="${style}" ${disabled ? "disabled" : ""}>${t(a)}</button>`;
const submit = (a: string) =>
  `<button class="primary">${t(a)} <span>→</span></button>`;
const input = (a: string, attrs = "") =>
  `<label>${t(a)}<input required name="${a}" ${attrs}></label>`;
const poster = (id: string) =>
  `<section class="poster"><strong>Nouba</strong><h2>${t("poster")}</h2><canvas data-qr="/join/${id}"></canvas><p>${t("ask")}</p></section>`;
let current: View | undefined,
  online = !key,
  busy = false,
  desk = Number(storage("desk")) || 1,
  pair = "",
  pairVersion: string | undefined,
  walk = 0,
  scanned = /^[a-f0-9]{32}$/.test(fragment) ? fragment : "",
  shown: View | undefined,
  ctx: AudioContext | undefined;
const sound = () => button(ctx ? "enabled" : "sound", "sound", !!ctx);
const notify = (vibrate = false) => {
  if (ctx)
    for (const [i, f] of [660, 880].entries()) {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        start = ctx.currentTime + i * 0.19;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.18, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.48);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(start);
      o.stop(start + 0.5);
    }
  if (vibrate) navigator.vibrate?.([200, 120, 200]);
};
async function wake() {
  if (document.visibilityState === "visible" && navigator.wakeLock)
    try {
      await navigator.wakeLock.request("screen");
    } catch {}
}
if (["ticket", "room"].includes(role)) {
  void wake();
  document.addEventListener("visibilitychange", wake);
}
header.innerHTML = `<a href="/" class="logo" dir="ltr">${mark}Nouba</a><nav dir="ltr">${languages.map((l, i) => `<button lang="${l}" aria-pressed="${lang === l}" data-lang="${l}">${["EN", "FR", "العربية", "الدارجة"][i]}</button>`).join("")}</nav><div id="signal"></div>`;
header.onclick = (e) => {
  const l = (e.target as HTMLElement).closest("button")?.dataset.lang;
  if (l) {
    localStorage.lang = l;
    location.reload();
  }
};
const signal = document.querySelector("#signal")!;
function connected(on: boolean) {
  online = on;
  signal.className = on ? "ok" : "off";
  signal.textContent = t(on ? "live" : "offline");
  lock();
}
function lock() {
  const submitButton = main.querySelector<HTMLButtonElement>("form button");
  if (submitButton)
    submitButton.disabled = busy || (role === "join" && !online);
  for (const b of main.querySelectorAll<HTMLButtonElement>(
    "button[data-action]",
  )) {
    if (
      ["login", "print", "sound", "enabled", "dismiss", "how"].includes(
        b.dataset.action!,
      )
    )
      continue;
    if (!online || busy) {
      if (!b.disabled) b.dataset.lock = "1";
      b.disabled = true;
    } else if (b.dataset.lock) {
      b.disabled = false;
      delete b.dataset.lock;
    }
  }
}
function html(body: string) {
  const focus = (document.activeElement as HTMLElement)?.dataset.action;
  main.innerHTML = body;
  if (focus)
    main
      .querySelector<HTMLButtonElement>('[data-action="' + focus + '"]')
      ?.focus({ preventScroll: true });
  for (const c of main.querySelectorAll<HTMLCanvasElement>("canvas"))
    void QR.toCanvas(c, location.origin + c.dataset.qr, {
      width: 440,
      margin: 3,
      color: { dark: "#132820" },
    });
  lock();
}
function credentials(r: { key: string; pin?: string; recovery?: string }) {
  localStorage.last = r.key;
  html(
    `<div class="setup"><section><h1>${t("ready")}</h1><p>${t("once")}</p><p>${t("pin")}<b class="pin" dir="ltr">${r.pin}</b></p><p>${t("backup")}<code dir="ltr">${r.recovery}</code></p>${link("desk", "/desk/" + r.key, "primary")} ${button("print")}</section>${poster(r.key)}</div>`,
  );
}
function home() {
  document.body.className = "home";
  html(
    `<section class="hero"><div><h1>${t("lead")}<br><em>${t("tag")}</em></h1><p>${t("intro")}</p><a class="primary" href="/create">${t("create")} <span>→</span></a>${last ? link("manage", "/desk/" + last, "manage") : ""}${mine ? link("ticket", "/ticket/" + mine, "manage") : ""}</div>${art}</section><div class="steps">${["scan", "track", "return"].map((a, i) => `<div><b>0${i + 1}</b>${t(a)}</div>`).join("")}</div>`,
  );
}
function create() {
  html(
    `<form class="sheet"><h1>${t("create")}</h1>${input("name", 'maxlength="60" autocomplete="organization"')}<label>${t("type")}<select name="type">${["barber", "clinic", "office", "other"].map((x) => '<option value="' + x + '">' + t(x) + "</option>").join("")}</select></label>${input("minutes", 'type="number" min="1" max="180" value="15"')}${input("desks", 'type="number" min="1" max="5" value="1"')}${submit("create")}</form>`,
  );
}
const strip = (s: View, moved: boolean, staff = false) =>
  `<div class="strip"><strong>${t("up")}</strong><div class="${moved ? "advance" : ""}" dir="ltr">${s.line.map((n) => (staff ? `<button data-action="remove" data-n="${n}" aria-label="${t("remove")} ${num(n)}">${num(n)} <span aria-hidden="true">×</span></button>` : "<b>" + num(n) + "</b>")).join("") || t("empty")}</div></div>`;
function room(s: View, moved: boolean) {
  return `<div class="room"><section><h1>${s.open ? (s.paused ? t("paused") : t("now")) : t("closed")}</h1><div class="calls ${s.slots.length > 2 ? "many" : ""}" aria-live="assertive">${s.slots.map((n, i) => `<div class="paper ${moved && n && current?.slots[i] !== n ? "burst" : ""}"><span>${t("desk")} ${i + 1}</span><b dir="ltr">${num(n)}</b></div>`).join("")}</div>${strip(s, moved)}</section><section class="qr"><h2>${t("poster")}</h2><canvas data-qr="${url("join")}#${s.scan}"></canvas><div>${t("code")} <b dir="ltr">${s.code}</b></div>${sound()}</section></div>`;
}
function bell() {
  const state = alerts(token);
  if (state === "on") return `<p class="told">${t("notified")}</p>${sound()}`;
  return (
    (state === "off" || state === "iphone"
      ? button("notify", "primary") + `<p>${t("keep")}</p>`
      : `<p>${t(state === "blocked" ? "blocked" : "noalert")}</p>`) + sound()
  );
}
function ticket(s: View) {
  const called = s.state === "called",
    waiting = s.state === "waiting";
  const label = called
    ? "called"
    : waiting && s.paused
      ? "paused"
      : waiting && s.ahead <= 2
        ? "soon"
        : s.state;
  return `<section class="ticket"><div class="paper ${called ? "called" : ""} ${called && current?.state !== "called" ? "burst" : ""}"><h1 aria-live="assertive">${t(label)}</h1><b class="number" dir="ltr">${num(s.n)}</b>
${waiting ? `<div class="stats"><div>${t("ahead")}<strong>${s.ahead}</strong></div><div>${t("wait")}<strong>${s.paused ? t("paused") : "<bdi>" + (s.range?.join("–") ?? "—") + "</bdi> " + t("min")}</strong>${!s.paused && s.learning ? t("learning") : ""}</div></div>` : called ? `<h2>${t("desk")} ${s.desk}</h2>` : ""}</div>
${waiting || called || s.rejoin ? bell() : ""}
${waiting ? button("pass", "", !s.pass) + button("cancel", "plain") : s.rejoin ? button("rejoin", "primary") : !called && s.open ? link("again", url("join"), "primary") : ""}</section>`;
}
function deskView(s: View, moved: boolean) {
  return `<div class="desk"><section><div class="row"><label>${t("desk")} <select id="desk">${s.slots.map((_, i) => `<option ${i + 1 === desk ? "selected" : ""}>${i + 1}</option>`).join("")}</select></label><div>${t("code")} <b dir="ltr" id="code">${s.code}</b></div></div>
<div class="counter" aria-live="polite">${t(s.open ? (s.paused ? "paused" : "now") : "closed")}<strong dir="ltr">${num(s.slots[desk - 1])}</strong></div>
${s.open ? button("next", "big", s.paused || (!s.total && !s.slots[desk - 1])) + `<div class="actions">${button("absent", "", s.paused || !s.slots[desk - 1])}${button("add")}${button(s.paused ? "resume" : "pause")}${button("undo", "", !s.undo)}</div>` : button("open", "big")}</section>
<section><h2>${t("waiting")} · ${s.total}</h2>${strip(s, moved, true)}<div class="tools">${link("owner", url("owner"))}${button("how")}${button("print")}${button("connect")}${button("pair")}${s.paired ? button("unpair") : ""}${button("logout")}${s.open ? button("close", "plain") : ""}</div>
${pair && s.paired && pairVersion === s.roomVersion ? `<a class="private" href="${pair}" target="_blank" rel="noreferrer">${pair}</a>` : ""}</section></div>${poster(key)}
${walk ? `<dialog open><h2>${t("walk")}</h2><strong class="number">A${walk}</strong>${button("dismiss")}</dialog>` : ""}`;
}
function render(s: View) {
  shown = s;
  if (s.error) {
    current = undefined;
    pair = "";
    walk = 0;
    signal.textContent = "";
    if (["desk", "owner"].includes(role))
      html(
        `<form class="sheet"><h1>${t("login")}</h1>${input("credential", 'type="password" maxlength="32" autocomplete="current-password"')}${submit("login")}</form>`,
      );
    else {
      if (role === "room" && localStorage.tv) {
        localStorage.removeItem("tv");
        location.replace("/tv");
      }
      html(t("denied"));
    }
    return;
  }
  const moved = s.slots?.some((n, i) => n && current && current.slots[i] !== n);
  if (role === "room" && moved) notify();
  const announcement = document.querySelector("footer")!;
  if (role === "room" && moved)
    announcement.textContent = s.slots
      .map((n, i) => (n ? num(n) + " " + t("desk") + " " + (i + 1) : ""))
      .join(" ");
  if (role === "ticket")
    announcement.textContent =
      s.state === "called"
        ? t("called") + " " + t("desk") + " " + s.desk
        : s.ahead === 2
          ? t("soon")
          : t(s.state);
  if (
    role === "ticket" &&
    current &&
    ((s.state === "called" && current.state !== "called") ||
      (s.state === "waiting" && s.ahead === 2 && current.ahead !== 2))
  )
    notify(true);
  if (role === "ticket" && ["waiting", "called"].includes(s.state)) {
    save("ticket", token);
    localStorage.mine = key;
  }
  const title = '<div class="shop" dir="auto">' + escape(s.name) + "</div>";
  if (role === "join") {
    if (!s.open || current?.open !== s.open)
      html(
        title +
          (s.open
            ? `<form class="sheet"><h1>${t("join")}</h1>${scanned ? "" : `<p>${t("ask")}</p>` + input("code", 'inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off"')}${submit("join")}${storage("ticket") || storage("pending") ? link("ticket", url("ticket")) : ""}</form>`
            : "<h1>" + t("closed") + "</h1>"),
      );
  } else
    html(
      title +
        (role === "desk"
          ? deskView(s, moved)
          : role === "room"
            ? room(s, moved)
            : role === "owner"
              ? owner(s)
              : ticket(s)),
    );
  if (role === "desk" && !current && !localStorage.tour) tour();
  current = s;
}
main.onchange = (e) => {
  const el = e.target as HTMLSelectElement;
  if (el.id === "desk") {
    desk = Number(el.value);
    save("desk", el.value);
    render(current!);
  }
};
async function run(fn: () => Promise<void>) {
  if (busy) return;
  busy = true;
  lock();
  statusBar.textContent = "";
  try {
    await fn();
  } catch (e) {
    const error = e instanceof Error ? e.message : "invalid";
    statusBar.textContent = t(error);
    if (error === "stale") location.reload();
  } finally {
    busy = false;
    lock();
  }
}
main.onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(
    new FormData(e.target as HTMLFormElement),
  ) as Record<string, string>;
  void run(async () => {
    if (role === "create")
      credentials(
        await command("create", {
          name: data.name,
          type: data.type,
          minutes: Number(data.minutes),
          count: Number(data.desks),
        }),
      );
    else if (role === "join") {
      if (!online) return;
      try {
        await join(scanned || data.code);
      } catch (e) {
        // The scan is too old: let them type the code now on the screen.
        if (scanned && e instanceof Error && e.message === "expired") {
          scanned = "";
          current = undefined;
          render(shown!);
        }
        throw e;
      }
    } else {
      const r = await command("login", data);
      if (r.pin) credentials(r);
      else location.reload();
    }
  });
};
main.onclick = (e) => {
  const el = (e.target as HTMLElement).closest("button");
  const a = el?.dataset.action;
  if (a === "next" && (e as MouseEvent).detail > 1) return;
  if (!a || el?.disabled) return;
  if (a === "print") {
    window.print();
    return;
  }
  if (a === "sound") {
    if (window.AudioContext) {
      ctx = new AudioContext();
      void ctx.resume();
      notify();
      render(current!);
    }
    return;
  }
  if (a === "how") {
    tour();
    return;
  }
  if (a === "notify") {
    if (alerts(token) === "iphone") iphoneSteps();
    else
      void run(async () => {
        await enable(key, token, current!.name);
        render(current!);
      });
    return;
  }
  if (a === "dismiss") {
    walk = 0;
    render(current!);
    return;
  }
  if (
    !online ||
    !current ||
    (a === "close" && !confirm(t("confirm"))) ||
    (a === "cancel" && !confirm(t("cancel") + "?")) ||
    (a === "remove" && !confirm(t("remove") + " " + num(Number(el.dataset.n))))
  )
    return;
  let number: string | undefined;
  if (a === "connect") {
    number = prompt(t("tvask").replace("{}", location.host + "/tv"))?.trim();
    if (!number) return;
  }
  const s = current;
  void run(async () => {
    const r = await command(a, {
      day: s.day,
      desk,
      current: s.slots?.[desk - 1],
      token: role === "ticket" ? token : undefined,
      n: Number(el.dataset.n) || undefined,
      code: number,
    });
    if (a === "connect") statusBar.textContent = t("tvdone");
    if (a === "pair") {
      pair = location.origin + url("room") + "#" + r.room;
      pairVersion = r.roomVersion;
    }
    if (a === "unpair" || a === "connect") pair = "";
    if (r.number) walk = r.number;
    if (["pair", "unpair", "connect", "add"].includes(a)) render(current!);
  });
};
document.body.className = role;
// An iPhone keeps the open page as the icon's address. Other phones start at
// the home page, which sends people to their own desk or ticket.
const inShop = ["desk", "ticket", "owner"].includes(role);
document.head.insertAdjacentHTML(
  "beforeend",
  `<link rel="manifest" href="/${iphone && inShop ? "page" : "app"}.webmanifest">`,
);
const installer = document.querySelector<HTMLElement>("#install")!;
function offer(ask: () => void) {
  if (standalone || (role && !inShop)) return;
  installer.innerHTML = `<button>${t("install")}</button>`;
  installer.onclick = ask;
}
if (iphone) offer(iphoneSteps);
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  offer(() => void (e as Event & { prompt(): Promise<void> }).prompt());
});
window.addEventListener("appinstalled", () => (installer.innerHTML = ""));
if (role === "" && location.search === "?app" && (last || mine))
  location.replace(last ? "/desk/" + last : "/ticket/" + mine);
if (role === "create") create();
else if (role === "tv") {
  if (localStorage.tv) location.replace(localStorage.tv);
  else
    tv((number) =>
      html(
        `<section class="sheet tv"><h1>${t("tvhead")}</h1><b class="pin" dir="ltr" aria-live="polite">${number || "······"}</b><p>${t("tvhow")}</p></section>`,
      ),
    );
} else if (key && ["desk", "room", "join", "ticket", "owner"].includes(role)) {
  if (role === "desk") localStorage.last = key;
  if (role === "ticket" && /^[a-f0-9]{64}$/.test(token) && !storage("ticket"))
    save("ticket", token);
  signal.textContent = t("loading");
  live(render, connected);
} else home();
function owner(s: View) {
  const r = s.report!;
  const row = (a: string, v: string | number) =>
    "<div><dt>" + t(a) + "</dt><dd>" + v + "</dd></div>";
  return `<section class="report"><h1>${t("owner")}</h1><p>${t("period")}</p><dl>
${row("served", r.served)}
${row("median", r.median === null ? t("nodata") : r.median + " " + t("min"))}
${row("left", r.left)}
${row("hours", r.hours.length ? r.hours.map(([h, n]) => "<bdi>" + h + ":00 (" + n + ")</bdi>").join(" · ") : t("nodata"))}
${row("accuracy", r.scored < 5 ? t("nodata") : Math.round((100 * r.inside) / r.scored) + "% <bdi>(" + r.inside + "/" + r.scored + ")</bdi>")}
</dl><p>${t("sample")}</p>${link("desk", url("desk"))}</section>`;
}
