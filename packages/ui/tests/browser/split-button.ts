import { createApp, h, ref } from "vue";
import J3w1UI, { J3Provider, J3SplitButton } from "../../src/index";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "split-buttons";

const scenario = new URLSearchParams(location.search).get("split");

if (scenario === "reduce") {
  createApp(() => [
    h(J3SplitButton, { id: "reduce-open", label: "Study", variant: "outline", open: true }),
    h(J3SplitButton, { id: "reduce-loading", label: "Sync now", variant: "primary", loading: true }),
  ]).use(J3w1UI, { motion: "reduce" }).mount(target);
} else {
  const clicks = ref<string[]>([]);
  const controlledOpen = ref(true);

  createApp(() => h(J3Provider, { style: "padding:16px; display:grid; gap:12px; justify-items:start" }, () => [
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-primary",
      label: "Sync now",
      variant: "primary",
      options: ["From a date", "Full history"],
      onClick: () => clicks.value.push("primary"),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-outline",
      label: "Study",
      variant: "outline",
      options: ["Study new", "Re-study"],
      onClick: () => clicks.value.push("outline"),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-danger",
      label: "Delete",
      variant: "danger",
      options: ["Delete permanently", "Archive instead"],
      onClick: () => clicks.value.push("danger"),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-icon-only",
      label: "Rotate",
      icon: "rotate",
      iconOnly: true,
      variant: "outline",
      options: ["Reload", "Full history"],
      onClick: () => clicks.value.push("icon-only"),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-disabled",
      label: "Sync now",
      variant: "primary",
      disabled: true,
      options: ["From a date"],
      onClick: () => clicks.value.push("disabled"),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-loading",
      label: "Sync now",
      variant: "primary",
      loading: true,
      options: ["From a date"],
      onClick: () => clicks.value.push("loading"),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-open-controlled",
      label: "Study",
      variant: "outline",
      open: controlledOpen.value,
      "onUpdate:open": (value: boolean) => { controlledOpen.value = value; },
      options: ["Study new", "Re-study"],
    })),
    h("output", { id: "split-log" }, clicks.value.join(",")),
  ])).mount(target);
}
