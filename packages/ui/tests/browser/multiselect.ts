import "./multiselect.css";
import "../../../../fonts/fonts.css";
import { createApp, h, ref } from "vue";
import { J3Multiselect, J3Provider, type J3SelectValue } from "../../src/index";

const topics = ["Releases", "Components", "Guides", "App themes"];
const colours = ["Red", "Rose", { label: "Mint", disabled: true }, "-", "Blue"];
function control(id: string, label: string, options: typeof colours, initial: string[], searchable = false, disabled = false) {
  const model = ref<J3SelectValue[]>(initial);
  return () => h(J3Multiselect, {
    id, label, options, searchable, disabled, modelValue: model.value,
    "onUpdate:modelValue": (value: J3SelectValue[]) => { model.value = value; },
  });
}

export function render(golden = false) {
  if (!J3Multiselect) throw new Error("Missing J3Multiselect");
  const selected = control("topics", "Topics", topics, topics.slice(0, 2), true);
  const empty = control("empty", "Colours", colours, []);
  const disabled = control("disabled", "Colours", colours, ["Red", "Rose"], false, true);
  const long = control("long", "Branch", Array.from({ length: 80 }, (_, n) => "Branch " + n), []);
  const labels = ["Release notes for the next version", "Guides"];
  const wrapped = control("wrapped", "Updates", labels, labels);
  document.getElementById("app")?.setAttribute("hidden", "");
  const host = document.body.appendChild(document.createElement("section"));
  createApp(() => h(J3Provider, { style: "position:absolute;inset:0;padding:16px" }, () => golden
    ? h("div", { class: "example-frame" }, [h("div", { class: "usage" }, [selected()])])
    : h("div", { style: "display:grid;gap:16px" }, [empty(), selected(), disabled(), long(), wrapped()]))).mount(host);
}
