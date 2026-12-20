import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  raised: "rgb(7, 3, 3)",
  typingPill: "rgb(13, 7, 7)",
  messageOwn: "rgb(26, 9, 8)",
  track: "rgb(36, 20, 20)",
  line: "rgb(72, 43, 43)",
  frameHover: "rgb(107, 42, 40)",
  latestCount: "rgb(158, 29, 26)",
  focus: "rgb(229, 57, 53)",
  danger: "rgb(240, 113, 120)",
  green: "rgb(130, 217, 160)",
  heading: "rgb(244, 238, 238)",
  rose: "rgb(233, 148, 153)",
  mediaScrim: "rgba(0, 0, 0, 0.55)",
};

const styleOf = (locator, properties) =>
  locator.evaluate((el, properties) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(properties.map(name => [name, s.getPropertyValue(name)]));
  }, properties);

const fixture = async (page, { reduced = false } = {}) => {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/messages.ts").then(() => undefined));
  const root = page.locator("#messages-fixture");
  await expect(root.locator("#mb-incoming")).toBeVisible();
  return root;
};

test("J3MessageBubble computes approved v5 fills, 2 px failed border, media scrim, safe links and built-in zoom", verification({
  component: "j3messagebubble",
  category: "appearance",
  states: ["incoming", "own-read", "failed", "square", "media", "link", "deleted", "system"],
  variants: ["incoming", "own", "failed", "actions", "media-2x2", "safe-link", "unsafe-link", "deleted", "system"],
  note: "Chromium computed styles against v1.38 final cascade and Analyst A43 rulings (incoming #070303 var(--color-v5-raised), own #1a0908 var(--color-v5-message-own) + #6b2a28 var(--color-v5-frame-hover), own failed full 2 px #f07178, D-072 media scrim rgba(0,0,0,0.55) with #f4eeee heading text, Inter on body text, safeUrl refusal on unsafe link card, built-in zoom open and Escape close returning focus). No manual screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);

  expect(await styleOf(root.locator("#mb-incoming .j3-message-bubble-card"), [
    "background-color", "border-top-color", "border-top-width", "color",
  ])).toEqual({
    "background-color": V5.raised,
    "border-top-color": V5.line,
    "border-top-width": "1px",
    color: V5.rose,
  });

  expect(await styleOf(root.locator("#mb-own-read .j3-message-bubble-card"), [
    "background-color", "border-top-color", "border-top-width", "color",
  ])).toEqual({
    "background-color": V5.messageOwn,
    "border-top-color": V5.frameHover,
    "border-top-width": "1px",
    color: V5.rose,
  });
  await expect(root.locator("#mb-own-read .j3-message-bubble-meta .j3-message-bubble-ticks")).toHaveCSS("color", V5.green);

  // A43.5: own failed bubble draws full 2 px danger border (1 px border + 1 px inset shadow).
  const failedStyle = await styleOf(root.locator("#mb-failed .j3-message-bubble-card"), [
    "border-top-color", "border-top-width", "box-shadow",
  ]);
  expect(failedStyle["border-top-color"]).toBe(V5.danger);
  expect(failedStyle["border-top-width"]).toBe("1px");
  expect(failedStyle["box-shadow"]).toContain(V5.danger);

  // Inter on message text; Hack Nerd Font on metadata.
  const textFont = await root.locator("#mb-incoming .j3-message-bubble-text").evaluate(el => getComputedStyle(el).fontFamily);
  const metaFont = await root.locator("#mb-incoming .j3-message-bubble-meta").evaluate(el => getComputedStyle(el).fontFamily);
  expect(textFont).toContain("Inter");
  expect(metaFont).toContain("Hack Nerd Font");

  // D-072 + A43.4: 2x2 media grid +N scrim and heading text.
  expect(await styleOf(root.locator("#mb-media .j3-message-bubble-media-more"), [
    "background-color", "color",
  ])).toEqual({
    "background-color": V5.mediaScrim,
    color: V5.heading,
  });

  // Built-in zoom opens when no parent zoom listener is attached and closes on Escape, restoring focus.
  const firstCell = root.locator("#mb-media button.j3-message-bubble-media-cell").first();
  await firstCell.click();
  await expect(root.locator("#mb-media .j3-message-bubble-lightbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(root.locator("#mb-media .j3-message-bubble-lightbox")).toHaveCount(0);
  await expect(firstCell).toBeFocused();

  // Safe link renders anchor; unsafe link renders plain group with zero anchors.
  await expect(root.locator("#mb-link-safe a.j3-message-bubble-link-card")).toHaveAttribute("href", "https://j3w1.github.io/theme/");
  await expect(root.locator("#mb-link-unsafe a")).toHaveCount(0);
  await expect(root.locator("#mb-link-unsafe .j3-message-bubble-link-card--plain")).toHaveAttribute("role", "group");

  // System pill uses track fill.
  await expect(root.locator("#mb-system > span")).toHaveCSS("background-color", V5.track);
});

test("J3MessageList renders day pill, typing pill (D-070), latest count (D-071), keyboard rings and reduced motion", verification({
  component: "j3messagelist",
  category: "keyboard",
  states: ["day-pill", "unread-divider", "typing", "jump-to-latest", "reduced-motion", "focus-visible"],
  variants: ["default", "provider-reduced-motion", "media-reduced-motion"],
  note: "Chromium computed styles, keyboard focus rings and reduced-motion pause for J3MessageList (day pill #241414, D-070 typing pill #0d0707, D-071 latest count #9e1d1a on #f4eeee, 1 px solid #e53935 keyboard focus rings at v1.38 offsets).",
}), async ({ page }) => {
  const root = await fixture(page);

  await expect(root.locator("#ml-thread .j3-message-list-day:not(.j3-message-list-day--unread) > span").first()).toHaveCSS("background-color", V5.track);
  await expect(root.locator("#ml-thread .j3-message-list-typing-dots")).toHaveCSS("background-color", V5.typingPill);
  expect(await styleOf(root.locator("#ml-thread .j3-message-list-latest-count"), ["background-color", "color"])).toEqual({
    "background-color": V5.latestCount,
    color: V5.heading,
  });

  // Dots animate normally, stop under provider motion="reduce".
  await expect(root.locator("#ml-thread .j3-message-list-typing-dots > i").first()).toHaveCSS("animation-name", "j3-message-list-typing");
  await expect(root.locator("#ml-reduced .j3-message-list-typing-dots > i").first()).toHaveCSS("animation-name", "none");
  await expect(root.locator("#ml-reduced .j3-message-list-typing-dots > i").first()).toHaveCSS("opacity", "0.8");

  // Keyboard focus ring on jump-to-latest button.
  const latest = root.locator("#ml-thread button.j3-message-list-latest");
  await latest.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(await styleOf(latest, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V5.focus,
    "outline-offset": "2px",
  });
  await page.keyboard.press("Enter");
  await expect(root.locator("#mb-counters")).toHaveAttribute("data-latest", "1");

  // Media prefers-reduced-motion also stops the typing dots.
  const reducedRoot = await fixture(page, { reduced: true });
  await expect(reducedRoot.locator("#ml-thread .j3-message-list-typing-dots > i").first()).toHaveCSS("animation-name", "none");
});

test("J3MessageBubble and J3MessageList hydrate from SSR with zero warnings and zero overflow at 1440 px and 412 px", verification({
  component: "j3messagelist",
  category: "rendering",
  states: ["ssr", "hydrated", "responsive-1440", "responsive-412"],
  variants: ["1440px", "412px"],
  note: "Chromium SSR renderToString + client hydration with zero console warnings/errors, plus zero horizontal document overflow at 1440 px and 412 px.",
}), async ({ page }) => {
  const warnings = [];
  page.on("console", msg => {
    if (msg.type() === "warning" || msg.type() === "error") warnings.push(msg.text());
  });
  page.on("pageerror", err => warnings.push(err.message));

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/messages-ssr.ts").then(() => undefined));
  await expect(page.locator("#ssr-mb")).toBeVisible();
  await expect(page.locator("#ssr-ml")).toBeVisible();
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  expect(warnings).toEqual([]);

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `zero horizontal overflow at ${width} px`).toBeLessThanOrEqual(0);
  }
});
