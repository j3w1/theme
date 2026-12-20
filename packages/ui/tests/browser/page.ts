import "../../../../fonts/fonts.css";
import { createApp, h } from "vue";
import UI, { J3Button, J3Page, J3PageHeader, J3Provider, J3Status } from "../../src/index";

// The v1.38 specimens of inventory C2 rows 1 and 2, with the kit's own fonts (fonts/fonts.css) so text geometry is
// comparable with v1.38's. The harness's own main is hidden, so the default page is the document's one main landmark.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("div"));
target.id = "pages";
const levels = ([2, 3, 4, 5, 6] as const).map(level =>
  h("section", { id: `level-${level}` }, [h(J3PageHeader, { title: "Shipments", description: "desc", level })]));
createApp(() => h(J3Provider, null, () => [
  // J3Page's docs example: title, description and one status line.
  h(J3Page, { id: "page", title: "Batch review", description: "5 orders awaiting sign-off" },
    () => h(J3Status, { state: "review", label: "Review in progress" })),
  // J3PageHeader's docs example (level 2 with count 8 and a Refresh action) in a section of its own.
  h("section", { id: "header" }, [h(J3PageHeader, { title: "Shipments", level: 2, count: 8 }, { actions: () => h(J3Button, null, () => "Refresh") })]),
  ...levels,
  // A page embedded as a named region (no title, so no second level 1 heading), with a footer row.
  h(J3Page, { id: "page-footer", role: "region", "aria-label": "Sign-off" }, {
    default: () => h("p", { style: "margin: 0" }, "Carton 4471"),
    footer: () => h(J3Button, { variant: "primary" }, () => "Sign off"),
  }),
  // A header outside any page or section.
  h(J3PageHeader, { id: "loose", title: "Loose header", level: 3 }),
])).use(UI).mount(target);
