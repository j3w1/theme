// #368: every RC site probe passes good shipped markup and fails its own bad case.
// Fixtures use the class names packages/ui renders; tests/rc-site-quality.test.js proves those names exist.
import { test, expect } from "./evidence-fixture.mjs";
import { verification } from "./verification.mjs";
import { runCoreSuiteProbes, runInteractionProbes, runTouchProbes, runWholePageProbes } from "../../scripts/ci/rc-site-quality.mjs";
import { CORE_SUITE_CHECKS, loadApprovedTokenHexes, WHOLE_PAGE_CHECKS } from "../../scripts/ci/rc-site-quality-lib.mjs";

const TEXT = "#c4bbbb";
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
const pressArea = (d) => graph(d).replaceAll(">n</button>", '><span class="j3-node-chip-body" style="position:absolute;inset:4px">n</span></button>');

const SR = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap";
const light = (text) => `<div style="width:340px;color:#f4eeee">${text}</div>`;
const plot = (paint) =>
  `<div class="j3-plot"><div class="j3-plot-body"><svg class="j3-plot-svg" width="200" height="60"><rect width="40" height="40" fill="${paint}"/></svg></div></div>`;
const floating = (left) =>
  page_(`<div style="position:relative;width:900px"><p>${LONG}</p><div style="position:absolute;top:8px;left:${left}px"><button>Go</button></div></div>`);

// A list whose button floats over it, outside the scroller, and tabs at the bottom of a frame far down the page.
const overList = (room) =>
  page_(`<div style="position:relative;width:300px;height:200px"><div style="height:200px;overflow-y:auto"><div style="padding-bottom:${room}px">${`<p style="margin:0;height:40px">${LONG.slice(0, 30)}</p>`.repeat(12)}</div></div><button style="position:absolute;right:20px;bottom:12px;left:20px;height:48px">Go</button></div>`);
const bottomTabs = (position) =>
  page_(`<div style="height:900px"></div><div style="position:relative;width:300px;height:300px"><p style="margin:0;height:260px">${LONG}<br>${LONG}</p><div style="position:${position};${position === "sticky" ? "bottom:0" : "top:0"}"><button style="width:300px;height:40px">Orders</button></div></div><div style="height:900px"></div>`);

const stamps = (version, foot = version) =>
  `<div class="docs-version"><span class="j3-menu-trigger-label">${version}</span></div><div class="docs-side-foot">${version}</div><div class="docs-footer-meta"><span>Last updated 2026-12-24</span><span>j3w1 theme ${version}</span></div>`.replace(`docs-side-foot">${version}`, `docs-side-foot">${foot}`);
const price = (ink) => `<div class="j3-price-chart"><svg width="80" height="40"><rect width="40" height="20" fill="${ink}"/></svg></div>`;

// [check, what, route, good fixture, bad fixture, expected fault]
const CASES = [
  ["body-colour", "white body copy", "home", page_(`<p>${LONG}</p><strong>Short</strong>`), page_(`<div style="color:#fff">${LONG}</div>`), /not permitted/],
  ["body-colour", "a surface colour as long text", "home", page_(`<p>${LONG}</p>`), page_(`<p style="color:#1877ff">${LONG}</p>`), /not permitted/],
  ["overflow", "text in the padding of an outer box", "home", page_(`<div style="border:1px solid;padding:10px;width:200px"><p>ok</p></div>`), page_(`<div style="border:1px solid;padding:10px;width:200px"><div style="border:1px solid;width:260px"><span style="display:block;width:max-content;margin-left:190px">spills</span></div></div>`), /overflows/],
  ["overflow", "drawn text where shipped hidden text passes", "j3wizard", page_(`<div style="border:1px solid;width:200px"><span class="j3-wizard-sr" style="${SR}">Step 2 of 4, current step</span>ok</div>`), page_(`<div style="border:1px solid;width:60px"><span style="white-space:nowrap">Step 2 of 4, current step</span></div>`), /overflows/],
  ["overflow", "a framed box where one that draws no box passes", "home", page_(`<div style="display:contents;border:1px solid;padding:11px"><span style="white-space:nowrap">Portlight orders</span></div>`), page_(`<div style="width:40px;border:1px solid;padding:11px"><span style="white-space:nowrap">Portlight orders</span></div>`), /overflows/],
  ["overflow", "a long word where a hanging space passes", "home", page_(`<div style="border:1px solid;width:80px;white-space:pre-wrap">aaaaaaaaaa          bbb</div>`), page_(`<div style="border:1px solid;width:80px;white-space:pre-wrap">aaaaaaaaaaaaaaaaaaaaaaaa bbb</div>`), /overflows/],
  ["white-mass", "more than three light rows", "home", page_(`<h2 style="color:#f4eeee">Title</h2><p>${LONG}</p>`), page_(light(`${LONG} ${LONG} ${LONG}`)), /consecutive light visual rows/],
  ["white-mass", "a light block far below the first screen", "home", page_(`<div style="height:2400px"></div><p style="width:340px">${LONG}</p>`), page_(`<div style="height:2400px"></div>${light(LONG)}`), /window light share/],
  ["white-mass", "light text without a name where amounts and names pass", "home", page_(`<div style="width:220px">${'<div class="j3-list-row"><strong style="color:#f4eeee">Invoice April</strong><br>paid</div>'.repeat(4)}<span class="j3-money" style="color:#f4eeee">1,204.50</span></div>`), page_(`<div style="width:220px">${'<div><b style="color:#f4eeee">Invoice April</b><br>paid</div>'.repeat(4)}</div>`), /window light share/],
  ["white-mass", "milestone names with a rose date pass and light dates do not", "home", page_(`<div style="width:220px">${'<div class="j3-milestone-track-row"><span class="j3-milestone-track-stop"><strong style="color:#f4eeee">Port arrival</strong><br><small>Apr 2, on time</small></span></div>'.repeat(4)}</div>`), page_(`<div style="width:220px">${'<div class="j3-milestone-track-row"><span class="j3-milestone-track-stop"><strong style="color:#f4eeee">Port arrival</strong><br><small style="color:#f4eeee">Apr 2, on time</small></span></div>'.repeat(4)}</div>`), /window light share|consecutive light/],
  ["white-mass", "typed text one line high, not as high as its field", "home", page_(`<p>${LONG}</p>${'<input value="Typed words" style="display:block;width:200px;height:40px;margin:0;padding:0;border:0;font:13px/16px monospace;color:#f4eeee;background:#000">'.repeat(5)}`), page_(`<p>${LONG}</p>${'<input value="Typed words" style="display:block;width:200px;height:16px;margin:0;padding:0;border:0;font:13px/16px monospace;color:#f4eeee;background:#000">'.repeat(5)}`), /consecutive light visual rows/],
  ["white-mass", "file names in no file row where rows with a size pass", "home", page_(`<div style="width:220px">${'<div class="j3-file-input-row"><span class="j3-file-input-name" style="color:#f4eeee">archive-full.zip</span><br><small>2 MB</small></div>'.repeat(4)}</div>`), page_(`<div style="width:220px">${'<div><span class="j3-file-input-name" style="color:#f4eeee">archive-full.zip</span><br><br></div>'.repeat(4)}</div>`), /window light share/],
  ["body-colour", "an unknown colour where a graph region's own colour passes", "home", page_(`<p>${LONG}</p>` + '<div class="j3-graph-region--has-color"><span style="color:#ace077">Trade desk</span></div>'), page_('<div><span style="color:#ace077">Trade desk</span></div>'), /not permitted/],
  ["body-colour", "long light text where a shown document's letterhead passes", "home", page_(`<p>${LONG}</p><header class="j3-doc-viewer-sheet-head"><strong style="color:#f4eeee"><span>${LONG}</span></strong></header>`), page_(`<header class="j3-doc-viewer-sheet-head"><small style="color:#f4eeee">${LONG}</small></header>`), /not permitted/],
  ["white-mass", "a terminal's progress labels pass and its other light text does not", "home", page_(`<div style="width:220px">${'<div><span class="j3-terminal-t-hi" style="color:#f4eeee">Packing the files</span><br><small>of 12</small></div>'.repeat(4)}</div>`), page_(`<div style="width:220px">${'<div><span class="j3-terminal-t-dim" style="color:#f4eeee">Packing the files</span><br><small>of 12</small></div>'.repeat(4)}</div>`), /window light share/],
  ["white-mass", "theme card names with a rose line pass and without one do not", "home", page_(`<div style="width:220px">${'<a class="docs-theme-card"><strong style="color:#f4eeee">Windows desktop</strong><br><small>Terminal and shell</small></a><br>'.repeat(4)}</div>`), page_(`<div style="width:220px">${'<a class="docs-theme-card"><strong style="color:#f4eeee">Windows desktop</strong></a><br><br>'.repeat(4)}</div>`), /light share/],
  ["body-colour", "a mixed colour as long text where the cents pass", "home", page_('<span style="color:color-mix(in srgb,#f4eeee 75%,#000)">.50</span>'), page_(`<p style="color:color-mix(in srgb,#f4eeee 75%,#000)">${LONG}</p>`), /not permitted/],
  ["overlay-collision", "a painted button where a bare row button passes", "home", page_(`<div style="position:relative;width:300px"><p>${LONG}</p><button aria-label="Open" style="position:absolute;inset:0;background:none;border:0"></button><button style="position:absolute;top:0;left:400px">Go</button></div>`), page_(`<div style="position:relative;width:300px"><p>${LONG}</p><button aria-label="Open" style="position:absolute;inset:0;background:#300;border:0"></button></div>`), /overlaps text/],
  ["overlay-collision", "a button in a floating wrapper over text", "home", floating(700), floating(0), /overlaps text/],
  ["overlay-collision", "a round button over a list with room at its end", "home", overList(80), overList(0), /overlaps text.*"control":\[/],
  ["overlay-collision", "bottom tabs below the first screen", "home", bottomTabs("sticky"), bottomTabs("absolute"), /overlaps text/],
  ["overlay-collision", "a counter on its own button and a skip link at rest", "home", page_(`<p>${LONG}</p><a href="#x" style="position:absolute;top:0;left:0;background:#000;clip-path:inset(50%)">Skip</a><div style="position:absolute;top:300px;left:0"><button style="width:36px;height:36px"><svg width="9" height="9"></svg></button><span style="position:absolute;top:0;left:0">2</span></div>`), page_(`<p>${LONG}</p><a href="#x" style="position:absolute;top:0;left:0;background:#000">Skip</a>`), /overlaps text/],
  ["regression-list", "a retired 4.0 property inside a layer", "home", page_("ok", "@layer x{main{--j3-v5-ok:1px}}"), page_("ok", "@layer x{main{--j3-v4-old:1px}}"), /Retired 4\.0/],
  ["states", "only the frame's own toolbar button", "j3button", page_(frame('<button data-j3-cmp="J3Button">Save</button>')), page_(frame("Live example")), /No visible j3button specimen/],
  ["states", "a component known only by its class", "j3copybutton", page_(frame('<span class="j3-copy-button">Copy</span>')), page_(frame('<span data-j3-cmp="J3Icon">x</span>')), /No visible/],
  ["prose", "an 11 px J3Prose paragraph", "home", page_(`<div class="j3-prose" data-j3-cmp="J3Prose"><p>Copy</p></div>`), page_(`<div class="j3-prose" data-j3-cmp="J3Prose"><p style="font-size:11px">Copy</p></div>`), /Prose/],
  ["chip", "a rose current breadcrumb", "home", page_(`<span class="j3-breadcrumbs-current" style="color:#f4eeee">Page</span>`), page_(`<span class="j3-breadcrumbs-current">Page</span>`), /crumb-ink/],
  ["colour-share", "a blue J3StackBar segment", "home", page_(`<div class="j3-stack-bar"><span class="j3-stack-bar-seg" style="display:block;height:9px;background:${TEXT}"></span></div>`), page_(`<div class="j3-stack-bar"><span class="j3-stack-bar-seg" style="display:block;height:9px;background:#005aff"></span></div>`), /Forbidden blue/],
  ["colour-share", "a blue mark in a full-size J3Chart plot", "home", page_(plot(TEXT)), page_(plot("#005aff")), /Forbidden blue/],
  ["graph", "an edge through a node, away from its midpoint", "j3graph", page_(graph("M80 20H150")), page_(graph("M80 20H380V190H20")), /crosses a node box/],
  ["graph", "an edge that goes on inside its card's border", "j3graph", page_(graph("M81.006 20H151.006")), page_(graph("M81.006 20H156")), /crosses a node box/],
  ["graph", "an edge inside the visible card where one in its larger press area passes", "j3graph", page_(pressArea("M80 20H153")), page_(pressArea("M80 20H160")), /crosses a node box/],
  ["stamp", "another version", "home", page_(stamps("5.0.0")), page_(stamps("5.0.0", "4.0.0")), /Version stamp 4\.0\.0/],
  ["colour-share", "a blue mark in J3PriceChart", "home", page_(price(TEXT)), page_(price("#005aff")), /Forbidden blue/],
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

test("scroll-all: near the page end it wheels up, counts outer scrollers, and reports what it could not test", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail", "idle"], variants: ["scroll-all"], note: "Page end, nested scrollers and a page that cannot scroll.",
}), async ({ page }) => {
  const box = (inner, css = "") => `<div style="width:300px;height:120px;overflow-y:auto;${css}"><div style="height:600px">${inner}</div></div>`;
  const atEnd = (css) => page_(`<div style="height:2000px"></div>${box("x", css)}`);
  expect(await act(page, atEnd(""), "scroll-all")).toMatchObject({ faults: [], ran: true, notExercised: [] });
  expect((await act(page, atEnd("overscroll-behavior:contain"), "scroll-all")).faults.join()).toMatch(/traps the wheel/);
  const nested = (css) => page_(`<div style="width:400px;height:300px;overflow-y:auto"><div style="height:1200px">${box("x", css)}</div></div>`);
  expect((await act(page, nested(""), "scroll-all")).faults).toEqual([]);
  expect((await act(page, nested("overscroll-behavior:contain"), "scroll-all")).faults.join()).toMatch(/traps the wheel/);
  expect((await act(page, page_(box("x")), "scroll-all")).notExercised.map((n) => n.detail).join()).toMatch(/no room to test/);
});

test("gutter-hit: ordinary controls pass; a covered gutter or a control inside it fails", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["gutter-hit"], note: "Hovered J3ScrollArea gutter.",
}), async ({ page }) => {
  expect(await act(page, area('<button style="width:200px">Row</button>'), "gutter-hit")).toMatchObject({ faults: [], ran: true });
  expect((await act(page, area('<button style="width:100%">Row</button>'), "gutter-hit")).faults.join()).toMatch(/reach into/);
  expect(await act(page, area("ok").replace('<div class="j3-scroll-area">', '<div class="j3-scroll-area" inert>'), "gutter-hit")).toMatchObject({ faults: [], ran: false });
  const cover = '<div style="position:absolute;right:0;top:40px;width:20px;height:20px;z-index:9"></div>';
  expect((await act(page, area("ok", cover), "gutter-hit")).faults.join()).toMatch(/covered/);
  // A rounded frame clips the gutter's two ends; it does not cover them, and a cover beside the corner still counts.
  const rounded = (html) => html.replace('<div class="j3-scroll-area">', '<div class="j3-scroll-area" style="overflow:hidden;border-radius:16px">');
  expect(await act(page, rounded(area("ok")), "gutter-hit")).toMatchObject({ faults: [], ran: true });
  expect((await act(page, rounded(area("ok", cover)), "gutter-hit")).faults.join()).toMatch(/covered/);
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

test("states: a component that opens on a press is found after pressing an example button", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["states"], note: "J3Dialog-shaped markup in an example frame.",
}), async ({ page }) => {
  const opener = (js) => page_(frame(`<button onclick="${js}">Open</button>`) + '<div id="d" class="j3-dialog" hidden>Dialog</div>');
  expect((await core(page, opener(""), "states", "j3dialog")).faults).toEqual([]);
  expect(await act(page, opener("d.hidden=false"), "states", "j3dialog")).toMatchObject({ faults: [], ran: true });
  expect((await act(page, opener(""), "states", "j3dialog")).faults.join()).toMatch(/showed j3dialog/);
});

test("overflow: a graph is measured after its map has been fitted, and one that stays cut off still fails", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["overflow"], note: "J3Graph-shaped plane that moves 500 ms after the page opened.",
}), async ({ page }) => {
  const late = (to) => page_(`<div style="width:300px;height:80px;overflow:hidden;border:1px solid #741b18"><div class="j3-graph-plane" style="transform:translate(0px, 0px) scale(1)"><span style="position:absolute;left:260px;white-space:nowrap">Late card</span></div></div>
    <script>setTimeout(()=>{document.querySelector(".j3-graph-plane").style.transform="translate(${to}px, 0px) scale(1)"},500)</script>`);
  expect((await core(page, late(-200), "overflow")).faults).toEqual([]);
  expect((await core(page, late(20), "overflow")).faults.join()).toMatch(/overflows framed/);
});

test("graph: a J3Graph is measured only after data-j3-ready and running flip animations settle, and a settled fault still fails", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["overflow", "graph"], note: "J3Graph wrapper that settles layout and finishes a 160 ms WAAPI flip animation before overflow and R07 edge probes run.",
}), async ({ page }) => {
  const settledGraph = (finalLeft, finalPath) => page_(`<div data-j3-cmp="J3Graph"><div class="j3-graph" style="position:relative;width:300px;height:200px;overflow:clip"><div class="j3-graph-plane" style="transform:translate(10px, 10px) scale(1)">
    <svg width="300" height="200" style="position:absolute;overflow:visible"><path class="j3-graph-edge" data-link="review" fill="none" stroke="${TEXT}" d="M20 40 L20 140"/></svg>
    <button class="j3-node-chip" style="position:absolute;left:280px;top:20px;width:80px;height:40px;padding:0;border:0"><span class="j3-node-chip-body" style="display:block;width:80px;height:40px">Card</span></button>
  </div></div></div>
  <script>setTimeout(()=>{
    const g=document.querySelector(".j3-graph");
    const chip=document.querySelector(".j3-node-chip");
    const edge=document.querySelector(".j3-graph-edge");
    chip.style.left="${finalLeft}px";
    edge.setAttribute("d","${finalPath}");
    chip.animate([{transform:"translate(260px,0px)"},{transform:"translate(0px,0px)"}],{duration:160,easing:"ease-out"});
    g.setAttribute("data-j3-ready","true");
  },200)</script>`);

  await page.setContent(settledGraph(20, "M120 20 L240 20"));
  const good = await runCoreSuiteProbes(page, { id: "j3graph" }, checksOf(["overflow", "graph"]), { themeVersion: "5.0.0", paletteHexes, remaining });
  expect(good.faults).toEqual([]);

  await page.setContent(settledGraph(280, "M300 10 L300 80"));
  const bad = await runCoreSuiteProbes(page, { id: "j3graph" }, checksOf(["overflow", "graph"]), { themeVersion: "5.0.0", paletteHexes, remaining });
  const details = bad.faults.map((f) => f.detail).join("\n");
  expect(details).toMatch(/overflows framed/);
  expect(details).toMatch(/Graph edge review crosses a node box \(R07\)/);
});

test("copy: one press must be announced exactly once by a focusable button", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["copy"], note: "J3CopyButton-shaped live region.",
}), async ({ page }) => {
  const copy = (n, attr = "") =>
    page_(`<span class="j3-copy-button"><button ${attr} onclick="document.querySelectorAll('.j3-live-status').forEach(e=>e.textContent='Copied')">Copy</button></span>${'<div class="j3-live-status" role="status"></div>'.repeat(n)}`);
  expect(await act(page, copy(1), "copy")).toMatchObject({ faults: [], ran: true });
  // A busy page speaks late and the message does not stay.
  const late = page_(`<span class="j3-copy-button"><button onclick="const e=document.querySelector('.j3-live-status');setTimeout(()=>{e.textContent='Copied';setTimeout(()=>{e.textContent=''},100)},1500)">Copy</button></span><div class="j3-live-status" role="status"></div>`);
  expect(await act(page, late, "copy")).toMatchObject({ faults: [], ran: true });
  // The kit drops the message when the page scrolls during the copy, so the check's own way to the button must be over.
  const far = page_(`<div style="height:3000px"></div><span class="j3-copy-button"><button onclick="let moved=false;addEventListener('scroll',()=>{moved=true},{capture:true,once:true});setTimeout(()=>{if(!moved)document.querySelector('.j3-live-status').textContent='Copied'},100)">Copy</button></span><div class="j3-live-status" role="status"></div>`);
  expect(await act(page, far, "copy")).toMatchObject({ faults: [], ran: true });
  expect((await act(page, copy(2), "copy")).faults.join()).toMatch(/announced by 2/);
  expect((await act(page, copy(0), "copy")).faults.join()).toMatch(/announced by 0/);
  expect((await act(page, copy(1, 'tabindex="-1"'), "copy")).faults.join()).toMatch(/not focusable/);
});

async function whole(page, html, check) {
  await page.setContent(html);
  const out = await runWholePageProbes(page, { id: "home" }, WHOLE_PAGE_CHECKS.filter((c) => c.id === check), { remaining });
  return { faults: out.faults.map((f) => f.detail), ran: out.exercised.includes(check) };
}
const doc = (main, css = "") => `<!doctype html><html lang="en"><head><title>Page</title><style>body{margin:0;background:#000;color:${TEXT}}${css}</style></head><body><main><h1>Title</h1>${main}</main></body></html>`;

test("axe: a named button passes, one without a name fails", verification({
  component: "rc-site-quality", category: "axe", states: ["pass", "fail"], variants: ["axe"], note: "Whole-page scan with the WCAG A and AA tags.",
}), async ({ page }) => {
  expect(await whole(page, doc("<button>Save</button>"), "axe")).toEqual({ faults: [], ran: true });
  expect((await whole(page, doc("<button></button>"), "axe")).faults.join()).toMatch(/button-name on 1/);
  // A485: the search's symbol buttons may differ from their name, any other button beside them may not.
  const symbol = '<button class="j3-editor-search-mode" aria-label="Match case">Aa</button>';
  expect(await whole(page, doc(symbol), "axe")).toEqual({ faults: [], ran: true });
  expect((await whole(page, doc(`${symbol}<button aria-label="Close window">Send order</button>`), "axe")).faults.join()).toMatch(/label-content-name-mismatch on 1/);
});

test("page-motion: a long transition anywhere on the page fails under reduced motion", verification({
  component: "rc-site-quality", category: "motion", states: ["pass", "fail"], variants: ["page-motion"], note: "Plain elements outside any listed component.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await whole(page, doc("<p>ok</p>"), "page-motion")).toEqual({ faults: [], ran: true });
  expect((await whole(page, doc("<p>ok</p>", "p{transition:opacity 200ms}"), "page-motion")).faults.join()).toMatch(/under reduced motion/);
  expect((await whole(page, doc("<p>ok</p>", "p::before{content:'';transition:opacity 20ms}"), "page-motion")).faults.join()).toMatch(/p::before/);
});

test("reflow: each width and text size is measured, in the window and in the page's own column", verification({
  component: "rc-site-quality", category: "reflow", states: ["pass", "fail"], variants: ["reflow"], note: "360 px, 320 px and 200% text; a wide table may scroll by itself.",
}), async ({ page }) => {
  const box = (width) => `<div style="width:${width}">x</div>`;
  const column = (inner) => doc("").replace("<main>", '<div class="column" style="height:300px;overflow:auto"><main>').replace("</main>", `${inner}</main></div>`);
  expect(await whole(page, doc(box("300px")), "reflow")).toEqual({ faults: [], ran: true });
  expect(await whole(page, doc(`<div style="overflow:auto">${box("900px")}</div>`), "reflow")).toEqual({ faults: [], ran: true });
  expect((await whole(page, doc(box("340px")), "reflow")).faults).toEqual([expect.stringMatching(/at 320 px: .*window/)]);
  expect((await whole(page, doc(box("15rem")), "reflow")).faults).toEqual([expect.stringMatching(/at 360 px with 200% text/)]);
  expect(await whole(page, column(box("100px")), "reflow")).toEqual({ faults: [], ran: true });
  // A box that clips cannot scroll, and a wide thing cut off elsewhere is not the cause.
  expect(await whole(page, column(box("500px")).replace("overflow:auto", "overflow:clip"), "reflow")).toEqual({ faults: [], ran: true });
  const cut = `<div style="width:100px;overflow:hidden">${box("900px")}</div>`;
  expect((await whole(page, column(cut + box("500px")), "reflow")).faults.join()).not.toMatch(/to 900/);
  const wide = (await whole(page, column(box("500px")), "reflow")).faults;
  expect(wide).toHaveLength(3);
  expect(wide.join()).toMatch(/"box":"column"/);
  expect(wide.join()).toMatch(/reaching out: \["div\. to 500"/);
});

test("reflow: waits for a settling segmented thumb without excusing a stuck one", verification({
  component: "rc-site-quality", category: "reflow", states: ["pass", "fail"], variants: ["reflow"], note: "320 px resize with a J3Segmented-shaped thumb that settles after 8 frames vs one that stays stuck past 320 px.",
}), async ({ page }) => {
  const segmented = (script) => doc(
    `<div class="j3-segmented" style="position:relative;display:flex;width:100%;max-width:100%;box-sizing:border-box">` +
      `<span class="j3-segmented-thumb" style="position:absolute;top:0;left:0;width:80px;height:22px;transform:translate(280px,0)"></span>` +
      `<button type="button" aria-checked="true" style="width:80px;height:22px;margin-left:auto;border:0;padding:0;font:12px/22px monospace;overflow:hidden">Custom</button>` +
    `</div>${script}`,
  );
  const settling = segmented(`<script>
    const group = document.querySelector(".j3-segmented");
    const thumb = group.querySelector(".j3-segmented-thumb");
    const chosen = group.querySelector('button[aria-checked="true"]');
    let raf = 0;
    const placeLater = () => {
      cancelAnimationFrame(raf);
      let left = 8;
      const step = () => {
        if ((left -= 1) > 0) { raf = requestAnimationFrame(step); return; }
        thumb.style.width = chosen.offsetWidth + "px";
        thumb.style.height = chosen.offsetHeight + "px";
        thumb.style.transform = "translate(" + chosen.offsetLeft + "px, " + chosen.offsetTop + "px)";
      };
      raf = requestAnimationFrame(step);
    };
    new ResizeObserver(placeLater).observe(group);
  </script>`);
  expect(await whole(page, settling, "reflow")).toEqual({ faults: [], ran: true });

  const stuck = segmented("");
  const stuckFaults = (await whole(page, stuck, "reflow")).faults;
  expect(stuckFaults).toHaveLength(1);
  expect(stuckFaults[0]).toMatch(/at 320 px: .*span\.j3-segmented-thumb to 360/);
});

const mobileDoc = (main, css = "") =>
  doc(main, css).replace("<title>", '<meta name="viewport" content="width=device-width,initial-scale=1"><title>');

async function touch(page, html, check, id = "home") {
  await page.setContent(html);
  const allChecks = [...CORE_SUITE_CHECKS, ...WHOLE_PAGE_CHECKS].filter((c) => c.id === check);
  const out = await runTouchProbes(page, { id }, allChecks, { themeVersion: "5.0.0", paletteHexes, remaining });
  return { faults: out.faults.map((f) => f.detail), ran: out.exercised.includes(check), metrics: out.metrics };
}

test("white-mass (touch): measures 360 px with touch, the opened phone drawer, and opened list-like pop-ups", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["white-mass-360-touch", "white-mass-drawer", "white-mass-popup"], note: "360 px touch layout plus phone nav drawer and list-like pop-up opened once.",
}), async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  try {
    // 1. 360 px with touch: good rose copy passes; >3 light rows fail with the 360 px (touch) label.
    expect(await touch(page, mobileDoc(`<p>${LONG}</p>`), "white-mass")).toMatchObject({ faults: [], ran: true });
    expect((await touch(page, mobileDoc(light(`${LONG} ${LONG} ${LONG}`)), "white-mass")).faults.join("\n")).toMatch(/at 360 px \(touch\):.*consecutive light/);

    // 2. Phone nav drawer opened once: rose nav links pass; 4+ light nav rows fail.
    const drawerPage = (items) => mobileDoc(`
      <button class="docs-nav-toggle" aria-label="Open navigation" onclick="document.getElementById('nav').showModal()">Menu</button>
      <dialog id="nav" class="j3-drawer" style="background:#000;color:${TEXT};width:260px;padding:12px">
        <ul>${items}</ul>
      </dialog>
      <p>${LONG}</p>
    `);
    const goodNav = ['<li><a href="#a" style="color:#f4eeee">Current</a></li>', ...["One", "Two", "Three", "Four"].map((t) => `<li><a href="#${t}" style="color:${TEXT}">${t}</a></li>`)].join("");
    const badNav = ["One", "Two", "Three", "Four", "Five"].map((t) => `<li><a href="#${t}" style="color:#f4eeee">Section ${t}</a></li>`).join("");
    expect(await touch(page, drawerPage(goodNav), "white-mass")).toMatchObject({ faults: [], ran: true, metrics: { phoneDrawerMeasured: true } });
    expect((await touch(page, drawerPage(badNav), "white-mass")).faults.join("\n")).toMatch(/in phone drawer:.*consecutive light/);

    // 3. List-like pop-up opened once inside a clipped ancestor: top-layer :popover-open bottom sheet must still be measured.
    const popupPage = (items) => mobileDoc(`
      <div style="overflow:hidden;height:40px;width:200px">
        <button aria-haspopup="menu" onclick="document.getElementById('pop').showPopover()">Options</button>
        <div id="pop" class="j3-popover-panel" role="menu" popover="auto" style="position:fixed;inset:auto 0 0 0;margin:0;background:#000;color:${TEXT};width:100%;padding:8px">${items}</div>
      </div>
      <p>${LONG}</p>
    `);
    const goodMenu = ['<div role="menuitem" style="color:#f4eeee">Selected</div>', ...["Edit", "Copy", "Move", "Delete"].map((t) => `<div role="menuitem" style="color:${TEXT}">${t}</div>`)].join("");
    const badMenu = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon"].map((t) => `<div role="menuitem" style="color:#f4eeee">Action ${t}</div>`).join("");
    expect(await touch(page, popupPage(goodMenu), "white-mass")).toMatchObject({ faults: [], ran: true, metrics: { listPopupsMeasured: 1 } });
    expect((await touch(page, popupPage(badMenu), "white-mass")).faults.join("\n")).toMatch(/in popup \(Options\):.*consecutive light/);
  } finally {
    await ctx.close();
  }
});

test("mobile-layout: measures 390 px, 768 px, and 844 x 390 landscape with touch", verification({
  component: "rc-site-quality", category: "reflow", states: ["pass", "fail"], variants: ["mobile-layout"], note: "390x844, 768x1024, and 844x390 with touch emulation.",
}), async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  try {
    expect(await touch(page, mobileDoc(`<div style="width:300px">ok</div>`), "mobile-layout")).toMatchObject({ faults: [], ran: true });
    // 450 px overflows 390 px only; 800 px overflows 390 and 768 px; 900 px overflows all three including 844 x 390.
    expect((await touch(page, mobileDoc(`<div style="width:450px">wide</div>`), "mobile-layout")).faults).toEqual([
      expect.stringMatching(/at 390 px \(touch\)/),
    ]);
    expect((await touch(page, mobileDoc(`<div style="width:800px">wide</div>`), "mobile-layout")).faults).toEqual([
      expect.stringMatching(/at 390 px \(touch\)/),
      expect.stringMatching(/at 768 px \(touch\)/),
    ]);
    expect((await touch(page, mobileDoc(`<div style="width:900px">wide</div>`), "mobile-layout")).faults).toEqual([
      expect.stringMatching(/at 390 px \(touch\)/),
      expect.stringMatching(/at 768 px \(touch\)/),
      expect.stringMatching(/at 844 × 390 \(touch\)/),
    ]);
  } finally {
    await ctx.close();
  }
});

test("page-integrity: catches an empty grid column and clipped content without a scroll cue", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["empty-column", "clipped-no-cue"], note: "pattern.page-integrity in whole-page probes.",
}), async ({ page }) => {
  // 1. Empty grid column: filled 2-col grid, J3Pager spacer, and trailing unfilled auto-fill tracks pass;
  //    empty placeholder column and leading empty column fail.
  const goodGrid = doc('<div class="two-col" style="display:grid;grid-template-columns:200px 200px;gap:12px"><div>Left</div><div>Right</div></div>');
  const pagerGrid = doc('<nav class="j3-pager" style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><span class="j3-pager-spacer" aria-hidden="true"></span><a href="#next">Next</a></nav>');
  const autoFillGrid = doc('<div style="display:grid;width:960px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px"><div>Card 1</div><div>Card 2</div></div>');
  const badGrid = doc('<div class="two-col" style="display:grid;grid-template-columns:200px 200px;gap:12px"><div>Left</div><div></div></div>');
  const leadingGapGrid = doc('<div class="gap-col" style="display:grid;grid-template-columns:200px 200px;gap:12px"><div style="grid-column:2">Right</div></div>');
  for (const ok of [goodGrid, pagerGrid, autoFillGrid]) {
    expect(await whole(page, ok, "page-integrity")).toEqual({ faults: [], ran: true });
  }
  expect((await whole(page, badGrid, "page-integrity")).faults.join("\n")).toMatch(/Empty grid column.*two-col/);
  expect((await whole(page, leadingGapGrid, "page-integrity")).faults.join("\n")).toMatch(/Empty grid column.*gap-col/);

  // 2. Clipped content without a scroll cue: native scrollbar, J3ScrollArea gutter, ellipsis, and mask fade pass;
  //    overflow:hidden clipping real content and scrollbar-width:none without a gutter/fade both fail.
  const nativeScroll = doc('<div style="width:120px;overflow-x:auto"><div style="width:300px">Scrollable</div></div>');
  const gutterScroll = doc('<div class="j3-scroll-area" style="position:relative;width:120px;height:60px"><div class="j3-scroll-area-viewport" style="height:100%;overflow-y:auto;scrollbar-width:none"><div style="height:240px">Long</div></div><div class="j3-scroll-area-gutter"></div></div>');
  const ellipsisBox = doc('<div style="width:80px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Long truncated label text</div>');
  const fadedBox = doc('<div style="width:120px;overflow-x:auto;scrollbar-width:none;mask-image:linear-gradient(to right,#000 80%,transparent)"><div style="width:300px">Faded strip</div></div>');
  for (const ok of [nativeScroll, gutterScroll, ellipsisBox, fadedBox]) {
    expect(await whole(page, ok, "page-integrity")).toEqual({ faults: [], ran: true });
  }
  const hiddenClip = doc('<div class="cut-box" style="width:120px;overflow:hidden"><div style="width:300px">Cut off text</div></div>');
  expect((await whole(page, hiddenClip, "page-integrity")).faults.join("\n")).toMatch(/Clipped content without a scroll cue.*cut-box/);
  const noScrollbarCue = doc('<div class="bare-scroll" style="width:120px;overflow-x:auto;scrollbar-width:none"><div style="width:300px">No cue</div></div>');
  expect((await whole(page, noScrollbarCue, "page-integrity")).faults.join("\n")).toMatch(/Clipped content without a scroll cue.*bare-scroll/);
});

test("phone-note: every component page carries a visible, non-empty On phones note in Usage", verification({
  component: "rc-site-quality", category: "structure", states: ["pass", "fail"], variants: ["phone-note"], note: "pattern.phone on component routes.",
}), async ({ page }) => {
  const checkNote = async (html) => {
    await page.setContent(html);
    const out = await runWholePageProbes(page, { id: "j3button", kind: "component" }, WHOLE_PAGE_CHECKS.filter((c) => c.id === "phone-note"), { remaining });
    return { faults: out.faults.map((f) => f.detail), ran: out.exercised.includes("phone-note") };
  };
  const good = doc('<section id="usage"><h2>Usage</h2><div class="docs-phone-note"><strong>On phones</strong><p>Buttons keep their desktop height and wrap into rows.</p></div></section>');
  const missing = doc('<section id="usage"><h2>Usage</h2><p>Just desktop usage.</p></section>');
  const empty = doc('<section id="usage"><h2>Usage</h2><div class="docs-phone-note"><strong>On phones</strong><p></p></div></section>');
  expect(await checkNote(good)).toEqual({ faults: [], ran: true });
  expect((await checkNote(missing)).faults.join("\n")).toMatch(/Missing visible "On phones" note/);
  expect((await checkNote(empty)).faults.join("\n")).toMatch(/Empty "On phones" note/);
});
