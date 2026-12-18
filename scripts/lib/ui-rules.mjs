const checkAvailable = false;
export const UI_REUSE = [
  "Reuse shipped components, layouts, sidebars and tokens as they are.",
  "Extend only through props, slots, tokens and scoped styles.",
  "Do not restyle a core component. Fonts live in `fonts/`.",
].join(" ");
export const UI_CHECK = `Run \`j3w1-ui check\` before finishing consumer work${checkAvailable ? "" : " (available from 5.0.0)"}.`;
export const UI_RULES = [UI_REUSE, UI_CHECK].join(" ");
