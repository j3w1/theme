import { createApp, h, reactive } from "vue";
import UI, { J3Field, J3Provider, J3Switch } from "../../src/index";

// #236 (A265): switches whose busy word goes to the one status their app shares. window.setBusy starts and ends a
// switch's loading, and window.mountSecondApp mounts a loading switch in an app of its own.
const busy = reactive<Record<string, boolean>>({});
const api = window as unknown as {
  setBusy: (id: string, value: boolean) => void;
  mountSecondApp: () => Promise<(string | null)[]>;
};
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
    h("div", { id: "panel", popover: "manual" }, [toggle("panelled", "Panelled")]),
  ]),
  h("dialog", { id: "dialog" }, [toggle("inside", "Inside")]),
])).use(UI).mount(target);

api.mountSecondApp = async () => {
  const second = document.body.appendChild(document.createElement("section"));
  createApp(() => h(J3Provider, null, () => h(J3Switch, { label: "Backup", loading: true }))).use(UI).mount(second);
  const read = () => [...document.querySelectorAll(".j3-live-status")].at(-1)!.textContent;
  const atMount = read();
  const nextFrame = await new Promise<string | null>(resolve => requestAnimationFrame(() => resolve(read())));
  return [atMount, nextFrame];
};
