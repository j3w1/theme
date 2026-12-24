import "../../../../fonts/fonts.css";
import { createApp, h, ref } from "vue";
import UI, { J3AppBar, J3Provider, J3WorkspaceSwitcher, type J3WorkspaceSwitcherItem } from "../../src/index";

// v1.38's two example items, and a longer list for the phone sheet's filter.
const two: J3WorkspaceSwitcherItem[] = [{ id: "work", label: "Workboard" }, { id: "trade", label: "Trade · /trade" }];
const many: J3WorkspaceSwitcherItem[] = [...two, { id: "library", label: "Library", disabled: true }, { id: "finance", label: "Finance" },
  { id: "archive", label: "Archive" }, { id: "atelier", label: "Atelier" }];

const events = ref<string[]>([]);
const switcher = (id: string, items: J3WorkspaceSwitcherItem[], extra: { held?: boolean; disabled?: boolean } = {}) => {
  const current = ref<string | number>("work");
  return () => h(J3WorkspaceSwitcher, {
    id, items, modelValue: current.value, disabled: extra.disabled,
    "onUpdate:modelValue": (value: string | number) => {
      events.value.push(`${id} key ${value}`);
      if (!extra.held) current.value = value;
    },
    onSelect: item => events.value.push(`${id} select ${typeof item === "object" ? item.label : item}`),
  });
};
const example = switcher("example", two);
const list = switcher("list", many);
const held = switcher("held", two, { held: true });
const disabled = switcher("disabled", two, { disabled: true });
const inBar = switcher("in-bar", two);
const barWidth = ref(900);
(window as unknown as { setBarWidth: (px: number) => void }).setBarWidth = px => { barWidth.value = px; };

document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => h("div", { id: "switchers", style: "display:grid;gap:16px;padding:16px" }, [
  example(), list(), held(), disabled(),
  h("div", { id: "bar", style: `width:${barWidth.value}px;max-width:100%` }, [
    h(J3AppBar, { brand: "j3w1 / app" }, { default: () => inBar() }),
  ]),
  h("output", { id: "events" }, events.value.join("\n")),
]))).use(UI).mount(document.body.appendChild(document.createElement("section")));
