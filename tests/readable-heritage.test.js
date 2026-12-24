import test from "node:test";
import assert from "node:assert/strict";
import { defaultTokens } from "./helpers/tokens.mjs";
import { hexOf as tokenHex } from "../scripts/lib/color.mjs";
import { contrastHex as contrast } from "../scripts/lib/contrast.mjs";

/* The terminal slots (D-089), the syntax colours and the reds of 5.0 stay
   readable where they are drawn. */

const tokens = await defaultTokens();
const hexOf = (path) => {
  assert.ok(tokens[path], `${path} exists`);
  return tokenHex(tokens[path]);
};

test("D-089 terminal slots are exact semantic colours, all readable except background", () => {
  const expected = ["#000000", "#ff6e75", "#7ee3a8", "#f2c672", "#8ac4ff", "#d9a6ff", "#7de0d6", "#f2d6d8", "#bd7178", "#ff999e", "#a4f0c4", "#fae0a2", "#b3d9ff", "#e8c7ff", "#a8efe8", "#f4eeee"];
  const bg = hexOf("color.terminal.bg");
  assert.equal(bg, "#000000");
  for (const [i, hex] of expected.entries()) {
    assert.equal(hexOf(`color.terminal.ansi.${i}`), hex, `slot ${i}`);
    if (i > 0) assert.ok(contrast(hex, bg) >= 4.5, `slot ${i} reaches the text floor`);
  }
  assert.notEqual(expected[7], expected[15], "white and bright white stay distinct under D-089");
  for (const normal of [1, 2, 3, 4, 5, 6]) {
    assert.ok(contrast(expected[normal + 8], bg) > contrast(expected[normal], bg), `bright slot ${normal + 8} is brighter than ${normal}`);
  }
});

const SYNTAX = {
  plain: "#d8bbbe", keyword: "#ff5e73", property: "#ffa2a7", string: "#7ee3a8", function: "#82b4ff", number: "#f2c672",
  type: "#d9a6ff", punctuation: "#d4868b", operator: "#d4868b", tag: "#f07178",
};

test("syntax colours stay readable inside an editor selection and on the editor", () => {
  const selection = hexOf("color.v5.select"), code = hexOf("color.v5.code-surface");
  for (const role of Object.keys(SYNTAX)) {
    const hex = hexOf(`color.v5.syntax-${role}`);
    assert.ok(contrast(hex, selection) >= 4.5, `${role} in the selection: ${contrast(hex, selection).toFixed(2)}:1`);
    assert.ok(contrast(hex, code) >= 5.5, `${role} on the editor: ${contrast(hex, code).toFixed(2)}:1`);
  }
});

test("comments and brackets read on the editor; inside a selection they stay at their recorded limit", () => {
  // spec/accessibility.md, Limitations. A value that drops, or one that reaches
  // 4.5:1, has to change that text too.
  for (const [role, inSelection] of [["comment", "4.11"], ["bracket", "4.38"]]) {
    const hex = hexOf(`color.v5.syntax-${role}`);
    assert.ok(contrast(hex, hexOf("color.v5.code-surface")) >= 4.5, `${role} on the editor`);
    assert.equal(contrast(hex, hexOf("color.v5.select")).toFixed(2), inSelection, `${role} in the selection`);
  }
});

test("syntax colours are exact, deliverable and tell the token kinds apart", () => {
  for (const [role, hex] of Object.entries(SYNTAX)) {
    assert.equal(hexOf(`color.v5.syntax-${role}`), hex, role);
    assert.equal(tokens[`color.v5.syntax-${role}`].eligibility.action, "use", `${role} is deliverable`);
  }
  const kinds = ["keyword", "property", "string", "function", "number", "type"].map((role) => SYNTAX[role]);
  assert.equal(new Set(kinds).size, kinds.length);
});

test("D-027 the focus ring reaches 3:1 on every fill it is drawn on, and the light ring on the primary and danger fills", () => {
  for (const [ring, fill] of [
    ["color.v5.focus", "color.v5.selected"],
    ["color.v5.focus", "color.v5.select"],
    ["color.v5.focus", "color.v5.selection"],
    ["color.v5.heading", "color.v5.primary"],
    ["color.v5.heading", "color.v5.danger-fill"],
  ]) {
    const ratio = contrast(hexOf(ring), hexOf(fill));
    assert.ok(ratio >= 3, `${ring} on ${fill}: ${ratio.toFixed(2)}:1`);
  }
});

test("D-041 the prompt uses true black and rose text", () => {
  assert.equal(hexOf("color.terminal.prompt-bg"), "#000000");
  assert.equal(hexOf("color.terminal.prompt-text"), "#ffa2a7");
  const ratio = contrast(hexOf("color.terminal.prompt-text"), hexOf("color.terminal.prompt-bg"));
  assert.ok(ratio >= 4.5, `${ratio.toFixed(2)}:1`);
});

test("interaction reds retain their identity", () => {
  for (const [role, hex] of Object.entries({ accent: "#f73f35", link: "#f73f35", focus: "#e53935", active: "#e53935", control: "#c81a1a" })) {
    assert.equal(hexOf(`color.v5.${role}`), hex, role);
  }
});
