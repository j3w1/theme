import { createApp, h, ref } from "vue";
import J3w1UI, { J3Button, J3Cluster, J3CopyButton, J3Provider } from "../../src/index";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "copies";
const standalone = () => h(J3Provider, { style: "padding:16px" }, () =>
  [false, true].flatMap(showLabel => [undefined, "copied", "error", "disabled"].map(state =>
    h("div", { style: "padding:8px" }, h(J3CopyButton, {
      id: (showLabel ? "label-" : "icon-") + (state ?? "rest"),
      text: showLabel ? "# Page" : "var(--color-v5-primary)",
      label: showLabel ? "Copy page as Markdown" : "Copy token", showLabel,
      disabled: state === "disabled", state: state === "copied" || state === "error" ? state : undefined,
    })),
  )),
);

const scenario = new URLSearchParams(location.search).get("copy");
if (scenario === "reduce") {
  createApp(() => [h(J3CopyButton, { state: "copied" }), h(J3CopyButton, { state: "error" })])
    .use(J3w1UI, { motion: "reduce" }).mount(target);
} else if (scenario === "field") {
  createApp(() => h(J3Provider, null, () => h(J3CopyButton, { value: "pnpm test" }))).mount(target);
} else if (scenario === "last") {
  // #403: the app's only copy button leaves as soon as it has copied.
  const shown = ref(true);
  createApp(() => shown.value ? h(J3CopyButton, { text: "once", onCopy: () => { shown.value = false; } }) : h("p", "Done")).mount(target);
} else if (scenario === "siblings") {
  // #403: the second modal opens beside the first one, not inside it.
  createApp(() => ["first", "second"].map(id => h("dialog", { id }, [h(J3CopyButton, { text: id }), h("button", "Other")]))).mount(target);
  for (const id of ["first", "second"]) (document.getElementById(id) as HTMLDialogElement).showModal();
} else if (scenario === "dialog" || scenario === "popover") {
  const mounted = ref(true);
  const overlay = (id: string, dialog: boolean, children: ReturnType<typeof h>[]) =>
    h(dialog ? "dialog" : "div", { id, popover: dialog ? undefined : "manual" }, children);
  createApp(() => overlay("outer", scenario === "popover", [
    h(J3CopyButton, { text: "outside" }),
    ...(mounted.value ? [overlay("inner", scenario === "dialog", [
      h(J3CopyButton, { text: "inside" }),
      h("button", { id: "remove", onClick: () => { mounted.value = false; } }, "Remove overlay"),
    ])] : []),
  ])).mount(target);
  for (const id of ["outer", "inner"]) {
    const el = document.getElementById(id)!;
    if (el instanceof HTMLDialogElement) el.showModal();
    else el.showPopover();
  }
} else if (scenario === "row") {
  // Two plain buttons beside each other, then a cluster with every state.
  const copy = (id: string, props: object = {}) => h(J3CopyButton, { id, text: "value", label: "Copy value", ...props });
  createApp(() => h(J3Provider, { style: "display:grid;gap:16px;padding:16px" }, () => [
    h("div", { style: "display:flex;gap:8px" }, [h(J3Button, null, () => "Reset"), copy("beside")]),
    h(J3Cluster, null, () => [h(J3Button, null, () => "Reset"), copy("row-rest"),
      copy("row-copied", { state: "copied" }), copy("row-error", { state: "error" }),
      copy("row-label", { showLabel: true }), copy("row-label-copied", { showLabel: true, state: "copied" }),
      copy("row-label-error", { showLabel: true, state: "error" })]),
    h("div", null, [copy("alone")]),
    h("div", { style: "display:flex;gap:8px" }, [copy("field-beside", { text: undefined, value: "pnpm test" }), h(J3Button, { id: "field-peer" }, () => "Reset")]),
  ])).mount(target);
} else {
  createApp(standalone).mount(target);
}
