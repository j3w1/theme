import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  black: "rgb(0, 0, 0)",
  line: "rgb(72, 43, 43)",
  structure: "rgb(106, 28, 26)",
  track: "rgb(36, 20, 20)",
  rose: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  muted: "rgb(212, 134, 139)",
  danger: "rgb(240, 113, 120)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/states.ts").then(() => undefined));
  const root = page.locator("#states");
  await expect(root.locator("#empty-standard")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map(name => [name, style.getPropertyValue(name)]));
}, properties);

const boxOf = locator => locator.evaluate(el => {
  const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
  return { left, top, right, bottom, width, height };
});

test("J3EmptyState Standard and Compact inline match v1.38 final computed cascade (A15)", verification({
  component: "j3emptystate", category: "appearance",
  states: ["standard", "inline"], variants: ["standard", "actions", "inline"],
  note: "Chromium computed style on Standard action card (v1.38 html:3731 final cascade, 3-track grid, 12 px padding, 32 px file icon, heading title, rose caption) and Compact inline (status chip, 4/8 px padding, 56 px min-height, no border); inventory C3 row 34. Pixel parity runs via parity/j3emptystate.mjs.",
}), async ({ page }) => {
  const root = await fixture(page);
  const standard = root.locator("#empty-standard");
  expect(await styleOf(standard, [
    "display", "padding-top", "padding-left", "gap", "background-color",
    "border-top-width", "border-top-style", "border-top-color", "border-top-left-radius",
    "font-size", "line-height", "color",
  ])).toEqual({
    display: "grid", "padding-top": "12px", "padding-left": "12px", gap: "12px",
    "background-color": V138.black, "border-top-width": "1px", "border-top-style": "solid",
    "border-top-color": V138.line, "border-top-left-radius": "0px",
    "font-size": "13px", "line-height": "18px", color: V138.rose,
  });
  await expect(standard.locator(".j3-empty-state-title")).toHaveCSS("color", V138.heading);
  await expect(standard.locator(".j3-empty-state-title")).toHaveCSS("font-weight", "700");
  await expect(standard.locator(".j3-empty-state-title")).toHaveCSS("font-size", "13px");
  await expect(standard.locator(".j3-empty-state-title")).toHaveCSS("line-height", "16px");
  await expect(standard.locator(".j3-empty-state-message")).toHaveCSS("color", V138.rose);
  await expect(standard.locator(".j3-empty-state-message")).toHaveCSS("font-size", "11px");
  await expect(standard.locator(".j3-empty-state-message")).toHaveCSS("line-height", "16px");
  const iconBox = await boxOf(standard.locator(".j3-empty-state-icon"));
  expect(iconBox.width).toBe(32);
  expect(iconBox.height).toBe(32);

  const inline = root.locator("#empty-inline");
  expect(await styleOf(inline, [
    "display", "padding-top", "padding-left", "min-height", "background-color", "border-top-width",
  ])).toEqual({
    display: "flex", "padding-top": "4px", "padding-left": "8px", "min-height": "56px",
    "background-color": V138.black, "border-top-width": "0px",
  });
});

test("J3ErrorState Block (centred per A35 / decision 287) and Inline match computed styles and keyboard details toggle", verification({
  component: "j3errorstate", category: "keyboard",
  states: ["block", "details-open", "inline"], variants: ["block", "inline"],
  note: "Chromium computed style and keyboard journey for J3ErrorState Block (Analyst A35 / decision 287: centred flex column with 32ch copy measure, 12/14 px padding, 1 px line border, 16 px danger warning icon with drop shadow, bold 13/20 px heading title, primary Retry, tertiary Show/Hide details toggle, black pre block with 1 px track border) and Inline one-line (14 px warning icon, danger title, muted dot, heading tertiary Retry, no frame); inventory C3 row 35. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const block = root.locator("#error-block");
  expect(await styleOf(block, [
    "display", "flex-direction", "align-items", "justify-content", "text-align",
    "padding-top", "padding-left", "gap", "background-color",
    "border-top-width", "border-top-style", "border-top-color", "font-size", "line-height",
  ])).toEqual({
    display: "flex", "flex-direction": "column", "align-items": "center",
    "justify-content": "center", "text-align": "center",
    "padding-top": "12px", "padding-left": "14px", gap: "12px",
    "background-color": V138.black, "border-top-width": "1px", "border-top-style": "solid",
    "border-top-color": V138.line, "font-size": "13px", "line-height": "18px",
  });
  // Analyst A35 / decision 287 centring probe for non-inline J3ErrorState.
  const errFrameBox = await boxOf(block);
  const errTopBox = await boxOf(block.locator(".j3-error-state-top"));
  expect(Math.abs((errFrameBox.left + errFrameBox.width / 2) - (errTopBox.left + errTopBox.width / 2))).toBeLessThanOrEqual(1);
  expect(Math.abs((errFrameBox.top + errFrameBox.height / 2) - (errTopBox.top + errTopBox.height / 2))).toBeLessThanOrEqual(1);
  await expect(block.locator(".j3-error-state-title")).toHaveCSS("color", V138.heading);
  await expect(block.locator(".j3-error-state-title")).toHaveCSS("font-weight", "700");
  await expect(block.locator(".j3-error-state-title")).toHaveCSS("line-height", "20px");
  await expect(block.locator(".j3-error-state-icon")).toHaveCSS("color", V138.danger);

  const toggle = block.locator("button.j3-error-state-toggle");
  const pre = block.locator("pre.j3-error-state-details");
  await expect(pre).toBeHidden();
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(pre).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveText("Hide details");
  expect(await styleOf(pre, [
    "background-color", "color", "border-top-width", "border-top-color",
    "padding-top", "padding-left", "font-size", "line-height",
  ])).toEqual({
    "background-color": V138.black, color: V138.rose, "border-top-width": "1px",
    "border-top-color": V138.track, "padding-top": "8px", "padding-left": "10px",
    "font-size": "12px", "line-height": "18px",
  });
  await page.keyboard.press("Space");
  await expect(pre).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  const inline = root.locator("#error-inline");
  expect(await styleOf(inline, [
    "display", "padding-top", "padding-left", "border-top-width", "min-height", "color",
  ])).toEqual({
    display: "flex", "padding-top": "0px", "padding-left": "0px",
    "border-top-width": "0px", "min-height": "24px", color: V138.danger,
  });
  await expect(inline.locator(".j3-error-state-sep")).toHaveCSS("color", V138.muted);
  await expect(inline.locator("button.j3-error-state-quiet-retry")).toHaveCSS("color", V138.heading);
  await inline.locator("button.j3-error-state-quiet-retry").click();
  expect(await page.evaluate(() => window.stateEvents.retries)).toContain("error-inline");
});

test("J3WaitState is centred both ways (decision 287) and its private details disclosure works by keyboard with -1 px focus ring", verification({
  component: "j3waitstate", category: "keyboard",
  states: ["waiting", "details-open", "focus-visible"], variants: ["default", "details"],
  note: "Chromium computed layout and centring probe for J3WaitState (decision 287: centred vertically and horizontally within 1 px, 8/12 px padding, 56 px min-height, 1 px line border, 11.5/17.25 px UI font) plus keyboard Tab, Enter/Space toggle, aria-expanded, aria-controls and -1 px focus-visible ring on the private inline details disclosure (lead ruling msg_1ad6f1070ecf); inventory C3 row 36. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const wait = root.locator("#wait-default");
  expect(await styleOf(wait, [
    "display", "flex-direction", "align-items", "justify-content", "text-align",
    "padding-top", "padding-left", "min-height", "background-color",
    "border-top-width", "border-top-color", "font-size", "line-height",
  ])).toEqual({
    display: "flex", "flex-direction": "column", "align-items": "center",
    "justify-content": "center", "text-align": "center",
    "padding-top": "8px", "padding-left": "12px", "min-height": "56px",
    "background-color": V138.black, "border-top-width": "1px",
    "border-top-color": V138.line, "font-size": "11.5px", "line-height": "17.25px",
  });
  // Decision 287 centring probe: copy group centred within 1 px horizontally and vertically in the frame.
  const frameBox = await boxOf(wait);
  const copyBox = await boxOf(wait.locator(".j3-wait-state-copy"));
  const frameMidX = frameBox.left + frameBox.width / 2;
  const copyMidX = copyBox.left + copyBox.width / 2;
  const frameMidY = frameBox.top + frameBox.height / 2;
  const copyMidY = copyBox.top + copyBox.height / 2;
  expect(Math.abs(frameMidX - copyMidX)).toBeLessThanOrEqual(1);
  expect(Math.abs(frameMidY - copyMidY)).toBeLessThanOrEqual(1);

  // Private details disclosure keyboard + focus ring test (lead ruling msg_1ad6f1070ecf).
  const full = root.locator("#wait-full");
  const toggle = full.locator("button.j3-wait-state-details-toggle");
  const body = full.locator(".j3-wait-state-details-body");
  await expect(body).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  const controlsId = await toggle.getAttribute("aria-controls");
  expect(controlsId).toBe(await body.getAttribute("id"));

  // Reach toggle via keyboard Tab so :focus-visible engages.
  await toggle.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();
  expect(await toggle.evaluate(el => el.matches(":focus-visible"))).toBe(true);
  expect(await styleOf(toggle, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid", "outline-width": "1px", "outline-color": V138.focus, "outline-offset": "-1px",
  });

  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(body).toBeVisible();
  const code = body.locator("code");
  await expect(code).toHaveText("job_id=4471 · runner=eu-west");
  const codeStyles = await styleOf(code, [
    "font-family", "display", "padding-top", "padding-right", "padding-bottom", "padding-left",
    "background-color", "font-size", "line-height",
  ]);
  expect(codeStyles["font-family"]).toContain("Hack Nerd Font");
  expect({
    display: codeStyles.display,
    "padding-top": codeStyles["padding-top"],
    "padding-right": codeStyles["padding-right"],
    "padding-bottom": codeStyles["padding-bottom"],
    "padding-left": codeStyles["padding-left"],
    "background-color": codeStyles["background-color"],
    "font-size": codeStyles["font-size"],
    "line-height": codeStyles["line-height"],
  }).toEqual({
    display: "inline",
    "padding-top": "0px",
    "padding-right": "0px",
    "padding-bottom": "0px",
    "padding-left": "0px",
    "background-color": "rgba(0, 0, 0, 0)",
    "font-size": "11.5px",
    "line-height": "18.4px",
  });

  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(body).toBeHidden();
});

test("J3EmptyState reduced motion cancels hover icon lift under OS reducedMotion and J3Provider motion='reduce' (a2.1)", verification({
  component: "j3emptystate", category: "motion",
  states: ["hover", "reduced-motion"], variants: ["os-reduce", "provider-reduce"],
  note: "Chromium hover test for J3EmptyState Standard action card under both OS prefers-reduced-motion: reduce and J3Provider motion='reduce', verifying .j3-empty-state-icon stays at transform: none (v1.38 html:3772).",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await fixture(page);
  const standard = root.locator("#empty-standard");
  await standard.hover();
  await expect(standard.locator(".j3-empty-state-icon")).toHaveCSS("transform", "none");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  const providerReduced = root.locator("#empty-reduced-motion");
  await providerReduced.hover();
  await expect(providerReduced.locator(".j3-empty-state-icon")).toHaveCSS("transform", "none");
});

test("J3EmptyState standard #actions button works by Tab + Enter and wraps below copy at 412 px (a2.11)", verification({
  component: "j3emptystate", category: "keyboard",
  states: ["actions", "reflow"], variants: ["standard", "412px"],
  note: "Chromium keyboard reachability (Tab + Enter) on J3EmptyState Standard #actions slot button and narrow-viewport (<480 px) vertical reflow placing actions below copy. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const actionBtn = root.locator("#empty-action-btn");
  await page.evaluate(() => {
    const anchor = document.body.insertBefore(document.createElement("span"), document.body.firstChild);
    anchor.tabIndex = -1;
    anchor.focus();
    anchor.remove();
  });
  let reached = false;
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press("Tab");
    if (await actionBtn.evaluate(el => el === document.activeElement)) {
      reached = true;
      break;
    }
  }
  expect(reached).toBe(true);
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.stateEvents.actions)).toContain("empty-with-action");

  await page.setViewportSize({ width: 412, height: 900 });
  const card = root.locator("#empty-with-action");
  const textBox = await boxOf(card.locator(".j3-empty-state-text"));
  const actionsBox = await boxOf(card.locator(".j3-empty-state-actions"));
  expect(actionsBox.top).toBeGreaterThanOrEqual(textBox.bottom - 1);
});

test("J3WaitState private details toggle maps keyboard focus ring to Highlight under forced-colors: active (a2.7)", verification({
  component: "j3waitstate", category: "appearance",
  states: ["focus-visible", "forced-colors"], variants: ["details"],
  note: "Chromium forced-colors: active check for J3WaitState private details toggle button focus-visible outline-color mapped to system Highlight.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  const toggle = root.locator("#wait-full button.j3-wait-state-details-toggle");
  await toggle.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();
  expect(await toggle.evaluate(el => el.matches(":focus-visible"))).toBe(true);
  const { actual, expected } = await toggle.evaluate(el => {
    const probe = document.createElement("span");
    probe.style.outline = "1px solid Highlight";
    document.body.appendChild(probe);
    const expected = getComputedStyle(probe).outlineColor;
    probe.remove();
    return { actual: getComputedStyle(el).outlineColor, expected };
  });
  expect(actual).toBe(expected);
});

test("state components hydrate from SSR HTML without mismatch warnings", verification({
  component: "j3emptystate", category: "rendering",
  states: ["standard", "inline", "block", "waiting"], variants: ["ssr", "hydration"],
  note: "Chromium SSR renderToString + createSSRApp hydration for J3EmptyState, J3ErrorState and J3WaitState, asserting zero hydration/mismatch console warnings and working post-hydration toggles.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", message => { if (["warning", "error"].includes(message.type())) warnings.push(message.text()); });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/states-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-empty")).toBeVisible();
  await expect(page.locator("#ssr-error")).toBeVisible();
  await expect(page.locator("#ssr-wait")).toBeVisible();
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  expect(warnings.filter(text => /hydrat|mismatch/i.test(text))).toEqual([]);
  await page.locator("#ssr-error button.j3-error-state-toggle").click();
  await expect(page.locator("#ssr-error pre.j3-error-state-details")).toBeVisible();
  await page.locator("#ssr-wait button.j3-wait-state-details-toggle").click();
  await expect(page.locator("#ssr-wait .j3-wait-state-details-body")).toBeVisible();
});

test("state components have zero horizontal overflow at 1440 px, 412 px and 200% text scale including 80-char titles (a2.5, a4.4)", verification({
  component: "j3emptystate", category: "reflow",
  states: ["standard", "inline", "block", "waiting"], variants: ["1440px", "412px", "200%-text"],
  note: "Chromium viewport reflow at 1440 px, 412 px and 200% text scale for J3EmptyState, J3ErrorState and J3WaitState, asserting 32ch title measure on block Wait, inline Empty and inline Wait.",
}), async ({ page }) => {
  const targets = [
    ["#empty-inline-long", ".j3-empty-state-title"],
    ["#wait-long", ".j3-wait-state-title"],
    ["#wait-inline-long", ".j3-wait-state-title"],
  ];
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const root = await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    for (const [id, titleSel] of targets) {
      const m = await root.locator(id).evaluate((el, sel) => {
        const title = el.querySelector(sel);
        const probe = document.createElement("span");
        probe.style.cssText = "position:absolute;visibility:hidden;width:32ch;";
        title.parentElement.appendChild(probe);
        const max32ch = probe.getBoundingClientRect().width;
        probe.remove();
        return {
          titleWidth: title.getBoundingClientRect().width,
          max32ch,
          rootOverflow: el.scrollWidth - el.clientWidth,
        };
      }, titleSel);
      expect(m.rootOverflow, `${id} overflow at ${width}px`).toBeLessThanOrEqual(0);
      expect(m.titleWidth, `${id} title <= 32ch at ${width}px`).toBeLessThanOrEqual(m.max32ch + 1);
    }
  }

  // 200% text scale at 1440 px and 412 px (measure 32ch cap and overflow after scaling).
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const root = await fixture(page);
    await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
    const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(docOverflow, `doc overflow at ${width}px 200% text scale`).toBeLessThanOrEqual(0);
    for (const [id, titleSel] of targets) {
      const m = await root.locator(id).evaluate((el, sel) => {
        const title = el.querySelector(sel);
        const probe = document.createElement("span");
        probe.style.cssText = "position:absolute;visibility:hidden;width:32ch;";
        title.parentElement.appendChild(probe);
        const max32ch = probe.getBoundingClientRect().width;
        probe.remove();
        return {
          titleWidth: title.getBoundingClientRect().width,
          max32ch,
          rootOverflow: el.scrollWidth - el.clientWidth,
        };
      }, titleSel);
      expect(m.rootOverflow, `${id} overflow at ${width}px 200% text scale`).toBeLessThanOrEqual(0);
      expect(m.titleWidth, `${id} title <= 32ch at ${width}px 200% text scale`).toBeLessThanOrEqual(m.max32ch + 1);
    }
  }
});
