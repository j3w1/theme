import { h, type VNode } from "vue";

// Multi-part kit icons that combine currentColor with approved v5 semantic colour roles (D-104).
// Imported directly by J3Icon so they work standalone without app.use(UI), like paths.json.
const RICH_ICONS: Record<string, () => VNode> = {
  // Modern single coin with a solid 3D bottom-right rim bevel in currentColor and a clear green dollar sign from color.v5.money-in.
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
    // Solid 3D rim thickness hugging the lower-right edge of the single coin (no separate second disc).
    h("path", {
      d: "M16.8 4.4A9.2 9.2 0 1 1 4.4 16.8A8.8 8.8 0 0 0 16.8 4.4Z",
      fill: "currentColor",
      opacity: "0.55",
      stroke: "none",
    }),
    // Front coin face rim.
    h("circle", { cx: "10.6", cy: "10.6", r: "8.2" }),
    // Larger green dollar sign centred on the coin face (existing role color.v5.money-in).
    h("path", {
      d: "M10.6 5v11.2 M13.3 8c0-1.1-1.2-1.9-2.7-1.9S7.9 6.9 7.9 8c0 2.1 5.4 1.4 5.4 3.8 0 1.1-1.2 1.9-2.7 1.9s-2.7-.8-2.7-1.9",
      stroke: "var(--color-v5-money-in)",
      "stroke-width": "2",
    }),
  ]),
};

export function richIconOf(name: string): (() => VNode) | null {
  return Object.hasOwn(RICH_ICONS, name) ? RICH_ICONS[name]! : null;
}
