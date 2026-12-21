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
} else if (scenario === "comfortable") {
  createApp(() => h(J3Provider, { "data-density": "comfortable", style: "padding:16px; display:grid; gap:12px; justify-items:start" }, () => [
    h(J3SplitButton, { id: "comf-primary", label: "Sync now", variant: "primary", options: ["From a date"] }),
    h(J3SplitButton, { id: "comf-outline", label: "Study", variant: "outline", options: ["Study new"] }),
    h(J3SplitButton, { id: "comf-danger", label: "Delete", variant: "danger", options: ["Archive"] }),
  ])).mount(target);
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
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-icon-only-primary",
      label: "Run",
      icon: "play",
      iconOnly: true,
      variant: "primary",
      options: ["Run once", "Run all"],
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-icon-only-danger",
      label: "Delete",
      icon: "trash",
      iconOnly: true,
      variant: "danger",
      options: ["Delete permanently"],
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-disabled-danger",
      label: "Delete",
      variant: "danger",
      disabled: true,
      options: ["Delete permanently"],
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-disabled-outline",
      label: "Study",
      variant: "outline",
      disabled: true,
      options: ["Study new"],
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-loading-danger",
      label: "Delete",
      variant: "danger",
      loading: true,
      options: ["Delete permanently"],
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "split-loading-outline",
      label: "Study",
      variant: "outline",
      loading: true,
      options: ["Study new"],
    })),
    ...(["primary", "outline", "danger"] as const).map(variant => h("div", { style: "width:290px;padding:0", "data-narrow": variant },
      h(J3SplitButton, {
        id: `split-narrow-${variant}`,
        label: "Synchronise every account, ledger and statement from the first day",
        variant,
        options: ["From a date"],
      }))),
    h("div", { style: "width:290px;padding:0", "data-narrow": "icon" },
      h(J3SplitButton, {
        id: "split-narrow-icon",
        label: "Synchronise every account, ledger and statement from the first day",
        icon: "rotate",
        variant: "primary",
        options: ["From a date"],
      })),
    h("button", { id: "split-outside-btn", type: "button" }, "Outside"),
    h("output", { id: "split-log" }, clicks.value.join(",")),
  ])).mount(target);
}
