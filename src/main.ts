import { role, shop, command, join, live, token, type View } from "./client";
const main = document.querySelector("main")!;
let online = false;
function button(a: string, fn: () => Promise<unknown>) {
  const b = document.createElement("button");
  b.textContent = a;
  b.onclick = () => {
    b.disabled = true;
    fn()
      .catch((e) => alert(e.message))
      .finally(() => (b.disabled = false));
  };
  main.appendChild(b);
}
if (!shop)
  button("create", async () => {
    const r = await command("create", {
      name: prompt("Name"),
      type: "barber",
      count: 1,
      minutes: 10,
    });
    alert(r.pin + " " + r.recovery);
    location.href = "/desk/" + r.key;
  });
else
  live(render, (on) => {
    online = on;
    document.querySelector("aside")!.textContent = on
      ? ""
      : "Offline, last update";
    for (const b of document.querySelectorAll("button")) b.disabled = !on;
  });
function render(s: View) {
  main.textContent = JSON.stringify(s);
  if (s.error) {
    if (role === "desk")
      button("login", async () => {
        await command("login", { credential: prompt("PIN") });
        location.reload();
      });
    return;
  }
  if (role === "join") button("join", () => join(prompt("Code") || ""));
  for (const action of role === "desk"
    ? [
        "open",
        "next",
        "absent",
        "add",
        "pause",
        "resume",
        "undo",
        "close",
        "pair",
        "unpair",
        "logout",
      ]
    : role === "ticket"
      ? ["pass", "cancel", "rejoin"]
      : [])
    button(action, async () => {
      if (!online) return;
      const r = await command(action, {
        day: s.day,
        desk: 1,
        current: s.slots?.[0],
        token,
      });
      if (r.room) alert(location.origin + "/room/" + shop + "#" + r.room);
    });
}
