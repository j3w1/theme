// #368: every RC site probe passes good shipped markup and fails its own bad case.
// Fixtures use the class names packages/ui renders; tests/rc-site-quality.test.js proves those names exist.
import { test, expect } from "./evidence-fixture.mjs";
import { verification } from "./verification.mjs";
import { runCoreSuiteProbes, runInteractionProbes } from "../../scripts/ci/rc-site-quality.mjs";
import { CORE_SUITE_CHECKS, loadApprovedTokenHexes } from "../../scripts/ci/rc-site-quality-lib.mjs";

const TEXT = "#e99499";
const LONG = "A paragraph of ordinary body copy that is well over forty characters long.";
const paletteHexes = loadApprovedTokenHexes();
const remaining = () => 20_000;
const checksOf = (ids) => CORE_SUITE_CHECKS.filter((c) => ids.includes(c.id));
const page_ = (main, css = "") =>
  `<!doctype html><style>body{margin:0;background:#000;color:${TEXT};font:13px/1.6 monospace}
  .j3-scroll-area{position:relative;width:300px;height:120px}
  .j3-scroll-area-viewport{height:100%;overflow:hidden auto}
  .j3-scroll-area-gutter{position:absolute;top:0;right:0;bottom:0;width:14px;z-index:3}
  ${css}</style><main>${main}</main>`;

async function core(page, html, check, id = "home") {
  await page.setContent(html);
  const out = await runCoreSuiteProbes(page, { id }, checksOf([check]), { themeVersion: "5.0.0", paletteHexes, remaining });
  return { faults: out.faults.map((f) => f.detail), ran: out.exercised.includes(check) };
}
async function act(page, html, check, id = "home") {
  await page.setContent(html);
  const out = await runInteractionProbes(page, { id }, checksOf([check]), { remaining });
  return { faults: out.faults.map((f) => f.detail), ran: out.exercised.includes(check), notExercised: out.notExercised };
}

const frame = (inner) =>
  `<div class="j3-example-frame" data-j3-cmp="J3ExampleFrame">${inner}<div class="j3-example-frame-bar"><button class="j3-button" data-j3-cmp="J3Button">Show code</button></div></div>`;
const graph = (d) =>
  `<div class="j3-graph" style="position:relative;width:400px;height:200px"><svg width="400" height="200" style="position:absolute"><path class="j3-graph-edge" fill="none" stroke="${TEXT}" d="${d}"/></svg>
  ${[[0, 0], [150, 0], [300, 0]].map(([x, y]) => `<button class="j3-node-chip" style="position:absolute;left:${x}px;top:${y}px;width:80px;height:40px">n</button>`).join("")}</div>`;

// [check, what, route, good fixture, bad fixture, expected fault]
const CASES = [
  ["body-colour", "white body copy", "home", page_(`<p>${LONG}</p><strong>Short</strong>`), page_(`<div style="color:#fff">${LONG}</div>`), /not permitted/],
  ["body-colour", "a surface colour as long text", "home", page_(`<p>${LONG}</p>`), page_(`<p style="color:#1877ff">${LONG}</p>`), /not permitted/],
  ["overflow", "text in the padding of an outer box", "home", page_(`<div style="border:1px solid;padding:10px;width:200px"><p>ok</p></div>`), page_(`<div style="border:1px solid;padding:10px;width:200px"><div style="border:1px solid;width:260px"><span style="display:block;width:max-content;margin-left:190px">spills</span></div></div>`), /overflows/],
  ["states", "only the frame's own toolbar button", "j3button", page_(frame('<button data-j3-cmp="J3Button">Save</button>')), page_(frame("Live example")), /No visible j3button specimen/],
  ["states", "a component known only by its class", "j3copybutton", page_(frame('<span class="j3-copy-button">Copy</span>')), page_(frame('<span data-j3-cmp="J3Icon">x</span>')), /No visible/],
  ["prose", "an 11 px J3Prose paragraph", "home", page_(`<div class="j3-prose" data-j3-cmp="J3Prose"><p>Copy</p></div>`), page_(`<div class="j3-prose" data-j3-cmp="J3Prose"><p style="font-size:11px">Copy</p></div>`), /Prose/],
  ["chip", "a rose current breadcrumb", "home", page_(`<span class="j3-breadcrumbs-current" style="color:#f4eeee">Page</span>`), page_(`<span class="j3-breadcrumbs-current">Page</span>`), /crumb-ink/],
  ["colour-share", "a blue J3StackBar segment", "home", page_(`<div class="j3-stack-bar"><span class="j3-stack-bar-seg" style="display:block;height:9px;background:${TEXT}"></span></div>`), page_(`<div class="j3-stack-bar"><span class="j3-stack-bar-seg" style="display:block;height:9px;background:#005aff"></span></div>`), /Forbidden blue/],
  ["graph", "an edge through a node, away from its midpoint", "j3graph", page_(graph("M80 20H150")), page_(graph("M80 20H380V190H20")), /crosses a node box/],
  ["stamp", "another version", "home", page_('<i data-theme-version="5.0.0">v</i>'), page_('<i data-theme-version="4.0.0">v</i>'), /Version stamp/],
];

for (const [check, what, id, good, bad, fault] of CASES) {
  test(`${check}: passes shipped markup and fails ${what}`, verification({
    component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: [check], note: "Static probe against fixture markup in Chromium.",
  }), async ({ page }) => {
    expect(await core(page, good, check, id)).toEqual({ faults: [], ran: true });
    const failed = await core(page, bad, check, id);
    expect(failed.faults.join("\n")).toMatch(fault);
  });
}

test("a check with nothing to test is not reported as run", verification({
  component: "rc-site-quality", category: "structure", states: ["idle"], variants: ["graph", "stamp", "prose", "copy"], note: "Empty page.",
}), async ({ page }) => {
  for (const check of ["graph", "stamp", "prose", "chip", "colour-share"]) {
    expect(await core(page, page_("<p>Hi</p>"), check, "j3graph")).toEqual({ faults: [], ran: false });
  }
  expect((await act(page, page_("<p>Hi</p>"), "copy")).ran).toBe(false);
});

const area = (inner, extra = "", script = "") =>
  page_(`<div class="j3-scroll-area"><div class="j3-scroll-area-viewport"><div style="height:600px">${inner}</div></div>
  <div class="j3-scroll-area-gutter"></div>${extra}</div><div style="height:2000px"></div>
  <script>document.querySelector(".j3-scroll-area").addEventListener("pointerenter",()=>document.querySelector(".j3-scroll-area-gutter").classList.add("j3-scroll-area-gutter--shown"));${script}</script>`);

test("scroll-all: a real wheel finds blocked, trapped and sideways scrollers", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["scroll-all"], note: "Mouse wheel at desktop width.",
}), async ({ page }) => {
  expect(await act(page, area("ok"), "scroll-all")).toMatchObject({ faults: [], ran: true });
  const blocked = 'document.querySelector(".j3-scroll-area").addEventListener("wheel",e=>e.preventDefault(),{passive:false})';
  expect((await act(page, area("ok", "", blocked), "scroll-all")).faults.join()).toMatch(/did not scroll the y axis/);
  const trapped = page_('<div class="j3-scroll-area"><div class="j3-scroll-area-viewport" style="overscroll-behavior:contain"><div style="height:600px">x</div></div></div><div style="height:2000px"></div>');
  expect((await act(page, trapped, "scroll-all")).faults.join()).toMatch(/traps the wheel/);
  const sideways = (js) => page_(`<div id="s" style="overflow-x:auto;width:300px;height:80px"><div style="width:900px;height:40px">x</div></div><script>${js}</script>`);
  expect(await act(page, sideways(""), "scroll-all")).toMatchObject({ faults: [], ran: true });
  expect((await act(page, sideways('s.addEventListener("wheel",e=>e.preventDefault(),{passive:false})'), "scroll-all")).faults.join()).toMatch(/x axis/);
});

test("gutter-hit: ordinary controls pass; a covered gutter or a control inside it fails", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["gutter-hit"], note: "Hovered J3ScrollArea gutter.",
}), async ({ page }) => {
  expect(await act(page, area('<button style="width:200px">Row</button>'), "gutter-hit")).toMatchObject({ faults: [], ran: true });
  expect((await act(page, area('<button style="width:100%">Row</button>'), "gutter-hit")).faults.join()).toMatch(/reach into/);
  const cover = '<div style="position:absolute;right:0;top:40px;width:20px;height:20px;z-index:9"></div>';
  expect((await act(page, area("ok", cover), "gutter-hit")).faults.join()).toMatch(/covered/);
});

test("motion: a popup that opens slowly under reduced motion fails, one that never opens is not exercised", verification({
  component: "rc-site-quality", category: "motion", states: ["pass", "fail", "idle"], variants: ["motion"], note: "J3Menu-shaped popup.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const menu = (css, js = "p.hidden=false") => page_(`<div class="j3-menu"><button onclick="${js}">Open</button></div><div id="p" class="j3-popover-panel" hidden>List</div>`, css);
  expect((await act(page, menu(""), "motion", "j3menu")).faults).toEqual([]);
  expect((await act(page, menu(".j3-popover-panel{transition:opacity 140ms}"), "motion", "j3menu")).faults.join()).toMatch(/popup/);
  expect((await act(page, menu("", ""), "motion", "j3menu")).notExercised.map((n) => n.detail).join()).toMatch(/did not open/);
});

test("copy: one press must be announced exactly once by a focusable button", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["copy"], note: "J3CopyButton-shaped live region.",
}), async ({ page }) => {
  const copy = (n, attr = "") =>
    page_(`<span class="j3-copy-button"><button ${attr} onclick="document.querySelectorAll('.j3-copy-button-live').forEach(e=>e.textContent='Copied')">Copy</button></span>${'<div class="j3-copy-button-live" role="status"></div>'.repeat(n)}`);
  expect(await act(page, copy(1), "copy")).toMatchObject({ faults: [], ran: true });
  expect((await act(page, copy(2), "copy")).faults.join()).toMatch(/announced by 2/);
  expect((await act(page, copy(0), "copy")).faults.join()).toMatch(/announced by 0/);
  expect((await act(page, copy(1, 'tabindex="-1"'), "copy")).faults.join()).toMatch(/not focusable/);
});
