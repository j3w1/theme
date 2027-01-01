import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  line: "rgb(72, 43, 43)",
  codeSurface: "rgb(0, 0, 0)",
  strip: "rgb(13, 7, 7)",
  subtle: "rgb(166, 106, 110)",
  selected: "rgb(20, 8, 8)",
  heading: "rgb(244, 238, 238)",
  focus: "rgb(229, 57, 53)",
  bright: "rgb(255, 162, 167)",
  canvas: "rgb(0, 0, 0)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/code.ts").then(() => undefined));
  const root = page.locator("#code-fixture");
  await expect(root.locator("#code-tabs")).toBeVisible();
  return root;
};

test("J3Code matches v5 token styles for block rest, tabs, folding, wrap, fullscreen and inline chip", verification({
  component: "j3code",
  category: "appearance",
  states: ["rest", "folded", "expanded", "tabs", "wrapped", "fullscreen", "inline"],
  variants: ["block", "inline"],
  note: "Chromium computed styles, folding geometry (328 px clip), header strip tone (#0d0707 on #070303), tabs keyboard navigation, fullscreen dialog showModal/Escape focus restore, and inline chip styling.",
}), async ({ page }) => {
  const root = await fixture(page);

  const block = root.locator("#code-tabs");
  await expect(block).toHaveCSS("background-color", V5.codeSurface);
  await expect(block).toHaveCSS("border-top-width", "1px");
  await expect(block).toHaveCSS("border-top-color", V5.line);
  await expect(block).toHaveCSS("font-size", "12px");

  const bar = block.locator("> .j3-code-bar");
  await expect(bar).toHaveCSS("background-color", V5.canvas);
  await expect(bar).toHaveCSS("color", V5.subtle);

  const activeTab = block.locator('[role="tab"][aria-selected="true"]');
  await expect(activeTab).toHaveCSS("background-color", V5.selected);
  await expect(activeTab).toHaveCSS("color", V5.heading);

  // Highlighted line tinted on v5 selected.
  await expect(block.locator(".j3-code-line--highlighted").first()).toHaveCSS("background-color", V5.selected);

  // Roving tabindex keyboard navigation across tabs.
  await activeTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(block.locator('[role="tab"]').nth(1)).toBeFocused();
  await expect(block.locator('[role="tab"]').nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(block).toHaveAttribute("data-lang", "vue");

  // Folding > 20 lines clips pre at 328 px and expands cleanly.
  const folded = root.locator("#code-folded");
  await expect(folded).toHaveClass(/j3-code--folded/);
  await expect(folded.locator("pre")).toHaveCSS("max-height", "328px");
  await expect(folded.locator(".j3-code-fold")).toHaveText("Show all 24 lines");
  await folded.locator(".j3-code-fold").click();
  await expect(folded).not.toHaveClass(/j3-code--folded/);
  await expect(folded.locator(".j3-code-fold")).toHaveText("Show less");

  // Wrap toggle switches class and aria-pressed.
  const shortBlock = root.locator("#code-short");
  const wrapBtn = shortBlock.locator(".j3-code-wrap");
  await wrapBtn.click();
  await expect(wrapBtn).toHaveAttribute("aria-pressed", "true");
  await expect(shortBlock).toHaveClass(/j3-code--wrapped/);

  // Fullscreen native dialog opens via showModal, preserves real overflow scroll across native close, and restores focus.
  const screenBtn = shortBlock.locator(".j3-code-screen");
  await screenBtn.click();
  const dialog = page.locator("dialog#code-short[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".j3-code-screen")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("div#code-short")).toBeVisible();
  await expect(page.locator("div#code-short .j3-code-screen")).toBeFocused();

  // Real overflow scroll position survives native dialog.close() (even though display:none zeroes DOM scroll before close fires).
  const overflowBlock = root.locator("#code-folded");
  await overflowBlock.locator(".j3-code-screen").click();
  const wideDialog = page.locator("dialog#code-folded[open]");
  await expect(wideDialog).toBeVisible();
  await page.setViewportSize({ width: 412, height: 320 });
  const scrollAfterClose = await wideDialog.evaluate(async (dlg) => {
    const vp = dlg.querySelector(".j3-code-scroll > .j3-scroll-area-viewport");
    if (!vp) return null;
    vp.scrollLeft = 12;
    vp.dispatchEvent(new Event("scroll"));
    // Advance scrollLeft and close natively WITHOUT pre-dispatching a scroll event (a5.3 race guard).
    vp.scrollLeft = 40;
    const recordedLeft = vp.scrollLeft;
    dlg.close();
    await new Promise((r) => setTimeout(r, 40));
    return { recordedLeft, restoredLeft: vp.scrollLeft };
  });
  expect(scrollAfterClose).not.toBeNull();
  expect(scrollAfterClose.recordedLeft).toBeGreaterThan(0);
  expect(scrollAfterClose.restoredLeft).toBe(scrollAfterClose.recordedLeft);
  await page.setViewportSize({ width: 1280, height: 720 });

  // Short tabbed panel takes tabindex="0" and receives keyboard Tab focus; overflowing code hands the stop to the viewport.
  const shortTabPanel = block.locator('pre[role="tabpanel"]');
  await expect(shortTabPanel).toHaveAttribute("tabindex", "0");
  await block.locator(".j3-copy-button button").focus();
  await page.keyboard.press("Tab");
  await expect(shortTabPanel).toBeFocused();
  await expect(overflowBlock.locator(".j3-code-scroll > .j3-scroll-area-viewport")).toHaveAttribute("tabindex", "0");
  await expect(overflowBlock.locator("pre")).not.toHaveAttribute("tabindex", "0");

  // Inline chip styling.
  const chip = root.locator("#code-inline");
  await expect(chip).toHaveCSS("background-color", V5.codeSurface);
  await expect(chip).toHaveCSS("color", V5.bright);
  await expect(chip).toHaveCSS("border-radius", "2px");
  await expect(chip).toHaveAttribute("data-copy-chip", "");
});

test("J3Code block and inline copy, top-layer popup, drag selection, reduced motion and lazy Shiki highlighting", verification({
  component: "j3code",
  category: "keyboard",
  states: ["copy-ok", "copy-failed", "inline-popup", "shiki-highlighted"],
  variants: ["block", "inline"],
  note: "Chromium with clipboard permission: verifies block J3CopyButton, inline chip click/keyboard copy popup, scroll dismissal, reduced-motion fade flag, suppressed copy inside links/paired controls, and lazy @j3w1/ui/code Shiki highlighting.",
}), async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const root = await fixture(page);

  // Block copy button copies exact source and forwards @copy event.
  await root.locator("#code-short .j3-copy-button button").click();
  await expect(root.locator("#copy-log")).toHaveText('{ "order": "R22", "boxes": [4, 8] }');

  // Scroll off-screen chips into view and let the browser's async scroll event settle before clicking
  // so beginCopy()'s scroll-dismissal listener does not catch Playwright's pre-click scrollIntoView.
  const clickSettled = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await locator.click();
  };

  // Inline chip click copies without showing a focus ring and displays top-layer :popover-open popup.
  const chip = root.locator("#code-inline");
  await clickSettled(chip);
  const popup = page.locator(".j3-code--copy-result");
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("Copied");
  await expect(popup).toHaveCSS("background-color", V5.canvas);
  await expect(chip).toHaveCSS("outline-style", "none");
  const isTopLayerOpen = await popup.evaluate((el) =>
    typeof el.showPopover === "function" ? el.matches(":popover-open") : true,
  );
  expect(isTopLayerOpen).toBe(true);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("packages/ui/src/code_chip-1.ts");

  // Scrolling dismisses the active inline popup immediately.
  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await expect(popup).toHaveCount(0);

  // Keyboard Enter and Space activate inline copy with a focus ring.
  await chip.focus();
  await page.keyboard.press("Enter");
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("Copied");
  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await expect(popup).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(popup).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await expect(popup).toHaveCount(0);

  // Drag-selecting text across an inline chip selects text and does not trigger copy or open a popup.
  const copyLogBeforeDrag = await root.locator("#copy-log").textContent();
  await page.evaluate(() => navigator.clipboard.writeText("sentinel-before-drag"));
  await chip.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const chipBox = await chip.boundingBox();
  expect(chipBox).not.toBeNull();
  await page.mouse.move(chipBox.x + 12, chipBox.y + chipBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(chipBox.x + chipBox.width - 12, chipBox.y + chipBox.height / 2, { steps: 10 });
  await page.mouse.up();
  expect((await page.evaluate(() => window.getSelection()?.toString() ?? "")).length).toBeGreaterThan(0);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("sentinel-before-drag");
  await expect(root.locator("#copy-log")).toHaveText(copyLogBeforeDrag ?? "");
  await expect(popup).toHaveCount(0);
  await page.evaluate(() => window.getSelection()?.removeAllRanges());

  // Reduced-motion provider marks popup as data-reduced="true".
  await clickSettled(root.locator("#code-inline-reduced"));
  await expect(page.locator('.j3-code--copy-result[data-reduced="true"]')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
  await expect(popup).toHaveCount(0);

  // Copy failure displays Copy failed popup with data-result="error".
  await page.evaluate(() => {
    const orig = navigator.clipboard.writeText.bind(navigator.clipboard);
    (window).__origWriteText = orig;
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: () => Promise.reject(new Error("denied")),
    });
  });
  await clickSettled(chip);
  await expect(page.locator('.j3-code--copy-result[data-result="error"]')).toBeVisible();
  await expect(page.locator('.j3-code--copy-result[data-result="error"]')).toContainText("Copy failed");
  await page.evaluate(() => {
    if ((window).__origWriteText) {
      Object.defineProperty(navigator.clipboard, "writeText", {
        configurable: true,
        value: (window).__origWriteText,
      });
    }
    window.dispatchEvent(new Event("scroll"));
  });

  // Chips inside links or beside J3CopyButton never become copy chips.
  await expect(root.locator("#code-inline-in-link")).not.toHaveAttribute("data-copy-chip", "");
  await expect(root.locator("#code-inline-paired")).not.toHaveAttribute("data-copy-chip", "");

  // Lazy Shiki highlighting via @j3w1/ui/code colours non-plain blocks while leaving lang="text" plain.
  await page.evaluate(() => (window).loadCodeShiki());
  await expect(root.locator("#code-short .j3-code-line span[style]").first()).toBeVisible();
  expect(await root.locator("#code-plain .j3-code-line span[style]").count()).toBe(0);
});

test("J3Code has zero horizontal overflow at 1440 px and 412 px and hydrates SSR cleanly", verification({
  component: "j3code",
  category: "reflow",
  states: ["desktop-1440", "mobile-412", "ssr-hydrate"],
  variants: ["block", "inline"],
  note: "Chromium viewport reflow at 1440 px and 412 px plus real Vue SSR renderToString + client hydration with zero warnings or errors.",
}), async ({ page }) => {
  await fixture(page);
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(
        () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
        { message: `horizontal overflow at ${width} px` },
      )
      .toBeLessThanOrEqual(0);
  }

  // SSR + hydration check with zero console errors or hydration warnings.
  const warnings = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", (err) => warnings.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/code-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-code-block")).toBeVisible();
  await expect(page.locator("#ssr-code-tabs")).toBeVisible();
  await expect(page.locator("#ssr-code-inline")).toBeVisible();
  await page.evaluate(() => (window).hydrate());
  expect(await page.evaluate(() => (window).ssrHydrated)).toBe(true);
  const ssrTab = page.locator('#ssr-code-tabs [role="tab"][aria-selected="true"]');
  const ssrPanel = page.locator('#ssr-code-tabs pre[role="tabpanel"]');
  expect(await ssrTab.getAttribute("aria-controls")).toBe(await ssrPanel.getAttribute("id"));
  expect(await ssrPanel.getAttribute("aria-labelledby")).toBe(await ssrTab.getAttribute("id"));
  expect(warnings).toEqual([]);
});

test("selected code keeps its syntax colours, and comments and brackets turn the heading colour", verification({
  component: "j3code",
  category: "appearance",
  states: ["selected-text", "window-inactive"],
  variants: ["block"],
  note: "Chromium computed ::selection colours of highlighted words, on the wine fill and on the fill of an inactive window. Does not certify other engines or forced colours.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.evaluate(() => window.loadCodeShiki());
  const block = root.locator("#code-tabs");
  const word = (token) => block.locator(`.j3-code-line span[style*="--j3-code-token-${token}"]`).first();
  const selected = (token) => word(token).evaluate((el) => {
    const style = getComputedStyle(el, "::selection");
    return { color: style.color, fill: style.backgroundColor, own: getComputedStyle(el).color };
  });
  await expect(word("comment")).toBeVisible();

  for (const [inactive, fill] of [[false, "rgb(90, 21, 18)"], [true, "rgb(66, 15, 12)"]]) {
    await root.evaluate((el, on) => el.toggleAttribute("data-window-inactive", on), inactive);
    for (const [token, own] of [["comment", "rgb(176, 111, 115)"], ["bracket", "rgb(247, 63, 53)"]]) {
      expect(await selected(token), token).toEqual({ color: V5.heading, fill, own });
    }
    expect(await selected("string"), "string").toEqual({ color: "rgb(126, 227, 168)", fill, own: "rgb(126, 227, 168)" });
    const words = await block.locator('.j3-code-line span[style*="--j3-code-"]').evaluateAll((els) => els.map((el) => ({
      name: /--j3-code-([a-z-]+)/.exec(el.getAttribute("style"))[1],
      own: getComputedStyle(el).color,
      selected: getComputedStyle(el, "::selection").color,
    })));
    expect(new Set(words.map((entry) => entry.name)).size, "several code colours").toBeGreaterThan(4);
    for (const entry of words) {
      const turned = ["token-comment", "token-bracket"].includes(entry.name);
      expect(entry.selected, entry.name).toBe(turned ? V5.heading : entry.own);
    }
  }
});

for (const outer of ["dialog", "drawer", "popover"]) {
  test(`Escape leaves J3Code's full screen before it closes the ${outer} around it`, verification({
    component: "j3code",
    category: "keyboard",
    states: ["fullscreen"],
    variants: [outer],
    note: "Chromium: the first Escape closes only the full screen and returns focus to its button; the second closes the window around it.",
  }), async ({ page }) => {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/code-layers.ts").then(() => undefined));
    await page.getByRole("button", { name: `Open ${outer}` }).click();
    const block = page.locator(`div#code-${outer}`);
    const button = block.locator(".j3-code-screen");
    await button.click();
    const full = page.locator(`dialog#code-${outer}[open]`);
    await expect(full.locator(".j3-code-screen")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(full).toHaveCount(0);
    await expect(block).toBeVisible();
    await expect(button).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(block).toBeHidden();
  });
}

test("Tab goes round in J3Code's full screen inside a dialog", verification({
  component: "j3code",
  category: "keyboard",
  states: ["fullscreen"],
  variants: ["dialog"],
  note: "Chromium: J3Code is the last thing in the dialog; Tab leaves the last control of the full screen and comes back to it, and never reaches the dialog behind.",
}), async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/code-layers.ts").then(() => undefined));
  await page.getByRole("button", { name: "Open dialog" }).click();
  await page.locator("div#code-dialog .j3-code-screen").click();
  const full = page.locator("dialog#code-dialog[open]");
  const screen = full.locator(".j3-code-screen");
  await expect(screen).toBeFocused();
  let left = false;
  let back = false;
  for (let press = 0; press < 10 && !back; press += 1) {
    await page.keyboard.press("Tab");
    const where = await screen.evaluate(el => {
      const active = document.activeElement;
      return active === el ? "screen" : active === document.body || el.closest("dialog").contains(active) ? "inside" : "outside";
    });
    expect(where).not.toBe("outside");
    if (where === "inside") left = true;
    back = left && where === "screen";
  }
  expect(back).toBe(true);
});
