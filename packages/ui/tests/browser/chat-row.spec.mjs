import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  selected: "rgb(20, 8, 8)",
  track: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  control: "rgb(200, 26, 26)",
  focus: "rgb(229, 57, 53)",
  accent: "rgb(247, 63, 53)",
  green: "rgb(130, 217, 160)",
  violet: "rgb(217, 166, 255)",
  gold: "rgb(242, 198, 114)",
  heading: "rgb(244, 238, 238)",
  text: "rgb(233, 148, 153)",
  muted: "rgb(189, 120, 125)",
  subtle: "rgb(166, 106, 110)",
  rose: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  typingPill: "rgb(13, 7, 7)",
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, props) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(props.map(name => [name, s.getPropertyValue(name)]));
  }, properties);

const fixture = async (page, { reduced = false } = {}) => {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/chat-row.ts").then(() => undefined));
  const root = page.locator("#chat-row-composer-fixture");
  await expect(root.locator("#cr-unread")).toBeVisible();
  await expect(root.locator("#cmp-empty")).toBeVisible();
  return root;
};

test("J3ChatRow computes v1.38 final cascade styles, hover lift, keyboard ring, reduced motion and disabled guard", verification({
  component: "j3chatrow",
  category: "appearance",
  states: ["unread", "own-read", "muted-media", "typing", "selected", "archived", "disabled", "hover", "focus-visible"],
  variants: ["default", "archived", "provider-reduced-motion", "media-reduced-motion"],
  note: "Chromium computed styles for all 7 inventory states against v1.38 final cascade: 56 px row / 48 px archived, 40 px round avatar, selected #140808, unread accent time #f73f35, read ticks #82d9a0, typing pill #0d0707, Inter preview font, Hack mono name/time, 38 % disabled with no hover lift, hover #0d0707, -3 px keyboard focus ring #e53935, reduced motion pause. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  // Geometry and token roles across inventory states
  expect(await styleOf(root.locator("#cr-unread > .j3-chat-row-hit"), ["min-height", "padding-top", "padding-left"])).toEqual({
    "min-height": "56px",
    "padding-top": "8px",
    "padding-left": "12px",
  });
  expect(await styleOf(root.locator("#cr-unread .j3-chat-row-time"), ["color", "font-weight"])).toEqual({
    color: V5.accent,
    "font-weight": "700",
  });
  expect(await styleOf(root.locator("#cr-unread .j3-chat-row-count"), ["background-color", "color", "height"])).toEqual({
    "background-color": V5.control,
    color: V5.heading,
    height: "20px",
  });
  const avatarBox = await root.locator("#cr-unread .j3-chat-row-avatar").boundingBox();
  expect(Math.round(avatarBox.width)).toBe(40);
  expect(Math.round(avatarBox.height)).toBe(40);

  // Inter on preview text; Hack Nerd Font on name and time
  const previewFont = await root.locator("#cr-unread .j3-chat-row-text").evaluate(el => getComputedStyle(el).fontFamily);
  const nameFont = await root.locator("#cr-unread .j3-chat-row-name").evaluate(el => getComputedStyle(el).fontFamily);
  expect(previewFont).toContain("Inter");
  expect(nameFont).toContain("Hack Nerd Font");
  await expect(root.locator("#cr-unread .j3-chat-row-preview")).toHaveCSS("color", V5.subtle);

  // Read ticks green
  await expect(root.locator("#cr-read .j3-chat-row-ticks")).toHaveCSS("color", V5.green);

  // Typing pill D-070 and green typing word
  await expect(root.locator("#cr-typing .j3-chat-row-typing-dots")).toHaveCSS("background-color", V5.typingPill);
  await expect(root.locator("#cr-typing .j3-chat-row-typing")).toHaveCSS("color", V5.green);
  await expect(root.locator("#cr-typing .j3-chat-row-typing-dots > i").first()).toHaveCSS("animation-name", "j3-chat-row-typing");
  await expect(root.locator("#cr-typing-reduced .j3-chat-row-typing-dots > i").first()).toHaveCSS("animation-name", "none");
  await expect(root.locator("#cr-typing-reduced .j3-chat-row-typing-dots > i").first()).toHaveCSS("opacity", "0.8");

  // Selected row #140808 with white heading title (D-105)
  await expect(root.locator("#cr-selected > .j3-chat-row-hit")).toHaveCSS("background-color", V5.selected);
  await expect(root.locator("#cr-selected .j3-chat-row-name")).toHaveCSS("color", V5.heading);

  // Archived row 48 px min-height
  await expect(root.locator("#cr-archived > .j3-chat-row-hit")).toHaveCSS("min-height", "48px");

  // Hover on enabled row brightens title with no background tint (D-105); disabled stays transparent at 0.38 opacity
  const unreadHit = root.locator("#cr-unread > .j3-chat-row-hit");
  await unreadHit.hover();
  await expect(unreadHit).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(root.locator("#cr-unread .j3-chat-row-name")).toHaveCSS("color", V5.heading);

  await expect(root.locator("#cr-disabled")).toHaveCSS("opacity", "0.38");
  const disabledHit = root.locator("#cr-disabled > .j3-chat-row-hit");
  await disabledHit.hover({ force: true });
  await expect(disabledHit).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  // Keyboard focus ring (-3 px inset, 1 px solid #e53935) and activation
  await page.locator("#cr-read > .j3-chat-row-hit").focus();
  await page.keyboard.press("Shift+Tab");
  await expect(unreadHit).toBeFocused();
  expect(await styleOf(unreadHit, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V5.focus,
    "outline-offset": "-3px",
  });
  await page.keyboard.press("Enter");
  await expect(root.locator("#c402-counters")).toHaveAttribute("data-activations", "1");
  await expect(root.locator("#c402-counters")).toHaveAttribute("data-selects", "1");

  // Media prefers-reduced-motion pauses typing dots
  const reducedRoot = await fixture(page, { reduced: true });
  await expect(reducedRoot.locator("#cr-typing .j3-chat-row-typing-dots > i").first()).toHaveCSS("animation-name", "none");
});

test("J3Composer computes pill geometry, 170 px grow cap, review state tones, keyboard journeys and phone Enter-to-send", verification({
  component: "j3composer",
  category: "keyboard",
  states: ["empty-mic", "typing-send", "sending", "disabled", "focus", "overflow-cap", "phone-enter"],
  variants: ["default", "coarse-pointer", "provider-reduced-motion"],
  note: "Chromium computed styles, grow cap (170 px inside J3ScrollArea with zero native scrollbar), active pill focus border, Enter sends on desktop and phones (Jobs ruling 3), Shift+Enter inserts newline, and reduced motion pauses send/mic icon transition.",
}), async ({ page, browser }) => {
  const root = await fixture(page);

  // Pill and button geometry (VALUE-CENSUS rows 1-4)
  expect(await styleOf(root.locator("#cmp-empty .j3-composer-pill"), [
    "min-height", "border-top-left-radius", "background-color", "border-top-color",
  ])).toEqual({
    "min-height": "40px",
    "border-top-left-radius": "20px",
    "background-color": V5.track,
    "border-top-color": V5.line,
  });
  expect(await styleOf(root.locator("#cmp-empty .j3-composer-textarea"), [
    "min-height", "font-size", "line-height",
  ])).toEqual({
    "min-height": "38px",
    "font-size": "14px",
    "line-height": "20px",
  });
  expect(await styleOf(root.locator("#cmp-empty .j3-composer-send"), ["width", "height", "border-top-left-radius"])).toEqual({
    width: "40px",
    height: "40px",
    "border-top-left-radius": "50%",
  });

  // The record glyph takes the button's own ink, as the send glyph does
  await expect(root.locator("#cmp-empty .j3-composer-mic-glyph")).toHaveCSS("color", V5.bright);
  await expect(root.locator("#cmp-typing .j3-composer-send svg")).toHaveCSS("color", V5.bright);

  // Review state caption tones
  await expect(root.locator("#cmp-live .j3-composer-state")).toHaveCSS("color", V5.violet);
  await expect(root.locator("#cmp-approved .j3-composer-state")).toHaveCSS("color", V5.green);
  await expect(root.locator("#cmp-held .j3-composer-state")).toHaveCSS("color", V5.gold);
  // Any other state has the text colour (A510).
  await expect(root.locator("#cmp-draft .j3-composer-state")).toHaveCSS("color", V5.text);

  // Disabled state: textarea 0.38, primary send 0.45 per v1.38 final cascade
  await expect(root.locator("#cmp-disabled .j3-composer-textarea")).toHaveCSS("opacity", "0.38");
  await expect(root.locator("#cmp-disabled .j3-composer-send")).toHaveCSS("opacity", "0.45");

  // Sending: v1.38 keeps the pill actions at full strength, and they take no pointer
  const sendingAttach = root.locator("#cmp-sending .j3-composer-attach");
  await expect(sendingAttach).toHaveCSS("opacity", "1");
  await sendingAttach.scrollIntoViewIfNeeded();
  expect(await sendingAttach.evaluate(el => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(false);

  // Grow cap at 170 px inside J3ScrollArea viewport with vertical overflow
  const overflowMetrics = await root.locator("#cmp-overflow .j3-composer-input > .j3-scroll-area-viewport").evaluate(el => {
    const s = getComputedStyle(el);
    return {
      maxHeight: s.maxHeight,
      clientHeight: Math.round(el.clientHeight),
      scrollHeight: Math.round(el.scrollHeight),
      scrollbarWidth: s.scrollbarWidth,
    };
  });
  expect(overflowMetrics.maxHeight).toBe("170px");
  expect(overflowMetrics.clientHeight).toBeLessThanOrEqual(170);
  expect(overflowMetrics.scrollHeight).toBeGreaterThan(overflowMetrics.clientHeight);
  expect(overflowMetrics.scrollbarWidth).toBe("none");

  // Reduced motion disables send/mic label animation
  await expect(root.locator("#cmp-reduced .j3-composer-send > .j3-button-label")).toHaveCSS("animation-name", "none");

  // Desktop keyboard journey: focus turns pill border active red, Shift+Enter inserts newline, Enter sends
  const liveTa = root.locator("#cmp-live .j3-composer-textarea");
  await liveTa.click();
  await expect(root.locator("#cmp-live .j3-composer-pill")).toHaveCSS("border-top-color", V5.focus);
  await page.keyboard.type("Line 1");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("Line 2");
  await expect(liveTa).toHaveValue("Line 1\nLine 2");
  await page.keyboard.press("Enter");
  await expect(root.locator("#c402-counters")).toHaveAttribute("data-sent", "Line 1\nLine 2");
  await expect(liveTa).toHaveValue("");

  // Phone / coarse-pointer context: Enter still sends (Jobs ruling 3) and J3ChatRow mobile actions toggle works
  const phoneCtx = await browser.newContext({ hasTouch: true, viewport: { width: 412, height: 900 } });
  const phonePage = await phoneCtx.newPage();
  try {
    const phoneRoot = await fixture(phonePage);
    const phoneTa = phoneRoot.locator("#cmp-live .j3-composer-textarea");
    await phoneTa.tap();
    await phonePage.keyboard.type("Phone send");
    await phonePage.keyboard.press("Enter");
    await expect(phoneRoot.locator("#c402-counters")).toHaveAttribute("data-sent", "Phone send");

    // J3ChatRow coarse-pointer toggle reveals actions
    const moreBtn = phoneRoot.locator("#cr-actions button.j3-row-more");
    await expect(moreBtn).toBeVisible();
    await expect(phoneRoot.locator("#cr-action-archive")).toHaveCount(0);
    await moreBtn.click();
    await expect(phoneRoot.locator("#cr-action-archive")).toBeVisible();
  } finally {
    await phoneCtx.close();
  }
});

test("J3ChatRow and J3Composer hydrate from SSR with zero warnings and zero horizontal overflow at 1440 px and 412 px", verification({
  component: "j3chatrow",
  category: "rendering",
  states: ["ssr", "hydrated", "responsive-1440", "responsive-412"],
  variants: ["1440px", "412px", "200%-text-scale"],
  note: "Chromium SSR renderToString + client hydration with zero console warnings/errors, plus zero horizontal overflow at 1440 px, 412 px, and 412 px at 200 % text scale.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", err => warnings.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/chat-row-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-cr-unread")).toBeVisible();
  await expect(page.locator("#ssr-cmp-empty")).toBeVisible();
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  expect(warnings).toEqual([]);

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `zero horizontal overflow at ${width} px`).toBeLessThanOrEqual(0);
  }

  await page.setViewportSize({ width: 412, height: 900 });
  await fixture(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const scaledOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(scaledOverflow, "zero horizontal overflow at 412 px and 200% text scale").toBeLessThanOrEqual(0);
});

test("J3ChatRow exposes media text, honors selection and contrasts selected focus", verification({
  component: "j3chatrow", category: "keyboard",
  states: ["selected", "focus-visible", "muted-media"], variants: ["forced-colors", "non-selectable"],
  note: "Chromium focus and accessibility tree with system colors. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#cr-muted .j3-chat-row-hit")).toHaveAccessibleName(/Luis: Photo.*5 unread/);
  const text = root.locator("#cr-read .j3-chat-row-text");
  await expect(text).toHaveCSS("user-select", "none");
  await text.dblclick();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe("");
  await page.emulateMedia({ forcedColors: "active" });
  await root.locator("#cr-typing .j3-chat-row-hit").focus();
  await page.keyboard.press("Tab");
  const selected = root.locator("#cr-selected .j3-chat-row-hit");
  await expect(selected).toBeFocused();
  await expect(selected).toHaveCSS("outline-style", "solid");
  const colors = await styleOf(selected, ["outline-color", "background-color"]);
  expect(colors["outline-color"]).not.toBe(colors["background-color"]);
});

test("Overflowing J3Composer keeps one editing tab stop", verification({
  component: "j3composer", category: "keyboard",
  states: ["typing", "overflow"], variants: ["long-draft"],
  note: "Keyboard order at the 170 px scroll cap in Chromium.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#cmp-overflow .j3-composer-emoji").focus();
  await page.keyboard.press("Tab");
  await expect(root.locator("#cmp-overflow textarea")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(root.locator("#cmp-overflow .j3-composer-attach")).toBeFocused();
});

test("Holding Enter on J3Composer's send button sends once and never records", verification({
  component: "j3composer", category: "keyboard",
  states: ["typing", "empty"], variants: ["held-enter"],
  note: "Real key repeat in Chromium: Send becomes Record under the held key.",
}), async ({ page }) => {
  const root = await fixture(page);
  await root.locator("#cmp-live textarea").fill("Held");
  await root.locator("#cmp-live .j3-composer-send").focus();
  await page.keyboard.down("Enter");
  await expect(root.locator("#cmp-live .j3-composer-send")).toHaveAccessibleName("Record voice message");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(root.locator("#c402-counters")).toHaveAttribute("data-sent", "Held");
  await expect(root.locator("#c402-counters")).toHaveAttribute("data-records", "0");
  await page.keyboard.press("Enter");
  await expect(root.locator("#c402-counters")).toHaveAttribute("data-records", "1");
});

test("A locked J3Composer disables a slotted submit button for its form", verification({
  component: "j3composer", category: "keyboard",
  states: ["readonly", "unlocked"], variants: ["actions-slot", "form"],
  note: "Implicit submission from a sibling input in Chromium, and the actions fieldset adds no box.",
}), async ({ page }) => {
  const root = await fixture(page);
  const submit = root.locator("#cmp-form-submit"), counters = root.locator("#c402-counters");
  await expect(submit).toBeDisabled();
  await expect(root.locator("#cmp-form .j3-composer-actions")).toHaveCSS("display", "contents");
  await root.locator("#cmp-form-input").press("Enter");
  await expect(counters).toHaveAttribute("data-submits", "0");
  await root.locator("#cmp-form-unlock").click();
  await expect(submit).toBeEnabled();
  await root.locator("#cmp-form-input").press("Enter");
  await expect(counters).toHaveAttribute("data-submits", "1");
});
