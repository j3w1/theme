import test from "node:test";
import assert from "node:assert/strict";
import { defaultTokens } from "./helpers/tokens.mjs";

/* The surfaces, text and interaction colours a 5.0 app is built on. */
test("the 5.0 surfaces, rose text, selection and focus keep their exact values", async () => {
  const tokens = await defaultTokens();
  for (const [role, expected] of Object.entries({
    canvas: "#000000", "code-surface": "#070303", raised: "#070303", hover: "#0d0707", selected: "#140808",
    heading: "#f4eeee", text: "#e99499", bright: "#ffa2a7", select: "#420f0c", selection: "#5a1512", focus: "#e53935",
  })) assert.equal(tokens[`color.v5.${role}`].value.hex, expected, role);
  assert.equal(tokens["color.terminal.bg"].value.hex, "#000000");
});
