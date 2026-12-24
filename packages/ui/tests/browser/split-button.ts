import { createApp, h, ref } from "vue";
import J3w1UI, { J3AppBar, J3Button, J3ButtonGroup, J3Cluster, J3Dialog, J3Provider, J3SplitButton, J3Stack } from "../../src/index";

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
} else if (scenario === "narrow") {
  const label = "Synchronise every account, ledger and statement from the first day";
  const cases = {
    primary: { variant: "primary" },
    outline: { variant: "outline" },
    danger: { variant: "danger" },
    icon: { variant: "primary", icon: "rotate" },
    slot: { variant: "outline" },
    loading: { variant: "primary", icon: "rotate", loading: true },
    "icon-only": { variant: "outline", icon: "rotate", iconOnly: true },
  } as const;
  createApp(() => h(J3Provider, { style: "padding:16px; display:grid; gap:12px; justify-items:start" }, () =>
    Object.entries(cases).map(([id, props]) => h("div", { style: "width:290px", "data-narrow": id }, h(
      J3SplitButton,
      { id: `narrow-${id}`, label, options: ["From a date"], ...props },
      id === "slot" ? { icon: () => h("span", { class: "slot-glyph", style: "width:16px; height:16px; overflow:hidden" }) } : {},
    ))),
  )).mount(target);
} else if (scenario === "parents") {
  // A long label in parents that take their size from their children, and a short one in crowded rows.
  const long = "Synchronise every account, ledger and statement from the first day";
  const split = (id: string, label: string) => h(J3SplitButton, { id: `narrow-${id}`, label, variant: "primary", icon: "rotate", options: ["From a date"] });
  const cancel = () => h(J3Button, { variant: "secondary" }, () => "Cancel");
  const title = () => h("div", { style: "min-width:0; overflow:hidden; white-space:nowrap" }, "A long document title that gives way to the actions beside it");
  const row = "display:flex; gap:8px";
  const box = (id: string, style: string, children: unknown) => h("div", { style: `width:290px; ${style}`, "data-narrow": id }, children as never);
  const crowded = "width:220px";
  const short = "Sync now";
  createApp(() => h(J3Provider, { style: "padding:16px; display:grid; gap:12px; justify-items:start" }, () => [
    h(J3Stack, { style: "width:290px", "data-narrow": "stack" }, () => split("stack", long)),
    box("grid", "display:grid; grid-template-columns:auto; justify-items:start", split("grid", long)),
    box("row", row, [cancel(), split("row", long)]),
    h(J3Stack, { style: "width:290px", "data-narrow": "nested" }, () => h("div", { style: row }, [cancel(), split("nested", long)])),
    box("titled", row, [title(), split("titled", long)]),
    split("short-alone", short),
    h("div", { style: `${row}; ${crowded}` }, [title(), split("short-row", short)]),
    h("div", { style: `${row}; ${crowded}` }, [title(), h("div", { style: row }, [split("short-nested", short)])]),
    h("div", { style: `${row}; ${crowded}`, role: "toolbar" }, [title(), split("short-toolbar", short)]),
    h("div", { style: "width:360px" }, h(J3AppBar, null, { default: title, actions: () => split("short-app-bar", short) })),
    h("div", { style: crowded }, h(J3Dialog, { inline: true, open: true, title: "Sync" }, { default: () => "Body", footer: () => [cancel(), split("short-footer", short)] })),
    h("div", { style: crowded }, h(J3Cluster, null, () => [cancel(), split("short-cluster", short)])),
    h("div", { style: crowded }, h(J3ButtonGroup, { label: "Sync" }, () => [cancel(), split("short-group", short)])),
  ])).mount(target);
} else if (scenario === "slots") {
  // Icon slot shapes. An unsized svg has a viewBox but no width or height.
  const long = "Synchronise every account, ledger and statement from the first day";
  const svg = (attrs = {}) => h("svg", { class: "slot-glyph", viewBox: "0 0 24 24", ...attrs }, h("path", { d: "M0 0h24v24H0z" }));
  const shapes = {
    unsized: () => svg(),
    sized: () => svg({ width: 16, height: 16 }),
    styled: () => svg({ style: "width:16px; height:16px" }),
    text: () => "+ ",
  };
  createApp(() => h(J3Provider, { style: "padding:16px; display:grid; gap:12px; justify-items:start" }, () => [
    ...Object.entries(shapes).flatMap(([id, icon]) => [["short", "Sync", 900], ["long", long, 290]].map(([size, label, width]) =>
      h("div", { style: `width:${width}px` }, h(J3SplitButton, { id: `narrow-${size}-${id}`, label: String(label), options: ["From a date"] }, { icon })))),
    h("div", { style: "width:900px" }, h(J3SplitButton, { id: "narrow-short-none", label: "Sync", options: ["From a date"] })),
  ])).mount(target);
} else if (scenario === "rtl") {
  const labels = {
    long: "Synchronise every account, ledger and statement from the first day",
    hebrew: "סנכרון כל החשבונות, ספרי החשבונות והדוחות מהיום הראשון ועד היום",
    short: "Sync now",
  };
  createApp(() => h(J3Provider, { style: "padding:16px" }, () => ["rtl", "ltr"].map(dir =>
    h("div", { dir, style: "display:grid; gap:12px; justify-items:start" }, Object.entries(labels).map(([id, label]) =>
      h("div", { style: "width:290px" }, h(J3SplitButton, { id: `narrow-${dir}-${id}`, label, icon: "rotate", options: ["From a date"] })))),
  ))).mount(target);
} else if (scenario === "menu") {
  const selected = ref<string[]>([]);
  const controlledOpen = ref(false);
  const richOptions = [
    "From a date",
    { label: "Full history", icon: "rotate", keys: ["Shift", "R"] },
    { title: "Export CSV", keycap: "Ctrl E" },
    { divider: true },
    { name: "Archive (locked)", disabled: true },
    "-",
    { label: "Delete history", icon: "trash", danger: true, value: "delete" },
  ] as const;

  const formatOption = (opt: unknown) => (typeof opt === "string" ? opt : JSON.stringify(opt));

  createApp(() => h(J3Provider, { style: "padding:16px; display:grid; gap:12px; justify-items:start" }, () => [
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "menu-primary",
      label: "Sync now",
      variant: "primary",
      options: richOptions,
      onSelect: (opt: unknown) => selected.value.push(formatOption(opt)),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "menu-outline",
      label: "Study",
      variant: "outline",
      options: richOptions,
      onSelect: (opt: unknown) => selected.value.push(formatOption(opt)),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "menu-danger",
      label: "Delete",
      variant: "danger",
      options: richOptions,
      onSelect: (opt: unknown) => selected.value.push(formatOption(opt)),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "menu-controlled",
      label: "Controlled",
      variant: "outline",
      open: controlledOpen.value,
      "onUpdate:open": (v: boolean) => { controlledOpen.value = v; },
      options: ["Alpha", "Beta"],
      onSelect: (opt: unknown) => selected.value.push(formatOption(opt)),
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "menu-disabled",
      label: "Disabled",
      variant: "primary",
      disabled: true,
      options: ["Never opens"],
    })),
    h("div", { style: "padding:4px" }, h(J3SplitButton, {
      id: "menu-loading",
      label: "Loading",
      variant: "primary",
      loading: true,
      options: ["Never opens"],
    })),
    h("button", { id: "menu-toggle-controlled", type: "button", onClick: () => { controlledOpen.value = !controlledOpen.value; } }, "Toggle controlled"),
    h("button", { id: "menu-outside", type: "button" }, "Outside"),
    h("output", { id: "menu-select-log" }, selected.value.join("|")),
  ])).mount(target);
} else {
  const clicks = ref<string[]>([]);
  const controlledOpen = ref(scenario === "open");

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
    h("button", { id: "split-outside-btn", type: "button" }, "Outside"),
    h("output", { id: "split-log" }, clicks.value.join(",")),
  ])).mount(target);
}
