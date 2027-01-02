import assert from "node:assert/strict";
import test from "node:test";
import postcss from "postcss";
import { readJson, readText } from "../scripts/lib/fs.mjs";

function declarations(rule, selector) {
  assert.equal(rule?.type, "rule");
  assert.equal(rule.selector, selector);
  const values = {};
  for (const node of rule.nodes) {
    assert.equal(node.type, "decl");
    assert.equal(node.important, undefined);
    assert.ok(!Object.hasOwn(values, node.prop), `duplicate ${node.prop} in ${selector}`);
    values[node.prop] = node.value;
  }
  return values;
}

// v1.38's rem times 0.8125 (13 / 16), computed in exact decimal so the
// expectation is the product itself, never a rounded float (D-061).
function v138Product(rem) {
  const match = /^(\d+)(?:\.(\d{1,6}))?rem$/.exec(rem);
  assert.ok(match, `${rem} is a v1.38 rem of at most six decimals`);
  const digits = (BigInt(match[1] + (match[2] ?? "").padEnd(6, "0")) * 8125n).toString().padStart(11, "0");
  return String(Number(`${digits.slice(0, -10)}.${digits.slice(-10)}`));
}

test("the layered v5 token projection matches the frozen v1.38 bundle", async () => {
  // Frozen once from the bundle's tokens.json and the token rules in theme.css.
  // Retain standalone CSS px units at the mockup's 13px root and the final
  // spec's DPR-aware underline alias (type.sizes, mobile.text-scaling, link.text).
  // Whitespace and the easing curve's numeric spelling follow the exporter.
  const { root, media, fontSizesRem } = await readJson("tests/fixtures/v5-v1.38-token-projection.json");
  const resolved = await readJson("exports/tokens.resolved.json");
  const css = postcss.parse(await readText("exports/tokens.css"));
  const [layer, ...extra] = css.nodes.filter(node => node.type !== "comment");
  assert.deepEqual(extra, []);
  assert.equal(layer?.type, "atrule");
  assert.equal(layer.name, "layer");
  assert.equal(layer.params, "j3.tokens");

  const [base, ...rules] = layer.nodes;
  const canonical = Object.fromEntries(Object.entries(resolved.profiles.default.tokens)
    .map(([path, token]) => [`--${path.replaceAll(".", "-")}`, token.css]));
  const actual = declarations(base, ":root");
  // D-051 adds one v5 role the frozen bundle does not set (value census v2
  // row 87); it aliases the same ramp step as --heading.
  const d051 = { "--icon": "var(--rose-600)" };
  assert.equal(root["--heading"], d051["--icon"]);
  // D-053 adds v1.38's pressed keycap legend as a v5 role the frozen bundle's
  // tokens do not set (value census v3 row 88); no ramp step holds the value,
  // so the role holds its hex. D-090 removes its other role, key-lit-edge.
  const d053 = { "--key-legend-pressed": "#ff4a3d" };
  for (const name of Object.keys(d053)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-055 adds the v1.38 dialog and drawer scrim as a v5 role the frozen
  // bundle's tokens do not set (value census v4 row 90; theme.css line 104).
  const d055 = { "--backdrop": "rgb(0 0 0 / 65%)" };
  for (const name of Object.keys(d055)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-057 adds the v1.38 skeleton line and shape base as a v5 role the frozen
  // bundle's tokens do not set (value census v6 row 92; foundations.css
  // lines 786-787); no ramp step holds the value, so the role holds its hex.
  const d057 = { "--skeleton": "#160b0b" };
  for (const name of Object.keys(d057)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-058 adds the v1.38 title line as a v5 role the frozen bundle's tokens do
  // not set (value census v6 row 82; foundations.css lines 26-68). It holds its
  // hex as a literal so title lines never follow color.v5.primary, which aliases
  // the ramp step with the same value.
  const d058 = { "--title-line": "#7d1310" };
  for (const name of Object.keys(d058)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-059 adds the v1.38 relative-time underline as a v5 role the frozen
  // bundle's tokens do not set (value census v7 row 93; docs-site-v1.38.html
  // line 800, theme.css line 791, where it borrows --thumb-expanded). It aliases
  // the same ramp step as --thumb-expanded but is its own role, so the two can
  // change separately.
  const d059 = { "--time-rule": "var(--wine-750)" };
  assert.equal(root["--thumb-expanded"], d059["--time-rule"]);
  for (const name of Object.keys(d059)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-060 adds the v1.38 header strip fill (the J3Prose code title bar first)
  // as a v5 role the frozen bundle's tokens do not set (value census v7 row 24;
  // foundations.css line 159, docs-site-v1.38.html line 3271, theme.css line
  // 3262, where it borrows --hover). It aliases the same ramp step as --hover
  // but is its own role, so the two can change separately.
  const d060 = { "--strip": "var(--wine-100)" };
  assert.equal(root["--hover"], d060["--strip"]);
  for (const name of Object.keys(d060)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-062 adds the v1.38 fills of a chosen, pressed or current item under the
  // pointer and while pressed as v5 roles the frozen bundle's tokens do not set
  // (value census v9 rows 95-96; docs-site-v1.38.html line 3680, where v1.38
  // sets --on-hover and --on-down on the item, lines 3694 and 3698 for the
  // item and 3695 and 3699 for the segmented thumb). They alias the same ramp
  // steps as --divider-start and --diff-remove but are their own roles, so each
  // can change separately.
  const d062 = { "--on-hover": "var(--wine-425)", "--on-press": "var(--wine-375)" };
  assert.equal(root["--divider-start"], d062["--on-hover"]);
  assert.equal(root["--diff-remove"], d062["--on-press"]);
  for (const name of Object.keys(d062)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-064 adds the approved white print surface for J3BarcodeLabel canvas and
  // print labels only (A38, value census v12 row 98; i6.css:36, media.css:5).
  const d064 = { "--print-surface": "#ffffff" };
  for (const name of Object.keys(d064)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-065 adds AliWangwang's brand-mark identity colour beside the platform
  // tokens (A38, value census v12 row 99; icons-i6.js:82, mark only).
  const d065 = { "--aliwangwang": "#1675cb" };
  for (const name of Object.keys(d065)) assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  // D-066..D-068 add J3DiffView's removed-line text and added/removed word
  // highlight colours (A39, value census v13 rows 100-102;
  // docs-site-v1.38.html lines 584, 2262 and 2263).
  const d066 = { "--diff-remove-text": "#ff9d99" };
  const d067 = { "--diff-word-add": "#1f5a32" };
  const d068 = { "--diff-word-remove": "#7a1f1c" };
  // D-069 adds J3Terminal's plain output line and root text colour (A41, value
  // census v14 row 103; docs-site-v1.38.html line 577).
  const d069 = { "--terminal-text": "#f6c1c3" };
  // D-070, D-071 and D-072 add J3MessageList's typing pill and jump-to-latest
  // count fill and J3MessageBubble's 55% media scrim (A43, census rows 104-106).
  const d070 = { "--typing-pill": "var(--wine-100)" };
  assert.equal(root["--hover"], d070["--typing-pill"]);
  const d071 = { "--latest-count": "#9e1d1a" };
  const d072 = { "--media-scrim": "rgb(0 0 0 / 55%)" };
  // D-073 adds the quiet 1 px separator inside components (data displays,
  // finance, viewers and picker popups such as .j3-time-filter-wrap; A45, A49).
  const d073 = { "--data-rule": "var(--wine-300)" };
  assert.equal(root["--track"], d073["--data-rule"]);
  // D-074 adds the resting fill of an unchosen toggle chip (J3TimePicker
  // circular day chips first; A49, docs-site-v1.38.html line 4651).
  const d074 = { "--toggle-rest": "var(--wine-100)" };
  assert.equal(root["--hover"], d074["--toggle-rest"]);
  // D-075 adds the decorative 1 px outer frame border on compact tool bars such
  // as J3EditorSearch and J3Toolbar (A72, value census v18 row 109;
  // docs-site-v1.38.html lines 841 and 769).
  const d075 = { "--tool-frame": "#1f1212" };
  // D-077 adds J3RemoteFrame's resting 1 px phone bezel border (A92, value
  // census v19 row 110; docs-site-v1.38.html line 2810).
  const d077 = { "--device-bezel": "#5a1714" };
  // D-078 adds J3RemoteFrame's overlay screen scrim (A92, value census v19
  // row 111; docs-site-v1.38.html line 4476).
  const d078 = { "--remote-scrim": "rgb(0 0 0 / 78%)" };
  // D-079 and D-080 add J3FileBrowser's selected-row fill and border (ref-10;
  // A93, value census v20 rows 112-113; docs-site-v1.38.html line 2511).
  const d079 = { "--explorer-selected": "#4a1010" };
  const d080 = { "--explorer-selected-border": "#b23a32" };
  // D-081 adds J3ColorField's pure white colour-model optics (A104, value
  // census v21 row 114; docs-site-v1.38.html lines 1405, 1406 and 7319).
  const d081 = { "--optical-white": "#ffffff" };
  // D-083 adds J3ConfirmDialog's filled danger button: fill, border and hover
  // fill (A183).
  const d083 = { "--danger-fill": "#9e1d1a", "--danger-fill-border": "var(--red-350)", "--danger-fill-hover": "#b72420" };
  // D-084 adds J3DocumentViewer's page sheet (A195, value census v23 row 118;
  // docs-site-v1.38.html line 4339).
  const d084 = { "--document-page": "var(--wine-100)" };
  // D-085 adds the quiet sides of J3Switch's busy ring (A205, value census v24
  // row 119; docs-site-v1.38.html line 1041).
  const d085 = { "--busy-ring": "#2a1414" };
  // D-091 carries the 4.x shared Claude Code diff word colours (D-041) into 5.0.
  const d091 = { "--diff-word-add-shared": "#2c6540", "--diff-word-remove-shared": "#953d46" };
  // D-093 carries the 4.x own-message fill of the app ports (D-035) into 5.0.
  const d093 = { "--message-own-app": "#3d0c0a" };
  // D-094 carries the 4.x Telegram quote bar (D-043) and sender name (D-044) into 5.0.
  const d094 = { "--quote-bar-app": "#6e4448", "--peer-name-app": "#a3676b" };
  for (const name of [...Object.keys(d066), ...Object.keys(d067), ...Object.keys(d068), ...Object.keys(d069), ...Object.keys(d070), ...Object.keys(d071), ...Object.keys(d072), ...Object.keys(d073), ...Object.keys(d074), ...Object.keys(d075), ...Object.keys(d077), ...Object.keys(d078), ...Object.keys(d079), ...Object.keys(d080), ...Object.keys(d081), ...Object.keys(d083), ...Object.keys(d084), ...Object.keys(d085), ...Object.keys(d091), ...Object.keys(d093), ...Object.keys(d094)]) {
    assert.ok(!Object.hasOwn(root, name), `the frozen bundle does not set ${name}`);
  }
  // D-056 writes the ten frozen px font sizes in rem so they follow the
  // reader's text size; D-061 keeps each as v1.38's own rem (the frozen
  // fontSizesRem, at its 81.25 % root) times 0.8125, the exact decimal product,
  // not px / 16. The frozen values stay.
  const d061 = Object.fromEntries(Object.entries(fontSizesRem).map(([name, rem]) => {
    assert.match(root[name], /^\d+(?:\.\d+)?px$/);
    return [name, `${v138Product(rem)}rem`];
  }));
  // D-061 as amended for #551 (card oq-63172387e8501f123078be50): font-lead alone
  // is 0.874999rem, so money digits draw as v1.38's at text scale 0.8.
  assert.equal(d061["--font-lead"], "0.8749999375rem");
  d061["--font-lead"] = "0.874999rem";
  // D-090 gives the lit key's face v1.38's drawn value (A308; docs-site-v1.38.html
  // line 798), which is not the ramp step the frozen bundle names.
  const d090 = { "--cap": "#050303" };
  assert.ok(Object.hasOwn(root, "--cap"));
  // D-102 keeps rose ordinary UI text (#e99499), keeps muted (#bd787d) for filled surfaces, and adds rose-125 (#a66a6e) for second lines and quiet roles (#1146).
  const d102 = {
    "--rose-125": "#a66a6e",
    "--text": "var(--rose-350)",
    "--muted": "var(--rose-200)",
    "--subtle": "var(--rose-125)",
    "--hint": "var(--rose-125)",
    "--money-label": "var(--rose-200)",
    "--money-note": "var(--rose-125)",
    "--item-title": "var(--rose-350)",
  };
  // D-103 sets raised, code-surface, inline-tint and document-page (replacing D-084's value) to true black wine-0 (#000000) and keeps incoming chat bubbles on message-other wine-50 (#070303) (#1151).
  const d103 = {
    "--raised": "var(--wine-0)",
    "--code-surface": "var(--wine-0)",
    "--inline-tint": "var(--wine-0)",
    "--document-page": "var(--wine-0)",
    "--message-other": "var(--wine-50)",
  };
  // D-105 adds attention status orange (#f75b00 / #3b1500) and merged PR purple (#a371f7 / #241242) for J3Status (#1167).
  const d105 = {
    "--status-attention": "#f75b00",
    "--orange-solid": "#3b1500",
    "--status-merged": "#a371f7",
    "--merged-solid": "#241242",
  };
  const expectedRoot = { ...canonical, ...root, ...d090, ...d051, ...d053, ...d055, ...d061, ...d057, ...d058, ...d059, ...d060, ...d062, ...d064, ...d065, ...d066, ...d067, ...d068, ...d069, ...d070, ...d071, ...d072, ...d073, ...d074, ...d075, ...d077, ...d078, ...d079, ...d080, ...d081, ...d083, ...d084, ...d085, ...d091, ...d093, ...d094, ...d102, ...d103, ...d105 };
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expectedRoot).sort());
  for (const [name, value] of Object.entries(expectedRoot)) assert.equal(actual[name], value, name);

  const overrides = {};
  for (const rule of rules) {
    assert.equal(rule.type, "atrule", `only media queries follow :root, got ${rule.selector}`);
    assert.equal(rule.name, "media");
    assert.equal(rule.nodes.length, 1);
    assert.ok(!Object.hasOwn(overrides, rule.params), `duplicate media query ${rule.params}`);
    overrides[rule.params] = declarations(rule.nodes[0], ":root");
  }
  // Issue #262 (A29) adds the 1.25, 1.5 and 1.75 dppx --hair steps in CSS, and
  // issue #273 (A32) emits all five steps as exact calc(1px / N) values,
  // overriding the frozen static fixture's rounded 2dppx and 3dppx entries.
  const hairMedia = {
    "(min-resolution: 1.25dppx)": { "--hair": "calc(1px / 1.25)" },
    "(min-resolution: 1.5dppx)": { "--hair": "calc(1px / 1.5)" },
    "(min-resolution: 1.75dppx)": { "--hair": "calc(1px / 1.75)" },
    "(min-resolution: 2dppx)": { "--hair": "calc(1px / 2)" },
    "(min-resolution: 3dppx)": { "--hair": "calc(1px / 3)" },
  };
  for (const query of [
    "(min-resolution: 1.25dppx)",
    "(min-resolution: 1.5dppx)",
    "(min-resolution: 1.75dppx)",
  ]) {
    assert.ok(!Object.hasOwn(media, query), `the frozen bundle does not set ${query}`);
  }
  const expectedMedia = { ...media, ...hairMedia };
  assert.deepEqual(overrides, expectedMedia);
  assert.deepEqual(Object.keys(overrides), [
    "(width > 1440px)",
    "(min-resolution: 1.25dppx)",
    "(min-resolution: 1.5dppx)",
    "(min-resolution: 1.75dppx)",
    "(min-resolution: 2dppx)",
    "(min-resolution: 3dppx)",
  ]);

  assert.deepEqual(Object.keys(resolved.profiles), [resolved.defaultProfile], "one profile, so no profile block");

  assert.equal(Object.keys(fontSizesRem).length, 10);
  for (const [name, rem] of Object.entries(fontSizesRem)) {
    assert.match(root[name], /^\d+(?:\.\d+)?px$/);
    const equivalent = Number((Number.parseFloat(root[name]) / 13).toFixed(6));
    assert.equal(rem, `${equivalent}rem`, name);
    // D-061: the kit's rem at the 16px default is the mockup's rem at its
    // 81.25 % root (13 / 16), so both compute the same size and both scale
    // with the reader's text size.
    // font-lead alone differs, as amended for #551 (see d061 above).
    assert.equal(actual[name], name === "--font-lead" ? "0.874999rem" : `${v138Product(rem)}rem`, name);
  }
});
