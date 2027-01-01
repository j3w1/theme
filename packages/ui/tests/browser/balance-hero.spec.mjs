import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  canvas: "rgb(0, 0, 0)",
  control: "rgb(200, 26, 26)",
  edge: "rgb(152, 111, 114)",
  focus: "rgb(229, 57, 53)",
  accent: "rgb(247, 63, 53)",
  select: "rgb(66, 15, 12)",
  line: "rgb(72, 43, 43)",
  dataRule: "rgb(36, 20, 20)",
  heading: "rgb(244, 238, 238)",
  text: "rgb(233, 148, 153)",
  subtle: "rgb(176, 111, 115)",
  gold: "rgb(242, 198, 114)",
  moneyIn: "rgb(130, 217, 160)",
  moneyOut: "rgb(240, 113, 120)",
};

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => {
    try { sessionStorage.removeItem("j3-privacy"); } catch {}
    delete document.documentElement.dataset.j3Privacy;
  });
  await page.evaluate(() => import("/tests/browser/balance-hero.ts").then(() => undefined));
  const root = page.locator("#balance-hero-fixture");
  await expect(root.locator("#bh-live")).toBeVisible();
  return root;
};

test("J3BalanceHero renders all five inventory states, toggles session privacy by keyboard and click, and emits retry", verification({
  component: "j3balancehero",
  category: "appearance",
  states: ["live", "stale", "loading", "empty", "error", "masked"],
  variants: ["default", "actions-footer"],
  note: "Chromium computed styles and interactive verification for all five C3 row 39 J3BalanceHero states, session privacy eye toggle propagating to sibling J3Money and sessionStorage, stale gold tone, D-073 empty hairline, loading skeleton, error Retry event, and footer actions slot. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  // Live state frame & colours.
  const live = root.locator("#bh-live");
  await expect(live).toHaveCSS("background-color", V138.canvas);
  await expect(live).toHaveCSS("border-top-color", V138.control);
  await expect(live).toHaveCSS("padding-top", "12px");
  await expect(live.locator(".j3-balance-hero-fresh")).toHaveText("As of 14:02");
  await expect(live.locator(".j3-balance-hero-fresh")).toHaveCSS("color", V138.subtle);
  await expect(live.locator(".j3-balance-hero-main .j3-money")).toHaveCSS("font-size", "32px");
  await expect(live.locator(".j3-balance-hero-approx")).toContainText("≈");
  await expect(live.locator("footer.j3-balance-hero-footer")).toBeVisible();

  // Keyboard toggle on the privacy eye masks hero, approx and sibling J3Money.
  const eye = live.locator("button.j3-balance-hero-eye");
  await eye.focus();
  await page.keyboard.press("Enter");
  await expect(live).toHaveClass(/j3-balance-hero--masked/);
  await expect(eye).toHaveAttribute("aria-pressed", "true");
  await expect(eye).toHaveAttribute("aria-label", "Show amounts");
  await expect(root.locator("#bh-sibling-money")).toHaveClass(/j3-money--masked/);
  expect(await page.evaluate(() => sessionStorage.getItem("j3-privacy"))).toBe("1");
  expect(await page.evaluate(() => document.documentElement.dataset.j3Privacy)).toBe("1");

  // Space unmasks back.
  await page.keyboard.press("Space");
  await expect(live).not.toHaveClass(/j3-balance-hero--masked/);
  await expect(eye).toHaveAttribute("aria-pressed", "false");
  await expect(root.locator("#bh-sibling-money")).not.toHaveClass(/j3-money--masked/);
  expect(await page.evaluate(() => window.getPrivacyLog())).toEqual([true, false]);

  // Stale state.
  const stale = root.locator("#bh-stale");
  await expect(stale.locator(".j3-balance-hero-fresh")).toHaveText("⚠ Stale · as of 13:10");
  await expect(stale.locator(".j3-balance-hero-fresh")).toHaveCSS("color", V138.gold);

  // Loading state.
  const loading = root.locator("#bh-loading");
  await expect(loading).toHaveAttribute("aria-busy", "true");
  await expect(loading.locator('[data-j3-cmp="J3Skeleton"]')).toBeVisible();

  // Empty state (D-073 hairline).
  const empty = root.locator("#bh-empty");
  await expect(empty.locator(".j3-empty-hairline")).toHaveCSS("background-color", V138.dataRule);
  await expect(empty.locator(".j3-fin-empty-title")).toHaveText("No balance yet");

  // Error state and retry.
  const err = root.locator("#bh-error");
  await expect(err.locator('[data-j3-cmp="J3ErrorState"]')).toBeVisible();
  await err.locator(".j3-error-state-retry").click();
  expect(await page.evaluate(() => window.getRetryCount())).toBe(1);
});

test("J3AmountField renders all four inventory states, groups live digits, cleans paste, switches currencies and highlights quick chips", verification({
  component: "j3amountfield",
  category: "keyboard",
  states: ["editable", "focus", "invalid", "disabled", "loading"],
  variants: ["multi-currency", "single-currency", "quick-chips"],
  note: "Chromium verification for all four C3 row 40 J3AmountField states plus single-currency coin mode: 24 px box, edge/focus/accent border transitions, 15/20 px bold tabular input, 82 px J3Select currency switcher (framed popup join, -1 px inside focus ring, full-height stretch at 200 % text), quick-chip aria-pressed highlight, Max shortcut, live comma grouping, and paste clean-up. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  const editRoot = root.locator('#af-editable-wrap > [data-j3-cmp="J3AmountField"]');
  const box = editRoot.locator(".j3-amount-field-box");
  const input = editRoot.locator("input.j3-amount-field-input");

  await expect(box).toHaveCSS("background-color", V138.canvas);
  await expect(box).toHaveCSS("border-top-color", V138.edge);
  expect(Math.round((await box.boundingBox()).height)).toBe(24);
  await expect(input).toHaveCSS("font-size", "15px");
  await expect(input).toHaveCSS("line-height", "20px");
  await expect(input).toHaveCSS("font-weight", "700");
  await expect(input).toHaveCSS("color", V138.text);
  await expect(input).toHaveValue("12,500.00");

  // Compact 82 px currency select: framed popup join, -1 px inside focus ring, and full-height stretch at 200 % text.
  const curTrigger = editRoot.locator(".j3-amount-field-cur .j3-select-trigger");
  const curBox = await editRoot.locator(".j3-amount-field-cur").boundingBox();
  expect(Math.round(curBox.width)).toBe(82);
  expect(Math.round((await curTrigger.boundingBox()).height)).toBe(24);
  await input.focus();
  await page.keyboard.press("Tab");
  await expect(curTrigger).toBeFocused();
  await expect(curTrigger).toHaveCSS("outline-offset", "-1px");
  await expect(curTrigger).toHaveCSS("border-left-color", V138.edge);
  await curTrigger.click();
  await expect(curTrigger).toHaveAttribute("data-j3-join", /above|below/);
  await page.keyboard.press("Escape");
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  expect(Math.round((await curTrigger.boundingBox()).height)).toBe(Math.round((await box.boundingBox()).height));
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });

  // Focusing the input turns the box border focus-red without drawing an outline on the input.
  await input.focus();
  await expect(box).toHaveCSS("border-top-color", V138.focus);
  await expect(input).toHaveCSS("outline-style", "none");

  // Typing groups digits live and emits parsed number.
  await input.fill("");
  await input.type("45678.9");
  await expect(input).toHaveValue("45,678.9");
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(45678.9);

  const paste = text => input.evaluate((el, value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
  await paste("$1.005");
  await expect(input).toHaveValue("45,678.9");
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(45678.9);
  await expect(editRoot.getByRole("alert")).toContainText("Use digits like 1,234.56");
  await paste("1.01");
  await expect(editRoot.getByRole("alert")).toHaveCount(0);
  await expect(input).toHaveValue("1.01");
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(1.01);

  // Dragging real text onto the field runs the same check as a paste (#617).
  await page.evaluate(() => {
    const source = document.createElement("div");
    source.id = "af-drag-source";
    source.draggable = true;
    source.textContent = "drag";
    source.style.cssText = "position: fixed; top: 0; left: 0; z-index: 9999; padding: 8px;";
    source.addEventListener("dragstart", event => event.dataTransfer.setData("text/plain", source.dataset.amount));
    document.body.append(source);
  });
  const dragText = async text => {
    await page.evaluate(value => { document.querySelector("#af-drag-source").dataset.amount = value; }, text);
    await page.locator("#af-drag-source").dragTo(input);
  };
  await dragText("1.234,56");
  await expect(input).toHaveValue("1.01");
  await expect(editRoot.getByRole("alert")).toContainText("Use digits like 1,234.56");
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(1.01);
  await dragText("$1,234.56");
  await expect(input).toHaveValue("1,234.56");
  await expect(editRoot.getByRole("alert")).toHaveCount(0);
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(1234.56);
  await page.evaluate(() => document.querySelector("#af-drag-source").remove());

  // Undoing back to a lone point sets 0 (#617). Moving the caret keeps the point and the digit separate undo steps.
  await input.fill("");
  await input.press(".");
  await input.press("ArrowLeft");
  await input.press("ArrowRight");
  await input.press("5");
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(0.5);
  await input.press("ControlOrMeta+z");
  await expect(input).toHaveValue(".");
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(0);

  // Clicking a quick chip sets the value and activates aria-pressed styling.
  const chip10k = editRoot.locator("button.j3-amount-field-chip").nth(1);
  await chip10k.click();
  await expect(input).toHaveValue("10,000.00");
  await expect(chip10k).toHaveAttribute("aria-pressed", "true");
  await expect(chip10k).toHaveCSS("background-color", V138.select);
  await expect(chip10k).toHaveCSS("color", V138.heading);

  // Clicking Max sets the limit value.
  await editRoot.locator("button.j3-amount-field-max").click();
  await expect(input).toHaveValue("50,000.00");
  expect(await page.evaluate(() => window.getEditableAmount())).toBe(50000);

  // Switching currency through J3Select updates symbol and emits update:currency.
  await editRoot.locator(".j3-amount-field-cur .j3-select-trigger").click();
  await page.locator('.j3-select-option:has-text("CNY")').click();
  await expect(editRoot.locator(".j3-amount-field-sym")).toHaveText("¥");
  expect(await page.evaluate(() => window.getEditableCurrency())).toBe("CNY");

  // Invalid state shows accent border and alert error.
  const invalidRoot = root.locator('#af-invalid-wrap > [data-j3-cmp="J3AmountField"]');
  await expect(invalidRoot).toHaveClass(/j3-amount-field--invalid/);
  await expect(invalidRoot.locator(".j3-amount-field-box")).toHaveCSS("border-top-color", V138.accent);
  await expect(invalidRoot.locator(".j3-amount-field-err")).toHaveCSS("color", V138.accent);
  await expect(invalidRoot.locator(".j3-amount-field-err")).toContainText("Exceeds limit of 50,000.00 USD");

  // Disabled state fades to 38 %.
  const disabledRoot = root.locator('#af-disabled-wrap > [data-j3-cmp="J3AmountField"]');
  await expect(disabledRoot).toHaveCSS("opacity", "0.38");
  await expect(disabledRoot.locator("input.j3-amount-field-input")).toBeDisabled();
  await expect(disabledRoot.locator(".j3-select-trigger")).toHaveCSS("opacity", "1");

  // Loading state.
  const loadingRoot = root.locator('#af-loading-wrap > [data-j3-cmp="J3AmountField"]');
  await expect(loadingRoot).toHaveAttribute("aria-busy", "true");
  await expect(loadingRoot.locator('[data-j3-cmp="J3Skeleton"]')).toBeVisible();

  // Single-currency fixed coin.
  const fixedRoot = root.locator('#af-fixed-wrap > [data-j3-cmp="J3AmountField"]');
  await expect(fixedRoot.locator(".j3-amount-field-sym")).toHaveText("S/");
  await expect(fixedRoot.locator('[data-j3-cmp="J3CurrencyCoin"]')).toBeVisible();
});

test("J3AmountField draws a disabled field in GrayText at full opacity in forced colours", verification({
  component: "j3amountfield",
  category: "appearance",
  states: ["disabled"],
  variants: ["forced-colors"],
  note: "Chromium forcedColors: active emulation: the disabled field and its currency select are at full opacity, and the label, symbol, amount, currency and both borders are the system GrayText, as J3Select draws its own disabled trigger. No Windows High Contrast run.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.emulateMedia({ forcedColors: "active" });
  const gray = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.cssText = "color: GrayText; forced-color-adjust: none";
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  const field = root.locator('#af-disabled-wrap > [data-j3-cmp="J3AmountField"]');
  const trigger = field.locator(".j3-select-trigger");
  await expect.soft(field).toHaveCSS("opacity", "1");
  await expect.soft(trigger).toHaveCSS("opacity", "1");
  await expect.soft(trigger).toHaveCSS("border-top-color", gray);
  await expect.soft(trigger.locator(".j3-select-value")).toHaveCSS("color", gray);
  await expect.soft(field.locator(".j3-amount-field-box")).toHaveCSS("border-top-color", gray);
  for (const part of ["label", "sym", "input"]) {
    await expect.soft(field.locator(`.j3-amount-field-${part}`), part).toHaveCSS("color", gray);
  }
});

test("J3QuickActions renders circular icons, emits select via click and keyboard, respects disabled, and sticks at 412 px", verification({
  component: "j3quickactions",
  category: "keyboard",
  states: ["default", "disabled", "sticky-mobile"],
  variants: ["1440px", "412px"],
  note: "Chromium verification for both C3 row 41 J3QuickActions states plus stickyMobile at 412 px: circular 32x32 finIcon geometry, click and keyboard Enter/Space select events, 38 % disabled state, and sticky bottom positioning with top line at 412 px.",
}), async ({ page }) => {
  const root = await fixture(page);
  const qa = root.locator("#qa-default");
  const btns = qa.locator("button.j3-quick-actions-btn");
  await expect(btns).toHaveCount(4);

  // Verify circular 32x32 finance icon geometry and tone colours.
  const firstIcon = btns.nth(0).locator(".j3-fin-icon");
  const iconRect = await firstIcon.boundingBox();
  expect(Math.round(iconRect.width)).toBe(32);
  expect(Math.round(iconRect.height)).toBe(32);
  await expect(firstIcon).toHaveCSS("border-top-left-radius", "50%");
  await expect(firstIcon).toHaveCSS("color", V138.moneyIn);
  await expect(btns.nth(1).locator(".j3-fin-icon")).toHaveCSS("color", V138.moneyOut);

  // Click and keyboard Enter emit select.
  await btns.nth(0).click();
  await btns.nth(2).focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.getQuickLog())).toEqual(["add", "convert"]);

  await page.keyboard.press("Space");
  expect(await page.evaluate(() => window.getQuickLog())).toEqual(["add", "convert", "convert"]);

  // Disabled row blocks clicks and has 0.38 opacity on buttons.
  const disabledQa = root.locator("#qa-disabled");
  await expect(disabledQa.locator("button.j3-quick-actions-btn").first()).toBeDisabled();
  await expect(disabledQa.locator("button.j3-quick-actions-btn").first()).toHaveCSS("opacity", "0.38");

  // At 412 px viewport, stickyMobile becomes position: sticky with canvas bg and line top border.
  await page.setViewportSize({ width: 412, height: 844 });
  const sticky = root.locator("#qa-sticky");
  await expect(sticky).toHaveCSS("position", "sticky");
  await expect(sticky).toHaveCSS("bottom", "0px");
  await expect(sticky).toHaveCSS("background-color", V138.canvas);
  await expect(sticky).toHaveCSS("border-top-color", V138.line);
});

test("J3BalanceHero shrinks the unbroken headline amount to its card at 200 % text and leaves it alone up to 130 %", verification({
  component: "j3balancehero",
  category: "appearance",
  states: ["live", "masked"],
  variants: ["372px card", "320px card", "text 80 % to 130 %", "text 200 %"],
  note: "Chromium layout check of Analyst A200: the headline amount fits its card without sideways scroll until it reaches the card-size floor, stays on one line, keeps the same size when masked, and keeps the full hero size for ordinary amounts at 80 % to 130 % text.",
}), async ({ page }) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/balance-hero-fit.ts").then(() => undefined));
  await expect(page.locator("#fit-320-long-masked")).toBeVisible();
  const read = scale => page.evaluate(async scale => {
    document.documentElement.style.fontSize = `${16 * scale}px`;
    await document.fonts.ready;
    return Object.fromEntries([...document.querySelectorAll("#balance-hero-fit .j3-balance-hero")].map(hero => {
      const val = hero.querySelector(".j3-money-val");
      const int = hero.querySelector(".j3-money-int");
      const range = document.createRange();
      range.selectNodeContents(int);
      return [hero.id, {
        size: parseFloat(getComputedStyle(hero.querySelector(".j3-balance-hero-main .j3-money--hero")).fontSize),
        overflow: val.scrollWidth - val.clientWidth,
        lines: new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size,
      }];
    }));
  }, scale);

  for (const scale of [0.8, 1, 1.15, 1.3]) {
    const heroes = await read(scale);
    for (const width of [372, 320]) for (const name of ["card", "negative", "short"]) {
      expect(heroes[`fit-${width}-${name}`].size, `${width} ${name} at ${scale}`).toBeCloseTo(32 * scale, 2);
    }
  }

  const heroes = await read(2);
  for (const width of [372, 320]) {
    for (const name of ["card", "negative", "short", "long"]) {
      const shown = heroes[`fit-${width}-${name}`];
      expect(shown.lines, `${width} ${name} lines`).toBe(1);
      expect(shown.size, `${width} ${name} floor`).toBeGreaterThanOrEqual(39.99);
      if (name !== "long") expect(shown.overflow, `${width} ${name} overflow`).toBeLessThanOrEqual(0);
      expect(heroes[`fit-${width}-${name}-masked`].size, `${width} ${name} masked`).toBe(shown.size);
    }
    expect(heroes[`fit-${width}-short`].size).toBeCloseTo(64, 2);
    expect(heroes[`fit-${width}-card`].size).toBeLessThan(64);
    // Twelve digits reach the floor at 200 % text and scroll sideways there; at 100 % they fit above it.
    expect(heroes[`fit-${width}-long`].size).toBeCloseTo(40, 2);
  }
  const normal = await read(1);
  for (const width of [372, 320]) {
    expect(normal[`fit-${width}-long`].overflow).toBeLessThanOrEqual(0);
    expect(normal[`fit-${width}-long`].size).toBeGreaterThan(20);
  }
});

test("C3-14 components have zero horizontal overflow at 1440 px and 412 px and pass axe-core with zero violations", verification({
  component: "j3balancehero",
  category: "axe",
  states: ["live", "editable", "default", "invalid", "disabled", "loading", "empty", "error"],
  variants: ["1440px", "412px"],
  note: "Chromium document scrollWidth <= clientWidth reflow check at 1440 px and 412 px plus full axe-core audit across J3BalanceHero, J3AmountField and J3QuickActions.",
}), async ({ page }) => {
  await fixture(page);
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth, `overflow at ${width}px`).toBeLessThanOrEqual(overflow.clientWidth);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  const results = await new AxeBuilder({ page }).include("#balance-hero-fixture").analyze();
  expect(results.violations).toEqual([]);
});

test("C3-14 components server-render and hydrate cleanly with zero console or page errors", verification({
  component: "j3balancehero",
  category: "rendering",
  states: ["ssr", "hydrated"],
  variants: ["default"],
  note: "Chromium SSR renderToString and createSSRApp client hydration proof for J3BalanceHero, J3AmountField and J3QuickActions verifying zero console errors, zero hydration mismatches and post-hydration interactivity.",
}), async ({ page }) => {
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => {
    if (msg.type() === "error" || (msg.type() === "warning" && /hydrat/i.test(msg.text()))) {
      errors.push(`${msg.type()}: ${msg.text()}`);
    }
  });

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/balance-hero-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-bh")).toBeVisible();
  await expect(page.locator("#ssr-af")).toBeVisible();
  await expect(page.locator("#ssr-qa")).toBeVisible();

  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);

  // Post-hydration interactivity check: privacy toggle works.
  await page.locator("#ssr-bh button.j3-balance-hero-eye").click();
  await expect(page.locator("#ssr-bh")).toHaveClass(/j3-balance-hero--masked/);
  expect(errors).toEqual([]);
});
