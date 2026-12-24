import { h, type FunctionalComponent } from "vue";

/* The kit's round finance icon at 32 px, for the docs samples only (A371). Its shapes are copied from the kit, because
   the docs site can not build a file from the kit's private source. Colours and ring come from the kit's own class. */
const glyphs: Record<string, string> = {
  incoming: "M16 8l-8 8 M8 9v7h7",
  transfer: "M6 9.5h12l-3-3 M18 14.5H6l3 3",
  bill: "M7 4h7l4 4v12H7z M14 4v4h4 M10 12h5 M10 15.5h5",
  credit: "M12 4.5 19.5 12 12 19.5 4.5 12Z M9 12h6 M12 9v6",
  charge: "M12 5 5.5 18h13z M12 10v3.5 M12 15.5v.3",
  refund: "M9.5 8.5 6.5 11.5l3 3 M7 11.5h6.5a3.5 3.5 0 0 1 0 7H11",
};

const MovementIcon: FunctionalComponent<{ kind: string; tone: "in" | "out" | "neutral" }> = ({ kind, tone }) =>
  h("span", { class: ["j3-fin-icon", `j3-fin-icon--${tone}`], style: { width: "32px", height: "32px" }, "aria-hidden": "true" },
    h("svg", { viewBox: "0 0 24 24", width: 19, height: 19, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" },
      h("path", { d: glyphs[kind] })));
MovementIcon.props = ["kind", "tone"];

export default MovementIcon;
