import { createApp, h } from "vue";
import UI, { J3Prose } from "../../src/index";
import { HOSTILE, SAMPLE } from "../prose-samples";

// One J3Prose per inventory state (C2 row 7: Standard (68 ch), Compact (cards)), the v1.38 Markdown sample, the parts
// the sample does not show, and the hostile input. Each sits in its own box so the spec reads it outside any docs layout.
const zebra = "| Carton | Weight |\n| --- | --- |\n" + Array.from({ length: 6 }, (_, index) => `| C-${index + 1} | ${index + 4} kg |`).join("\n");
const wide = "| Reference | Note |\n| --- | --- |\n| R-1 | " + "a long note that never wraps in its cell ".repeat(6).trim() + " |";
const parts = "# Heading one\n\n### Heading three\n\nAfter three.\n\n#### Heading four\n\n##### Heading five\n\n1. First\n2. Second\n\n- [x] Done task\n- [ ] Open task\n\n---\n\nAfter the rule.\n\n" +
  ["note", "tip", "success", "error"].map(kind => `> [!${kind}]\n> Body.`).join("\n\n") + "\n\n" + zebra + "\n\n" + wide;

const target = document.body.appendChild(document.createElement("section"));
target.id = "prose";
document.getElementById("app")?.setAttribute("hidden", "");
const box = (id: string, child: unknown, style = "") => h("div", { id, style: `margin: 0 0 24px; ${style}` }, [child as never]);
createApp(() => [
  box("standard-box", h(J3Prose, { id: "standard" }, () => "Review the latest draft before sending it to your supplier.")),
  box("compact-box", h(J3Prose, { id: "compact", compact: true }, () => "Review the latest draft before sending it to your supplier.")),
  box("sample-box", h(J3Prose, { id: "sample", markdown: SAMPLE })),
  box("parts-box", h(J3Prose, { id: "parts", markdown: parts }), "width: 360px"),
  box("slot-box", h(J3Prose, { id: "slot" }, () => [h("h2", "Slot title"), h("p", ["Plain ", h("a", { href: "#slot" }, "slot link"), "."]), h("p", "Second.")])),
  box("hostile-box", h(J3Prose, { id: "hostile", markdown: HOSTILE })),
]).use(UI).mount(target);
