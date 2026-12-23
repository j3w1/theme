import { createApp, h, nextTick, reactive, ref } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3Segmented, type J3SegmentedProps } from "../../src/index";

// The J3Segmented states from the C1 inventory (row 17) with v1.38's specimen segments (View: All, New, Changed), each
// bound with v-model so real presses and keys change them; every update is recorded in window.segmentedEvents. Also
// J3Segmented inside a J3Field and a disabled J3Fieldset, balanced wrapping in a narrow box, and a keyboard journey.
const events: string[] = [];
(window as unknown as { segmentedEvents: string[] }).segmentedEvents = events;
const values = reactive<Record<string, string | number | undefined>>({
  default: "All", "disabled-option": "All", "disabled-group": "All", field: "Open", fieldset: "Open", wrapped: "In review", journey: "Two",
});
const segmented = (id: string, props: J3SegmentedProps = {}) => h(J3Segmented, {
  "data-id": id, label: "View", items: ["All", "New", "Changed"], ...props, modelValue: values[id],
  "onUpdate:modelValue": (value: string | number) => { events.push(`${id}:${value}`); values[id] = value; },
});

const target = document.body.appendChild(document.createElement("section"));
target.id = "segmented";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; justify-items: start; gap: 16px; padding: 8px" }, [
    segmented("default"),
    segmented("disabled-option", { items: ["All", "New", { label: "Changed", disabled: true }] }),
    segmented("disabled-group", { disabled: true }),
  ]),
  h("div", { id: "wired", style: "width: 320px; display: grid; gap: 16px; padding: 8px" }, [
    h(J3Field, { label: "Issues", hint: "Archived issues are read-only.", required: true }, () => segmented("field", { label: undefined, items: ["Open", "Closed"] })),
    h(J3Fieldset, { legend: "Locked", disabled: true }, () => segmented("fieldset", { label: "Filter", items: ["Open", "Closed"] })),
  ]),
  // Four segments that do not fit in 220 px: two balanced rows of two.
  h("div", { id: "narrow", style: "width: 220px; padding: 8px" }, [
    segmented("wrapped", { label: "4 options", items: ["All items", "Open", "In review", "Archived"] }),
  ]),
  // The keyboard journey: a button, the group (its chosen segment the one stop; the disabled one skipped), a button after.
  h("div", { id: "journey", style: "display: grid; justify-items: start; gap: 8px; padding: 8px" }, [
    h("button", { id: "before", type: "button" }, "Before"),
    segmented("journey", { label: "Order", items: ["One", "Two", { label: "Three", disabled: true }, "Four"] }),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
])).use(UI).mount(target);

// #277: a wrapper that turns the direction in the same patch that replaces the options, then alone.
export function mountTurned() {
  const host = document.body.appendChild(document.createElement("section"));
  host.id = "turned";
  const state = reactive({ dir: "ltr", items: ["One", "Two", "Three"] });
  createApp(() => h("div", { dir: state.dir, style: "width: 450px" },
    h(J3Segmented, { label: "Turned", items: state.items, modelValue: "Three", style: "width: 440px" }))).use(UI).mount(host);
  return (next: Partial<typeof state>) => { Object.assign(state, next); };
}

// #277: a group whose options change while One has focus. after runs right after the patch, as a page's nextTick does.
export function mountPatched() {
  const host = document.body.appendChild(document.createElement("section"));
  host.id = "patched";
  const items = ref(["One", "Two", "Three", "Four"]);
  createApp(() => h(J3Segmented, { label: "Patched", items: items.value, modelValue: "One" })).use(UI).mount(host);
  return async (next: string[], after: () => void) => {
    items.value = next;
    await nextTick();
    after();
    // Past the group's own recovery.
    await new Promise(resolve => setTimeout(resolve));
  };
}
