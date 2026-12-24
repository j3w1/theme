import { createApp, h, reactive, ref, vShow, withDirectives } from "vue";
import UI, { J3Dialog, J3Field, J3Provider, J3Switch, J3TextField } from "../../src/index";

// #236 (A265): switches whose busy word goes to the one status their app shares. window.setBusy starts and ends a
// switch's loading, and window.mountSecondApp mounts a loading switch or text field in an app of its own.
// window.openSaving opens a J3Dialog whose switch is loading already; window.reveal shows or hides a v-show switch and
// sets its loading in the same tick.
const busy = reactive<Record<string, boolean>>({});
const api = window as unknown as {
  setBusy: (id: string, value: boolean) => void;
  openSaving: (value: boolean) => void;
  reveal: (shown: boolean, loading: boolean) => void;
  mountSecondApp: (kind: "switch" | "field") => Promise<(string | null)[]>;
};
const dialogOpen = ref(false);
const revealed = ref(false);
api.openSaving = value => { dialogOpen.value = value; };
api.reveal = (shown, loading) => { revealed.value = shown; busy.reveal = loading; };
api.setBusy = (id, value) => { busy[id] = value; };
const toggle = (id: string, label: string) => h(J3Switch, { id, label, loading: Boolean(busy[id]), modelValue: true });

const target = document.body.appendChild(document.createElement("section"));
target.id = "busy-switches";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { style: "width: 320px; display: grid; justify-items: start; gap: 12px; padding: 8px" }, [
    toggle("mail", "Mail"),
    toggle("chat", "Chat"),
    h(J3Field, { class: "in-field", label: "Auto-save", hint: "Saves every change." }, () => h(J3Switch, { class: "field-switch", loading: Boolean(busy.field) })),
    h("div", { style: "display: none" }, [toggle("hidden", "Hidden")]),
    withDirectives(h("div", { id: "reveal-row" }, [toggle("reveal", "Reveal")]), [[vShow, revealed.value]]),
    h("div", { id: "panel", popover: "manual" }, [toggle("panelled", "Panelled")]),
  ]),
  h(J3Dialog, { open: dialogOpen.value, title: "Settings", "onUpdate:open": (value: boolean) => { dialogOpen.value = value; } }, () => h(J3Switch, { label: "Sync", loading: true })),
  h("dialog", { id: "dialog" }, [toggle("inside", "Inside")]),
])).use(UI).mount(target);

api.mountSecondApp = async kind => {
  const second = document.body.appendChild(document.createElement("section"));
  createApp(() => h(J3Provider, null, () => (kind === "switch" ? h(J3Switch, { label: "Backup", loading: true }) : h(J3TextField, { label: "Backup", loading: true })))).use(UI).mount(second);
  const read = () => (kind === "switch" ? [...document.querySelectorAll(".j3-live-status")].at(-1) : second.querySelector("[role='status']"))!.textContent;
  const atMount = read();
  const nextFrame = await new Promise<string | null>(resolve => requestAnimationFrame(() => resolve(read())));
  return [atMount, nextFrame];
};
