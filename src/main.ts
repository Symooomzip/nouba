import type { Queue } from "./queue";
const [, role, key] = location.pathname.split("/");
const main = document.querySelector("main")!;
let q: Queue;
async function act(action: string) {
  const shop = key || crypto.randomUUID().replaceAll("-", "");
  const r = await fetch("/api/" + shop, {
    method: "POST",
    body: JSON.stringify({
      action,
      name: "Nouba",
      count: 1,
      desk: 1,
      current: q?.slots[0],
      id: crypto.randomUUID(),
    }),
  });
  if (!key && r.ok) location.href = "/desk/" + shop;
}
if (key) {
  const ws = new WebSocket("/api/" + key);
  ws.onmessage = (e) => {
    q = JSON.parse(e.data).q;
    main.textContent =
      "Calling " + q.slots.join(" ") + " • Waiting " + q.line.join(" ");
    for (const a of role === "desk"
      ? ["open", "next", "absent", "add", "pause", "resume", "close"]
      : role === "room"
        ? []
        : ["join"])
      button(a);
  };
} else button("create");
function button(a: string) {
  const b = document.createElement("button");
  b.textContent = a;
  b.onclick = () => act(a);
  main.appendChild(b);
}
