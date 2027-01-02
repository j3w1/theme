import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/messages.ts").then(() => undefined));
  const root = page.locator("#messages");
  await expect(root.locator("#alert-info")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
}, properties);

const resolvedColor = (page, expr) => page.evaluate((value) => {
  const host = document.querySelector(".j3-provider") ?? document.body;
  const probe = document.createElement("span");
  probe.style.backgroundColor = value;
  host.appendChild(probe);
  const out = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return out;
}, expr);

test("J3Alert, J3Banner and J3Toast match v1.38 final cascade tokens, typography and busy progress layout", verification({
  component: "j3alert", category: "appearance",
  states: ["info", "ok", "warning", "danger", "busy"], variants: ["alert", "banner", "toast"],
  note: "Chromium computed tokens for J3Alert (12/18 px, bold title, 8%/30% tone tint), J3Banner (11.5/17.25 px, bold title, grid copy), and J3Toast (330 px max width, 12/18 px, 400 title, busy 12 px indicator + 2 px edge progress bar); inventory C3 rows 27-29.",
}), async ({ page }) => {
  const root = await fixture(page);
  const rose = await resolvedColor(page, "var(--color-v5-text)");

  for (const [id, inkToken] of [
    ["#alert-info", "--color-v5-sky"],
    ["#alert-ok", "--color-v5-green"],
    ["#alert-warn", "--color-v5-gold"],
    ["#alert-danger", "--color-v5-danger"],
  ]) {
    const el = root.locator(id);
    const ink = await resolvedColor(page, `var(${inkToken})`);
    const fill = await resolvedColor(page, `color-mix(in srgb, var(${inkToken}) 8%, var(--color-v5-canvas))`);
    const border = await resolvedColor(page, `color-mix(in srgb, var(${inkToken}) 30%, var(--color-v5-canvas))`);
    expect(await styleOf(el, [
      "background-color", "border-top-width", "border-top-style", "border-top-color",
      "border-top-left-radius", "padding-top", "padding-left", "font-size", "line-height", "color",
    ])).toEqual({
      "background-color": fill,
      "border-top-width": "1px",
      "border-top-style": "solid",
      "border-top-color": border,
      "border-top-left-radius": "0px",
      "padding-top": "6px",
      "padding-left": "9px",
      "font-size": "12px",
      "line-height": "18px",
      color: rose,
    });
    await expect(el.locator(".j3-alert-title")).toHaveCSS("color", ink);
    await expect(el.locator(".j3-alert-title")).toHaveCSS("font-weight", "700");
    await expect(el.locator(".j3-alert-glyph")).toHaveCSS("color", ink);
  }

  // J3Banner uses 11.5 px / 1.5 (17.25 px) UI font and bold title.
  const banner = root.locator("#banner-info");
  const sky = await resolvedColor(page, "var(--color-v5-sky)");
  expect(await styleOf(banner, ["font-size", "line-height", "padding-top", "padding-left"])).toEqual({
    "font-size": "11.5px",
    "line-height": "17.25px",
    "padding-top": "6px",
    "padding-left": "9px",
  });
  await expect(banner.locator(".j3-banner-title")).toHaveCSS("color", sky);
  await expect(banner.locator(".j3-banner-title")).toHaveCSS("font-weight", "700");
  await expect(banner.locator(".j3-banner-message")).toHaveCSS("color", rose);

  // J3Toast uses 330 px max width, 12/18 px, regular-weight title.
  const toastOk = root.locator("#toast-ok");
  const green = await resolvedColor(page, "var(--color-v5-green)");
  expect(await styleOf(toastOk, ["font-size", "line-height", "padding-top", "padding-left"])).toEqual({
    "font-size": "12px",
    "line-height": "18px",
    "padding-top": "6px",
    "padding-left": "9px",
  });
  const toastWidth = await toastOk.evaluate((el) => el.getBoundingClientRect().width);
  expect(toastWidth).toBeLessThanOrEqual(330.5);
  await expect(toastOk.locator(".j3-toast-title")).toHaveCSS("color", green);
  await expect(toastOk.locator(".j3-toast-title")).toHaveCSS("font-weight", "400");

  // J3Toast busy layout: 12 px indicator ring and bottom-pinned 2 px progress track with hidden readout.
  const toastBusy = root.locator("#toast-busy");
  expect(await styleOf(toastBusy.locator(".j3-loading-indicator-ring"), ["width", "height"])).toEqual({
    width: "12px",
    height: "12px",
  });
  expect(await styleOf(toastBusy.locator(".j3-progress-track"), ["height"])).toEqual({ height: "2px" });
  await expect(toastBusy.locator(".j3-progress-readout")).toBeHidden();
});

test("J3Alert, J3Banner and J3Toast keyboard disclosure, focus rings (A14), forced-colors and banner dismissal", verification({
  component: "j3banner", category: "keyboard",
  states: ["details-open", "focus-visible", "dismissed", "forced-colors"], variants: ["alert", "banner", "toast"],
  note: "Chromium keyboard Tab/Enter/Space on private details toggles (-1 px focus-visible ring and Highlight under forced-colors), J3Banner dismissal via closable + close event, and J3Toast reduced motion; inventory C3 rows 27-29. No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  const focusColor = await resolvedColor(page, "var(--color-v5-focus)");

  for (const [hostId, toggleSel, bodySel] of [
    ["#alert-danger", "button.j3-alert-details-toggle", ".j3-alert-details-body"],
    ["#banner-danger", "button.j3-banner-details-toggle", ".j3-banner-details-body"],
    ["#toast-danger", "button.j3-toast-details-toggle", ".j3-toast-details-body"],
  ]) {
    const toggle = root.locator(`${hostId} ${toggleSel}`);
    const body = root.locator(`${hostId} ${bodySel}`);
    await expect(body).toBeHidden();
    await toggle.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    expect(await toggle.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
    expect(await styleOf(toggle, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
      "outline-style": "solid",
      "outline-width": "1px",
      "outline-color": focusColor,
      "outline-offset": "-1px",
    });
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(body).toBeVisible();
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(body).toBeHidden();
  }

  // Banner dismissed flow via closable Dismiss button.
  await expect(root.locator("#banner-dismissible")).toBeVisible();
  await root.locator("#banner-dismissible button.j3-banner-close").click();
  await expect(root.locator("#banner-dismissible")).toHaveCount(0);
  await expect(root.locator("#banner-dismissed-marker")).toBeVisible();

  // Reduced motion cancels J3Toast entrance animation under both OS preference and J3Provider motion="reduce".
  await expect(root.locator("#toast-reduced-motion")).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(root.locator("#toast-ok")).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // Forced-colors Highlight check on details toggle.
  await page.emulateMedia({ forcedColors: "active" });
  const toggle = root.locator("#alert-danger button.j3-alert-details-toggle");
  await toggle.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const { actual, expected } = await toggle.evaluate((el) => {
    const probe = document.createElement("span");
    probe.style.outline = "1px solid Highlight";
    document.body.appendChild(probe);
    const out = { actual: getComputedStyle(el).outlineColor, expected: getComputedStyle(probe).outlineColor };
    probe.remove();
    return out;
  });
  expect(actual).toBe(expected);
});

test("J3Alert, J3Banner and J3Toast hydrate from SSR HTML without mismatch warnings", verification({
  component: "j3toast", category: "rendering",
  states: ["warning", "danger", "busy"], variants: ["ssr", "hydration"],
  note: "Chromium SSR renderToString + createSSRApp hydration for J3Alert, J3Banner and J3Toast, asserting zero hydration/mismatch warnings and interactive post-hydration disclosures.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", (msg) => {
    if (["warning", "error"].includes(msg.type())) warnings.push(msg.text());
  });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/messages-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-alert")).toBeVisible();
  await expect(page.locator("#ssr-banner")).toBeVisible();
  await expect(page.locator("#ssr-toast-busy")).toBeVisible();
  await page.evaluate(() => window.hydrate());
  await page.waitForFunction(() => window.ssrHydrated === true);
  expect(warnings.filter((text) => /hydrat|mismatch/i.test(text))).toEqual([]);
  await page.locator("#ssr-alert button.j3-alert-details-toggle").click();
  await expect(page.locator("#ssr-alert .j3-alert-details-body")).toBeVisible();
  await page.locator("#ssr-banner button.j3-banner-details-toggle").click();
  await expect(page.locator("#ssr-banner .j3-banner-details-body")).toBeVisible();
  await page.locator("#ssr-toast-error button.j3-toast-details-toggle").click();
  await expect(page.locator("#ssr-toast-error .j3-toast-details-body")).toBeVisible();
});

test("J3Alert, J3Banner and J3Toast have zero horizontal overflow at 1440 px, 412 px and 320 px/200% with long unbroken text", verification({
  component: "j3alert", category: "reflow",
  states: ["warning", "danger", "busy"], variants: ["1440px", "412px", "320px-200%-text"],
  note: "Chromium viewport reflow at 1440 px, 412 px, and 320 px at 200% text scale (fine and coarse pointers) with long unbroken titles, messages and details; asserts zero document and component horizontal overflow.",
}), async ({ browser }) => {
  for (const hasTouch of [false, true]) {
    const context = await browser.newContext({ hasTouch, isMobile: hasTouch });
    const page = await context.newPage();
    try {
      for (const [width, fontSize] of [[1440, "16px"], [412, "16px"], [320, "32px"]]) {
        await page.setViewportSize({ width, height: 900 });
        const root = await fixture(page);
        await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, fontSize);
        // Open long details blocks to verify code wrapping under narrow/200% reflow.
        await root.locator("#alert-long button.j3-alert-details-toggle").click();
        await root.locator("#banner-long button.j3-banner-details-toggle").click();
        await root.locator("#toast-long-copy button.j3-toast-details-toggle").click();
        const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(docOverflow, `doc overflow at ${width}px fontSize=${fontSize} touch=${hasTouch}`).toBeLessThanOrEqual(0);
        for (const id of ["#alert-long", "#banner-long", "#toast-long", "#toast-long-copy"]) {
          const itemOverflow = await root.locator(id).evaluate((el) => el.scrollWidth - el.clientWidth);
          expect(itemOverflow, `${id} overflow at ${width}px fontSize=${fontSize} touch=${hasTouch}`).toBeLessThanOrEqual(0);
        }
      }
    } finally {
      await context.close();
    }
  }
});

test("0px movement: floating J3Toast, overlay J3Banner, and J3RemoteFrame #notice move no content before, during, or after dismissal at 1440px and 412px", verification({
  component: "j3toast",
  category: "rendering",
  states: ["hidden", "shown", "dismissed"],
  variants: ["1440px", "412px", "floating-toast", "overlay-banner", "remote-frame-notice"],
  note: "Chromium 1440x900 and 412x915: exact getBoundingClientRect() x and y equality of picture/frame content before, while showing, and after dismissing J3Toast(floating), J3Banner(overlay), and J3RemoteFrame #notice.",
}), async ({ browser }) => {
  const measurePos = (loc) => loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x + window.scrollX, y: r.y + window.scrollY };
  });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 412, height: 915 }]) {
    const context = await browser.newContext({ viewport });
    try {
      const page = await context.newPage();
      const root = await fixture(page);
      const picture = root.locator("#overlay-banner-content");
      const screen = root.locator("#remote-frame-screen-content");
      await screen.scrollIntoViewIfNeeded();

      const beforePicture = await measurePos(picture);
      const beforeScreen = await measurePos(screen);

      // 1. Floating J3Toast: moves neither picture nor remote screen.
      await root.locator("#toggle-floating-toast").click();
      await expect(root.locator("#toast-floating")).toBeVisible();
      expect(await measurePos(picture), `floating toast @ ${viewport.width}px picture`).toEqual(beforePicture);
      expect(await measurePos(screen), `floating toast @ ${viewport.width}px screen`).toEqual(beforeScreen);
      await root.locator("#toast-floating button.j3-toast-close").click();
      await expect(root.locator("#toast-floating")).toHaveCount(0);
      expect(await measurePos(picture), `floating toast dismissed @ ${viewport.width}px picture`).toEqual(beforePicture);
      expect(await measurePos(screen), `floating toast dismissed @ ${viewport.width}px screen`).toEqual(beforeScreen);

      // 2. Overlay J3Banner over a picture/frame: moves neither picture nor remote screen.
      await root.locator("#toggle-overlay-banner").click();
      await expect(root.locator("#banner-overlay")).toBeVisible();
      expect(await measurePos(picture), `overlay banner @ ${viewport.width}px picture`).toEqual(beforePicture);
      expect(await measurePos(screen), `overlay banner @ ${viewport.width}px screen`).toEqual(beforeScreen);
      await root.locator("#banner-overlay button.j3-banner-close").click();
      await expect(root.locator("#banner-overlay")).toHaveCount(0);
      expect(await measurePos(picture), `overlay banner dismissed @ ${viewport.width}px picture`).toEqual(beforePicture);
      expect(await measurePos(screen), `overlay banner dismissed @ ${viewport.width}px screen`).toEqual(beforeScreen);

      // 3. J3RemoteFrame #notice: moves neither picture nor remote screen.
      await root.locator("#toggle-frame-notice").click();
      await expect(root.locator("#remote-frame-notice-banner")).toBeVisible();
      expect(await measurePos(picture), `frame notice @ ${viewport.width}px picture`).toEqual(beforePicture);
      expect(await measurePos(screen), `frame notice @ ${viewport.width}px screen`).toEqual(beforeScreen);
      await root.locator("#remote-frame-notice-banner button.j3-banner-close").click();
      await expect(root.locator("#remote-frame-notice-banner")).toHaveCount(0);
      expect(await measurePos(picture), `frame notice dismissed @ ${viewport.width}px picture`).toEqual(beforePicture);
      expect(await measurePos(screen), `frame notice dismissed @ ${viewport.width}px screen`).toEqual(beforeScreen);
    } finally {
      await context.close();
    }
  }
});
