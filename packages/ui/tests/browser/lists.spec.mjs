import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  transparent: "rgba(0, 0, 0, 0)",
  hover: "rgb(13, 7, 7)",
  disabledBorder: "rgb(42, 26, 26)",
  line: "rgb(72, 43, 43)",
  muted: "rgb(189, 120, 125)",
  subtle: "rgb(166, 106, 110)",
  text: "rgb(233, 148, 153)",
  itemTitle: "rgb(233, 148, 153)",
  bright: "rgb(255, 162, 167)",
  heading: "rgb(244, 238, 238)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/lists.ts").then(() => undefined));
  const root = page.locator("#lists");
  await expect(root.locator("#row-interactive")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);

test(
  "J3ListRow and J3ActivityRow match v1.38 computed styles, hover lift, A31 disabled guard, focus ring, and safe href handling",
  verification({
    component: "j3listrow",
    category: "appearance",
    states: ["default", "hover", "focus-visible", "unread", "disabled", "active+disabled"],
    variants: ["J3ListRow", "J3ActivityRow", "href-safe", "href-refused", "forced-colors"],
    note: "Chromium verification of standalone J3ListRow and J3ActivityRow computed styles, clickable hover lift, A31 disabled no-hover-lift, disabled slotted controls, forced-colors active vs active+disabled contrast, keyboard focus ring, and F01 URL safety.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // Standalone J3ListRow rest & hover
    const row = root.locator("#row-interactive");
    expect(await styleOf(row, ["background-color", "padding-top", "padding-left", "border-bottom-width", "border-bottom-color", "font-size", "line-height"])).toEqual({
      "background-color": V138.transparent,
      "padding-top": "5px",
      "padding-left": "10px",
      "border-bottom-width": "1px",
      "border-bottom-color": V138.line,
      "font-size": "11.5px",
      "line-height": "17.25px",
    });
    await expect(row.locator(".j3-row-content > strong")).toHaveCSS("color", V138.itemTitle);
    await expect(row.locator(".j3-row-content > small")).toHaveCSS("color", V138.subtle);

    await row.locator(".j3-row-action").hover();
    await expect(row).toHaveCSS("background-color", V138.transparent);
    await expect(row).toHaveCSS("color", V138.heading);
    await expect(row.locator(".j3-row-content > strong")).toHaveCSS("color", V138.heading);

    // Keyboard focus on .j3-row-action draws 1px solid v5 focus red at 2px offset
    await page.keyboard.press("Tab");
    await row.locator(".j3-row-action").focus();
    expect(await styleOf(row.locator(".j3-row-action"), ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": V138.focus,
      "outline-offset": "2px",
    });

    // Standalone active (selected) J3ListRow matches v1.38 cascade + aria-current (a2.3, a2.12)
    const standaloneActive = root.locator("#row-active-standalone");
    expect(await styleOf(standaloneActive, ["background-color", "color", "font-weight"])).toEqual({
      "background-color": V138.hover,
      color: V138.heading,
      "font-weight": "700",
    });
    await expect(standaloneActive.locator(".j3-row-content > small")).toHaveCSS("color", V138.text);
    await expect(standaloneActive.locator(":scope > .j3-icon")).toHaveCSS("color", V138.bright);
    await expect(standaloneActive.locator(".j3-row-action")).toHaveAttribute("aria-current", "true");

    // Disabled standalone J3ListRow is hit-testable with cursor not-allowed and NEVER lifts or emits (A31, a2.11)
    const disabledRow = root.locator("#row-disabled");
    await expect(disabledRow).toHaveCSS("opacity", "0.38");
    await expect(disabledRow).toHaveCSS("cursor", "not-allowed");
    await expect(disabledRow).toHaveCSS("border-top-color", V138.disabledBorder);
    await disabledRow.scrollIntoViewIfNeeded();
    const dBox = await disabledRow.boundingBox();
    const rowDisabledHit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return { id: el?.id ?? null, cursor: el ? getComputedStyle(el).cursor : null };
    }, { x: dBox.x + dBox.width / 2, y: dBox.y + dBox.height / 2 });
    expect(rowDisabledHit).toEqual({ id: "row-disabled", cursor: "not-allowed" });
    await page.mouse.move(dBox.x + dBox.width / 2, dBox.y + dBox.height / 2);
    await expect(disabledRow).toHaveCSS("background-color", V138.transparent);
    await page.mouse.click(dBox.x + dBox.width / 2, dBox.y + dBox.height / 2);
    await expect(root.locator("#lists-event")).not.toHaveText("disabled-activated");

    // Nested <label> for leading checkbox and <select> stay above .j3-row-action without triggering row activate/select (a2.14, a4.12)
    await root.locator("#row-lead-label").click();
    await expect(root.locator("#row-lead-check")).toBeChecked();
    await expect(root.locator("#lists-event")).toHaveText("none");
    await root.locator("#row-trailing-select").scrollIntoViewIfNeeded();
    const selBox = await root.locator("#row-trailing-select").boundingBox();
    const selHitId = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.id ?? null,
      { x: selBox.x + selBox.width / 2, y: selBox.y + selBox.height / 2 },
    );
    expect(selHitId, "trailing select must hit-test above .j3-row-action overlay").toBe("row-trailing-select");
    await root.locator("#row-trailing-select").selectOption("urgent");
    await expect(root.locator("#lists-event")).toHaveText("select:urgent");

    // Disabled row keeps static text exposed while slotted leading/trailing controls are unreachable via Tab/focus (a4.5, a5.2)
    await expect(root.locator("#row-disabled-controls .j3-row-content")).not.toHaveAttribute("inert", "");
    const disabledControlsBlocked = await page.evaluate(() => {
      const cb = document.getElementById("row-disabled-lead-check");
      const sel = document.getElementById("row-disabled-trailing-select");
      cb?.focus();
      const cbFocused = document.activeElement === cb;
      sel?.focus();
      const selFocused = document.activeElement === sel;
      return {
        cbTabIndex: cb?.getAttribute("tabindex"),
        selTabIndex: sel?.getAttribute("tabindex"),
        cbFocused,
        selFocused,
      };
    });
    expect(disabledControlsBlocked).toEqual({
      cbTabIndex: "-1",
      selTabIndex: "-1",
      cbFocused: false,
      selFocused: false,
    });

    // Forced-colors: enabled active row opts into Highlight/HighlightText; active+disabled follows system palette (a4.6, a5.4)
    await page.emulateMedia({ forcedColors: "active" });
    const fcProbe = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "forced-color-adjust:none;background-color:Highlight;color:HighlightText;position:absolute;visibility:hidden";
      document.body.appendChild(probe);
      const probeCs = getComputedStyle(probe);
      const highlightBg = probeCs.backgroundColor;
      const highlightText = probeCs.color;
      probe.remove();
      const normalStrong = document.querySelector("#row-interactive .j3-row-content > strong");
      return { highlightBg, highlightText, normalStrongColor: getComputedStyle(normalStrong).color };
    });
    const activeEnabled = root.locator("#row-active-standalone");
    const activeTitleOnly = root.locator("#row-active-title-only");
    const activeDisabled = root.locator("#row-active-disabled");
    await expect(activeEnabled).toHaveCSS("forced-color-adjust", "none");
    await expect(activeEnabled).toHaveCSS("background-color", fcProbe.highlightBg);
    await expect(activeEnabled).toHaveCSS("color", fcProbe.highlightText);
    await expect(activeEnabled.locator(".j3-row-content > strong")).toHaveCSS("color", fcProbe.highlightText);
    await expect(activeTitleOnly).toHaveCSS("forced-color-adjust", "none");
    await expect(activeTitleOnly).toHaveCSS("background-color", fcProbe.highlightBg);
    await expect(activeTitleOnly.locator(".j3-row-content > strong")).toHaveCSS("color", fcProbe.highlightText);
    await expect(activeDisabled).toHaveCSS("forced-color-adjust", "auto");
    await expect(activeDisabled).not.toHaveCSS("background-color", fcProbe.highlightBg);
    await expect(activeDisabled.locator(".j3-row-content > strong")).toHaveCSS("color", fcProbe.normalStrongColor);
    await page.emulateMedia({ forcedColors: "none" });

    // Safe vs refused href
    const safeLink = root.locator("#row-link-safe a.j3-row-action");
    await expect(safeLink).toHaveAttribute("href", "https://example.com/theme");
    await expect(safeLink).toHaveAttribute("target", "_blank");
    await expect(safeLink).toHaveAttribute("rel", "noopener noreferrer");
    await expect(root.locator("#row-link-refused a")).toHaveCount(0);
    await expect(root.locator("#row-link-refused .j3-row-action")).toHaveCount(0);
    await expect(root.locator("#row-link-disabled a.j3-row-action")).not.toHaveAttribute("href");

    // Nested action button stays clickable above .j3-row-action overlay
    await root.locator("#row-action-btn").click();
    await expect(root.locator("#lists-event")).toHaveText("nested-action");

    // J3ActivityRow rest, unread, hover, disabled (A31)
    const activity = root.locator("#activity-failed");
    expect(await styleOf(activity, ["background-color", "padding-top", "padding-left", "border-bottom-width", "border-bottom-color", "font-size", "line-height"])).toEqual({
      "background-color": V138.transparent,
      "padding-top": "5px",
      "padding-left": "10px",
      "border-bottom-width": "1px",
      "border-bottom-color": V138.line,
      "font-size": "11.5px",
      "line-height": "17.25px",
    });
    await expect(activity.locator(".j3-row-content > strong")).toHaveCSS("color", V138.itemTitle);
    await expect(activity.locator(".j3-row-content > small")).toHaveCSS("color", V138.subtle);
    await root.locator("#activity-retry").click();
    await expect(root.locator("#lists-event")).toHaveText("activity-retry");

    const activityUnread = root.locator("#activity-unread");
    await expect(activityUnread.locator(".j3-row-content > strong")).toHaveCSS("color", V138.bright);
    await expect(activityUnread.locator(".j3-row-content > strong")).toHaveCSS("font-weight", "700");
    const unreadDot = await activityUnread.locator(".j3-row-content > strong").evaluate((el) => {
      const s = getComputedStyle(el, "::before");
      return { width: s.width, height: s.height, borderRadius: s.borderRadius, display: s.display };
    });
    expect(unreadDot).toEqual({ width: "6px", height: "6px", borderRadius: "50%", display: "inline-block" });
    await page.emulateMedia({ forcedColors: "active" });
    const unreadDotForced = await activityUnread.locator(".j3-row-content > strong").evaluate((el) => {
      const s = getComputedStyle(el, "::before");
      return { forcedColorAdjust: s.forcedColorAdjust, width: s.width, height: s.height };
    });
    expect(unreadDotForced).toEqual({ forcedColorAdjust: "none", width: "6px", height: "6px" });
    await page.emulateMedia({ forcedColors: "none" });
    await activityUnread.locator(".j3-row-action").hover();
    await expect(activityUnread).toHaveCSS("background-color", V138.transparent);
    await expect(activityUnread).toHaveCSS("color", V138.heading);
    await expect(activityUnread.locator(".j3-row-content > strong")).toHaveCSS("color", V138.heading);

    const activityDisabled = root.locator("#activity-disabled");
    await expect(activityDisabled).toHaveCSS("opacity", "0.38");
    await expect(activityDisabled).toHaveCSS("cursor", "not-allowed");
    await activityDisabled.scrollIntoViewIfNeeded();
    const adBox = await activityDisabled.boundingBox();
    const activityDisabledHit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return { id: el?.id ?? null, cursor: el ? getComputedStyle(el).cursor : null };
    }, { x: adBox.x + adBox.width / 2, y: adBox.y + adBox.height / 2 });
    expect(activityDisabledHit).toEqual({ id: "activity-disabled", cursor: "not-allowed" });
    await page.mouse.move(adBox.x + adBox.width / 2, adBox.y + adBox.height / 2);
    await expect(activityDisabled).toHaveCSS("background-color", V138.transparent);
    await page.mouse.click(adBox.x + adBox.width / 2, adBox.y + adBox.height / 2);
    await expect(root.locator("#lists-event")).not.toHaveText("activity-disabled-activate");
  },
);

test(
  "J3ListRow and J3ActivityRow hydrate SSR output with zero console errors or warnings and zero horizontal overflow at 1440 px and 412 px",
  verification({
    component: "j3listrow",
    category: "reflow",
    states: ["default", "hydrated"],
    variants: ["1440px", "412px"],
    note: "Chromium SSR/hydration check and responsive layout overflow check at 1440 px and 412 px.",
  }),
  async ({ page }) => {
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") errors.push(msg.text());
    });

    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/lists-ssr.ts").then(() => undefined));
    await expect(page.locator("#ssr-list-row")).toBeVisible();
    await page.evaluate(() => window.hydrate());
    await expect.poll(() => page.evaluate(() => window.ssrHydrated)).toBe(true);
    await page.locator("#ssr-list-row .j3-row-action").click();
    await expect(page.locator("#ssr-list-row")).toHaveClass(/j3-list-row--active/);
    expect(errors).toEqual([]);

    // Zero horizontal overflow at 1440 px, 412 px, and 412 px at 200% text scale with long unbroken titles/meta/trailing values (a2.15)
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await fixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }

    // 412 px at 200% text scale: long unbroken titles, meta, and trailing values wrap cleanly with zero overflow or clipping
    await page.setViewportSize({ width: 412, height: 900 });
    await fixture(page);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "32px";
    });
    const scaled = await page.evaluate(() => {
      const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const rows = ["#row-long-wrap", "#activity-long-wrap"].map((sel) => {
        const el = document.querySelector(sel);
        const strong = el.querySelector(".j3-row-content > strong");
        const end = el.querySelector(".j3-end");
        const rRect = el.getBoundingClientRect();
        const sRect = strong.getBoundingClientRect();
        const eRect = end.getBoundingClientRect();
        return {
          sel,
          rowOverflow: el.scrollWidth - el.clientWidth,
          strongClipped: strong.scrollWidth > strong.clientWidth + 1,
          strongWraps: sRect.height > parseFloat(getComputedStyle(strong).lineHeight) * 1.5,
          endWithinRow: eRect.right <= rRect.right + 1,
        };
      });
      return { docOverflow, rows };
    });
    expect(scaled.docOverflow, "horizontal overflow at 412px 200% text scale").toBeLessThanOrEqual(0);
    for (const r of scaled.rows) {
      expect(r.rowOverflow, `${r.sel} overflow at 200%`).toBeLessThanOrEqual(0);
      expect(r.strongClipped, `${r.sel} strong must wrap rather than clip`).toBe(false);
      expect(r.strongWraps, `${r.sel} strong must wrap across multiple lines`).toBe(true);
      expect(r.endWithinRow, `${r.sel} trailing end must stay inside row`).toBe(true);
    }
  },
);

test(
  "disabled J3ListRow never writes inert onto a restoring SVG target and skips it on Tab and Shift+Tab (a13.4)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "restoring-svg"],
    note: "Chromium verification that a disabled J3ListRow does not write HTML inert onto a focusable SVGElement that restores tabindex='0', and skips focus past the disabled row on Tab and Shift+Tab.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(async () => {
      const disabledRow = document.getElementById("row-disabled");
      const beforeBtn = document.createElement("button");
      beforeBtn.id = "svg-skip-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Before disabled row";
      const afterBtn = document.createElement("button");
      afterBtn.id = "svg-skip-after";
      afterBtn.type = "button";
      afterBtn.textContent = "After disabled row";
      disabledRow.before(beforeBtn);
      disabledRow.after(afterBtn);

      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.id = "svg-skip-rogue";
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      svg.setAttribute("viewBox", "0 0 16 16");
      svg.setAttribute("tabindex", "0");
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", "8");
      circle.setAttribute("cy", "8");
      circle.setAttribute("r", "6");
      svg.appendChild(circle);

      let inertWrites = 0;
      let inertMutations = 0;
      const inertObserver = new MutationObserver((records) => {
        inertMutations += records.length;
      });
      inertObserver.observe(svg, { attributes: true, attributeFilter: ["inert"] });

      const origSetAttr = svg.setAttribute.bind(svg);
      svg.setAttribute = (name, value) => {
        if (String(name).toLowerCase() === "inert") inertWrites += 1;
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      Object.defineProperty(svg, "inert", {
        configurable: true,
        get() {
          return svg.hasAttribute("inert");
        },
        set(val) {
          inertWrites += 1;
          if (val) origSetAttr("inert", "");
          else svg.removeAttribute("inert");
        },
      });
      window.__svgInertProbe = () => {
        inertMutations += inertObserver.takeRecords().length;
        inertObserver.disconnect();
        return { inertWrites, inertMutations };
      };

      disabledRow.querySelector(".j3-row-content").appendChild(svg);
      await new Promise((r) => setTimeout(r, 50));
    });

    const svg = root.locator("#svg-skip-rogue");
    expect(
      await svg.evaluate((el) => ({
        isHtml: el instanceof HTMLElement,
        hasInert: el.hasAttribute("inert"),
        tabindex: el.getAttribute("tabindex"),
        ...window.__svgInertProbe(),
      })),
    ).toEqual({
      isHtml: false,
      hasInert: false,
      tabindex: "0",
      inertWrites: 0,
      inertMutations: 0,
    });

    await root.locator("#svg-skip-before").focus();
    await expect(root.locator("#svg-skip-before")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(root.locator("#svg-skip-after")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#svg-skip-before")).toBeFocused();
  },
);

test(
  "disabled J3ListRow preserves native radio-group Tab order, never writes inert to a restoring custom element, and blurs programmatic focus without redirecting (a15.2, a15.3)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "restoring-custom-element", "radio-group", "programmatic-focus"],
    note: "Chromium verification that a disabled J3ListRow never writes inert onto a restoring custom element with shadow-DOM static text, preserves native sequential Tab order into the checked second radio on Tab and back on Shift+Tab, and blurs programmatic focus on a suppressed control without jumping to the radio group.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(async () => {
      const disabledRow = document.getElementById("row-disabled");
      const beforeBtn = document.createElement("button");
      beforeBtn.id = "radio-skip-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Before radio test";

      const radioWrap = document.createElement("div");
      radioWrap.id = "radio-skip-group";
      const r1 = document.createElement("input");
      r1.id = "radio-skip-1";
      r1.type = "radio";
      r1.name = "radio-skip-choice";
      r1.value = "one";
      const r2 = document.createElement("input");
      r2.id = "radio-skip-2";
      r2.type = "radio";
      r2.name = "radio-skip-choice";
      r2.value = "two";
      r2.checked = true;
      const r3 = document.createElement("input");
      r3.id = "radio-skip-3";
      r3.type = "radio";
      r3.name = "radio-skip-choice";
      r3.value = "three";
      radioWrap.append(r1, r2, r3);

      disabledRow.before(beforeBtn);
      disabledRow.after(radioWrap);

      const content = disabledRow.querySelector(".j3-row-content");
      const suppressedBtn = document.createElement("button");
      suppressedBtn.id = "radio-skip-suppressed";
      suppressedBtn.type = "button";
      suppressedBtn.textContent = "Suppressed child";

      const ce = document.createElement("x-shadow-row-control");
      ce.id = "radio-skip-ce";
      ce.setAttribute("tabindex", "0");
      const shadow = ce.attachShadow({ mode: "open" });
      const shadowText = document.createElement("p");
      shadowText.textContent = "Shadow details";
      shadow.appendChild(shadowText);

      let inertWrites = 0;
      let inertMutations = 0;
      const inertObserver = new MutationObserver((records) => {
        inertMutations += records.length;
      });
      inertObserver.observe(ce, { attributes: true, attributeFilter: ["inert"] });

      const origSetAttr = ce.setAttribute.bind(ce);
      ce.setAttribute = (name, value) => {
        if (String(name).toLowerCase() === "inert") inertWrites += 1;
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      const origInertDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "inert");
      Object.defineProperty(ce, "inert", {
        configurable: true,
        get() {
          return origInertDesc?.get ? origInertDesc.get.call(this) : ce.hasAttribute("inert");
        },
        set(val) {
          inertWrites += 1;
          if (origInertDesc?.set) origInertDesc.set.call(this, val);
          else if (val) origSetAttr("inert", "");
          else ce.removeAttribute("inert");
        },
      });
      window.__ceInertProbe = () => {
        inertMutations += inertObserver.takeRecords().length;
        inertObserver.disconnect();
        return { inertWrites, inertMutations };
      };

      content.append(suppressedBtn, ce);
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(
      await page.evaluate(() => {
        const ce = document.getElementById("radio-skip-ce");
        const suppressed = document.getElementById("radio-skip-suppressed");
        return {
          ceHasInert: ce.hasAttribute("inert"),
          ceTabindex: ce.getAttribute("tabindex"),
          shadowText: ce.shadowRoot?.textContent ?? null,
          suppressedTabindex: suppressed.getAttribute("tabindex"),
          ...window.__ceInertProbe(),
        };
      }),
    ).toEqual({
      ceHasInert: false,
      ceTabindex: "0",
      shadowText: "Shadow details",
      suppressedTabindex: "-1",
      inertWrites: 0,
      inertMutations: 0,
    });

    // Verify shadow static text is actually exposed in Playwright's accessibility tree (a17.4).
    await expect(root.locator("#radio-skip-ce")).toMatchAriaSnapshot(`
      - paragraph: Shadow details
    `);
    await expect(root.locator("#radio-skip-ce").locator("p")).toBeVisible();

    // Programmatic .focus() on the suppressed control blurs without jumping to the radio group.
    await root.locator("#radio-skip-before").focus();
    await expect(root.locator("#radio-skip-before")).toBeFocused();
    const activeAfterProgrammatic = await page.evaluate(() => {
      document.getElementById("radio-skip-suppressed").focus();
      return document.activeElement?.id ?? null;
    });
    expect(activeAfterProgrammatic).not.toBe("radio-skip-suppressed");
    expect(activeAfterProgrammatic).not.toBe("radio-skip-1");
    expect(activeAfterProgrammatic).not.toBe("radio-skip-2");
    expect(activeAfterProgrammatic).not.toBe("radio-skip-before");

    // Real Chromium Tab skips the disabled row and lands on the checked second radio (not radio 1).
    await root.locator("#radio-skip-before").focus();
    await expect(root.locator("#radio-skip-before")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(root.locator("#radio-skip-2")).toBeFocused();

    // Real Chromium Shift+Tab returns across the disabled row to the preceding button.
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#radio-skip-before")).toBeFocused();
  },
);

test(
  "disabled J3ListRow does not redirect focus when consumer cancels Tab keydown in either preventDefault/focus call order (a17.1, a19.1)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "canceled-tab", "restoring-custom-element"],
    note: "Chromium verification that when a consumer keydown handler intercepts real Tab with event.preventDefault() either before or after programmatically focusing a restoring tabindex='0' host inside a disabled J3ListRow, the row blurs focus without redirecting to an unrelated external control.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(async () => {
      const disabledRow = document.getElementById("row-disabled");
      const beforeBtn = document.createElement("button");
      beforeBtn.id = "cancel-tab-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Cancel Tab Before";
      const afterBtn = document.createElement("button");
      afterBtn.id = "cancel-tab-after";
      afterBtn.type = "button";
      afterBtn.textContent = "Cancel Tab After";
      disabledRow.before(beforeBtn);
      disabledRow.after(afterBtn);

      const ce = document.createElement("x-cancel-tab-host");
      ce.id = "cancel-tab-ce";
      ce.setAttribute("tabindex", "0");
      const origSetAttr = ce.setAttribute.bind(ce);
      ce.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      disabledRow.querySelector(".j3-row-content").appendChild(ce);
      await new Promise((r) => setTimeout(r, 50));

      window.__cancelTabFired = 0;
      window.__cancelTabMode = "prevent-first";
      const cancelHandler = (event) => {
        if (event.key === "Tab") {
          window.__cancelTabFired += 1;
          if (window.__cancelTabMode === "focus-first") {
            ce.focus();
            event.preventDefault();
          } else {
            event.preventDefault();
            ce.focus();
          }
        }
      };
      window.__detachCancelTab = () => beforeBtn.removeEventListener("keydown", cancelHandler);
      beforeBtn.addEventListener("keydown", cancelHandler);
    });

    // Order 1: event.preventDefault(); ce.focus();
    await root.locator("#cancel-tab-before").focus();
    await expect(root.locator("#cancel-tab-before")).toBeFocused();
    await page.keyboard.press("Tab");

    const afterCancelPreventFirst = await page.evaluate(() => ({
      fired: window.__cancelTabFired,
      activeId: document.activeElement?.id ?? null,
    }));
    expect(afterCancelPreventFirst.fired).toBe(1);
    expect(afterCancelPreventFirst.activeId).not.toBe("cancel-tab-ce");
    expect(afterCancelPreventFirst.activeId).not.toBe("cancel-tab-after");

    // Order 2: ce.focus(); event.preventDefault();
    await page.evaluate(() => {
      window.__cancelTabMode = "focus-first";
    });
    await root.locator("#cancel-tab-before").focus();
    await expect(root.locator("#cancel-tab-before")).toBeFocused();
    await page.keyboard.press("Tab");

    const afterCancelFocusFirst = await page.evaluate(() => ({
      fired: window.__cancelTabFired,
      activeId: document.activeElement?.id ?? null,
    }));
    expect(afterCancelFocusFirst.fired).toBe(2);
    expect(afterCancelFocusFirst.activeId).not.toBe("cancel-tab-ce");
    expect(afterCancelFocusFirst.activeId).not.toBe("cancel-tab-after");

    // Once the consumer stops canceling Tab, normal Tab traversal skips the disabled row to #cancel-tab-after.
    await page.evaluate(() => window.__detachCancelTab());
    await root.locator("#cancel-tab-before").focus();
    await page.keyboard.press("Tab");
    await expect(root.locator("#cancel-tab-after")).toBeFocused();
  },
);

test(
  "disabled J3ListRow traverses open/closed shadow roots and skips negative-tabindex non-delegating hosts on Tab and Shift+Tab (a17.2, a19.2, a19.3)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "shadow-dom-target", "shadow-mounted-row", "closed-shadow-root", "neg-tabindex-host"],
    note: "Chromium verification that a disabled J3ListRow redirects Tab into an open shadow-DOM button, skips an open non-delegating tabindex='-1' shadow host, exits an open shadow-mounted disabled row, and preserves sibling traversal inside a mode='closed' shadow root.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // 1. Enabled custom-element host (no tabindex, open shadow root with button) immediately after disabled row,
    //    preceded by an open non-delegating tabindex="-1" host whose shadow button MUST be skipped (a19.3).
    await page.evaluate(async () => {
      const disabledRow = document.getElementById("row-disabled");
      const beforeBtn = document.createElement("button");
      beforeBtn.id = "shadow-seq-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Before shadow host";

      const negHost = document.createElement("x-neg-shadow-btn");
      negHost.id = "shadow-seq-neg-host";
      negHost.setAttribute("tabindex", "-1");
      const negShadow = negHost.attachShadow({ mode: "open", delegatesFocus: false });
      const negBtn = document.createElement("button");
      negBtn.id = "shadow-seq-neg-btn";
      negBtn.type = "button";
      negBtn.textContent = "Skipped negative host button";
      negShadow.appendChild(negBtn);

      const enabledHost = document.createElement("x-enabled-shadow-btn");
      enabledHost.id = "shadow-seq-host";
      const shadow = enabledHost.attachShadow({ mode: "open" });
      const shadowBtn = document.createElement("button");
      shadowBtn.id = "shadow-seq-btn";
      shadowBtn.type = "button";
      shadowBtn.textContent = "Inside open shadow";
      shadow.appendChild(shadowBtn);

      const lightAfter = document.createElement("button");
      lightAfter.id = "shadow-seq-light-after";
      lightAfter.type = "button";
      lightAfter.textContent = "Light after shadow";

      disabledRow.before(beforeBtn);
      disabledRow.after(negHost, enabledHost, lightAfter);

      const ce = document.createElement("x-shadow-seq-rogue");
      ce.id = "shadow-seq-rogue";
      ce.setAttribute("tabindex", "0");
      const origSetAttr = ce.setAttribute.bind(ce);
      ce.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      disabledRow.querySelector(".j3-row-content").appendChild(ce);
      await new Promise((r) => setTimeout(r, 50));
    });

    await root.locator("#shadow-seq-before").focus();
    await expect(root.locator("#shadow-seq-before")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#shadow-seq-btn")).toBeFocused();

    await root.locator("#shadow-seq-light-after").focus();
    await expect(root.locator("#shadow-seq-light-after")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#shadow-seq-btn")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#shadow-seq-before")).toBeFocused();

    // 2. Disabled J3ListRow mounted INSIDE an open shadow root redirects Tab cleanly to light-DOM controls outside
    await page.evaluate(async () => {
      const { mountShadowDisabledRow } = await import("/tests/browser/lists.ts");
      const section = document.getElementById("lists");
      const outerBefore = document.createElement("button");
      outerBefore.id = "outer-shadow-before";
      outerBefore.type = "button";
      outerBefore.textContent = "Outer before shadow row";

      const shadowWrap = document.createElement("div");
      shadowWrap.id = "outer-shadow-wrap";
      const shadow = shadowWrap.attachShadow({ mode: "open" });
      const mountEl = document.createElement("div");
      shadow.appendChild(mountEl);

      const outerAfter = document.createElement("button");
      outerAfter.id = "outer-shadow-after";
      outerAfter.type = "button";
      outerAfter.textContent = "Outer after shadow row";

      section.append(outerBefore, shadowWrap, outerAfter);
      mountShadowDisabledRow(mountEl, "row-disabled-in-shadow");

      const shadowRow = shadow.getElementById("row-disabled-in-shadow");
      const ce = document.createElement("x-in-shadow-rogue");
      ce.id = "in-shadow-rogue";
      ce.setAttribute("tabindex", "0");
      const origSetAttr = ce.setAttribute.bind(ce);
      ce.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      shadowRow.querySelector(".j3-row-content").appendChild(ce);
      await new Promise((r) => setTimeout(r, 50));
    });

    await root.locator("#outer-shadow-before").focus();
    await expect(root.locator("#outer-shadow-before")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(root.locator("#outer-shadow-after")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#outer-shadow-before")).toBeFocused();

    // 3. Disabled J3ListRow mounted INSIDE a mode="closed" shadow root with sibling before/after buttons (a19.2)
    await page.evaluate(async () => {
      const { mountShadowDisabledRow } = await import("/tests/browser/lists.ts");
      const section = document.getElementById("lists");
      const closedWrap = document.createElement("div");
      closedWrap.id = "closed-shadow-wrap";
      const closedShadow = closedWrap.attachShadow({ mode: "closed" });

      const innerBefore = document.createElement("button");
      innerBefore.id = "closed-inner-before";
      innerBefore.type = "button";
      innerBefore.textContent = "Closed inner before";

      const mountEl = document.createElement("div");

      const innerAfter = document.createElement("button");
      innerAfter.id = "closed-inner-after";
      innerAfter.type = "button";
      innerAfter.textContent = "Closed inner after";

      closedShadow.append(innerBefore, mountEl, innerAfter);
      section.append(closedWrap);
      mountShadowDisabledRow(mountEl, "row-disabled-in-closed-shadow");

      const closedRow = closedShadow.getElementById("row-disabled-in-closed-shadow");
      const ce = document.createElement("x-closed-shadow-rogue");
      ce.id = "closed-shadow-rogue";
      ce.setAttribute("tabindex", "0");
      const origSetAttr = ce.setAttribute.bind(ce);
      ce.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      closedRow.querySelector(".j3-row-content").appendChild(ce);
      await new Promise((r) => setTimeout(r, 50));

      window.__closedShadow = {
        focusBefore: () => innerBefore.focus(),
        activeId: () => closedShadow.activeElement?.id ?? null,
        hasOpenShadowRoot: () => closedWrap.shadowRoot !== null,
      };
    });

    expect(await page.evaluate(() => window.__closedShadow.hasOpenShadowRoot())).toBe(false);
    await page.evaluate(() => window.__closedShadow.focusBefore());
    expect(await page.evaluate(() => window.__closedShadow.activeId())).toBe("closed-inner-before");
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => window.__closedShadow.activeId())).toBe("closed-inner-after");
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => window.__closedShadow.activeId())).toBe("closed-inner-before");
  },
);

test(
  "disabled J3ListRow preserves native Tab into rendered focusable <slot> and skips external closed-shadow tabindex='-1' hosts (a21.1, a21.2)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "rendered-focusable-slot", "external-closed-shadow-neg-host"],
    note: "Chromium verification that real Tab across a disabled J3ListRow with a restoring control matches Chromium's native Tab baseline for a rendered <slot tabindex='1' style='display:block'> (focusing its assigned button before tabindex='0' shadow siblings and skipping an empty slot to the shadow button without focusing the disabled row), and skips external closed-shadow tabindex='-1' hosts with slotted light-DOM buttons on both Tab and Shift+Tab.",
  }),
  async ({ page }) => {
    const root = await fixture(page);

    // 1. Rendered <slot tabindex="1" style="display:block"> WITH assigned button AND EMPTY (a21.1)
    await page.evaluate(async () => {
      const disabledRow = document.getElementById("row-disabled");
      const beforeBtn = document.createElement("button");
      beforeBtn.id = "a21-slot-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Before rendered slot";

      const afterBtn = document.createElement("button");
      afterBtn.id = "a21-slot-after";
      afterBtn.type = "button";
      afterBtn.textContent = "After rendered slot";

      const assignedHost = document.createElement("x-a21-assigned-slot-host");
      assignedHost.id = "a21-assigned-slot-host";
      const assignedBtn = document.createElement("button");
      assignedBtn.id = "a21-assigned-btn";
      assignedBtn.type = "button";
      assignedBtn.slot = "rendered";
      assignedBtn.textContent = "Assigned button";
      assignedHost.appendChild(assignedBtn);

      const assignedShadow = assignedHost.attachShadow({ mode: "open" });
      const shadowZeroBtn = document.createElement("button");
      shadowZeroBtn.id = "a21-shadow-zero";
      shadowZeroBtn.type = "button";
      shadowZeroBtn.textContent = "Shadow zero";
      const renderedSlot = document.createElement("slot");
      renderedSlot.id = "a21-rendered-slot";
      renderedSlot.name = "rendered";
      renderedSlot.setAttribute("tabindex", "1");
      renderedSlot.style.display = "block";
      assignedShadow.append(shadowZeroBtn, renderedSlot);

      disabledRow.before(beforeBtn);
      disabledRow.after(assignedHost, afterBtn);

      const ce = document.createElement("x-a21-slot-rogue");
      ce.id = "a21-slot-rogue";
      ce.setAttribute("tabindex", "0");
      const origSetAttr = ce.setAttribute.bind(ce);
      ce.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      let rogueFocusCount = 0;
      ce.addEventListener("focus", () => {
        rogueFocusCount += 1;
      });
      disabledRow.querySelector(".j3-row-content").appendChild(ce);
      await new Promise((r) => setTimeout(r, 50));

      let rowParent = null;
      let rowNextSibling = null;
      window.__a21Slot = {
        slotDisplay: () => getComputedStyle(renderedSlot).display,
        // `hidden` is no baseline here: the row's `display: flex` overrides it, so take the row out of the document.
        detachDisabledRow: () => {
          rowParent = disabledRow.parentNode;
          rowNextSibling = disabledRow.nextSibling;
          disabledRow.remove();
          return disabledRow.getClientRects().length;
        },
        reattachDisabledRow: () => {
          rowParent.insertBefore(disabledRow, rowNextSibling);
          return disabledRow.previousElementSibling === beforeBtn && disabledRow.getClientRects().length > 0;
        },
        deepActiveId: () => {
          let active = document.activeElement;
          while (active?.shadowRoot?.activeElement) {
            active = active.shadowRoot.activeElement;
          }
          return active?.id ?? null;
        },
        swapToEmpty: () => {
          assignedHost.remove();
          const emptyHost = document.createElement("x-a21-empty-slot-host");
          emptyHost.id = "a21-empty-slot-host";
          const emptyShadow = emptyHost.attachShadow({ mode: "open" });
          const emptyZeroBtn = document.createElement("button");
          emptyZeroBtn.id = "a21-empty-zero";
          emptyZeroBtn.type = "button";
          emptyZeroBtn.textContent = "Empty shadow zero";
          const emptySlot = document.createElement("slot");
          emptySlot.id = "a21-empty-slot";
          emptySlot.name = "empty";
          emptySlot.setAttribute("tabindex", "1");
          emptySlot.style.display = "block";
          emptyShadow.append(emptyZeroBtn, emptySlot);
          afterBtn.before(emptyHost);
        },
        rogueState: () => ({
          rogueFocusCount,
          hasInert: ce.hasAttribute("inert"),
          hasStyleAttr: ce.hasAttribute("style"),
          hasTabHideAttr: ce.hasAttribute("data-j3-tab-hide"),
          visibility: getComputedStyle(ce).visibility,
        }),
      };
    });

    // Confirm the rendered <slot tabindex="1" style="display:block"> really has a block box,
    // and record Chromium's native Tab sequence without the disabled row as an exact baseline.
    expect(await page.evaluate(() => window.__a21Slot.slotDisplay())).toBe("block");
    expect(await page.evaluate(() => window.__a21Slot.detachDisabledRow())).toBe(0);
    await root.locator("#a21-slot-before").focus();
    await expect(root.locator("#a21-slot-before")).toBeFocused();
    await page.keyboard.press("Tab");
    const nativeAssignedFirst = await page.evaluate(() => window.__a21Slot.deepActiveId());
    await page.keyboard.press("Tab");
    const nativeAssignedSecond = await page.evaluate(() => window.__a21Slot.deepActiveId());
    expect(await page.evaluate(() => window.__a21Slot.reattachDisabledRow())).toBe(true);

    // In Chromium, a rendered <slot tabindex="1" style="display:block"> is a focus scope whose
    // assigned button comes BEFORE tabindex="0" shadow siblings.
    expect(nativeAssignedFirst).toBe("a21-assigned-btn");
    expect(nativeAssignedSecond).toBe("a21-shadow-zero");

    // Real Tab across the disabled row MUST match Chromium's native sequence identically without focusing the rogue control.
    await root.locator("#a21-slot-before").focus();
    await expect(root.locator("#a21-slot-before")).toBeFocused();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => window.__a21Slot.deepActiveId())).toBe(nativeAssignedFirst);
    expect(await page.evaluate(() => window.__a21Slot.rogueState())).toEqual({
      rogueFocusCount: 0,
      hasInert: false,
      hasStyleAttr: false,
      hasTabHideAttr: false,
      visibility: "visible",
    });

    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => window.__a21Slot.deepActiveId())).toBe(nativeAssignedSecond);

    // Reverse Shift+Tab returns to the assigned button, then skips the disabled row back to beforeBtn.
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => window.__a21Slot.deepActiveId())).toBe(nativeAssignedFirst);
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#a21-slot-before")).toBeFocused();

    // Empty rendered <slot tabindex="1" style="display:block">: disabled row matches Chromium's native Tab baseline too.
    await page.evaluate(() => window.__a21Slot.swapToEmpty());
    expect(await page.evaluate(() => window.__a21Slot.detachDisabledRow())).toBe(0);
    await root.locator("#a21-slot-before").focus();
    await page.keyboard.press("Tab");
    const nativeEmptyFirst = await page.evaluate(() => window.__a21Slot.deepActiveId());
    expect(await page.evaluate(() => window.__a21Slot.reattachDisabledRow())).toBe(true);
    expect(nativeEmptyFirst).toBe("a21-empty-zero");

    await root.locator("#a21-slot-before").focus();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => window.__a21Slot.deepActiveId())).toBe(nativeEmptyFirst);
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#a21-slot-before")).toBeFocused();
    expect(await page.evaluate(() => window.__a21Slot.rogueState())).toEqual({
      rogueFocusCount: 0,
      hasInert: false,
      hasStyleAttr: false,
      hasTabHideAttr: false,
      visibility: "visible",
    });

    // 2. External closed-shadow tabindex="-1" hosts (custom element AND div) with slotted light-DOM buttons
    //    placed BOTH before and after the disabled row (a21.2).
    const root2 = await fixture(page);
    await page.evaluate(async () => {
      if (!customElements.get("x-a21-closed-neg")) {
        class ClosedNegEl extends HTMLElement {
          constructor() {
            super();
            const shadow = this.attachShadow({ mode: "closed" });
            shadow.appendChild(document.createElement("slot"));
          }
        }
        customElements.define("x-a21-closed-neg", ClosedNegEl);
      }

      const disabledRow = document.getElementById("row-disabled");
      const beforeBtn = document.createElement("button");
      beforeBtn.id = "a21-closed-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Closed test before";

      const closedBeforeCe = document.createElement("x-a21-closed-neg");
      closedBeforeCe.id = "a21-closed-neg-before-ce";
      closedBeforeCe.setAttribute("tabindex", "-1");
      const slottedBeforeBtn = document.createElement("button");
      slottedBeforeBtn.id = "a21-closed-slotted-before";
      slottedBeforeBtn.type = "button";
      slottedBeforeBtn.textContent = "Slotted closed before";
      closedBeforeCe.appendChild(slottedBeforeBtn);

      const closedAfterCe = document.createElement("x-a21-closed-neg");
      closedAfterCe.id = "a21-closed-neg-after-ce";
      closedAfterCe.setAttribute("tabindex", "-1");
      const slottedAfterCeBtn = document.createElement("button");
      slottedAfterCeBtn.id = "a21-closed-slotted-after-ce";
      slottedAfterCeBtn.type = "button";
      slottedAfterCeBtn.textContent = "Slotted closed after CE";
      closedAfterCe.appendChild(slottedAfterCeBtn);

      const closedAfterDiv = document.createElement("div");
      closedAfterDiv.id = "a21-closed-neg-after-div";
      closedAfterDiv.setAttribute("tabindex", "-1");
      const divShadow = closedAfterDiv.attachShadow({ mode: "closed" });
      divShadow.appendChild(document.createElement("slot"));
      const slottedAfterDivBtn = document.createElement("button");
      slottedAfterDivBtn.id = "a21-closed-slotted-after-div";
      slottedAfterDivBtn.type = "button";
      slottedAfterDivBtn.textContent = "Slotted closed after div";
      closedAfterDiv.appendChild(slottedAfterDivBtn);

      const afterBtn = document.createElement("button");
      afterBtn.id = "a21-closed-after";
      afterBtn.type = "button";
      afterBtn.textContent = "Closed test after";

      disabledRow.before(beforeBtn, closedBeforeCe);
      disabledRow.after(closedAfterCe, closedAfterDiv, afterBtn);

      const ce = document.createElement("x-a21-closed-rogue");
      ce.id = "a21-closed-rogue";
      ce.setAttribute("tabindex", "0");
      const origSetAttr = ce.setAttribute.bind(ce);
      ce.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      disabledRow.querySelector(".j3-row-content").appendChild(ce);
      await new Promise((r) => setTimeout(r, 50));

      window.__a21ClosedProbe = () => ({
        beforeShadowRoot: closedBeforeCe.shadowRoot,
        afterCeShadowRoot: closedAfterCe.shadowRoot,
        afterDivShadowRoot: closedAfterDiv.shadowRoot,
        slottedVisible: slottedAfterCeBtn.getBoundingClientRect().width > 0 && slottedAfterDivBtn.getBoundingClientRect().width > 0,
        rogueHasInert: ce.hasAttribute("inert"),
        rogueHasStyleAttr: ce.hasAttribute("style"),
        rogueHasTabHideAttr: ce.hasAttribute("data-j3-tab-hide"),
        rogueVisibility: getComputedStyle(ce).visibility,
      });
    });

    expect(await page.evaluate(() => window.__a21ClosedProbe())).toEqual({
      beforeShadowRoot: null,
      afterCeShadowRoot: null,
      afterDivShadowRoot: null,
      slottedVisible: true,
      rogueHasInert: false,
      rogueHasStyleAttr: false,
      rogueHasTabHideAttr: false,
      rogueVisibility: "visible",
    });

    // Real Tab skips closedBeforeCe, disabledRow, closedAfterCe, and closedAfterDiv to land on afterBtn.
    await root2.locator("#a21-closed-before").focus();
    await expect(root2.locator("#a21-closed-before")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(root2.locator("#a21-closed-after")).toBeFocused();

    // Real Shift+Tab skips closedAfterDiv, closedAfterCe, disabledRow, and closedBeforeCe to land back on beforeBtn.
    await page.keyboard.press("Shift+Tab");
    await expect(root2.locator("#a21-closed-before")).toBeFocused();

    // Verify restoring host was cleanly restored with no leftover inline style, tab-hide marker, or inert attribute.
    expect(await page.evaluate(() => window.__a21ClosedProbe())).toEqual({
      beforeShadowRoot: null,
      afterCeShadowRoot: null,
      afterDivShadowRoot: null,
      slottedVisible: true,
      rogueHasInert: false,
      rogueHasStyleAttr: false,
      rogueHasTabHideAttr: false,
      rogueVisibility: "visible",
    });
  },
);

test(
  "disabled J3ListRow hides restoring controls on capture so trusted Tab with stopPropagation preserves native order across light-DOM and closed-shadow hosts (a23.1)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "stop-propagation-tab", "light-dom-custom-element", "closed-shadow-div", "unregistered-closed-shadow-ce"],
    note: "Chromium verification that real Tab and Shift+Tab stopped via stopPropagation() without preventDefault() still bypass restoring controls inside a disabled J3ListRow via capture-phase hiding, focusing an ordinary button inside a registered light-DOM-only tabindex='-1' custom element while skipping slotted buttons inside closed-shadow <div> and unregistered closed-shadow custom-element tabindex='-1' hosts.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(async () => {
      if (!customElements.get("x-a23-light-neg")) {
        class LightNegEl extends HTMLElement {}
        customElements.define("x-a23-light-neg", LightNegEl);
      }

      const section = document.getElementById("lists");
      const disabledRow = document.getElementById("row-disabled");

      const makeClosedHost = (tag, hostId, btnId, label) => {
        const host = document.createElement(tag);
        host.id = hostId;
        host.setAttribute("tabindex", "-1");
        const shadow = host.attachShadow({ mode: "closed" });
        shadow.appendChild(document.createElement("slot"));
        const btn = document.createElement("button");
        btn.id = btnId;
        btn.type = "button";
        btn.textContent = label;
        host.appendChild(btn);
        return { host, btn };
      };

      const makeLightHost = (hostId, btnId, label) => {
        const host = document.createElement("x-a23-light-neg");
        host.id = hostId;
        host.setAttribute("tabindex", "-1");
        const btn = document.createElement("button");
        btn.id = btnId;
        btn.type = "button";
        btn.textContent = label;
        host.appendChild(btn);
        return { host, btn };
      };

      const beforeBtn = document.createElement("button");
      beforeBtn.id = "a23-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Before a23.1";

      const closedDivBefore = makeClosedHost("div", "a23-closed-div-before", "a23-closed-div-before-btn", "Closed div before");
      const unregClosedBefore = makeClosedHost(
        "x-a23-unreg-closed-neg",
        "a23-unreg-closed-before",
        "a23-unreg-closed-before-btn",
        "Unregistered closed CE before",
      );
      const lightBefore = makeLightHost("a23-light-before", "a23-light-before-btn", "Light CE before");

      const closedDivAfter = makeClosedHost("div", "a23-closed-div-after", "a23-closed-div-after-btn", "Closed div after");
      const unregClosedAfter = makeClosedHost(
        "x-a23-unreg-closed-neg",
        "a23-unreg-closed-after",
        "a23-unreg-closed-after-btn",
        "Unregistered closed CE after",
      );
      const lightAfter = makeLightHost("a23-light-after", "a23-light-after-btn", "Light CE after");

      const afterBtn = document.createElement("button");
      afterBtn.id = "a23-after";
      afterBtn.type = "button";
      afterBtn.textContent = "After a23.1";

      disabledRow.before(beforeBtn, closedDivBefore.host, unregClosedBefore.host, lightBefore.host);
      disabledRow.after(closedDivAfter.host, unregClosedAfter.host, lightAfter.host, afterBtn);

      const rogue = document.createElement("x-a23-1-rogue");
      rogue.id = "a23-1-rogue";
      rogue.setAttribute("tabindex", "0");
      const origSetAttr = rogue.setAttribute.bind(rogue);
      rogue.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      disabledRow.querySelector(".j3-row-content").appendChild(rogue);
      await new Promise((r) => setTimeout(r, 50));

      let stoppedCount = 0;
      let windowBubbleCount = 0;
      const stopListener = (event) => {
        if (event.key === "Tab") {
          stoppedCount += 1;
          event.stopPropagation();
        }
      };
      const bubbleListener = (event) => {
        if (event.key === "Tab") windowBubbleCount += 1;
      };
      section.addEventListener("keydown", stopListener);
      window.addEventListener("keydown", bubbleListener);

      window.__a23StopProbe = () => ({
        lightDefined: Boolean(customElements.get("x-a23-light-neg")),
        unregDefined: Boolean(customElements.get("x-a23-unreg-closed-neg")),
        closedDivShadow: closedDivAfter.host.shadowRoot,
        unregClosedShadow: unregClosedAfter.host.shadowRoot,
        lightShadow: lightAfter.host.shadowRoot,
        stoppedCount,
        windowBubbleCount,
        rogueHasInert: rogue.hasAttribute("inert"),
        rogueHasStyleAttr: rogue.hasAttribute("style"),
        rogueHasTabHideAttr: rogue.hasAttribute("data-j3-tab-hide"),
        rogueVisibility: getComputedStyle(rogue).visibility,
      });
    });

    await root.locator("#a23-before").focus();
    await expect(root.locator("#a23-before")).toBeFocused();

    // Forward Tab skips closedDivBefore & unregClosedBefore, focuses ordinary button in registered light-DOM CE.
    await page.keyboard.press("Tab");
    await expect(root.locator("#a23-light-before-btn")).toBeFocused();

    // Forward Tab across disabledRow skips rogue, closedDivAfter & unregClosedAfter, focuses ordinary button in lightAfter.
    await page.keyboard.press("Tab");
    await expect(root.locator("#a23-light-after-btn")).toBeFocused();

    // Forward Tab lands on afterBtn.
    await page.keyboard.press("Tab");
    await expect(root.locator("#a23-after")).toBeFocused();

    // Reverse Shift+Tab lands on lightAfterBtn.
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#a23-light-after-btn")).toBeFocused();

    // Reverse Shift+Tab across unregClosedAfter, closedDivAfter, and disabledRow lands on lightBeforeBtn.
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#a23-light-before-btn")).toBeFocused();

    // Reverse Shift+Tab skips unregClosedBefore & closedDivBefore back to beforeBtn.
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#a23-before")).toBeFocused();

    expect(await page.evaluate(() => window.__a23StopProbe())).toEqual({
      lightDefined: true,
      unregDefined: false,
      closedDivShadow: null,
      unregClosedShadow: null,
      lightShadow: null,
      stoppedCount: 6,
      windowBubbleCount: 0,
      rogueHasInert: false,
      rogueHasStyleAttr: false,
      rogueHasTabHideAttr: false,
      rogueVisibility: "visible",
    });
  },
);

test(
  "disabled J3ListRow skips a preceding open non-delegating tabindex='-1' shadow host on Shift+Tab and Tab (a21.3, a23.6)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "preceding-neg-tabindex-open-shadow-host"],
    note: "Chromium verification that real Shift+Tab from a following button across a disabled J3ListRow with a restoring control skips a preceding open non-delegating tabindex='-1' shadow host and its inner button to land on the earlier light-DOM button, and forward Tab skips both to land on the following button.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(async () => {
      const disabledRow = document.getElementById("row-disabled");
      const beforeBtn = document.createElement("button");
      beforeBtn.id = "a21-3-browser-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Preceding light before";

      const negHostBefore = document.createElement("x-a21-3-browser-neg-before");
      negHostBefore.id = "a21-3-browser-neg-before";
      negHostBefore.setAttribute("tabindex", "-1");
      const negShadowBefore = negHostBefore.attachShadow({ mode: "open", delegatesFocus: false });
      const negShadowBtn = document.createElement("button");
      negShadowBtn.id = "a21-3-browser-neg-btn";
      negShadowBtn.type = "button";
      negShadowBtn.textContent = "Preceding negative shadow button";
      negShadowBefore.appendChild(negShadowBtn);

      const afterBtn = document.createElement("button");
      afterBtn.id = "a21-3-browser-after";
      afterBtn.type = "button";
      afterBtn.textContent = "Following light after";

      disabledRow.before(beforeBtn, negHostBefore);
      disabledRow.after(afterBtn);

      const rogue = document.createElement("x-a21-3-browser-rogue");
      rogue.id = "a21-3-browser-rogue";
      rogue.setAttribute("tabindex", "0");
      const origSetAttr = rogue.setAttribute.bind(rogue);
      rogue.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      disabledRow.querySelector(".j3-row-content").appendChild(rogue);
      await new Promise((r) => setTimeout(r, 50));

      window.__a213Probe = () => ({
        negShadowActive: negShadowBefore.activeElement?.id ?? null,
        rogueHasInert: rogue.hasAttribute("inert"),
        rogueHasStyleAttr: rogue.hasAttribute("style"),
        rogueHasTabHideAttr: rogue.hasAttribute("data-j3-tab-hide"),
        rogueVisibility: getComputedStyle(rogue).visibility,
      });
    });

    await root.locator("#a21-3-browser-after").focus();
    await expect(root.locator("#a21-3-browser-after")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#a21-3-browser-before")).toBeFocused();
    expect(await page.evaluate(() => window.__a213Probe())).toEqual({
      negShadowActive: null,
      rogueHasInert: false,
      rogueHasStyleAttr: false,
      rogueHasTabHideAttr: false,
      rogueVisibility: "visible",
    });

    await page.keyboard.press("Tab");
    await expect(root.locator("#a21-3-browser-after")).toBeFocused();
    expect(await page.evaluate(() => window.__a213Probe())).toEqual({
      negShadowActive: null,
      rogueHasInert: false,
      rogueHasStyleAttr: false,
      rogueHasTabHideAttr: false,
      rogueVisibility: "visible",
    });
  },
);

test(
  "disabled J3ListRow preserves Tab suppression across nested synthetic keydown and never mutates caller inline style (a25.1, a25.2)",
  verification({
    component: "j3listrow",
    category: "keyboard",
    states: ["disabled"],
    variants: ["J3ListRow", "nested-keydown", "caller-inline-style-isolation"],
    note: "Chromium verification that real Tab and Shift+Tab keep a restoring control skipped via data-j3-tab-hide when an intermediate Tab listener dispatches a synchronous nested ArrowDown keydown, and that caller-owned inline style replacement ('visibility: hidden !important; opacity: 0.5;') is preserved verbatim.",
  }),
  async ({ page }) => {
    const root = await fixture(page);
    await page.evaluate(async () => {
      const section = document.getElementById("lists");
      const disabledRow = document.getElementById("row-disabled");

      const beforeBtn = document.createElement("button");
      beforeBtn.id = "a25-before";
      beforeBtn.type = "button";
      beforeBtn.textContent = "Before a25";

      const afterBtn = document.createElement("button");
      afterBtn.id = "a25-after";
      afterBtn.type = "button";
      afterBtn.textContent = "After a25";

      disabledRow.before(beforeBtn);
      disabledRow.after(afterBtn);

      const rogue = document.createElement("x-a25-rogue");
      rogue.id = "a25-rogue";
      rogue.setAttribute("tabindex", "0");
      const origSetAttr = rogue.setAttribute.bind(rogue);
      rogue.setAttribute = (name, value) => {
        origSetAttr(name, value);
        if (name === "tabindex" && value === "-1") {
          origSetAttr("tabindex", "0");
        }
      };
      let rogueFocusCount = 0;
      rogue.addEventListener("focus", () => {
        rogueFocusCount += 1;
      });
      disabledRow.querySelector(".j3-row-content").appendChild(rogue);
      await new Promise((r) => setTimeout(r, 50));

      let nestedArrowCount = 0;
      let replaceStyleOnTab = false;
      const onSectionKeydown = (event) => {
        if (event.key !== "Tab") return;
        nestedArrowCount += 1;
        section.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
        if (replaceStyleOnTab) {
          rogue.setAttribute("style", "visibility: hidden !important; opacity: 0.5;");
        }
      };
      section.addEventListener("keydown", onSectionKeydown);

      window.__a25 = {
        setReplaceStyle: (enabled) => {
          replaceStyleOnTab = enabled;
        },
        probe: () => ({
          nestedArrowCount,
          rogueFocusCount,
          hasTabHideAttr: rogue.hasAttribute("data-j3-tab-hide"),
          styleAttr: rogue.getAttribute("style"),
          visibility: getComputedStyle(rogue).visibility,
          opacity: getComputedStyle(rogue).opacity,
        }),
      };
    });

    // 1. Nested synthetic ArrowDown during real Tab & Shift+Tab never leaks focus into the disabled row.
    await root.locator("#a25-before").focus();
    await expect(root.locator("#a25-before")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(root.locator("#a25-after")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(root.locator("#a25-before")).toBeFocused();
    expect(await page.evaluate(() => window.__a25.probe())).toEqual({
      nestedArrowCount: 2,
      rogueFocusCount: 0,
      hasTabHideAttr: false,
      styleAttr: null,
      visibility: "visible",
      opacity: "1",
    });

    // 2. Caller inline style replacement during Tab is 100% preserved while data-j3-tab-hide cleans up.
    await page.evaluate(() => window.__a25.setReplaceStyle(true));
    await page.keyboard.press("Tab");
    await expect(root.locator("#a25-after")).toBeFocused();
    expect(await page.evaluate(() => window.__a25.probe())).toEqual({
      nestedArrowCount: 3,
      rogueFocusCount: 0,
      hasTabHideAttr: false,
      styleAttr: "visibility: hidden !important; opacity: 0.5;",
      visibility: "hidden",
      opacity: "0.5",
    });
  },
);

for (const [component, rowId] of [
  ["J3ListRow", "row-disabled"],
  ["J3ActivityRow", "activity-disabled"],
]) {
  test(
    `disabled ${component} keeps restoring controls with inline visibility: visible !important out of Tab and Shift+Tab (a27.1)`,
    verification({
      component: component.toLowerCase(),
      category: "keyboard",
      states: ["disabled"],
      variants: [component, "inline-visible-important", "custom-element", "svg", "focusable-row-root"],
      note: `Chromium verification that real Tab and Shift+Tab never focus a custom element or SVG inside a disabled ${component} that restores tabindex='0' and carries inline 'visibility: visible !important', also when the row root itself is focusable, that the caller's style attribute is never written and no inert attribute reaches the control, and that the row looks identical at rest before and after.`,
    }),
    async ({ page }) => {
      const root = await fixture(page);
      await page.evaluate(async (rowId) => {
        const row = document.getElementById(rowId);
        const button = (id) => {
          const el = document.createElement("button");
          el.id = id;
          el.type = "button";
          el.textContent = id;
          // Clear of the row, so the exact row screenshots below hold no pixel of a neighbour's edge or focus ring.
          el.style.margin = "12px";
          return el;
        };
        row.before(button("a27-before"));
        row.after(button("a27-after"));

        // Deliberately unnormalised, so any CSSOM round trip would change the bytes.
        const style = "visibility:visible!important;;  opacity : 1.0";
        const makeRogue = (el, id) => {
          el.id = id;
          el.setAttribute("tabindex", "0");
          el.setAttribute("style", style);
          const origSetAttr = el.setAttribute.bind(el);
          el.setAttribute = (name, value) => {
            origSetAttr(name, value);
            if (name === "tabindex" && value === "-1") origSetAttr("tabindex", "0");
          };
          return el;
        };
        const direct = makeRogue(document.createElement("x-a27-direct"), "a27-direct");
        const nested = makeRogue(document.createElement("x-a27-nested"), "a27-nested");
        nested.textContent = "Rogue";
        const svg = makeRogue(document.createElementNS("http://www.w3.org/2000/svg", "svg"), "a27-svg");
        svg.setAttribute("width", "8");
        svg.setAttribute("height", "8");
        // `direct` sits where a leading slot renders: an immediate child of the row root.
        row.prepend(direct);
        row.querySelector(".j3-row-content").append(nested, svg);
        await new Promise((r) => setTimeout(r, 50));

        const rogues = [direct, nested, svg];
        const focused = [];
        const callerWrites = [];
        const stylesDuringTab = [];
        window.addEventListener("focusin", (event) => focused.push(event.target.id), true);
        const observer = new MutationObserver((records) => {
          for (const rec of records) callerWrites.push(`${rec.target.id}:${rec.attributeName}`);
        });
        for (const el of rogues) observer.observe(el, { attributes: true, attributeFilter: ["style", "inert"] });
        window.addEventListener("keydown", (event) => {
          if (event.key === "Tab") stylesDuringTab.push(...rogues.map((el) => el.getAttribute("style")));
        });
        window.__a27 = {
          takeFocused: () => focused.splice(0),
          state: () => ({
            tabindexes: rogues.map((el) => el.getAttribute("tabindex")),
            callerWrites,
            styles: [...new Set([...stylesDuringTab, ...rogues.map((el) => el.getAttribute("style"))])],
            stylesRead: stylesDuringTab.length,
            visibility: rogues.map((el) => getComputedStyle(el).visibility),
            leftovers: [row, ...row.querySelectorAll("*")].filter(
              (el) => el.hasAttribute("data-j3-tab-hide") || el.hasAttribute("inert"),
            ).length,
          }),
          setRowTabindex: (value) => row.setAttribute("tabindex", value),
          removeDirect: () => direct.remove(),
        };
      }, rowId);
      const settled = (stylesRead) => ({
        tabindexes: ["0", "0", "0"],
        callerWrites: [],
        styles: ["visibility:visible!important;;  opacity : 1.0"],
        stylesRead,
        visibility: ["visible", "visible", "visible"],
        leftovers: 0,
      });
      const row = root.locator(`#${rowId}`);
      const press = async (key) => {
        await page.keyboard.press(key);
        return page.evaluate(() => window.__a27.takeFocused());
      };

      expect(await page.evaluate(() => window.__a27.state())).toEqual(settled(0));
      await root.locator("#a27-before").focus();
      const atRest = await row.screenshot();
      await page.evaluate(() => window.__a27.takeFocused());

      expect(await press("Tab")).toEqual(["a27-after"]);
      expect(await press("Shift+Tab")).toEqual(["a27-before"]);
      expect(await page.evaluate(() => window.__a27.state())).toEqual(settled(6));
      expect((await row.screenshot()).equals(atRest)).toBe(true);

      // A consumer may keep the disabled row itself focusable: Tab still reaches the row, never the controls in it.
      await page.evaluate(() => {
        window.__a27.removeDirect();
        window.__a27.setRowTabindex("0");
      });
      expect(await press("Tab")).toEqual([rowId]);
      expect(await press("Tab")).toEqual(["a27-after"]);
      expect(await press("Shift+Tab")).toEqual([rowId]);
      expect(await press("Shift+Tab")).toEqual(["a27-before"]);
      expect((await page.evaluate(() => window.__a27.state())).leftovers).toBe(0);
    },
  );
}

for (const origin of ["iframe", "parent"]) {
  test(
    `disabled J3ListRow keeps its Tab hide working in an iframe shadow root created by the ${origin} document (a27.4)`,
    verification({
      component: "j3listrow",
      category: "keyboard",
      states: ["disabled"],
      variants: ["J3ListRow", `${origin}-shadow-root`],
      note: `Chromium verification that a disabled J3ListRow mounted into a shadow root inside an iframe, created by the ${origin} document, applies its Tab hide to a restoring control, skips it on real Tab, raises no page error and cleans up.`,
    }),
    async ({ page }) => {
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(String(error)));
      const root = await fixture(page);
      await page.evaluate(async (origin) => {
        const { mountShadowDisabledRow } = await import("/tests/browser/lists.ts");
        const frame = document.createElement("iframe");
        frame.id = "a27-frame";
        document.getElementById("lists").prepend(frame);
        const doc = frame.contentDocument;
        const button = (id) => {
          const el = doc.createElement("button");
          el.id = id;
          el.textContent = id;
          return el;
        };
        const host = (origin === "iframe" ? doc : document).createElement("div");
        const shadow = host.attachShadow({ mode: "open" });
        const mountTarget = document.createElement("div");
        shadow.append(mountTarget);
        doc.body.append(button("a27-frame-before"), host, button("a27-frame-after"));
        mountShadowDisabledRow(mountTarget, "a27-frame-row");
        const rogue = document.createElement("x-a27-frame-rogue");
        rogue.id = "a27-frame-rogue";
        rogue.setAttribute("tabindex", "0");
        const origSetAttr = rogue.setAttribute.bind(rogue);
        rogue.setAttribute = (name, value) => {
          origSetAttr(name, value);
          if (name === "tabindex" && value === "-1") origSetAttr("tabindex", "0");
        };
        shadow.querySelector(".j3-row-content").append(rogue);
        await new Promise((r) => setTimeout(r, 50));

        const view = frame.contentWindow;
        const seen = [];
        rogue.addEventListener("focus", () => seen.push("rogue focused"));
        view.addEventListener("keydown", (event) => {
          if (event.key === "Tab") seen.push(view.getComputedStyle(rogue).visibility);
        });
        window.__a27Frame = () => ({
          seen,
          activeId: doc.activeElement?.id ?? null,
          sheets: shadow.adoptedStyleSheets.length,
          hideAttr: rogue.hasAttribute("data-j3-tab-hide"),
        });
      }, origin);
      const frame = root.locator("#a27-frame").contentFrame();
      await frame.locator("#a27-frame-before").focus();
      await page.keyboard.press("Tab");
      expect({ pageErrors, ...(await page.evaluate(() => window.__a27Frame())) }).toEqual({
        pageErrors: [],
        seen: ["hidden"],
        activeId: "a27-frame-after",
        sheets: 0,
        hideAttr: false,
      });
    },
  );
}
