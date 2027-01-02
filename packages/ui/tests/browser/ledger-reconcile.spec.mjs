import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  strip: "rgb(13, 7, 7)",
  hover: "rgb(13, 7, 7)",
  hairline: "rgb(26, 16, 16)",
  dataRule: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  control: "rgb(200, 26, 26)",
  focus: "rgb(229, 57, 53)",
  accent: "rgb(247, 63, 53)",
  heading: "rgb(244, 238, 238)",
  rose: "rgb(233, 148, 153)",
  subtle: "rgb(166, 106, 110)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/ledger-reconcile.ts").then(() => undefined));
  const root = page.locator("#ledger-reconcile");
  await expect(root.locator("#lg-grouped")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, props) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(props.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3Ledger renders grouped day headers, hairline dividers, hover lift, keyboard select, evidence click, and states",
  verification({
    component: "j3ledger",
    category: "appearance",
    states: ["grouped", "scroll", "loading", "empty", "error", "hover", "focus-visible"],
    variants: ["muted-pending", "declined", "initials", "evidence"],
    note: "Chromium computed style and interaction check for J3Ledger covering D-060 strip day header, D-073 data-rule divider, D-048 hairline row separator, clickable hover under @media (hover: hover), keyboard Enter/Space select, evidence link click isolation, and loading/empty/error states.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const ledger = root.locator("#lg-grouped");

    expect(
      await styleOf(ledger, [
        "background-color",
        "border-top-width",
        "border-top-color",
        "padding-top",
        "container-type",
      ]),
    ).toEqual({
      "background-color": V5.canvas,
      "border-top-width": "1px",
      "border-top-color": V5.control,
      "padding-top": "12px",
      "container-type": "inline-size",
    });

    const dayHead = ledger.locator(".j3-ledger-day-head").first();
    expect(
      await styleOf(dayHead, ["position", "background-color", "border-bottom-color", "color", "font-size"]),
    ).toEqual({
      position: "sticky",
      "background-color": V5.canvas,
      "border-bottom-color": V5.dataRule,
      color: V5.subtle,
      "font-size": "11px",
    });

    const row0 = ledger.locator(".j3-ledger-row").nth(0);
    await expect(row0).toHaveAttribute("role", "listitem");
    expect(await row0.getAttribute("tabindex")).toBeNull();
    await expect(row0).toHaveCSS("border-bottom-color", V5.hairline);
    await expect(row0.locator(".j3-ledger-title")).toHaveCSS("color", "rgb(233, 148, 153)");
    await expect(row0.locator(".j3-ledger-ev")).toHaveCSS("color", V5.accent);

    // Evidence link hit-target ::after expands to at least 24x24 CSS px
    const evHit = await row0.locator(".j3-ledger-ev").evaluate((el) => {
      const s = getComputedStyle(el, "::after");
      return { width: parseFloat(s.width), height: parseFloat(s.height) };
    });
    expect(evHit.width).toBeGreaterThanOrEqual(24);
    expect(evHit.height).toBeGreaterThanOrEqual(24);

    // Muted pending row title uses color-v5-rose
    await expect(ledger.locator(".j3-ledger-row").nth(2).locator(".j3-ledger-title")).toHaveCSS("color", V5.rose);

    // Hover on clickable row lifts to color-v5-hover (#0d0707)
    await row0.hover();
    await expect(row0).toHaveCSS("background-color", V5.hover);

    // Clicking evidence emits evidence without select; keyboard Enter on row select button emits select
    await page.evaluate(() => window.__clearLedgerEvents());
    await row0.locator(".j3-ledger-ev").click();
    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual(["evidence:mv-1"]);

    const selectBtn0 = row0.locator("button.j3-ledger-select");
    await expect(selectBtn0).toHaveAttribute("type", "button");
    await selectBtn0.focus();
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual(["evidence:mv-1", "select:mv-1"]);

    // Loading, Empty, Error states
    await expect(root.locator("#lg-loading")).toHaveAttribute("aria-busy", "true");
    await expect(root.locator("#lg-loading .j3-skeleton-avatar")).toHaveCount(3);
    await expect(root.locator("#lg-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);
    await root.locator("#lg-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.__ledgerEvents())).toContain("ledger:retry");
  },
);

test(
  "J3Reconcile renders matched, partial, awaiting, unmatched, loading, error and empty states with actions",
  verification({
    component: "j3reconcile",
    category: "appearance",
    states: ["matched", "partial", "awaiting", "unmatched", "loading", "error", "empty"],
    variants: ["missing-side", "diff", "sibling-divider"],
    note: "Chromium computed style and interaction check for J3Reconcile covering three-column grid, control-red side cards, D-073 sibling divider, D-048 footer hairline, color-mix link lines with canvas, explicit status glyphs, and confirm/unlink/resolve/retry actions.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(() => window.__clearLedgerEvents());

    const matched = root.locator("#rec-matched");
    const partial = root.locator("#rec-partial");
    const awaiting = root.locator("#rec-awaiting");
    const unmatched = root.locator("#rec-unmatched");

    // Sibling divider uses D-073 data-rule; last sibling has no bottom border
    await expect(matched).toHaveCSS("border-bottom-color", V5.dataRule);
    await expect(matched).toHaveCSS("border-bottom-width", "1px");
    await expect(unmatched).toHaveCSS("border-bottom-width", "0px");

    // Side card styling and footer hairline
    await expect(matched.locator(".j3-reconcile-side").first()).toHaveCSS("border-top-color", V5.control);
    await expect(matched.locator(".j3-reconcile-foot")).toHaveCSS("border-top-color", V5.hairline);

    // Awaiting default bridge line uses color-v5-line
    await expect(awaiting.locator(".j3-reconcile-line").first()).toHaveCSS("background-color", V5.line);

    // State-tinted bridge lines differ from default line and use non-literal color-mix
    const matchedLineBg = await matched.locator(".j3-reconcile-line").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    const partialLineBg = await partial.locator(".j3-reconcile-line").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    const unmatchedLineBg = await unmatched.locator(".j3-reconcile-line").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(matchedLineBg).not.toBe(V5.line);
    expect(partialLineBg).not.toBe(V5.line);
    expect(unmatchedLineBg).not.toBe(V5.line);

    // Actions emit events
    await matched.getByRole("button", { name: "Unlink" }).click();
    await partial.getByRole("button", { name: "Resolve" }).click();
    await partial.getByRole("button", { name: "Confirm match" }).click();
    await unmatched.getByRole("button", { name: "Find match" }).click();
    await root.locator("#rec-error button.j3-error-state-retry").click();
    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual([
      "rec:unlink",
      "rec:resolve",
      "rec:confirm",
      "rec:unmatched-resolve",
      "rec:retry",
    ]);

    // Loading and empty states
    await expect(root.locator("#rec-loading")).toHaveAttribute("aria-busy", "true");
    await expect(root.locator("#rec-empty .j3-empty-hairline")).toHaveCSS("background-color", V5.dataRule);
  },
);

test(
  "J3Ledger and J3Reconcile full keyboard activation journey walks forward/backward past sticky day headers",
  verification({
    component: "j3ledger",
    category: "keyboard",
    states: ["scroll", "focus-visible", "sticky-headers"],
    variants: ["j3ledger", "j3reconcile"],
    note: "Verifies forward Tab and backward Shift+Tab traversal through a height-constrained J3Ledger past sticky day headers without obscuring focused controls, inset row focus ring (-2px), Enter/Space activation of row select buttons, Tab+Enter on evidence links, and keyboard activation of J3Reconcile actions and retry buttons.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(() => window.__clearLedgerEvents());

    const scrollLedger = root.locator("#lg-scroll");
    const viewport = scrollLedger.locator(".j3-scroll-area-viewport");
    await expect(viewport).toHaveAttribute("tabindex", "0");

    const assertNotObscuredBySticky = async (direction) => {
      const check = await scrollLedger.evaluate((el) => {
        const vp = el.querySelector(".j3-scroll-area-viewport");
        const active = document.activeElement;
        if (!vp || !active || !vp.contains(active)) return { inside: false };
        const vpRect = vp.getBoundingClientRect();
        const actRect = active.getBoundingClientRect();
        const heads = [...el.querySelectorAll(".j3-ledger-day-head")];
        // A sticky head obscures active if it sits above active in the DOM/group and overlaps its top edge
        let obscured = false;
        for (const head of heads) {
          const hr = head.getBoundingClientRect();
          const isStuck = Math.abs(hr.top - vpRect.top) <= 1.5;
          if (isStuck && actRect.top < hr.bottom - 1 && actRect.bottom > hr.top + 1) {
            obscured = true;
          }
        }
        return {
          inside: true,
          tag: active.tagName.toLowerCase(),
          cls: active.className,
          obscured,
          aboveTop: actRect.top < vpRect.top - 1,
          belowBottom: actRect.bottom > vpRect.bottom + 1,
        };
      });
      expect(check.inside, `${direction}: active element inside scroll viewport`).toBe(true);
      expect(check.obscured, `${direction}: focused ${check.tag}.${check.cls} obscured by sticky day header`).toBe(false);
      expect(check.aboveTop, `${direction}: focused ${check.tag}.${check.cls} clipped above viewport`).toBe(false);
      expect(check.belowBottom, `${direction}: focused ${check.tag}.${check.cls} clipped below viewport`).toBe(false);
    };

    // Focus scroll viewport, then walk forward through all 5 rows + 3 evidence links (8 stops)
    await viewport.focus();
    const forwardStops = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      await assertNotObscuredBySticky(`forward[${i}]`);
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        const s = el ? getComputedStyle(el) : null;
        return {
          cls: el?.className ?? "",
          ariaLabel: el?.getAttribute("aria-label") ?? "",
          text: el?.textContent?.trim() ?? "",
          outlineOffset: s?.outlineOffset ?? "",
        };
      });
      if (info.cls.includes("j3-ledger-select")) {
        expect(info.outlineOffset).toBe("-2px");
      }
      forwardStops.push(info);
    }
    expect(forwardStops.filter((s) => s.cls.includes("j3-ledger-select"))).toHaveLength(5);
    expect(forwardStops.filter((s) => s.cls.includes("j3-ledger-ev"))).toHaveLength(3);

    // Activate last row (mv-5) via Space
    await page.keyboard.press("Space");
    // Walk backward with Shift+Tab all the way back to the first row select button
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press("Shift+Tab");
      await assertNotObscuredBySticky(`backward[${i}]`);
    }
    // Now focused on row 1 select button (mv-1): activate with Enter
    await page.keyboard.press("Enter");
    // Tab once to row 1 evidence link (Wire #W12) and activate with Enter
    await page.keyboard.press("Tab");
    await assertNotObscuredBySticky("evidence-enter");
    await page.keyboard.press("Enter");

    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual([
      "scroll-select:mv-5",
      "scroll-select:mv-1",
      "scroll-evidence:mv-1",
    ]);

    // Keyboard activation of ledger retry, reconcile actions, and reconcile retry
    await page.evaluate(() => window.__clearLedgerEvents());
    const ledgerRetry = root.locator("#lg-error button.j3-error-state-retry");
    await ledgerRetry.focus();
    await page.keyboard.press("Enter");

    const unlinkBtn = root.locator("#rec-matched").getByRole("button", { name: "Unlink" });
    await unlinkBtn.focus();
    await page.keyboard.press("Space");

    const resolveBtn = root.locator("#rec-partial").getByRole("button", { name: "Resolve" });
    await resolveBtn.focus();
    await page.keyboard.press("Enter");

    const confirmBtn = root.locator("#rec-partial").getByRole("button", { name: "Confirm match" });
    await confirmBtn.focus();
    await page.keyboard.press("Space");

    const findMatchBtn = root.locator("#rec-unmatched").getByRole("button", { name: "Find match" });
    await findMatchBtn.focus();
    await page.keyboard.press("Enter");

    const recRetry = root.locator("#rec-error button.j3-error-state-retry");
    await recRetry.focus();
    await page.keyboard.press("Enter");

    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual([
      "ledger:retry",
      "rec:unlink",
      "rec:resolve",
      "rec:confirm",
      "rec:unmatched-resolve",
      "rec:retry",
    ]);
  },
);

test(
  "J3Ledger and J3Reconcile have zero horizontal overflow at 1440 px and 412 px and pass axe-core at both widths",
  verification({
    component: "j3ledger",
    category: "reflow",
    states: ["desktop-1440", "phone-412"],
    variants: ["j3ledger", "j3reconcile"],
    note: "Verifies zero document or component horizontal overflow (measuring actual component scrollWidth <= clientWidth and bounding-box right edge <= container right edge) at 1440 px desktop and 412 px phone widths, container-query reflow of J3Ledger rows and J3Reconcile side cards, minimum 10 px font size, and zero axe-core violations at both widths.",
  }),
  async ({ page }) => {
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      const root = await fixture(page);

      const overflow = await page.evaluate(() => ({
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bodyOverflow: document.body.scrollWidth - document.body.clientWidth,
      }));
      expect(overflow.docOverflow, `document overflow at ${width}px`).toBeLessThanOrEqual(0);
      expect(overflow.bodyOverflow, `body overflow at ${width}px`).toBeLessThanOrEqual(0);

      // Measure actual component bounding boxes (scrollWidth <= clientWidth and right <= container right)
      const boxViolations = await root.evaluate((el) => {
        const container = el.querySelector("#lr-body");
        const containerRect = container.getBoundingClientRect();
        const containerContentRight = containerRect.right - parseFloat(getComputedStyle(container).paddingRight);
        const failures = [];
        for (const cmp of el.querySelectorAll(".j3-ledger, .j3-reconcile, .j3-ledger-row, .j3-reconcile-side")) {
          if (!cmp.checkVisibility()) continue;
          const r = cmp.getBoundingClientRect();
          if (cmp.scrollWidth > cmp.clientWidth + 1) {
            failures.push(`${cmp.id || cmp.className}: scrollWidth ${cmp.scrollWidth} > clientWidth ${cmp.clientWidth}`);
          }
          if (r.right > containerContentRight + 1) {
            failures.push(`${cmp.id || cmp.className}: right ${r.right} > container ${containerContentRight}`);
          }
        }
        return failures;
      });
      expect(boxViolations, `component bounding-box overflow at ${width}px`).toEqual([]);

      // Every visible non-decimal text element must be >= 10px (D-061), and every visible .j3-money-dec must match
      // 0.72 * its parent .j3-money font-size within 0.1px rounding tolerance (Analyst A122, stars 273 & 298).
      const fontAudit = await root.evaluate((el) => {
        let minNonDec = Infinity;
        const decMismatches = [];
        let decChecked = 0;
        for (const node of el.querySelectorAll(".j3-ledger *, .j3-reconcile *")) {
          if (!node.checkVisibility()) continue;
          const text = [...node.childNodes].some((c) => c.nodeType === Node.TEXT_NODE && c.textContent?.trim());
          if (!text) continue;
          const fs = parseFloat(getComputedStyle(node).fontSize);
          if (!Number.isFinite(fs)) continue;
          if (node.matches(".j3-money-dec")) {
            const money = node.closest(".j3-money");
            const parentFs = money ? parseFloat(getComputedStyle(money).fontSize) : NaN;
            const expected = parentFs * 0.72;
            decChecked += 1;
            if (!Number.isFinite(expected) || Math.abs(fs - expected) > 0.1) {
              decMismatches.push({ text: node.textContent?.trim(), fs, parentFs, expected });
            }
          } else if (fs < minNonDec) {
            minNonDec = fs;
          }
        }
        return { minNonDec, decChecked, decMismatches };
      });
      expect(fontAudit.minNonDec, `minimum non-decimal font size at ${width}px`).toBeGreaterThanOrEqual(10);
      expect(fontAudit.decChecked, `visible .j3-money-dec nodes checked at ${width}px`).toBeGreaterThan(0);
      expect(fontAudit.decMismatches, `Analyst A122 0.72x decimal font-size ratio at ${width}px`).toEqual([]);

      if (width === 412) {
        // Under 550px container width, J3Reconcile hides bridge lines and stacks cards in one column
        await expect(root.locator("#rec-matched .j3-reconcile-line").first()).toBeHidden();
        const cols = await root.locator("#rec-matched .j3-reconcile-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
        expect(cols).toBe(1);
      }

      const axe = await new AxeBuilder({ page }).include("#ledger-reconcile").analyze();
      expect(axe.violations, `axe violations at ${width}px`).toEqual([]);
    }
  },
);

test(
  "J3Ledger evidence link draws the shared painted underline only while pressed",
  verification({
    component: "j3ledger", category: "appearance",
    states: ["rest", "hover", "pressed", "forced-colors"], variants: ["evidence"],
    note: "Chromium computed style (#723): no line at rest or on hover, as in v1.38; pressed, a one-pixel painted line in the link colour without text decoration or layout shift; a real underline in forced colours.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const evidence = root.locator("#lg-grouped .j3-ledger-ev").first(), ink = evidence.locator(".j3-link-ink");
    const row = root.locator("#lg-grouped .j3-ledger-row").first();
    const look = () => styleOf(ink, ["text-decoration-line", "background-image"]);
    const none = { "text-decoration-line": "none", "background-image": "none" };
    const height = () => row.evaluate((el) => el.getBoundingClientRect().height);
    const width = () => evidence.evaluate((el) => el.getBoundingClientRect().width);
    const size = [await height(), await width()];
    expect(await look()).toEqual(none);
    await evidence.hover();
    expect(await look()).toEqual(none);
    await page.mouse.down();
    await expect(evidence).toHaveCSS("text-decoration-line", "none");
    expect(await look()).toEqual({
      "text-decoration-line": "none",
      "background-image": `linear-gradient(${V5.accent} 0px, ${V5.accent} 1px, rgba(0, 0, 0, 0) 1px)`,
    });
    expect([await height(), await width()]).toEqual(size);
    await page.emulateMedia({ forcedColors: "active" });
    expect(await look()).toEqual({ "text-decoration-line": "underline", "background-image": "none" });
    await page.mouse.up();
  },
);

test(
  "A wrapped J3Ledger evidence link is underlined on each line while pressed",
  verification({
    component: "j3ledger", category: "appearance",
    states: ["rest", "pressed"], variants: ["evidence", "link", "wrapped"],
    note: "Chromium computed style and line boxes (#723): a long evidence label with evidenceHref wraps in a 260 px ledger; pressed, its inline ink repeats the painted line in every line box and moves nothing.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    const evidence = root.locator("#lg-link a.j3-ledger-ev"), ink = evidence.locator(".j3-link-ink");
    await expect(evidence).toHaveAttribute("href", "/evidence/wechat");
    const lines = () => ink.evaluate((el) => el.getClientRects().length);
    const size = () => evidence.evaluate((el) => { const r = el.getBoundingClientRect(); return [r.width, r.height]; });
    expect(await lines()).toBeGreaterThan(1);
    const rest = [await lines(), await size()];
    await evidence.hover();
    await page.mouse.down();
    expect(await styleOf(ink, ["display", "box-decoration-break", "text-decoration-line", "background-image"])).toEqual({
      display: "inline",
      "box-decoration-break": "clone",
      "text-decoration-line": "none",
      "background-image": `linear-gradient(${V5.accent} 0px, ${V5.accent} 1px, rgba(0, 0, 0, 0) 1px)`,
    });
    expect([await lines(), await size()]).toEqual(rest);
    // Release elsewhere, so the link is not followed.
    await page.mouse.move(0, 0);
    await page.mouse.up();
  },
);

test(
  "J3Ledger evidence sends the event, opens its address, or is plain text",
  verification({
    component: "j3ledger", category: "enhancements",
    states: ["rest", "clicked", "ctrl-clicked"], variants: ["evidence", "link", "button", "text", "wrapped"],
    note: "Chromium (A401): with a listener a plain click sends the event and Ctrl+click opens the address in a new tab without it; without one the address opens, an outside link has the arrow and the spoken text, and evidence with no address is text in its line's colour with no focus stop. A long button label has the box and the start alignment of the link.",
  }),
  async ({ page, context }) => {
    const root = await fixture(page);
    const events = () => page.evaluate(() => window.__ledgerEvents());
    await page.evaluate(() => window.__clearLedgerEvents());

    const both = root.locator("#lg-both a.j3-ledger-ev");
    const before = page.url();
    await both.click();
    expect(await events()).toEqual(["evidence:mv-both"]);
    expect(page.url()).toBe(before);
    const [tab] = await Promise.all([context.waitForEvent("page"), both.click({ modifiers: ["ControlOrMeta"] })]);
    await tab.waitForURL(/#both$/);
    await tab.close();
    expect(await events()).toEqual(["evidence:mv-both"]);

    const [local, external, text] = await root.locator("#lg-opens .j3-ledger-ev").all();
    await local.click();
    await expect(page).toHaveURL(/#opened$/);
    await expect(external).toHaveAccessibleName("Receipt (opens in a new tab)");
    const arrow = await external.locator(".j3-ledger-ev-out").boundingBox(), ink = await external.locator(".j3-link-ink").boundingBox();
    expect(arrow.x).toBeGreaterThan(ink.x + ink.width);
    expect(arrow.x - ink.x - ink.width).toBeLessThan(6);
    expect(await text.evaluate((el) => [el.tagName, el.tabIndex, getComputedStyle(el).color === getComputedStyle(el.parentElement).color])).toEqual(["SPAN", -1, true]);
    expect(await text.evaluate((el) => getComputedStyle(el, "::after").content)).toBe("none");
    const look = () => text.locator(".j3-link-ink").evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundImage]);
    const rest = await look();
    await text.hover();
    await page.mouse.down();
    expect(await look()).toEqual(rest);
    await page.mouse.up();
    expect(await events()).toEqual(["evidence:mv-both"]);

    const box = (id) => root.locator(`${id} .j3-ledger-ev`).evaluate((el) => {
      const row = el.closest(".j3-ledger-row").getBoundingClientRect(), r = el.getBoundingClientRect();
      const lines = [...el.querySelector(".j3-link-ink").getClientRects()].map((line) => [line.left - r.left, line.width]);
      return { x: r.left - row.left, y: r.top - row.top, width: r.width, height: r.height, lines };
    });
    const button = await box("#lg-button"), link = await box("#lg-link");
    expect(button).toEqual(link);
    expect(button.lines.length).toBeGreaterThan(1);
    for (const [left] of button.lines) expect(left).toBeCloseTo(button.lines[0][0], 1);
  },
);

test(
  "J3Ledger gap divider renders quiet and warn full-width centred dashed breaks with no card or amount column and skips keyboard focus",
  verification({
    component: "j3ledger",
    category: "appearance",
    states: ["grouped", "flat", "forced-colors"],
    variants: ["gap-quiet", "gap-warn"],
    note: "Chromium computed style, geometry and keyboard check (#1178): quiet gap spans full width with centred muted text and dashed color-v5-line rules; warn gap (not observed) uses bold warning gold (color-v5-gold), matching gold dashed rules, and a warning J3Icon; neither has a card frame, amount column, or Tab stop; flat mode suppresses the hairline above a gap; forced-colors keeps visible dashed rules.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(() => window.__clearLedgerEvents());

    const ledger = root.locator("#lg-gap");
    const quietGap = ledger.locator(".j3-ledger-gap").nth(0);
    const warnGap = ledger.locator(".j3-ledger-gap--warn");
    await expect(quietGap).toBeVisible();
    await expect(warnGap).toBeVisible();
    await expect(quietGap).toHaveAttribute("role", "listitem");
    await expect(warnGap).toHaveAttribute("role", "listitem");
    expect(await quietGap.getAttribute("tabindex")).toBeNull();
    expect(await warnGap.getAttribute("tabindex")).toBeNull();
    await expect(quietGap.locator(".j3-ledger-gap-label")).toHaveText("Dec 11–13 · 3 days with no movements");
    await expect(warnGap.locator(".j3-ledger-gap-label")).toHaveText("Nov 19 – Dec 9 · 21 days not observed");
    await expect(quietGap.locator(".j3-ledger-gap-icon")).toHaveCount(0);
    await expect(warnGap.locator(".j3-ledger-gap-icon svg")).toHaveCount(1);

    // No card, no amount column, no interactive controls
    expect(
      await styleOf(quietGap, ["background-color", "border-top-width", "border-bottom-width", "color", "font-size", "font-weight"]),
    ).toEqual({
      "background-color": "rgba(0, 0, 0, 0)",
      "border-top-width": "0px",
      "border-bottom-width": "0px",
      color: "rgb(189, 120, 125)",
      "font-size": "11px",
      "font-weight": "400",
    });
    const gold = "rgb(242, 198, 114)";
    expect(
      await styleOf(warnGap, ["background-color", "border-top-width", "border-bottom-width", "color", "font-size", "font-weight"]),
    ).toEqual({
      "background-color": "rgba(0, 0, 0, 0)",
      "border-top-width": "0px",
      "border-bottom-width": "0px",
      color: gold,
      "font-size": "11px",
      "font-weight": "700",
    });
    for (const g of [quietGap, warnGap]) {
      await expect(g.locator("button, a, [data-j3-cmp='J3Money'], [data-j3-cmp='J3Status'], .j3-fin-icon")).toHaveCount(0);
    }

    // Full width and centred content with flanking dashed rules in the matching colour
    const geom = await ledger.evaluate((el) => {
      const head = el.querySelector(".j3-ledger-day-head").getBoundingClientRect();
      return [...el.querySelectorAll(".j3-ledger-gap")].map((g) => {
        const gr = g.getBoundingClientRect();
        const cr = g.querySelector(".j3-ledger-gap-content").getBoundingClientRect();
        const before = getComputedStyle(g, "::before");
        const after = getComputedStyle(g, "::after");
        return {
          headWidth: head.width,
          gapWidth: gr.width,
          gapCenter: gr.left + gr.width / 2,
          contentCenter: cr.left + cr.width / 2,
          before: { style: before.borderTopStyle, width: before.borderTopWidth, color: before.borderTopColor, px: parseFloat(before.width) },
          after: { style: after.borderTopStyle, width: after.borderTopWidth, color: after.borderTopColor, px: parseFloat(after.width) },
        };
      });
    });
    expect(geom).toHaveLength(2);
    for (const [idx, expectedColor] of [[0, V5.line], [1, gold]]) {
      const g = geom[idx];
      expect(Math.abs(g.gapWidth - g.headWidth)).toBeLessThanOrEqual(1);
      expect(Math.abs(g.contentCenter - g.gapCenter)).toBeLessThanOrEqual(1);
      for (const side of [g.before, g.after]) {
        expect(side.style).toBe("dashed");
        expect(side.width).toBe("1px");
        expect(side.color).toBe(expectedColor);
        expect(side.px).toBeGreaterThanOrEqual(16);
      }
    }

    // Clicking either gap emits no events; Tab skips both gaps
    await quietGap.click();
    await warnGap.click();
    expect(await page.evaluate(() => window.__ledgerEvents())).toEqual([]);

    const day1Evidence = ledger.locator(".j3-ledger-row").nth(0).locator(".j3-ledger-ev");
    await day1Evidence.focus();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "")).toBe(
      "Carton printing balance — Tallowbox Packaging Co",
    );

    const day2Evidence = ledger.locator(".j3-ledger-row").nth(1).locator(".j3-ledger-ev");
    await day2Evidence.focus();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "")).toBe(
      "Inbound retail sweep — Larkspur Port Clearing",
    );

    // Flat mode suppresses bottom border on the row immediately before the gap
    const flatRowAbove = root.locator("#lg-gap-flat .j3-ledger-row").first();
    await expect(flatRowAbove).toHaveCSS("border-bottom-width", "0px");

    // Forced-colors mode preserves visible dashed rules on both tones
    await page.emulateMedia({ forcedColors: "active" });
    for (const g of [quietGap, warnGap]) {
      const forcedColors = await g.evaluate((el) => {
        const before = getComputedStyle(el, "::before");
        const after = getComputedStyle(el, "::after");
        return {
          beforeStyle: before.borderTopStyle,
          afterStyle: after.borderTopStyle,
          beforeColor: before.borderTopColor,
          afterColor: after.borderTopColor,
        };
      });
      expect(forcedColors.beforeStyle).toBe("dashed");
      expect(forcedColors.afterStyle).toBe("dashed");
      expect(forcedColors.beforeColor).not.toBe("rgba(0, 0, 0, 0)");
      expect(forcedColors.afterColor).not.toBe("rgba(0, 0, 0, 0)");
    }
  },
);
