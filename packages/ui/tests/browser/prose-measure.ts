import "../../../../fonts/fonts.css";
import { createApp, h } from "vue";
import UI, { J3Prose, J3Provider } from "../../src/index";
import { SAMPLE } from "../prose-samples";

// Real-font fixture (fonts/fonts.css) for the A99 / type.reading 1600 px vs 1440 px measure check,
// so computed max-width resolves in the exact Hack Nerd Font ch metric measured on docs-site-v1.38.html.
document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "prose-measure";
createApp(() => h(J3Provider, null, () => [
  h(J3Prose, { id: "measure-standard" }, () => "Review the latest draft before sending it to your supplier."),
  h(J3Prose, { id: "measure-compact", compact: true }, () => "Review the latest draft before sending it to your supplier."),
  h(J3Prose, { id: "measure-markdown", markdown: SAMPLE }),
])).use(UI).mount(target);
