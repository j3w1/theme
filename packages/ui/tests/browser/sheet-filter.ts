import { createApp, h, ref } from "vue";
import { J3Menu, J3Multiselect, J3Provider, J3Select } from "../../src/index";

export function render(component: string) {
  const picked = ref("");
  function control(id: string, count: number, searchable = false) {
    const options = ["April", "May", "June", "July", "August"].slice(0, count);
    const props = { label: id, searchable };
    const select = (option: unknown) => { picked.value = String(option); };
    return h("div", { id }, [
      component === "j3menu"
        ? h(J3Menu, { ...props, items: options, onSelect: item => select(item.label) })
        : component === "j3select"
          ? h(J3Select, { ...props, options, onSelect: select })
          : h(J3Multiselect, { ...props, options, onSelect: select }),
    ]);
  }
  document.getElementById("app")?.setAttribute("hidden", "");
  const host = document.body.appendChild(document.createElement("section"));
  createApp(() => h(J3Provider, null, () => [
    control("four", 4), control("five", 5), control("explicit", 4, true),
    h("output", { id: "picked" }, picked.value),
  ])).mount(host);
}
