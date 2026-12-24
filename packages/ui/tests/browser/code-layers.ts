import { createApp, h, ref } from "vue";
import UI, { J3Code, J3Dialog, J3Drawer, J3Popover, J3Provider } from "../../src/index";

const dialog = ref(false);
const drawer = ref(false);
const code = (id: string) => h(J3Code, { id, lang: "text", label: "notes.txt", text: "Pickup at the north gate" });

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));

createApp(() =>
  h(J3Provider, null, () => [
    h("button", { type: "button", id: "open-dialog", onClick: () => { dialog.value = true; } }, "Open dialog"),
    h("button", { type: "button", id: "open-drawer", onClick: () => { drawer.value = true; } }, "Open drawer"),
    h(J3Popover, { label: "Open popover" }, { default: () => code("code-popover") }),
    h(J3Dialog, { title: "Notes", open: dialog.value, "onUpdate:open": (open: boolean) => { dialog.value = open; } }, { default: () => code("code-dialog") }),
    h(J3Drawer, { title: "Notes", open: drawer.value, "onUpdate:open": (open: boolean) => { drawer.value = open; } }, { default: () => code("code-drawer") }),
  ]),
).use(UI).mount(host);
