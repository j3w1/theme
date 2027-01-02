import { h, type VNode } from "vue";

// Multi-part kit icons that combine currentColor with approved v5 semantic colour roles (D-104).
// Imported directly by J3Icon so they work standalone without app.use(UI), like paths.json.
const RICH_ICONS: Record<string, () => VNode> = {
  // Modern coin with a 3D bottom-right rim in currentColor and a green dollar sign from color.v5.money-in.
  coin: () => h("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.8",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    class: "j3-icon-glyph",
    focusable: "false",
  }, [
    // Subtle 3D rim shading between front face and back rim.
    h("path", {
      d: "M16 5l2.6 2.6a7.75 7.75 0 0 1-11 11L5 16a7.75 7.75 0 0 0 11-11Z",
      fill: "currentColor",
      opacity: "0.22",
      stroke: "none",
    }),
    // 3D extruded outer edge.
    h("path", { d: "M16 5l2.6 2.6a7.75 7.75 0 0 1-11 11L5 16" }),
    // Front coin face rim.
    h("circle", { cx: "10.5", cy: "10.5", r: "7.75" }),
    // Green dollar sign in the middle (existing role color.v5.money-in).
    h("path", {
      d: "M10.5 5.4v10.2 M12.9 8.1c0-1-1.1-1.6-2.4-1.6s-2.4.6-2.4 1.6c0 1.9 4.8 1.2 4.8 3.4 0 1-1.1 1.7-2.4 1.7s-2.4-.6-2.4-1.7",
      stroke: "var(--color-v5-money-in)",
    }),
  ]),
};

export function richIconOf(name: string): (() => VNode) | null {
  return Object.hasOwn(RICH_ICONS, name) ? RICH_ICONS[name]! : null;
}
