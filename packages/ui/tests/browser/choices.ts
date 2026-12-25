import { createApp, h, nextTick, reactive, type Component } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3RadioGroup, J3Segmented, type J3ChoiceItem } from "../../src/index";

export function mountChoices(segmented: boolean) {
  const Group: Component = segmented ? J3Segmented : J3RadioGroup;
  const state = reactive({
    items: [{ label: "Locked", disabled: true }, "One", "Two", "Three"] as J3ChoiceItem[],
    modelValue: "Two", disabled: false, events: [] as string[],
  });
  Object.assign(window, { choices: state, async removeAndFocusBefore() {
    state.items.pop();
    await nextTick();
    document.getElementById("before")!.focus();
  }, async reorderAndFocusBody() {
    state.items.push(...state.items.splice(1, 1));
    await nextTick();
    document.body.tabIndex = -1;
    document.body.focus();
  }, async reorderAndRemoveBody() {
    state.items.push(...state.items.splice(1, 1));
    await nextTick();
    const body = document.body;
    body.remove();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const missing = document.body === null;
    document.documentElement.append(body);
    return missing;
  }, async reorderAndFocus(id: string, name: string) {
    state.items.push(...state.items.splice(1, 1));
    await nextTick();
    [...document.querySelectorAll<HTMLElement>(`[data-id="${id}"] [role="radio"]`)]
      .find(button => button.textContent?.trim() === name)!.focus();
  } });
  const group = (attrs: Record<string, unknown>) => h(Group, {
    items: state.items, modelValue: state.modelValue, disabled: state.disabled, ...attrs,
    "onUpdate:modelValue": (value: string) => { state.events.push(value); state.modelValue = value; },
    onSelect: () => state.events.push("select"),
  });
  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  createApp(() => h(J3Provider, null, () => [
    h("button", { id: "before" }, "Before"),
    h(J3Field, { label: "Urgency", error: "Pick an urgency" }, () =>
      group({ "data-id": "field", "aria-label": "Ignored", "aria-labelledby": "external" })),
    h("button", { id: "after" }, "After"),
    h("span", { id: "external" }, "Delivery"),
    group({ "data-id": "reference", "aria-labelledby": "external" }),
    group({ "data-id": "direct", "aria-label": "Schedule" }),
    h(J3Fieldset, { legend: "Locked", disabled: true }, () => group({ label: "Mode", "data-id": "locked" })),
    h("div", { style: segmented ? "width:120px" : "max-width:100%" }, [
      group({ "data-id": "long", label: "Publicación", items: segmented
        ? ["Internacionalización", "Hoy", "Ayer"] : ["Ahora", "Programar para más tarde", "Mantener como borrador"] }),
    ]),
  ])).use(UI).mount(target);
}
