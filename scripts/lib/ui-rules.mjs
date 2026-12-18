import ui from "../../packages/ui/package.json" with { type: "json" };
import { replaceMarkerBlock } from "./fs.mjs";

const checkAvailable = false;
export const UI_RULES = [
  "Reuse shipped components, layouts, sidebars and tokens as they are.",
  "Extend only through props, slots, tokens and scoped styles.",
  "Do not restyle a core component. Fonts live in `fonts/`.",
  `Run \`j3w1-ui check\` before finishing consumer work${checkAvailable ? "" : " (available from 5.0.0)"}.`,
].join(" ");

export const applyUiRules = (source) => replaceMarkerBlock(source, "ui-rules", [
  `## ${ui.name} ${ui.version} reuse rules`, "", UI_RULES, "",
  "Read the shipped component briefs in `exports/ui/briefs/` and their matching JSON contracts in `exports/ui/contracts/`.",
].join("\n"));
