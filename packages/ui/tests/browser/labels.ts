import { createApp, h, ref } from "vue";
import UI, { J3Avatar, J3Badge, J3Chip, J3Cluster, J3Popover, J3Provider, J3Stack } from "../../src/index";

const AVATAR_SVG = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>',
);

const target = document.body.appendChild(document.createElement("section"));
target.id = "labels";
target.style.cssText = "padding: 24px";
document.getElementById("app")?.setAttribute("hidden", "");

createApp({
  setup() {
    const selected = ref("All");
    const filters = ref(["Ready", "Peru", "In stock"]);
    const avatarSrc = ref("data:image/png;base64,invalid");
    const removedLog = ref<string[]>([]);

    return () => h(J3Provider, null, () => h(J3Stack, { gap: 16 }, () => [
      // J3Badge tones, count, action, toggle, removable, disabled
      h(J3Cluster, { id: "badges", gap: 8, wrap: true }, () => [
        h(J3Badge, { id: "badge-default", label: "default" }),
        h(J3Badge, { id: "badge-count", label: 24 }),
        h(J3Badge, { id: "badge-ok", label: "ok", tone: "ok" }),
        h(J3Badge, { id: "badge-warn", label: "warning", tone: "warning" }),
        h(J3Badge, { id: "badge-danger", label: "error", tone: "error" }),
        h(J3Badge, { id: "badge-info", label: "info", tone: "info" }),
        h(J3Badge, { id: "badge-action", label: "3", tone: "action" }),
        h(J3Badge, { id: "badge-toggle", label: "Alerts", pressed: false }),
        h(J3Badge, { id: "badge-rem", label: "Draft", removable: true, onRemove: () => removedLog.value.push("badge") }),
        h(J3Badge, { id: "badge-dis", label: "Locked", pressed: false, disabled: true }),
      ]),
      // J3Popover count trigger
      h(J3Cluster, { id: "popover-count", gap: 8 }, () => [
        h(J3Popover, { id: "pop-counted", label: "Filters", count: 3 }, () => h("p", { style: "margin: 0" }, "Active filters")),
      ]),
      // J3Chip interactive states + nested count badge
      h(J3Cluster, { id: "chip-toggles", gap: 8, wrap: true }, () => [
        h(J3Chip, { id: "chip-all", pressed: selected.value === "All", onClick: () => { selected.value = "All"; } },
          () => [h("span", "All"), h(J3Badge, { id: "chip-all-badge", label: 70 })]),
        h(J3Chip, { id: "chip-new", pressed: selected.value === "New", onClick: () => { selected.value = "New"; } },
          () => [h("span", "New"), h(J3Badge, { id: "chip-new-badge", label: 10 })]),
        h(J3Chip, { id: "chip-forms", label: "Forms", pressed: false }),
        h(J3Chip, { id: "chip-selected", label: "Selected", pressed: true }),
        h(J3Chip, { id: "chip-disabled", label: "Archived", pressed: false, disabled: true }),
        h(J3Chip, { id: "chip-selected-disabled", label: "Locked", pressed: true, disabled: true }),
        h(J3Chip, { id: "chip-code-toggle", label: "R14", variant: "code", pressed: false }),
        h(J3Chip, { id: "chip-version-toggle", label: "v5.0.0", variant: "version", pressed: false }),
        h(J3Chip, { id: "chip-action-count", pressed: true },
          () => [h("span", "Alerts"), h(J3Badge, { id: "chip-action-count-badge", label: "3", tone: "action" })]),
      ]),
      // J3Chip static tones & variants (code, version, unit)
      h(J3Cluster, { id: "chip-variants", gap: 8, wrap: true }, () => [
        h(J3Chip, { id: "chip-static", label: "Static" }),
        h(J3Chip, { id: "chip-ok", label: "Shipped", tone: "ok" }),
        h(J3Chip, { id: "chip-warn", label: "Pending", tone: "warn" }),
        h(J3Chip, { id: "chip-danger", label: "Rejected", tone: "danger" }),
        h(J3Chip, { id: "chip-info", label: "Astra", tone: "info" }),
        h(J3Chip, { id: "chip-violet", label: "Violet", tone: "violet" }),
        h(J3Chip, { id: "chip-bright", label: "Bright", tone: "bright" }),
        h(J3Chip, { id: "chip-code", label: "R14", variant: "code" }),
        h(J3Chip, { id: "chip-version", label: "v5.0.0", variant: "version" }),
        h(J3Chip, { id: "chip-span-disabled", label: "Frozen", disabled: true }),
        h("span", { id: "unit-host-small", style: "font-size: 12px; display: inline-flex; align-items: center; gap: 4px" }, [
          h("span", "$120.00"),
          h(J3Chip, { id: "chip-unit-small", label: "USD", variant: "unit" }),
        ]),
        h("span", { id: "unit-host-hero", style: "font-size: 32px; display: inline-flex; align-items: center; gap: 4px" }, [
          h("span", "$84,240.50"),
          h(J3Chip, { id: "chip-unit-hero", label: "USD", variant: "unit" }),
        ]),
      ]),
      // J3Chip removable filter chips
      h(J3Cluster, { id: "chip-removables", gap: 8, wrap: true }, () => [
        ...filters.value.map((filter) => h(J3Chip, {
          key: filter,
          id: `chip-rem-${filter.toLowerCase().replace(/\s+/g, "-")}`,
          label: filter,
          removable: true,
          onRemove: () => {
            filters.value = filters.value.filter((entry) => entry !== filter);
            removedLog.value.push(filter);
          },
        })),
        h("output", { id: "removed-log" }, removedLog.value.join(",")),
      ]),
      // J3Avatar sizes, presence, image fallback & recovery
      h(J3Cluster, { id: "avatars", gap: 12, wrap: true }, () => [
        h(J3Avatar, { id: "avatar-24", name: "AN", size: 24 }),
        h(J3Avatar, { id: "avatar-28", name: "Ana" }),
        h(J3Avatar, { id: "avatar-32", name: "MK", size: 32 }),
        h(J3Avatar, { id: "avatar-40", name: "MR", size: 40 }),
        h(J3Avatar, { id: "avatar-online", name: "Ana", size: 28, presence: "online" }),
        h(J3Avatar, { id: "avatar-away", name: "Bo", size: 28, presence: "away" }),
        h(J3Avatar, { id: "avatar-busy", name: "Chen", size: 28, presence: "busy" }),
        h(J3Avatar, { id: "avatar-offline", name: "Lin", size: 28, presence: "offline" }),
        h(J3Avatar, { id: "avatar-img", name: "Yu", size: 32, src: avatarSrc.value }),
        h("button", { id: "avatar-fix-src", type: "button", onClick: () => { avatarSrc.value = AVATAR_SVG; } }, "Fix src"),
      ]),
    ]));
  },
}).use(UI).mount(target);
