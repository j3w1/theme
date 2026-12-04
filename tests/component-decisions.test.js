import assert from "node:assert/strict";
import test from "node:test";
import { loadComponents } from "../scripts/lib/spec.mjs";
import { loadDeclaredPairs, validateTokens } from "../scripts/lib/validators.mjs";
import { cssSourceClosure } from "../scripts/lib/ui-distribution.mjs";

const components = await loadComponents();
const byId = new Map(components.map(component => [component.id, component]));
const pairs = await loadDeclaredPairs({ ...await validateTokens(), components });
const selectionComponents = ["combobox", "menu", "chip", "pagination", "data-table", "table", "list", "diff-view", "diagnostics", "sidebar-nav", "icon-button", "i3-window-frame", "card"];

test("D-027 declares an ordinary, unwaived ring on every corrected selection fill", () => {
  for (const id of selectionComponents) {
    const selectionPairs = pairs.filter(pair => pair.source === id && pair.bgPath === "color.interaction.selection.bg" && pair.kind === "ui");
    assert.ok(selectionPairs.some(pair => pair.fgPath === "color.interaction.focus.ring"), `${id}: selected ring pair is declared`);
    for (const pair of selectionPairs) {
      assert.equal(pair.fgPath, "color.interaction.focus.ring", `${id}: selection keeps the ordinary ring`);
      assert.equal(pair.min, 3);
      assert.equal(pair.pass, true);
      assert.equal(pair.waiver, null);
    }
  }
  assert.equal(byId.get("card").tokens["root.ring"], "color.interaction.focus.ring-container", "the unselected card keeps its container ring");
  assert.equal(byId.get("button").tokens["root.ring"], "color.interaction.focus.ring-container", "primary fill keeps its recoloured ring");
  assert.equal(byId.get("toast").tokens["danger.text"], "color.status.danger.on-fill", "danger fill keeps its on-fill mapping");
});

test("D-041 code selection syntax meets the text floor without decorative waivers", () => {
  for (const role of ["comment", "type"]) {
    const pair = pairs.find(pair => pair.source === "code-editor" && pair.fgPath === `color.code.syntax.${role}` && pair.bgPath === "color.code.selection-bg");
    assert.ok(pair, `${role}: missing contrast pair`);
    assert.equal(pair.min, 4.5);
    assert.equal(pair.kind, "text");
    assert.equal(pair.pass, true);
    assert.equal(pair.waiver, null);
  }
});

test("focus-offset dependency entries follow the stylesheet and its imported dependencies", async () => {
  const ids = ["avatar", "button-group", "chart", "command-palette", "compact-dashboard", "description-list", "disclosure", "editor-search", "error-state", "file-browser", "kbd", "multiselect", "popover", "range", "repeater", "segmented-control", "skeleton", "timeline", "tree"];
  for (const id of ids) {
    const styles = [...await cssSourceClosure(".", [`site/src/styles/components/${id}.css`])].map(([, text]) => text).join("\n");
    const declared = Object.values(byId.get(id).tokens);
    assert.ok(styles.includes("var(--focus-offset)"), id);
    assert.ok(declared.includes("focus.offset"), `${id}: missing focus offset`);
    assert.equal(declared.includes("space.2"), styles.includes("var(--space-2)"), `${id}: retain space.2 only when a stylesheet dependency uses it`);
  }
});

test("waiver reasons carry no computed ratios that can become stale", () => {
  for (const id of ["button", "wizard", "search-field", "file-input", "toast", "progress"]) {
    for (const pair of byId.get(id).contrast) {
      assert.doesNotMatch(pair.waiver ?? "", /\d+\.\d+:1/, `${id}: computed measurements belong in the report`);
    }
  }
});

test("D-046 scrollbar component and contrast pairs use black track and red thumb", () => {
  const scrollbar = byId.get("scrollbar");
  assert.ok(scrollbar, "scrollbar component is registered");
  assert.equal(scrollbar.tokens["track.bg"], "color.interaction.scrollbar.track");
  assert.equal(scrollbar.tokens["thumb.bg"], "color.interaction.scrollbar.thumb");
  assert.equal(scrollbar.tokens["thumb.hover-bg"], "color.interaction.scrollbar.thumb-hover");
  const thumbPair = pairs.find(pair => pair.source === "scrollbar" && pair.fgPath === "color.interaction.scrollbar.thumb" && pair.bgPath === "color.interaction.scrollbar.track");
  const hoverPair = pairs.find(pair => pair.source === "scrollbar" && pair.fgPath === "color.interaction.scrollbar.thumb-hover" && pair.bgPath === "color.interaction.scrollbar.track");
  assert.ok(thumbPair && thumbPair.pass && thumbPair.waiver === null, "scrollbar thumb on track passes without waiver");
  assert.ok(hoverPair && hoverPair.waiver && /D-047/.test(hoverPair.waiver), "scrollbar thumb hover on track is below the floor only under the D-047 waiver");
});

