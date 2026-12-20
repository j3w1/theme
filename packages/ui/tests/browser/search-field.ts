import { createApp, h, ref } from "vue";
import UI, { J3Field, J3Fieldset, J3Provider, J3SearchField } from "../../src/index";

// The J3SearchField states from the C1 inventory (row 11) with v1.38's States card specimens: "Search tokens" with the
// placeholder "Find a token", empty (Empty), "red" (With query), "red" loading (Loading) and "red" disabled (Disabled),
// plus the usage card's "focus.ring" with 12 results, read-only and invalid. Each sits in a 234 px cell like the v1.38
// state cells at 1440 px.
const cell = (child: unknown) => h("div", { class: "cell", style: "width: 234px" }, [child as never]);
const field = (id: string, props: Record<string, unknown>) => cell(h(J3SearchField, { class: id, label: "Search tokens", placeholder: "Find a token", modelValue: "red", ...props }));

// The keyboard journey's query is live, so typing shows in the model.
const query = ref("");
const searched = ref<string[]>([]);
const dialogEscapes = ref(0);

const target = document.body.appendChild(document.createElement("section"));
target.id = "search-fields";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => h(J3Provider, null, () => [
  h("div", { id: "states", style: "display: grid; gap: 24px; padding: 8px; justify-items: start" }, [
    field("sf-empty", { modelValue: "" }),
    field("sf-query", {}),
    field("sf-loading", { loading: true }),
    field("sf-disabled", { disabled: true }),
    field("sf-count", { modelValue: "focus.ring", count: 12 }),
    field("sf-readonly", { readonly: true }),
    field("sf-invalid", { error: "Too short." }),
  ]),
  // The journey sits in a box that counts the Escapes it receives, as an enclosing dialog would.
  h("div", { id: "journey", style: "width: 260px; display: grid; gap: 12px; padding: 8px", onKeydown: (event: KeyboardEvent) => { if (event.key === "Escape") dialogEscapes.value++; } }, [
    h("button", { id: "before", type: "button" }, "Before"),
    h(J3SearchField, {
      class: "j-query", label: "Search tokens", placeholder: "Find a token", modelValue: query.value, count: query.value ? 3 : undefined,
      "onUpdate:modelValue": (value: string) => { query.value = value; }, onSearch: (value: string) => { searched.value = [...searched.value, value]; },
    }),
    h("output", { id: "query-value" }, query.value),
    h("output", { id: "searched" }, searched.value.join("|")),
    h("output", { id: "escapes" }, String(dialogEscapes.value)),
    h(J3SearchField, { class: "j-disabled", label: "Locked", modelValue: "red", disabled: true }),
    h(J3Field, { label: "Filter components", hint: "Name or task." }, () => h(J3SearchField, { class: "j-filter", modelValue: "table" })),
    h(J3Fieldset, { legend: "Archived", disabled: true }, () => h(J3Field, { label: "Old filter" }, () => h(J3SearchField, { class: "j-archived", modelValue: "old" }))),
    h("button", { id: "after", type: "button" }, "After"),
  ]),
  field("sf-aria", { label: undefined, "aria-label": "Find via ARIA" }),
  h("span", { id: "sf-label" }, "Find by reference"),
  field("sf-ref", { label: undefined, "aria-labelledby": "sf-label" }),
])).use(UI).mount(target);
