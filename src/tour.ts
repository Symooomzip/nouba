import { t } from "./lang";
// Shown once on the first visit to the desk, and again from "How it works".
const steps = [
  "open",
  "print",
  "next",
  "absent",
  "add",
  "remove",
  "pause",
  "undo",
  "connect",
  "owner",
  "close",
];
const guide = document.querySelector<HTMLDialogElement>("#guide")!;
export function tour() {
  let i = 0;
  const show = () => {
    const step = steps[i],
      [what, why] = t("tour_" + step).split("~"),
      last = i === steps.length - 1;
    guide.innerHTML = `<div class="row"><span dir="ltr">${i + 1} / ${steps.length}</span><button class="plain" data-go="end">${t("skip")}</button></div>
<div class="sample ${step === "next" || step === "open" ? "big" : ""}" aria-hidden="true">${step === "remove" ? '<bdi dir="ltr">A5</bdi> ×' : t(step)}</div>
<h2>${t(step)}</h2><p>${what}</p><p class="why"><b>${t("why")}</b> ${why}</p>
<div class="row"><button data-go="-1" ${i ? "" : "disabled"}>${t("back")}</button><button class="primary" data-go="1" autofocus>${t(last ? "start" : "onward")}</button></div>`;
    guide.querySelector<HTMLElement>("[autofocus]")!.focus();
  };
  guide.onclick = (e) => {
    const go = (e.target as HTMLElement).closest("button")?.dataset.go;
    if (!go) return;
    i += Number(go) || steps.length;
    if (i < steps.length) show();
    else guide.close();
  };
  guide.onclose = () => (localStorage.tour = "1");
  guide.className = "guide";
  show();
  guide.showModal();
}
export function iphoneSteps() {
  guide.className = "guide";
  guide.innerHTML = `<h2>${t("ios")}</h2><ol><li>${t("ios1")} <svg width="20" height="24" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9H2v13h16V9h-4M10 15V2M6 6l4-4 4 4"/></svg></li><li>${t("ios2")}</li><li>${t("ios3")}</li></ol><button class="primary" autofocus>${t("dismiss")}</button>`;
  guide.onclose = null;
  guide.onclick = (e) => {
    if ((e.target as HTMLElement).closest("button")) guide.close();
  };
  guide.showModal();
}
