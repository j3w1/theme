import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Values are v1.38's final cascade for J3Prose in its own context (A15), measured by hand in Chromium from the pinned
// docs-site-v1.38.html (84219155…) at 1440 × 900, DPR 1, with scripts/ci/visual.mjs settings: the usage sample cloned
// out of .usage-spec into the page body, and the Standard and Compact state renders.

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/prose.ts").then(() => undefined));
  const root = page.locator("#prose");
  await expect(root.locator("#sample h2")).toBeVisible();
  return root;
};

/** A colour token resolved the way the browser computes a colour, optionally mixed into another role or transparent. */
const colour = (root, name, alpha, base = "transparent") => root.evaluate((el, [name, alpha, base]) => {
  const probe = el.appendChild(document.createElement("i"));
  probe.style.color = alpha == null ? `var(${name})` : `color-mix(in srgb, var(${name}) ${alpha}%, ${base})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}, [name, alpha, base]);

/** n ch in the element's own font, in px. */
const ch = (locator, n) => locator.evaluate((el, n) => {
  const probe = el.appendChild(document.createElement("span"));
  probe.style.cssText = `display: inline-block; width: ${n}ch; padding: 0; border: 0`;
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width;
}, n);

const css = (locator, property, pseudo) => locator.evaluate((el, [property, pseudo]) => getComputedStyle(el, pseudo).getPropertyValue(property), [property, pseudo ?? null]);
const box = locator => locator.evaluate(el => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
});

test("J3Prose Standard and Compact: v1.38 reading text at 13 / 20.8 px, compact 12 / 18 px with 6 px padding, both at most 72 ch", verification({
  component: "j3prose", category: "appearance",
  states: ["standard", "compact"], variants: ["slot"],
  note: "Chromium computed style against the v5 roles and the v1.38 values (Standard: 13 px, 20.8 px line, #e99499, max-width 576 px = 72 ch at 1440; Compact: .held-compact 12 / 18 px, 6 px padding, max-width 72 ch at 12 px = 504 px). Inventory C2 row 7. The label says 68 ch; the v1.38 cascade and census row 43 give 72 ch.",
}), async ({ page }) => {
  const root = await fixture(page);
  const standard = root.locator("#standard");
  await expect(standard).toHaveCSS("color", await colour(root, "--color-v5-text"));
  await expect(standard).toHaveCSS("font-size", "13px");
  await expect(standard).toHaveCSS("line-height", "20.8px");
  await expect(standard).toHaveCSS("font-weight", "400");
  await expect(standard).toHaveCSS("padding-top", "0px");
  await expect(standard).toHaveCSS("user-select", "text");
  expect(parseFloat(await css(standard, "max-width"))).toBeCloseTo(await ch(standard, 72), 1);
  expect((await box(standard)).width).toBeLessThanOrEqual(await ch(standard, 72) + 0.5);
  const compact = root.locator("#compact");
  await expect(compact).toHaveCSS("font-size", "12px");
  await expect(compact).toHaveCSS("line-height", "18px");
  for (const side of ["top", "right", "bottom", "left"]) await expect(compact).toHaveCSS(`padding-${side}`, "6px");
  await expect(compact).toHaveCSS("color", await colour(root, "--color-v5-text"));
  expect(parseFloat(await css(compact, "max-width"))).toBeCloseTo(await ch(compact, 72), 1);
});

test("J3Prose keeps the v1.38 text fractions in compact prose and fenced code (D-061)", verification({
  component: "j3prose", category: "appearance",
  states: ["compact", "standard"], variants: ["slot", "markdown"],
  note: "Chromium CSS Typed OM preserves fractions that getComputedStyle rounds to 12, 18 and 20 px. Compare the compact root, code and language bar with v1.38 at its default 13 px root.",
}), async ({ page }) => {
  const root = await fixture(page);
  for (const [selector, leading] of [["#compact", 1.384615], ["#sample > .j3-code", 1.538462], ["#sample > .j3-code > .j3-code-bar", 1.384615]]) {
    const metrics = await root.locator(selector).evaluate(el =>
      ["font-size", "line-height"].map(name => el.computedStyleMap().get(name).value));
    expect.soft(metrics, selector).toEqual([Math.fround(0.923077 * 13), Math.fround(leading * 13)]);
  }
});

test("J3Prose wide prose: the measure is 80 ch above 1440 px viewports (A99, type.reading)", verification({
  component: "j3prose", category: "reflow",
  states: ["standard", "compact"], variants: ["wide", "markdown"],
  note: "Chromium with real Hack Nerd Font (fonts/fonts.css) at 1600 × 900, 1441 × 900 and 1440 × 900 against v1.38's computed max-width on pinned docs-site-v1.38.html (sha256 84219155…, route #j3prose, real fonts/fonts.css, DPR 1; html:170 --measure:72ch, html:3106 @media (width > 1440px){:root{--measure:80ch}}, html:2924 .j3-prose{max-width:var(--measure)}, html:3118 :scope :is(p,blockquote,li){max-width:var(--measure)}). Measured v1.38 values: at 1600 and 1441 px, :root --measure is 80ch, Standard .j3-prose max-width is 640px (80ch at 13 px) and Compact .j3-prose.held-compact max-width is 560px (80ch at 12 px); at 1440 px, :root --measure is 72ch, Standard max-width is 576px (72ch) and Compact max-width is 504px (72ch). Paired 1600 px pixel parity moves to #451 per A99.",
}), async ({ page }) => {
  // v1.38 pinned page (docs-site-v1.38.html, sha256 84219155…, route #j3prose, real Hack Nerd Font, DPR 1):
  //   html:170  --measure:72ch
  //   html:3106 @media (width > 1440px){:root{--measure:80ch}}
  //   html:2924 .j3-prose:not(.component-doc):not(.lead):not(.reading){max-width:var(--measure)}
  //   html:3118 :scope :is(p,blockquote,li){max-width:var(--measure);letter-spacing:normal}
  const V138_MEASURE = {
    wide: { token: "80ch", chCount: 80, standard: "640px", compact: "560px", markdown: "640px" },
    base: { token: "72ch", chCount: 72, standard: "576px", compact: "504px", markdown: "576px" },
  };
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/prose-measure.ts").then(() => undefined));
  const root = page.locator("#prose-measure");
  await expect(root.locator("#measure-markdown h2")).toBeVisible();
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('400 13px "Hack Nerd Font"'),
      document.fonts.load('400 12px "Hack Nerd Font"'),
    ]);
    await document.fonts.ready;
  });
  const standard = root.locator("#measure-standard");
  const compact = root.locator("#measure-compact");
  const markdown = root.locator("#measure-markdown");
  const paragraph = markdown.locator("p").first();
  const rootMeasure = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--measure").trim());

  for (const [width, expected] of [
    [1600, V138_MEASURE.wide],
    [1441, V138_MEASURE.wide],
    [1440, V138_MEASURE.base],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(rootMeasure, { message: `root --measure at ${width}px` }).toBe(expected.token);
    await expect(standard, `standard max-width at ${width}px`).toHaveCSS("max-width", expected.standard);
    await expect(compact, `compact max-width at ${width}px`).toHaveCSS("max-width", expected.compact);
    await expect(markdown, `markdown max-width at ${width}px`).toHaveCSS("max-width", expected.markdown);
    await expect(paragraph, `markdown paragraph max-width at ${width}px`).toHaveCSS("max-width", expected.markdown);
    expect(parseFloat(await css(standard, "max-width"))).toBeCloseTo(await ch(standard, expected.chCount), 1);
    expect(parseFloat(await css(compact, "max-width"))).toBeCloseTo(await ch(compact, expected.chCount), 1);
  }
});

test("J3Prose Markdown text: headings, paragraphs, emphasis, lists, inline code and quotes take the v1.38 cascade", verification({
  component: "j3prose", category: "appearance",
  states: ["standard"], variants: ["markdown"],
  note: "Chromium computed style of the v1.38 usage sample and the parts it lacks, against v1.38's measured values: H1 22 / 28.6, H2 18 / 23.4 with 8 px under and 12 px after, H3 15 / 19.5, H4 13 / 16.9, all 700 #f4eeee; paragraphs 12 px apart; strong #e99499 700; em #ffa2a7 italic; lists 2 ch inset, items 6 px apart, #bd787d markers; inline code 12.6 / 20.16 px #ffa2a7 on #070303, inset 1 px #3d1412, 2 px corners, 1.26 / 3.78 px padding; quote 4 px #7d1310 bar, 2 / 0 / 2 / 14 px padding. H5 and H6 keep v1.38's browser sizes, 0.83 and 0.67 em (10.79 and 8.71 px at 13 px), with the inherited 1.6 line height (17.264 and 13.936 px) and the browser's 1.67 and 2.33 em bottom margins, in the heading colour at 700.",
}), async ({ page }) => {
  const root = await fixture(page);
  const sample = root.locator("#sample");
  const heading = await colour(root, "--color-v5-heading");
  const h2 = sample.locator("h2");
  for (const [property, value] of [["font-size", "18px"], ["line-height", "23.4px"], ["font-weight", "700"], ["color", heading],
    ["padding-bottom", "8px"], ["margin-top", "0px"], ["margin-bottom", "12px"]]) await expect(h2, property).toHaveCSS(property, value);
  const paragraph = sample.locator("p").first();
  await expect(paragraph).toHaveCSS("margin-top", "12px");
  await expect(paragraph).toHaveCSS("font-size", "13px");
  await expect(paragraph).toHaveCSS("line-height", "20.8px");
  expect((await box(paragraph)).y - (await box(h2)).y - (await box(h2)).height).toBeCloseTo(12, 1);
  await expect(sample.locator("p strong")).toHaveCSS("color", await colour(root, "--color-v5-text"));
  await expect(sample.locator("p strong")).toHaveCSS("font-weight", "700");
  await expect(sample.locator("p em")).toHaveCSS("color", await colour(root, "--color-v5-bright"));
  await expect(sample.locator("p em")).toHaveCSS("font-style", "italic");
  const list = sample.locator("ul");
  await expect(list).toHaveCSS("margin-top", "12px");
  expect(parseFloat(await css(list, "padding-left"))).toBeCloseTo(await ch(list, 2), 1);
  const items = list.locator("li");
  await expect(items.nth(1)).toHaveCSS("margin-top", "6px");
  expect(await css(items.first(), "color", "::marker")).toBe(await colour(root, "--color-v5-subtle"));
  const code = sample.locator("li code");
  for (const [property, value] of [["font-size", "12.6px"], ["line-height", "20.16px"], ["color", await colour(root, "--color-v5-bright")],
    ["background-color", await colour(root, "--color-v5-inline-tint")], ["border-top-left-radius", "2px"], ["padding-top", "1.26px"],
    ["padding-left", "3.78px"], ["box-shadow", `${await colour(root, "--color-v5-inline-frame")} 0px 0px 0px 1px inset`]]) {
    await expect(code, property).toHaveCSS(property, value);
  }
  await expect(code).toHaveAttribute("tabindex", "0");
  await expect(code).toHaveAttribute("role", "button");
  await expect(code).toHaveAttribute("data-copy-chip", "");
  const quote = sample.locator("blockquote");
  const quoteLine = await colour(root, "--color-v5-line");
  for (const [property, value] of [
    ["border-top-width", "1px"], ["border-right-width", "1px"], ["border-bottom-width", "1px"], ["border-left-width", "1px"],
    ["border-left-style", "solid"], ["border-left-color", quoteLine],
    ["padding-top", "8px"], ["padding-bottom", "8px"], ["padding-left", "12px"], ["padding-right", "12px"],
    ["margin-left", "0px"], ["margin-top", "12px"],
  ]) {
    await expect(quote, property).toHaveCSS(property, value);
  }
  await expect(quote.locator("p")).toHaveCSS("margin-top", "0px");
  const parts = root.locator("#parts");
  for (const [tag, size, line] of [["h1", "22px", "28.6px"], ["h3", "15px", "19.5px"], ["h4", "13px", "16.9px"], ["h5", "10.79px", "17.264px"], ["h6", "8.71px", "13.936px"]]) {
    await expect(parts.locator(tag), tag).toHaveCSS("font-size", size);
    await expect(parts.locator(tag), tag).toHaveCSS("line-height", line);
    await expect(parts.locator(tag), tag).toHaveCSS("color", heading);
    await expect(parts.locator(tag), tag).toHaveCSS("font-weight", "700");
  }
  await expect(parts.locator("h1")).toHaveCSS("margin-top", "0px");
  await expect(parts.locator("h3")).toHaveCSS("margin-bottom", "12px");
  await expect(parts.locator("h5")).toHaveCSS("margin-top", "12px");
  expect(parseFloat(await css(parts.locator("h5"), "margin-bottom"))).toBeCloseTo(18.0193, 3);
  expect(parseFloat(await css(parts.locator("h6"), "margin-bottom"))).toBeCloseTo(20.2943, 3);
  await expect(parts.locator("h6 + p")).toHaveCSS("font-size", "13px");
  await expect(parts.locator("ol")).toHaveCSS("list-style-type", "decimal");
  expect(await css(parts.locator("ol li").first(), "color", "::marker")).toBe(await colour(root, "--color-v5-subtle"));
  const rule = parts.locator("hr");
  await expect(rule).toHaveCSS("height", "1px");
  await expect(rule).toHaveCSS("margin-top", "12px");
  await expect(rule).toHaveCSS("margin-bottom", "16px");
  await expect(rule).toHaveCSS("border-top-width", "0px");
});

test("J3Prose task items: readonly J3Checkbox renders checked and open states at full strength without restyling (A24.2)", verification({
  component: "j3prose", category: "appearance",
  states: ["standard", "readonly", "focus-visible"], variants: ["task-checked", "task-open"],
  note: "Chromium computed style, DOM state and interaction, ruling A24.2: Markdown task items render through J3Checkbox's public API with readonly=true (packages/ui/src/metadata/choice.ts:16-17), replacing the superseded disabled native input fallback. Checked [x] and open [ ] items expose role=checkbox, aria-readonly=true, full-strength opacity 1, J3Checkbox's unstyled 16×16 box (control frame, primary fill + tick SVG when checked, canvas fill + no SVG when open), stay unchangeable on click/Space/Enter, and stay keyboard-focusable with J3Checkbox's 1 px focus ring at 1 px offset.",
}), async ({ page }) => {
  const root = await fixture(page);
  const parts = root.locator("#parts");
  const tasks = parts.locator("li.j3-prose-task");
  await expect(tasks).toHaveCount(2);
  await expect(tasks.first()).toHaveCSS("list-style-type", "none");
  await expect(parts.locator("li.j3-prose-task input")).toHaveCount(0);

  const controlColor = await colour(root, "--color-v5-control");
  const primaryColor = await colour(root, "--color-v5-primary");
  const canvasColor = await colour(root, "--color-v5-canvas");
  const focusColor = await colour(root, "--color-v5-focus");
  const headingColor = await colour(root, "--color-v5-heading");

  for (const [index, checked, label] of [[0, true, "Done task"], [1, false, "Open task"]]) {
    const item = tasks.nth(index);
    const cmp = item.locator('.j3-checkbox[data-j3-cmp="J3Checkbox"]');
    const control = cmp.locator('button.j3-checkbox-control[role="checkbox"]');
    const checkBox = cmp.locator(".j3-checkbox-box");
    await expect(cmp).toBeVisible();
    await expect(control).toBeVisible();
    await expect(control).toBeEnabled();
    await expect(control).toHaveAttribute("aria-readonly", "true");
    await expect(control).toHaveAttribute("aria-checked", String(checked));
    await expect(control).toHaveAttribute("aria-label", label);
    await expect(control).toHaveCSS("opacity", "1");
    await expect(checkBox).toHaveCSS("border-top-width", "1px");
    await expect(checkBox).toHaveCSS("border-top-color", controlColor);
    await expect(checkBox).toHaveCSS("background-color", checked ? primaryColor : canvasColor);
    expect(await box(checkBox)).toMatchObject({ width: 16, height: 16 });
    await expect(checkBox.locator("svg")).toHaveCount(checked ? 1 : 0);
    // Readonly: clicks and Space/Enter do not toggle state.
    await control.click();
    await expect(control).toHaveAttribute("aria-checked", String(checked));
    await page.keyboard.press("Space");
    await expect(control).toHaveAttribute("aria-checked", String(checked));
    await page.keyboard.press("Enter");
    await expect(control).toHaveAttribute("aria-checked", String(checked));
  }
  // Keyboard focus reaches the readonly bare J3Checkbox and draws a 1 px focus ring flush on the 16 px box (-4 px offset, D-100):
  // heading white on the checked primary fill, focus red on the unchecked box.
  const firstControl = tasks.first().locator("button.j3-checkbox-control");
  await firstControl.evaluate(el => {
    const start = el.closest("ul").parentElement.insertBefore(document.createElement("span"), el.closest("ul"));
    start.tabIndex = -1;
    start.focus();
    start.remove();
  });
  await page.keyboard.press("Tab");
  await expect(firstControl).toBeFocused();
  for (const [property, value] of [["outline-style", "solid"], ["outline-width", "1px"], ["outline-offset", "-4px"], ["outline-color", headingColor]]) {
    await expect(firstControl, property).toHaveCSS(property, value);
  }
  const secondControl = tasks.nth(1).locator("button.j3-checkbox-control");
  await page.keyboard.press("Tab");
  await expect(secondControl).toBeFocused();
  for (const [property, value] of [["outline-style", "solid"], ["outline-width", "1px"], ["outline-offset", "-4px"], ["outline-color", focusColor]]) {
    await expect(secondControl, property).toHaveCSS(property, value);
  }
});

test("J3Prose compact: only the root's own text is 12 / 18 px; paragraphs, items and quotes keep the reading size", verification({
  component: "j3prose", category: "appearance",
  states: ["compact"], variants: ["markdown"],
  note: "Chromium computed style against v1.38's .held-compact on a copy of its usage sample (1440, DPR 1): the rule sets 12 / 18 px and 6 px padding on the root only, so paragraphs, list items, quotes and a callout's body stay 13 / 20.8 px, while the list box, the callout and its title, and H5 and H6 (9.96 and 8.04 px, 18 px lines) inherit the root.",
}), async ({ page }) => {
  const root = await fixture(page);
  const compact = root.locator("#compact-parts");
  await expect(compact).toHaveCSS("font-size", "12px");
  await expect(compact).toHaveCSS("line-height", "18px");
  for (const [selector, size, line] of [[":scope > p", "13px", "20.8px"], ["li", "13px", "20.8px"], [":scope > blockquote", "13px", "20.8px"],
    [":scope > blockquote p", "13px", "20.8px"], ["ul", "12px", "18px"], [".j3-prose-callout", "12px", "18px"], [".j3-prose-callout-title", "12px", "18px"],
    [".j3-prose-callout > p", "13px", "20.8px"], ["h5", "9.96px", "18px"], ["h6", "8.04px", "18px"]]) {
    const part = compact.locator(selector.replace(":scope > ", "#compact-parts > ")).first();
    const target = selector.startsWith(":scope") ? root.locator(selector.replace(":scope", "#compact-parts")).first() : part;
    await expect(target, selector).toHaveCSS("font-size", size);
    await expect(target, selector).toHaveCSS("line-height", line);
  }
});

test("J3Prose title lines: H2 and rule draw one device pixel of v5 title line, full width as v1.38 measures", verification({
  component: "j3prose", category: "appearance",
  states: ["standard"], variants: ["markdown", "dpr-1", "dpr-1.25", "dpr-1.5", "dpr-1.75", "dpr-2", "dpr-3"],
  note: "Chromium computed style of each ::after against v1.38's #7d1310 lines (line.title, D-058): the H2 line at its bottom across the whole H2 (576 px at 1440) and the rule across the column; 1 px tall, scaled from the bottom to one device pixel at every A29 step: 1.25 (0.8), 1.5 (0.666667), 1.75 (0.571429), 2 (0.5) and 3 dppx (0.3334, v1.38's value). Markdown fence headers follow the same steps. Computed transform only; the raster at a fractional DPR depends on where the line falls on the device grid.",
}), async ({ page, browser }, testInfo) => {
  const lines = async (page, scale) => {
    const root = page.locator("#prose");
    const line = await colour(root, "--color-v5-title-line");
    const fence = root.locator("#sample .j3-prose-code > .j3-code-bar");
    expect(await css(fence, "transform", "::after")).toBe(scale === 1 ? "none" : `matrix(1, 0, 0, ${scale}, 0, 0)`);
    const parts = [[root.locator("#sample h2"), 0], [root.locator("#parts hr"), 0]];
    for (const [part, inset] of parts) {
      const after = await part.evaluate(el => {
        const s = getComputedStyle(el, "::after");
        return { content: s.content, background: s.backgroundColor, height: s.height, width: s.width, left: s.left, right: s.right, bottom: s.bottom,
          transform: s.transform, origin: s.transformOrigin, position: s.position, own: el.getBoundingClientRect().width };
      });
      expect(after.content).toBe('""');
      expect(after.position).toBe("absolute");
      expect(after.background).toBe(line);
      expect(after.height).toBe("1px");
      expect(after.bottom).toBe("0px");
      expect(after.left).toBe(`${inset}px`);
      expect(after.right).toBe(`${inset}px`);
      expect(parseFloat(after.width)).toBeCloseTo(after.own - 2 * inset, 2);
      expect(after.transform).toBe(scale === 1 ? "none" : `matrix(1, 0, 0, ${scale}, 0, 0)`);
      if (scale !== 1) expect(after.origin.endsWith(" 1px")).toBe(true);
    }
  };
  const root = await fixture(page);
  // Full width: the H2 spans the whole prose column (576 px at 1440 with v1.38's font; this harness's ch differs).
  expect((await box(root.locator("#sample h2"))).width).toBe((await box(root.locator("#sample"))).width);
  await lines(page, 1);
  // A29: title lines follow the hairline steps, so 1.25, 1.5 and 1.75 dppx scale too (1 / dppx, written as exact calc values).
  for (const [dpr, scale] of [[1.25, 0.8], [1.5, 0.666667], [1.75, 0.571429], [2, 0.5], [3, 0.3334]]) {
    const context = await browser.newContext({ ...testInfo.project.use, deviceScaleFactor: dpr });
    const dense = await context.newPage();
    await fixture(dense);
    await lines(dense, scale);
    await context.close();
  }
});

test("J3Prose spaces a slotted J3Code by 14 px and a slotted J3Callout by 12 px, the one exception to A23 (A294)", verification({
  component: "j3prose", category: "structure",
  states: ["standard"], variants: ["slot", "nested-component", "code", "callout"],
  note: "Chromium layout, ruling A294: the measured distance between neighbours is 14 px around J3Code and 12 px above J3Callout after a paragraph; the larger gap wins where both meet; nothing is added above the first child or below the last, inside the two components, or around J3Code inside a callout. Markdown code blocks keep the 12 px flow.",
}), async ({ page }) => {
  const root = await fixture(page);
  const gaps = root.locator("#gaps");
  const layout = await gaps.evaluate((el) => {
    const rects = [...el.children].map(child => child.getBoundingClientRect());
    return {
      kinds: [...el.children].map(child => child.dataset.j3Cmp ?? child.localName),
      between: rects.slice(1).map((rect, i) => Math.round((rect.top - rects[i].bottom) * 100) / 100),
    };
  });
  expect(layout.kinds).toHaveLength(8);
  // code-p, p-code, code-p, p-callout, callout-code, code-callout, callout-code
  expect(layout.between).toEqual([14, 14, 14, 12, 14, 14, 14]);
  // Outer margins collapse through the prose, so its own box cannot show them: read the margins themselves.
  const blocks = gaps.locator(":scope > .j3-code");
  await expect(blocks.first()).toHaveCSS("margin-top", "0px");
  await expect(blocks.first()).toHaveCSS("margin-bottom", "14px");
  await expect(blocks.last()).toHaveCSS("margin-top", "14px");
  await expect(blocks.last()).toHaveCSS("margin-bottom", "0px");
  const callout = gaps.locator(":scope > .j3-callout").first();
  for (const [property, value] of [["padding-top", "8px"], ["padding-left", "12px"], ["row-gap", "4px"], ["margin-bottom", "0px"]]) {
    await expect(callout, property).toHaveCSS(property, value);
  }
  const inside = root.locator("#callout-code > .j3-code");
  await expect(inside).toHaveCSS("margin-top", "0px");
  await expect(inside).toHaveCSS("margin-bottom", "0px");
  const fence = root.locator("#sample > .j3-prose-code");
  await expect(fence).toHaveCSS("margin-top", "12px");
  await expect(fence).toHaveCSS("margin-bottom", "0px");
});

test("J3Prose styles only its own content: a component placed inside it keeps its own heading, padding and margins (A23)", verification({
  component: "j3prose", category: "structure",
  states: ["standard"], variants: ["slot", "nested-component"],
  note: "Chromium computed style, ruling A23, whose one exception is the outer margin of J3Code and J3Callout (A294): a stand-in page header (a j3- root with data-j3-cmp, its own stylesheet loaded before the kit's so a tie would go to the prose) keeps its root margins 20 / 4 px and its h2's 0 margins, 2 px bottom padding, inherited colour and no title line; a real J3Stack's h2 and paragraph take no prose heading size, colour, padding, line or paragraph margins; a plain h2 in the same slot still takes the prose H2.",
}), async ({ page }) => {
  const root = await fixture(page);
  const nested = root.locator("#nested");
  const text = await colour(root, "--color-v5-text");
  const header = nested.locator(".j3-test-header");
  await expect(header).toHaveCSS("margin-top", "20px");
  await expect(header).toHaveCSS("margin-bottom", "4px");
  const headerTitle = header.locator("h2");
  for (const [property, value] of [["margin-top", "0px"], ["margin-bottom", "0px"], ["padding-top", "0px"], ["padding-bottom", "2px"],
    ["color", text], ["font-size", "19.5px"], ["position", "static"]]) await expect(headerTitle, property).toHaveCSS(property, value);
  expect(await css(headerTitle, "content", "::after")).toBe("none");
  await expect(header.locator("p")).toHaveCSS("margin-top", "13px");
  await expect(header.locator("p")).not.toHaveCSS("max-width", await css(nested, "max-width"));
  const stack = nested.locator(".j3-stack");
  const stackTitle = stack.locator("h2");
  for (const [property, value] of [["padding-bottom", "0px"], ["color", text], ["font-size", "19.5px"], ["line-height", "31.2px"]]) {
    await expect(stackTitle, property).toHaveCSS(property, value);
  }
  expect(await css(stackTitle, "content", "::after")).toBe("none");
  const own = nested.locator(":scope > h2");
  await expect(own).toHaveCSS("font-size", "18px");
  await expect(own).toHaveCSS("padding-bottom", "8px");
  await expect(own).toHaveCSS("color", await colour(root, "--color-v5-heading"));
  expect(await css(own, "content", "::after")).toBe('""');
});

test("J3Prose never styles a real J3Button placed inside it: its strong and code keep the button's own look (A23)", verification({
  component: "j3prose", category: "structure",
  states: ["standard"], variants: ["slot", "nested-component", "j3button"],
  note: "Chromium computed style, ruling A23: a primary J3Button with a strong and a code inside J3Prose has the same strong colour and weight, the same code background, frame, size, padding and font, and the same button root padding, height and font as the same J3Button outside any prose. A J3Button root carries data-j3-selectable but no data-j3-cmp.",
}), async ({ page }) => {
  const root = await fixture(page);
  const inside = root.locator("#nested-button");
  const outside = root.locator("#plain-button");
  const props = ["color", "font-weight", "font-size", "line-height", "font-family", "background-color", "box-shadow", "border-top-width",
    "padding-top", "padding-left", "margin-top", "margin-bottom", "max-width"];
  const read = (locator) => locator.evaluate((el, names) => Object.fromEntries(names.map(name => [name, getComputedStyle(el).getPropertyValue(name)])), props);
  for (const part of ["strong", "code"]) expect(await read(inside.locator(part)), part).toEqual(await read(outside.locator(part)));
  const rootProps = ["padding-top", "padding-left", "margin-top", "margin-right", "margin-bottom", "margin-left", "height", "font-size", "line-height", "color", "background-color"];
  const readRoot = (locator) => locator.evaluate((el, names) => Object.fromEntries(names.map(name => [name, getComputedStyle(el).getPropertyValue(name)])), rootProps);
  expect(await readRoot(inside)).toEqual(await readRoot(outside));
});

test("J3Prose still styles its own slotted HTML that uses the v-j3-selectable directive (A23)", verification({
  component: "j3prose", category: "structure",
  states: ["standard", "hover", "focus-visible"], variants: ["slot", "selectable-directive"],
  note: "Chromium computed style: a code (nested or direct child), a paragraph, a list and a slotted link in the default slot that carry the public v-j3-selectable directive (class j3-selectable, data-j3-selectable) take exactly the prose look of the same elements without it: the inline code chip, the strong colour, the 72ch measure, the list inset, the flow margin, and the link colour, underline, hover and A14 focus ring. A code child directly inside a slotted plain anchor clears the chip (v1.38 html:3181, 3197). Only a component root stops the prose.",
}), async ({ page }) => {
  const root = await fixture(page);
  const props = ["color", "background-color", "box-shadow", "padding-left", "padding-top", "font-size", "line-height", "font-weight",
    "margin-top", "max-width"];
  const read = (id, list = props) => root.locator(`#${id}`).evaluate((el, names) => Object.fromEntries(names.map(name => [name, getComputedStyle(el).getPropertyValue(name)])), list);
  await expect(root.locator("#dir-code")).toHaveAttribute("data-j3-selectable", "all");
  await expect(root.locator("#dir-p")).toHaveAttribute("data-j3-selectable", "false");
  const plainCode = await read("dir-plain-code");
  expect.soft(await read("dir-code"), "code with the directive").toEqual(plainCode);
  expect.soft(await read("dir-p-code"), "code in a paragraph with the directive").toEqual(plainCode);
  expect.soft(await read("dir-p-strong"), "strong in a paragraph with the directive").toEqual(await read("dir-plain-strong"));
  expect.soft(await read("dir-p"), "paragraph with the directive").toEqual(await read("dir-second-p"));
  expect.soft(await read("dir-ul"), "list with the directive").toEqual(await read("dir-plain-ul"));
  // Direct code child marked with v-j3-selectable takes the inline code chip (v1.38 html:3181).
  const chipProps = ["color", "background-color", "box-shadow", "padding-left", "padding-top", "font-size", "line-height", "font-weight", "border-top-left-radius"];
  expect.soft(await read("dir-direct-code", chipProps), "direct code child with the directive").toEqual(await read("dir-plain-code", chipProps));
  // Code directly inside a slotted plain anchor clears the chip (v1.38 html:3197).
  const linkedCode = root.locator("#dir-linked-code");
  const linkColor = await colour(root, "--color-v5-link");
  for (const [property, value] of [["padding-top", "0px"], ["padding-left", "0px"], ["background-color", "rgba(0, 0, 0, 0)"], ["box-shadow", "none"], ["color", linkColor]]) {
    await expect.soft(linkedCode, `linked code ${property}`).toHaveCSS(property, value);
  }
  // Slotted link with v-j3-selectable keeps prose link styling, underline, hover and A14 focus ring.
  const linkProps = ["color", "text-decoration-line", "padding-top", "padding-bottom", "background-image", "background-size", "background-position"];
  expect.soft(await read("dir-selectable-link", linkProps), "directive link rest").toEqual(await read("dir-plain-link", linkProps));
  const dirLink = root.locator("#dir-selectable-link");
  await dirLink.hover();
  expect.soft(await css(dirLink, "background-image"), "directive link hover").toBe(`linear-gradient(${linkColor} 0px, ${linkColor} 1px, rgba(0, 0, 0, 0) 1px)`);
  await page.mouse.move(0, 0);
  await root.locator("#dir-plain-link").focus();
  await page.keyboard.press("Tab");
  await expect.soft(dirLink, "directive link keyboard focus").toBeFocused();
  for (const [property, value] of [["outline-style", "solid"], ["outline-width", "1px"], ["outline-offset", "2px"],
    ["outline-color", await colour(root, "--color-v5-focus")]]) {
    await expect.soft(dirLink, `directive link focus-visible ${property}`).toHaveCSS(property, value);
  }
});

test("J3Prose links: v5 link red with a one-pixel underline at 60 %, full on hover and focus, ↗ on external links", verification({
  component: "j3prose", category: "appearance",
  states: ["rest", "hover", "focus-visible", "pressed"], variants: ["internal", "external", "slot"],
  note: "Chromium computed style against v1.38's measured link (#f73f35, no text decoration, 0.2em block padding on desktop, an underline gradient on the ink at 60 % then 100 %, size calc(100% - 3.25px) × 8 px at 1.625 px / calc(50% + 11.8px); at narrow viewports up to 800 px or coarse pointers, v1.38 html:5340-5346 sets paragraph and list link padding to 0 and ink background-position to 1.625 px / calc(100% + 7px)); the ↗ is a 1em box 0.25em after the text; external links open in a new tab with rel noopener noreferrer; the active link is at 0.8 opacity. Plain links in the default slot take the same look.",
}), async ({ page }) => {
  const root = await fixture(page);
  const narrow = (page.viewportSize()?.width ?? 1280) <= 800;
  const sample = root.locator("#sample");
  const link = await colour(root, "--color-v5-link");
  const faint = await colour(root, "--color-v5-link", 60);
  const internal = sample.locator("a.j3-prose-link").first();
  const ink = internal.locator(".j3-prose-ink");
  await expect(internal).toHaveCSS("color", link);
  await expect(internal).toHaveCSS("text-decoration-line", "none");
  await expect.soft(internal).toHaveCSS("padding-top", narrow ? "0px" : "2.6px");
  await expect.soft(ink).toHaveCSS("padding-bottom", narrow ? "0px" : "2.6px");
  await expect(ink).toHaveCSS("background-image", `linear-gradient(${faint} 0px, ${faint} 1px, rgba(0, 0, 0, 0) 1px)`);
  await expect(ink).toHaveCSS("background-size", "calc(100% - 3.25px) 8px");
  await expect.soft(ink).toHaveCSS("background-position", narrow ? "1.625px calc(100% + 7px)" : "1.625px calc(50% + 11.8px)");
  await internal.hover();
  await expect(ink).toHaveCSS("background-image", `linear-gradient(${link} 0px, ${link} 1px, rgba(0, 0, 0, 0) 1px)`);
  await expect(internal).toHaveCSS("color", link);
  await page.mouse.move(0, 0);
  await expect(ink).toHaveCSS("background-image", `linear-gradient(${faint} 0px, ${faint} 1px, rgba(0, 0, 0, 0) 1px)`);
  const external = sample.locator("a.j3-prose-link--external");
  await expect(external).toHaveAttribute("target", "_blank");
  await expect(external).toHaveAttribute("rel", "noopener noreferrer");
  await expect(external).toHaveAttribute("aria-label", "1688 seller page (opens in a new tab)");
  const out = external.locator("svg.j3-prose-out");
  await expect(out).toHaveCSS("mask-size", "70% 70%");
  expect(await box(out)).toMatchObject({ width: 13, height: 13 });
  await expect(out).toHaveCSS("margin-left", "3.25px");
  // v1.38's later external-arrow rule (html:3260) sets it 0.11 em below the baseline.
  await expect(out).toHaveCSS("vertical-align", "-1.43px");
  await expect(out).toHaveCSS("color", link);
  const inkEnd = await external.locator(".j3-prose-ink").evaluate(el => [...el.getClientRects()].at(-1).right);
  expect((await box(out)).x - inkEnd).toBeCloseTo(3.25, 1);
  // Pressed: 0.8 opacity while the pointer is down (use the first client rect so wrapped links on 412 px hit the ink).
  const at = await internal.evaluate(el => {
    const r = el.getClientRects()[0] ?? el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  await page.mouse.move(at.x + 4, at.y + at.height / 2);
  await page.mouse.down();
  await expect(internal).toHaveCSS("opacity", "0.8");
  await page.mouse.up();
  // A plain link in the default slot looks the same, its gradient on the link itself.
  const plain = root.locator("#slot a");
  await expect(plain).toHaveCSS("color", link);
  await expect(plain).toHaveCSS("background-image", `linear-gradient(${faint} 0px, ${faint} 1px, rgba(0, 0, 0, 0) 1px)`);
  await expect(root.locator("#slot h2")).toHaveCSS("font-size", "18px");
  await expect(root.locator("#slot p").nth(1)).toHaveCSS("margin-top", "12px");
});

test("J3Prose link focus: 1 px solid focus red 2 px outside on keyboard focus only", verification({
  component: "j3prose", category: "keyboard",
  states: ["focus-visible"], variants: ["internal", "external"],
  note: "Chromium: Tab reaches each Markdown link and copyable inline code chip in order and draws the v1.38 ring (1 px solid #e53935, offset 2 px, measured on v1.38's prose links and inline code chips); a mouse press leaves no ring. Readonly J3Checkbox task items keep J3Checkbox's own keyboard focus.",
}), async ({ page }) => {
  const root = await fixture(page);
  const links = root.locator("#sample a");
  const chip = root.locator("#sample li code").first();
  await links.first().evaluate(el => {
    const start = el.closest(".j3-prose").parentElement.insertBefore(document.createElement("span"), el.closest(".j3-prose"));
    start.tabIndex = -1;
    start.focus();
    start.remove();
  });
  for (const index of [0, 1]) {
    await page.keyboard.press("Tab");
    await expect(links.nth(index)).toBeFocused();
    for (const [property, value] of [["outline-style", "solid"], ["outline-width", "1px"], ["outline-offset", "2px"],
      ["outline-color", await colour(root, "--color-v5-focus")]]) await expect(links.nth(index), property).toHaveCSS(property, value);
  }
  // The next stop reaches the copyable inline code chip and draws the A14 focus ring.
  await page.keyboard.press("Tab");
  await expect(chip).toBeFocused();
  for (const [property, value] of [["outline-style", "solid"], ["outline-width", "1px"], ["outline-offset", "2px"],
    ["outline-color", await colour(root, "--color-v5-focus")]]) await expect(chip, property).toHaveCSS(property, value);
  await page.evaluate(() => document.activeElement?.blur());
  await links.first().click();
  await expect(links.first()).toBeFocused();
  await expect(links.first()).toHaveCSS("outline-style", "none");
});

test("J3Prose code blocks, tables and callouts: the v1.38 frames, lines and tints on v5 roles", verification({
  component: "j3prose", category: "appearance",
  states: ["standard"], variants: ["code", "table", "zebra", "callout"],
  note: "Chromium computed style against v1.38's measured values. Code: rendered through J3Code (#070303 fill, 1 px #482b2b frame, 12 px prose flow margin above, 12 / 20 px text, 28 px #0d0707 bar with #bd787d 12 / 18 px language label and wrap/fullscreen/copy toolbar, 66 px tall for one line). Table: 11.5 / 17.25 px; #bd787d 11 / 16.5 px headers at 400 with 6 / 12 px cells (28.5 px header, 29.25 px rows); a 1 px #6a1c1a header line, #1a1010 hairlines between rows under 6, #0d0707 zebra from 6, a #3a1110 header separator; first column sticky on the canvas. Callouts: 8 % fill and 30 % frame of the ink (note #82b4ff, tip and success #82d9a0, warning #f2c672, error #f07178) on the canvas, 8 / 12 px padding, 4 px gap, the title in the ink at 700 with an 8 px gap and the glyph 6 px apart; tip draws the 14 px idea icon.",
}), async ({ page }) => {
  const root = await fixture(page);
  const sample = root.locator("#sample");
  const code = sample.locator(":scope > .j3-code");
  await expect(code).toHaveAttribute("data-j3-cmp", "J3Code");
  await expect(code).toHaveAttribute("data-lang", "shell");
  for (const [property, value] of [["background-color", await colour(root, "--color-v5-code-surface")], ["border-top-width", "1px"],
    ["border-top-color", await colour(root, "--color-v5-line")], ["border-left-width", "1px"], ["margin-top", "12px"], ["margin-bottom", "0px"],
    ["font-size", "12px"], ["line-height", "20px"]]) await expect(code, property).toHaveCSS(property, value);
  expect((await box(code)).height).toBe(66);
  const bar = code.locator(".j3-code-bar");
  for (const [property, value] of [["background-color", await colour(root, "--color-v5-canvas")], ["color", await colour(root, "--color-v5-subtle")],
    ["font-size", "12px"], ["line-height", "18px"], ["padding-top", "4px"], ["padding-right", "4px"], ["padding-left", "12px"]]) await expect(bar, property).toHaveCSS(property, value);
  expect((await box(bar)).height).toBe(28);
  await expect(bar.locator(".j3-code-label")).toHaveText("shell");
  await expect(bar.locator(".j3-code-wrap")).toBeVisible();
  await expect(bar.locator(".j3-code-screen")).toBeVisible();
  await expect(bar.locator(".j3-copy-button")).toBeVisible();
  const pre = code.locator("pre");
  await expect(pre).toHaveCSS("padding-top", "8px");
  await expect(pre).toHaveCSS("padding-left", "0px");
  await expect(pre).toHaveCSS("white-space", "pre");
  expect((await box(pre)).height).toBe(36);
  // Each line is J3Code's v1.38 code line (html:3280): at least 20 px tall, 12 px in from each side, 1.538462rem × 0.8125.
  const line = pre.locator(".j3-code-line");
  await expect(line).toHaveCount(1);
  for (const [property, value] of [["min-height", "20px"], ["padding-left", "12px"], ["padding-right", "12px"], ["line-height", "20px"]]) {
    await expect(line, property).toHaveCSS(property, value);
  }
  // At 80 % text the line keeps its 20 px minimum, as v1.38's does (16 px line height in a 20 px line).
  await page.evaluate(() => { document.documentElement.style.fontSize = "80%"; });
  await expect(line).toHaveCSS("line-height", "16px");
  expect((await box(line)).height).toBe(20);
  expect((await box(pre)).height).toBe(36);
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });

  const table = sample.locator(".j3-prose-table table");
  await expect(table).toHaveCSS("font-size", "11.5px");
  await expect(table).toHaveCSS("line-height", "17.25px");
  await expect(table).toHaveCSS("border-collapse", "separate");
  const th = table.locator("th");
  for (const [property, value] of [["color", await colour(root, "--color-v5-subtle")], ["font-size", "11px"], ["line-height", "16.5px"],
    ["font-weight", "400"], ["padding-top", "6px"], ["padding-left", "12px"]]) await expect(th.first(), property).toHaveCSS(property, value);
  expect((await box(table.locator("thead tr"))).height).toBe(28.5);
  expect((await box(table.locator("tbody tr").first())).height).toBe(29.25);
  await expect(table.locator("td").first()).toHaveCSS("padding-right", "12px");
  await expect(table.locator("td").first()).toHaveCSS("position", "sticky");
  await expect(table.locator("td").first()).toHaveCSS("background-color", await colour(root, "--color-v5-canvas"));
  await expect(table.locator("td").first()).toHaveCSS("white-space", "nowrap");
  const header = table.locator("thead tr");
  expect(await css(header, "background-color", "::after")).toBe(await colour(root, "--color-v5-structure"));
  expect(await css(header, "height", "::after")).toBe("1px");
  expect(await css(table.locator("tbody tr").first(), "background-color", "::after")).toBe(await colour(root, "--color-v5-hairline"));
  expect(await css(table.locator("tbody tr").last(), "content", "::after")).toBe("none");
  const separator = th.nth(1);
  expect(await css(separator, "width", "::before")).toBe("3px");
  expect(await css(separator, "background-image", "::before")).toBe(`linear-gradient(to right, rgba(0, 0, 0, 0) 1px, ${await colour(root, "--color-v5-header-separator")} 1px, ${await colour(root, "--color-v5-header-separator")} 2px, rgba(0, 0, 0, 0) 2px)`);
  expect(parseFloat(await css(separator, "height", "::before"))).toBeCloseTo(20.375, 2);
  // Zebra from 6 body rows, without hairlines.
  const zebra = root.locator("#parts .j3-prose-table table").first();
  await expect(zebra.locator("tbody tr").nth(1)).toHaveCSS("background-color", await colour(root, "--color-v5-zebra"));
  await expect(zebra.locator("tbody tr").nth(0)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  expect(await css(zebra.locator("tbody tr").first(), "content", "::after")).toBe("none");

  const callouts = { warning: "--color-v5-gold", note: "--color-v5-sky", tip: "--color-v5-green", success: "--color-v5-green", error: "--color-v5-danger" };
  for (const [kind, ink] of Object.entries(callouts)) {
    const callout = root.locator(`.j3-prose-callout[data-callout="${kind}"]`).first();
    await expect(callout, kind).toHaveCSS("background-color", await colour(root, ink, 8, "var(--color-v5-canvas)"));
    await expect(callout, kind).toHaveCSS("border-top-color", await colour(root, ink, 30, "var(--color-v5-canvas)"));
    await expect(callout, kind).toHaveCSS("border-top-width", "1px");
    await expect(callout, kind).toHaveCSS("padding-top", "8px");
    await expect(callout, kind).toHaveCSS("padding-left", "12px");
    await expect(callout, kind).toHaveCSS("row-gap", "4px");
    await expect(callout, kind).toHaveCSS("color", await colour(root, "--color-v5-text"));
    const title = callout.locator(".j3-prose-callout-title");
    await expect(title, kind).toHaveCSS("color", await colour(root, ink));
    await expect(title, kind).toHaveCSS("font-weight", "700");
    await expect(title, kind).toHaveCSS("column-gap", "8px");
    await expect(title.locator(".j3-prose-glyph"), kind).toHaveCSS("margin-right", "6px");
  }
  expect(await box(root.locator('.j3-prose-callout[data-callout="tip"] .j3-prose-glyph'))).toMatchObject({ width: 14, height: 14 });
  const warning = sample.locator(".j3-prose-callout");
  expect((await box(warning)).height).toBeCloseTo(63.59, 1);
  expect((await box(warning.locator("p"))).y - (await box(warning.locator(".j3-prose-callout-title"))).y).toBeCloseTo(24.8, 1);
});

test("J3Prose scales underlines and column separators by DPR while row lines stay one CSS pixel", verification({
  component: "j3prose", category: "appearance",
  states: ["standard"], variants: ["markdown"],
  note: "Chromium at DPR 1.25, 1.5, 1.75 and 2. The gradient stops track one device pixel through the A29 --hair token without inline style scaling. Both horizontal rules keep their 1px CSS height (foundations.css).",
}), async ({ browser }, testInfo) => {
  for (const [dpr, hair, stop] of [[1.25, "0.8px", "1.8px"], [1.5, "0.666667px", "1.66667px"], [1.75, "0.571429px", "1.57143px"], [2, "0.5px", "1.5px"]]) {
    const context = await browser.newContext({ ...testInfo.project.use, deviceScaleFactor: dpr });
    try {
      const root = await fixture(await context.newPage());
      const sample = root.locator("#sample");
      const ink = sample.locator(".j3-prose-ink").first();
      const separator = sample.locator("th").nth(1);
      expect.soft(await sample.getAttribute("style"), `inline style at ${dpr}`).toBeNull();
      expect.soft(await css(ink, "background-image"), `underline at ${dpr}`).toContain(` ${hair}, rgba(0, 0, 0, 0) ${hair})`);
      expect.soft(await css(separator, "background-image", "::before"), `separator at ${dpr}`).toContain(` ${stop}, rgba(0, 0, 0, 0) ${stop})`);
      for (const row of ["thead", "tbody"]) {
        expect.soft(await css(sample.locator(`${row} tr`).first(), "height", "::after"), `${row} at ${dpr}`).toBe("1px");
      }
    } finally {
      await context.close();
    }
  }
});

test.describe("J3Prose phone table", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } });
  test("J3Prose distributes columns around the sticky first column on touch", verification({
    component: "j3prose", category: "reflow",
    states: ["standard"], variants: ["markdown", "touch"],
    note: "Chromium at 412 CSS px with a coarse pointer. The table viewport contains inline overscroll (v1.38 html:5184) while leaving block overscroll auto, the first column wraps within the v1.38 html:5351 bounds (min(12ch, 38vw) to min(28ch, 40vw)), and shares the 362 px usage table inside J3Provider (~190.2 px first column under border-box).",
  }), async ({ page }) => {
    const root = await fixture(page);
    // Use the same 362px content width as the v1.38 touch usage frame, not the harness body.
    await root.locator("#sample-box").evaluate(el => { el.style.width = "362px"; });
    const viewport = root.locator("#sample .j3-prose-table > .j3-scroll-area-viewport");
    await expect(viewport).toHaveCSS("overscroll-behavior-x", "contain");
    await expect(viewport).toHaveCSS("overscroll-behavior-y", "auto");
    const table = root.locator("#sample table");
    const first = table.locator("th").first();
    await expect(first).toHaveCSS("white-space", "normal");
    await expect(first).toHaveCSS("overflow-wrap", "break-word");
    expect(parseFloat(await css(first, "min-width"))).toBeCloseTo(Math.min(await ch(first, 12), 412 * 0.38), 1);
    expect(parseFloat(await css(first, "max-width"))).toBeCloseTo(Math.min(await ch(first, 28), 412 * 0.4), 1);
    expect((await box(table)).width).toBe(362);
    // Under J3Provider's border-box, the first column measures 190.203125 px in Playwright's noble container (~0.3 px system-mono variance across hosts).
    expect((await box(first)).width).toBeCloseTo(190.35, 0);
  });
  test("J3Prose paragraph and list links drop padding and shift the underline on touch", verification({
    component: "j3prose", category: "reflow",
    states: ["standard"], variants: ["markdown", "slot", "touch"],
    note: "Chromium at 412 CSS px and at 1024 CSS px with a coarse pointer (v1.38 html:5340-5346, mobile.js:50): paragraph and list links (both Markdown and plain slotted links) drop padding to 0, set white-space normal and overflow-wrap anywhere, and place the underline at 1.625px calc(100% + 7px).",
  }), async ({ page }) => {
    const root = await fixture(page);
    for (const width of [412, 1024]) {
      await page.setViewportSize({ width, height: 915 });
      const internal = root.locator("#sample a.j3-prose-link").first();
      const ink = internal.locator(".j3-prose-ink");
      await expect.soft(internal, `internal padding-top at ${width}`).toHaveCSS("padding-top", "0px");
      await expect.soft(internal, `internal padding-bottom at ${width}`).toHaveCSS("padding-bottom", "0px");
      await expect.soft(internal, `internal overflow-wrap at ${width}`).toHaveCSS("overflow-wrap", "anywhere");
      await expect.soft(ink, `ink padding-top at ${width}`).toHaveCSS("padding-top", "0px");
      await expect.soft(ink, `ink padding-bottom at ${width}`).toHaveCSS("padding-bottom", "0px");
      await expect.soft(ink, `ink background-position at ${width}`).toHaveCSS("background-position", "1.625px calc(100% + 7px)");
      const plain = root.locator("#slot a").first();
      await expect.soft(plain, `slot padding-top at ${width}`).toHaveCSS("padding-top", "0px");
      await expect.soft(plain, `slot padding-bottom at ${width}`).toHaveCSS("padding-bottom", "0px");
      await expect.soft(plain, `slot background-position at ${width}`).toHaveCSS("background-position", "1.625px calc(100% + 7px)");
      for (const id of ["dir-selectable-link", "dir-li-selectable-link"]) {
        const dirLink = root.locator(`#${id}`);
        await expect.soft(dirLink, `${id} padding-top at ${width}`).toHaveCSS("padding-top", "0px");
        await expect.soft(dirLink, `${id} padding-bottom at ${width}`).toHaveCSS("padding-bottom", "0px");
        await expect.soft(dirLink, `${id} overflow-wrap at ${width}`).toHaveCSS("overflow-wrap", "anywhere");
        await expect.soft(dirLink, `${id} background-position at ${width}`).toHaveCSS("background-position", "1.625px calc(100% + 7px)");
      }
    }
  });
});

test("J3Prose wide tables scroll sideways in a named scroll area whose viewport is one tab stop", verification({
  component: "j3prose", category: "keyboard",
  states: ["standard"], variants: ["table"],
  note: "Chromium at the fixture's 360 px box: a table wider than the column scrolls in J3ScrollArea named Markdown table; its viewport takes Tab and draws the J3ScrollArea ring; the first column stays in view.",
}), async ({ page }) => {
  const root = await fixture(page);
  const area = root.locator("#parts .j3-prose-table").last();
  const viewport = area.locator(".j3-scroll-area-viewport");
  await expect(viewport).toHaveAttribute("aria-label", "Markdown table");
  await expect(viewport).toHaveAttribute("tabindex", "0");
  expect(await viewport.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await viewport.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  const first = area.locator("td").first();
  expect(Math.round((await box(first)).x)).toBe(Math.round((await box(viewport)).x));
});

test("J3Prose hostile Markdown: nothing executable reaches the DOM and refused links stay text", verification({
  component: "j3prose", category: "structure",
  states: ["standard"], variants: ["hostile"],
  note: "Chromium DOM after rendering script, iframe, img onerror and svg markup, event-handler attributes, javascript:, data: and vbscript: links in mixed case, control characters inside and at the edges of destinations, entity- and percent-encoded schemes, unbalanced and over-deep parentheses, a hostile code-fence label and 300 nested quotes: no script, iframe, img, object, embed, style or foreign svg element; no on* attribute on any element; every href resolves to http(s) or this page's origin; no handler ran.",
}), async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => { errors.push(`dialog ${dialog.message()}`); return dialog.dismiss(); });
  const root = await fixture(page);
  const hostile = root.locator("#hostile");
  await expect(hostile.locator("p").first()).toBeVisible();
  const report = await hostile.evaluate(el => {
    const all = [el, ...el.querySelectorAll("*")];
    return {
      dangerous: el.querySelectorAll("script, iframe, img, object, embed, style, link, form, math, use, frame, frameset, base, meta").length,
      foreignSvg: [...el.querySelectorAll("svg")].filter((svg) => !svg.classList.contains("j3-prose-out") && !svg.closest(".j3-code-actions") && !svg.closest(".j3-checkbox-box")).length,
      handlers: all.flatMap(node => [...node.attributes].filter(({ name }) => /^on/i.test(name) || ["src", "srcdoc", "formaction", "xlink:href", "autofocus"].includes(name)).map(({ name }) => `${node.tagName} ${name}`)),
      protocols: [...el.querySelectorAll("a[href]")].map(a => a.protocol),
      origins: [...el.querySelectorAll("a[href]")].map(a => a.protocol.startsWith("http") && a.target !== "_blank" ? a.origin === location.origin : true),
      inputs: [...el.querySelectorAll("input")].map(input => `${input.type} ${input.disabled}`),
      taskChecks: [...el.querySelectorAll('.j3-checkbox button[role="checkbox"]')].map(btn => [btn.getAttribute("aria-checked"), btn.getAttribute("aria-readonly"), btn.disabled]),
      text: el.textContent,
      depth: (() => { let depth = 0; for (let node = el.querySelector("blockquote"); node; node = node.querySelector(":scope > blockquote")) depth += 1; return depth; })(),
    };
  });
  expect(report.dangerous).toBe(0);
  expect(report.foreignSvg).toBe(0);
  expect(report.handlers).toEqual([]);
  expect(report.protocols.every(protocol => protocol === "http:" || protocol === "https:")).toBe(true);
  expect(report.origins.every(Boolean)).toBe(true);
  expect(report.inputs).toEqual([]);
  expect(report.taskChecks).toEqual([["true", "true", false], ["false", "true", false]]);
  expect(report.text).toContain("<script>window.__pwned = 1</script>");
  expect(report.text).toContain("<img src=x onerror=\"window.__pwned = 1\">");
  expect(report.text).toContain("js JS data vb");
  expect(report.text).toContain("[unbalanced](https://a.b/(c)");
  expect(report.text).not.toMatch(/[\u0000-\u0008\u000b-\u001f\u007f]/);
  expect(report.depth).toBe(8);
  // Hovering and pressing the rendered text runs nothing either.
  for (const text of ["hover", "js", "raw"]) await hostile.getByText(text, { exact: false }).first().hover();
  await hostile.getByText("js JS data vb").click();
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  expect(errors).toEqual([]);
});

test("J3Prose very long hostile Markdown: 200,000-character and single-line inputs render within budget with no prose-box overflow", verification({
  component: "j3prose", category: "structure",
  states: ["standard"], variants: ["hostile", "long-input"],
  note: "Chromium DOM, layout and timing for 200,000-character hostile Markdown cases (200,000-char unbroken single line, 200,000 unbalanced brackets, 200,000 unclosed parens, 300 nested quotes + 200,000-char line + script tag, and ~200,000-char multi-paragraph hostile payload): each case parses, mounts and lays out within the 1,500 ms budget (matching markdown.test.ts:183), never overflows the prose box horizontally (scrollWidth <= clientWidth, children inside prose rect), and emits nothing executable.",
}), async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => { errors.push(`dialog ${dialog.message()}`); return dialog.dismiss(); });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/prose-long.ts").then(() => undefined));
  await expect(page.locator("#prose-long")).toBeAttached();
  const names = await page.evaluate(() => window.__longProseCases);
  expect(names).toEqual(["singleLine", "unbalancedBrackets", "unclosedParens", "deepQuotesLong", "manyParagraphs"]);
  for (const name of names) {
    const report = await page.evaluate(caseName => window.__renderLongProse(caseName), name);
    expect(report.length, `${name} length`).toBeGreaterThanOrEqual(200_000);
    if (name !== "manyParagraphs") {
      expect(report.longestLine, `${name} longest line`).toBeGreaterThanOrEqual(200_000);
    }
    expect(report.ms, `${name} rendered in ${Math.round(report.ms)} ms`).toBeLessThan(1500);
    expect(report.scrollWidth, `${name} prose box scrollWidth <= clientWidth`).toBeLessThanOrEqual(report.clientWidth + 1);
    expect(report.proseWidth, `${name} prose width <= measure`).toBeLessThanOrEqual(report.maxWidthPx + 1);
    expect(report.maxChildRight, `${name} children stay inside prose box`).toBeLessThanOrEqual(report.proseRight + 1);
    expect(report.dangerous, `${name} dangerous elements`).toBe(0);
    expect(report.foreignSvg, `${name} foreign SVGs`).toBe(0);
    expect(report.handlers, `${name} event handlers`).toEqual([]);
    expect(report.unsafeLinks, `${name} unsafe links`).toEqual([]);
  }
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  expect(errors).toEqual([]);
});

test("J3Prose links keep a LinkText underline at rest, under the pointer and on focus in forced colours", verification({
  component: "j3prose", category: "appearance",
  states: ["rest", "hover", "focus-visible"], variants: ["internal", "external", "slot", "forced-colors"],
  note: "Chromium forcedColors: active emulation with a real pointer and real focus: a rendered internal link, a rendered external link and a plain slotted link each have a solid 1 px underline in the system LinkText, because forced colours drop the gradient strip. No Windows High Contrast run.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.emulateMedia({ forcedColors: "active" });
  const system = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.cssText = "color: LinkText; forced-color-adjust: none";
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  const expected = { line: "underline", style: "solid", thickness: "1px", color: system, image: "none" };
  const internal = root.locator("#sample a.j3-prose-link").first();
  const external = root.locator("#sample a.j3-prose-link--external");
  const slotted = root.locator("#slot a");
  for (const [name, link, drawn] of [
    ["internal", internal, internal.locator(".j3-prose-ink")],
    ["external", external, external.locator(".j3-prose-ink")],
    ["slot", slotted, slotted],
  ]) {
    const underline = () => drawn.evaluate(el => {
      const s = getComputedStyle(el);
      return {
        line: s.textDecorationLine, style: s.textDecorationStyle, thickness: s.textDecorationThickness,
        color: s.textDecorationColor, image: s.backgroundImage,
      };
    });
    expect.soft(await underline(), `${name} at rest`).toEqual(expected);
    await link.hover();
    expect.soft(await underline(), `${name} hover`).toEqual(expected);
    await page.mouse.move(0, 0);
    await link.focus();
    expect.soft(await underline(), `${name} focus`).toEqual(expected);
  }
});

test("J3Prose slotted new-tab links retain an arrow in forced colors", verification({
  component: "j3prose", category: "appearance", states: ["rest"], variants: ["slot", "forced-colors"],
  note: "Checks the computed glyph and accessible name in Chromium forced colors. No native screen reader coverage.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const link = (await fixture(page)).locator("#slot a");
  await link.evaluate(el => {
    el.className = "external";
    el.setAttribute("target", "_blank");
  });
  await expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
  expect(await css(link, "content", "::after")).toContain("↗");
});

test("J3Prose forwarded slots keep every link and its name and avoid inactive keyboard stops", verification({
  component: "j3prose", category: "structure", states: ["rest", "updated"],
  variants: ["slot", "forwarded", "server", "image", "code", "component"],
  note: "Chromium checks accessible names and tab stops for the docs callout forwarding pattern. No manual screen reader claim.",
}), async ({ page }) => {
  const errors = [];
  page.on("console", message => { if (message.type() === "error" && message.text().includes("[J3Prose]")) errors.push(message.text()); });
  const slot = (await fixture(page)).locator("#forwarded");
  const names = { guide: "Guide", image: "Installation guide", icon: "Illustration", code: "install", component: "Component guide", decorative: "", empty: "" };
  for (const output of [slot, page.locator("#prose-server")]) {
    await expect(output.locator("a")).toHaveCount(Object.keys(names).length);
    for (const [id, name] of Object.entries(names)) {
      await expect(output.locator(`a[href="#${id}"]`)).toHaveAccessibleName(name);
    }
  }
  // One report per nameless link, none for the named ones.
  expect(errors).toHaveLength(2);
  const chip = slot.locator("#code-parent code");
  await expect(chip).toHaveAttribute("tabindex", "0");
  await slot.locator("#code-parent").evaluate(parent => {
    parent.setAttribute("role", "button");
    parent.tabIndex = 0;
  });
  await expect(chip).not.toHaveAttribute("tabindex");
  await expect(chip).not.toHaveAttribute("role");
});

test("J3Prose rich links keep their native names and inline code yields to an interactive parent", verification({
  component: "j3prose", category: "structure", states: ["rest", "updated"],
  variants: ["slot", "image", "code", "labelledby"],
  note: "Chromium accessible names and DOM tab stops after slot changes. No screen reader or manual keyboard claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const slot = root.locator("#slot");
  await slot.evaluate(el => {
    el.insertAdjacentHTML("beforeend", [
      '<a href="#image" target="_blank"><span aria-hidden="true">★</span><img alt="Installation guide"></a>',
      '<a href="#code" target="_blank"><code>install</code></a>',
      '<span id="guide-heading">Read me</span><a href="#guide" target="_blank" aria-labelledby="guide-heading">Guide</a>',
      '<span id="code-parent"><code>example</code></span>',
    ].join(""));
  });
  await expect(slot.locator('a[href="#image"]')).toHaveAccessibleName("Installation guide");
  await expect(slot.locator('a[href="#code"]')).toHaveAccessibleName("install");
  const guide = slot.locator('a[href="#guide"]');
  await expect(guide).toHaveAccessibleName("Read me");
  const chip = slot.locator("#code-parent code");
  await expect(chip).toHaveAttribute("tabindex", "0");
  await slot.evaluate(el => {
    el.querySelector("#guide-heading").remove();
    const parent = el.querySelector("#code-parent");
    parent.setAttribute("role", "button");
    parent.tabIndex = 0;
  });
  await expect(guide).toHaveAccessibleName("Guide");
  await expect(chip).not.toHaveAttribute("tabindex");
  await expect(chip).not.toHaveAttribute("role");
});

test("J3Prose adds the new-tab cue to plain text links only and keeps every other name the browser computes", verification({
  component: "j3prose", category: "structure", states: ["rest", "updated"],
  variants: ["slot", "image", "title", "labelledby", "decorative"],
  note: "Chromium accessible names. No screen reader claim.",
}), async ({ page }) => {
  const slot = (await fixture(page)).locator("#slot");
  await slot.evaluate(el => {
    const star = '<span aria-hidden="true">★</span>';
    // A div: a block inside the link would close a paragraph and split the link in two.
    const link = (id, attrs, body) => `<div><a href="#${id}" target="_blank" ${attrs}>${body}</a></div>`;
    el.insertAdjacentHTML("beforeend", [
      '<span id="void-name"></span><span id="alt-name"><img alt="Diagram"></span><span id="hidden-name" hidden>Hidden label</span>',
      link("title", 'title="Titled"', star), link("decorative", "", star), link("mixed", "", "Read the <b>guide</b>"),
      link("void", 'aria-labelledby="void-name"', "Fallback"), link("alt", 'aria-labelledby="alt-name"', "x"),
      link("hidden", 'aria-labelledby="hidden-name"', "x"), link("cued", "", "<b>Guide</b> (opens in a new tab)"),
      link("none", 'title="Docs"', `${star}<span style="display:none">Docs</span>`), link("svg", 'title="Docs"', "<svg><style>.a{fill:red}</style><path/></svg>"),
      link("empty-alt", "", '<img alt="" title="Foo">'), link("invisible", "", '<span style="visibility:hidden">Docs</span>'),
      '<h3 id="cued-heading"><a href="#h" target="_blank"><code>x</code></a></h3>', link("by-cued", 'aria-labelledby="cued-heading"', "More"),
      '<style>@media (max-width: 500px) { #slot .wide { display: none } }</style>', link("responsive", 'title="Docs"', `${star}<b class="wide">Documentation</b>`),
      '<style>@media (max-width: 1000px) { .late { display: none } } .shut .veiled { display: none }</style>',
      link("same-box", 'title="Docs"', `${star}<b class="late">Documentation</b>`), link("veiled", 'title="Docs"', `${star}<b class="veiled">Documentation</b>`),
      // Names the browser takes from labels inside the content (review a3).
      '<p id="cap">Sales by month</p>', link("chart", "", '<svg role="img" aria-labelledby="cap"></svg>'), link("inner", "", '<b aria-labelledby="cap">Inner</b>'),
      link("logo", "", '<svg role="img" aria-labelledby="lt ld"><title id="lt">GitHub</title><desc id="ld">Logo</desc></svg>'),
      link("figure", "", '<figure><img alt="Factory"><figcaption>Our factory</figcaption></figure>'), link("icon-title", "", '<i title="GitHub"></i>'),
      link("svg-desc", "", "<svg><desc>Created with Sketch.</desc><path/></svg>"), link("article", "", "<article>Card</article>"),
      link("heading", "", "<h3>Heading</h3>"),
      link("plain", "", "Plain"),
      // Labels the browser does not read (reviews a5 and a6).
      '<details><summary>Part</summary><p id="folded">Guide</p></details><div inert><p id="held">Guide</p></div><p id="part"><span hidden>Guide</span></p>',
      link("folded", 'aria-labelledby="folded"', "Docs"), link("held", 'aria-labelledby="held"', "Docs"), link("part", 'aria-labelledby="part"', "Docs"),
      '<div hidden="until-found"><p id="found">Guide</p></div>', link("found", 'aria-labelledby="found"', "Docs"),
      link("spaced", 'id="my link"', "<b>Guide</b>"), link("twin", 'id="twin"', "<b>Guide</b>"),
    ].join(""));
  });
  const cue = "(opens in a new tab)";
  const names = {
    plain: `Plain ${cue}`, void: "Fallback", hidden: "Hidden label", folded: "Docs", held: "Docs", part: "Docs", found: "Docs",
    title: "Titled", decorative: "", mixed: "Read the guide", alt: "Diagram", cued: `Guide ${cue}`,
    none: "Docs", svg: "Docs", "empty-alt": "", invisible: "", "by-cued": "x",
    chart: "Sales by month", inner: "Sales by month", logo: "GitHub Logo", figure: "", "icon-title": "", "svg-desc": "", article: "", heading: "Heading", spaced: "Guide", twin: "Guide",
  };
  // Chromium's own accessibility tree: Playwright's name computation differs from it on decorative images.
  const cdp = await page.context().newCDPSession(page);
  const nameOf = async id => {
    const { result } = await cdp.send("Runtime.evaluate", { expression: `document.querySelector('#slot a[href="#${id}"]')` });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", { objectId: result.objectId, fetchRelatives: false });
    return nodes[0].name?.value ?? "";
  };
  for (const [id, name] of Object.entries(names)) await expect.poll(() => nameOf(id), id).toBe(name);
  for (const [width, name] of [[900, "Documentation"], [400, "Docs"], [900, "Documentation"]]) {
    await page.setViewportSize({ width, height: 800 });
    // A title beside content: the browser's own name, without the cue.
    await expect.poll(() => nameOf("responsive")).toBe(name);
  }
  // Hidden by a breakpoint that leaves the prose's size alone, and by a class outside the prose (review a2).
  for (const [width, name] of [[1280, "Documentation"], [900, "Docs"], [1280, "Documentation"]]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(shut => document.body.classList.toggle("shut", shut), width === 900);
    await expect.poll(() => nameOf("same-box")).toBe(name);
    await expect.poll(() => nameOf("veiled")).toBe(name);
  }
  await page.evaluate(() => document.body.prepend(Object.assign(document.createElement("div"), { id: "twin", textContent: "Somewhere else" })));
  await expect.poll(() => nameOf("twin")).toBe("Guide");
  // The browser reads the label once its part opens, and the text again when it closes.
  for (const [open, name] of [[true, "Guide"], [false, "Docs"]]) {
    await slot.locator("details").last().evaluate((el, value) => { el.open = value; }, open);
    await expect.poll(() => nameOf("folded")).toBe(name);
  }
});

test.describe("J3Prose links on a touch device", () => {
  test.use({ viewport: { width: 412, height: 900 }, hasTouch: true, isMobile: true });

  test("a J3Prose link under a touch pointer keeps its resting underline until it has focus", verification({
    component: "j3prose", category: "enhancements",
    states: ["rest", "focus"], variants: ["internal", "coarse-pointer"],
    note: "Chromium mobile emulation (hasTouch, isMobile; hover: none): the link matches :hover and keeps the 60 % underline; focus still draws it full (rule mobile.layout, #717).",
  }), async ({ page }) => {
    const root = await fixture(page);
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    const link = root.locator("#sample a.j3-prose-link").first(), ink = link.locator(".j3-prose-ink");
    const strip = value => `linear-gradient(${value} 0px, ${value} 1px, rgba(0, 0, 0, 0) 1px)`;
    const faint = strip(await colour(root, "--color-v5-link", 60)), full = strip(await colour(root, "--color-v5-link"));
    await expect(ink).toHaveCSS("background-image", faint);
    await link.hover();
    expect(await link.evaluate(el => el.matches(":hover"))).toBe(true);
    await expect(ink).toHaveCSS("background-image", faint);
    await link.focus();
    await expect(ink).toHaveCSS("background-image", full);
  });
});
