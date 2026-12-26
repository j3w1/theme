import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// v1.38's final cascade (A15), measured in Chromium on the pinned docs-site-v1.38.html (sha256 84219155…) at 1440 px.
const V138 = {
  canvas: "rgb(0, 0, 0)",
  raised: "rgb(7, 3, 3)",
  hover: "rgb(13, 7, 7)",
  selected: "rgb(20, 8, 8)",
  track: "rgb(36, 20, 20)",
  disabledBorder: "rgb(42, 26, 26)",
  onPress: "rgb(58, 17, 16)",
  select: "rgb(66, 15, 12)",
  onHover: "rgb(74, 22, 20)",
  line: "rgb(72, 43, 43)",
  edge: "rgb(152, 111, 114)",
  muted: "rgb(212, 134, 139)",
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  bright: "rgb(255, 162, 167)",
  green: "rgb(130, 217, 160)",
  gold: "rgb(242, 198, 114)",
  danger: "rgb(240, 113, 120)",
  sky: "rgb(130, 180, 255)",
  violet: "rgb(217, 166, 255)",
  chipRemove: "rgb(200, 50, 43)",
  accent: "rgb(247, 63, 53)",
  focus: "rgb(229, 57, 53)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/labels.ts").then(() => undefined));
  const root = page.locator("#labels");
  await expect(root.locator("#badge-default")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
}, properties);

test("J3Badge matches v1.38 computed styles for default, count, semantic tones, action tone, popover count and nested chip count pill", verification({
  component: "j3badge", category: "appearance",
  states: ["default", "count"], variants: ["quiet", "ok", "warn", "danger", "info", "action", "chip-count", "popover-count"],
  note: "Chromium computed style for every J3Badge tone and context against v1.38 final cascade (A15) and D-061 text sizes; inventory C3 row 1 plus J3Popover count prop.",
}), async ({ page }) => {
  const root = await fixture(page);
  const props = ["background-color", "border-top-width", "border-top-color", "border-radius", "font-size", "line-height", "font-weight", "padding-left", "padding-right", "min-height", "color"];

  expect(await styleOf(root.locator("#badge-default"), props)).toEqual({
    "background-color": V138.canvas,
    "border-top-width": "1px",
    "border-top-color": V138.line,
    "border-radius": "0px",
    "font-size": "11px",
    "line-height": "14px",
    "font-weight": "400",
    "padding-left": "4px",
    "padding-right": "4px",
    "min-height": "16px",
    color: V138.muted,
  });

  await expect(root.locator("#badge-count")).toHaveText("24");
  await expect(root.locator("#badge-ok")).toHaveCSS("color", V138.green);
  await expect(root.locator("#badge-warn")).toHaveCSS("color", V138.gold);
  await expect(root.locator("#badge-danger")).toHaveCSS("color", V138.danger);
  await expect(root.locator("#badge-info")).toHaveCSS("color", V138.sky);
  await expect(root.locator("#badge-action")).toHaveCSS("color", V138.accent);
  await expect(root.locator("#badge-action")).toHaveCSS("border-top-color", V138.accent);

  // J3Popover count renders J3Badge inside default trigger.
  const popBadge = root.locator("#pop-counted .j3-popover-trigger > button > .j3-button-label > .j3-badge");
  await expect(popBadge).toHaveText("3");
  await expect(popBadge).toHaveCSS("min-height", "16px");
  await expect(popBadge).toHaveCSS("color", V138.muted);

  // Nested J3Badge inside J3Chip renders as rounded 16px count pill: track on unpressed, canvas on pressed.
  const pressedPill = root.locator("#chip-all-badge");
  const unpressedPill = root.locator("#chip-new-badge");
  expect(await styleOf(pressedPill, ["height", "border-top-width", "border-radius", "background-color", "color", "font-size", "line-height", "font-weight", "padding-left", "padding-right"])).toEqual({
    height: "16px",
    "border-top-width": "0px",
    "border-radius": "999px",
    "background-color": V138.canvas,
    color: V138.heading,
    "font-size": "10px",
    "line-height": "16px",
    "font-weight": "700",
    "padding-left": "5px",
    "padding-right": "5px",
  });
  await expect(unpressedPill).toHaveCSS("background-color", V138.track);
});

test("a2.8: nested tone=action J3Badge inside J3Chip preserves accent ink with rounded count pill geometry", verification({
  component: "j3badge", category: "appearance",
  states: ["selected"], variants: ["action", "chip-count"],
  note: "Regression for a2.8: v1.38 final cascade .j3-badge.action ink wins over .j3-chip > .j3-badge heading color while preserving 16 px rounded count pill geometry.",
}), async ({ page }) => {
  const root = await fixture(page);
  const actionPill = root.locator("#chip-action-count-badge");
  expect(await styleOf(actionPill, ["height", "border-top-width", "border-radius", "background-color", "color"])).toEqual({
    height: "16px",
    "border-top-width": "0px",
    "border-radius": "999px",
    "background-color": V138.canvas,
    color: V138.accent,
  });
});

test("a2.3: removable J3Badge renders a 32 px tertiary icon-only J3Button with 18 px close icon and 2 px focus ring", verification({
  component: "j3badge", category: "keyboard",
  states: ["default", "focus-visible"], variants: ["removable"],
  note: "Regression for a2.3: v1.38 removable J3Badge uses tertiary icon-only J3Button (32 px box, 18 px close icon, 2 px focus ring offset), not J3Chip's 14 px / 7 px / 0 px cross.",
}), async ({ page }) => {
  const root = await fixture(page);
  const badgeRemBtn = root.locator("#badge-rem .j3-badge-remove");
  expect(await styleOf(badgeRemBtn, ["width", "height"])).toEqual({ width: "32px", height: "32px" });
  expect(await styleOf(badgeRemBtn.locator("svg"), ["width", "height"])).toEqual({ width: "18px", height: "18px" });
  await badgeRemBtn.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(await styleOf(badgeRemBtn, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V138.focus,
    "outline-offset": "2px",
  });
});

test("J3Chip matches v1.38 computed styles for default, selected (D-062 hover/press), focus, disabled, tones, variants and unit scaling", verification({
  component: "j3chip", category: "appearance",
  states: ["default", "hover", "pressed", "selected", "focus-visible", "disabled"],
  variants: ["toggle", "static", "ok", "warn", "danger", "info", "violet", "bright", "code", "version", "unit"],
  note: "Chromium computed style and real pointer/keyboard states on J3Chip against v1.38 final cascade (A15), D-061 text sizes, D-062 on-hover/on-press roles, and A18 B2 disabled no-hover; inventory C3 row 2.",
}), async ({ page }) => {
  const root = await fixture(page);
  const forms = root.locator("#chip-forms");
  const selected = root.locator("#chip-selected");
  const disabled = root.locator("#chip-disabled");

  // Default interactive chip at rest, hover, focus-visible
  expect(await styleOf(forms, ["color", "background-color", "border-top-color", "height", "font-size", "line-height", "font-weight", "padding-left", "padding-right", "column-gap"])).toEqual({
    color: V138.text,
    "background-color": V138.canvas,
    "border-top-color": V138.edge,
    height: "22px",
    "font-size": "11px",
    "line-height": "20px",
    "font-weight": "400",
    "padding-left": "7px",
    "padding-right": "7px",
    "column-gap": "8px",
  });
  await forms.hover();
  await expect(forms).toHaveCSS("background-color", V138.hover);
  await page.mouse.move(1, 1);

  await forms.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(await styleOf(forms, ["outline-style", "outline-width", "outline-color", "outline-offset"])).toEqual({
    "outline-style": "solid",
    "outline-width": "1px",
    "outline-color": V138.focus,
    "outline-offset": "2px",
  });

  // Selected chip: D-062 rest (select), hover (on-hover), active (on-press)
  expect(await styleOf(selected, ["color", "background-color", "border-top-color", "font-weight"])).toEqual({
    color: V138.heading,
    "background-color": V138.select,
    "border-top-color": V138.select,
    "font-weight": "700",
  });
  await selected.hover();
  await expect(selected).toHaveCSS("background-color", V138.onHover);
  await expect(selected).toHaveCSS("border-top-color", V138.onHover);
  await page.mouse.down();
  await expect(selected).toHaveCSS("background-color", V138.onPress);
  await expect(selected).toHaveCSS("border-top-color", V138.onPress);
  await page.mouse.up();
  await page.mouse.move(1, 1);

  // Disabled chip: 38%, cursor not-allowed, no hover lift
  expect(await styleOf(disabled, ["opacity", "cursor", "background-color", "border-top-color"])).toEqual({
    opacity: "0.38",
    cursor: "not-allowed",
    "background-color": V138.canvas,
    "border-top-color": V138.edge,
  });
  await disabled.hover({ force: true });
  await expect(disabled).toHaveCSS("background-color", V138.canvas);

  // Static tones and variants
  await expect(root.locator("#chip-static")).toHaveCSS("border-top-color", V138.line);
  await expect(root.locator("#chip-ok")).toHaveCSS("color", V138.green);
  await expect(root.locator("#chip-warn")).toHaveCSS("color", V138.gold);
  await expect(root.locator("#chip-danger")).toHaveCSS("color", V138.danger);
  await expect(root.locator("#chip-info")).toHaveCSS("color", V138.sky);
  await expect(root.locator("#chip-violet")).toHaveCSS("color", V138.violet);
  await expect(root.locator("#chip-bright")).toHaveCSS("color", V138.bright);
  await expect(root.locator("#chip-code")).toHaveCSS("background-color", V138.raised);
  await expect(root.locator("#chip-code")).toHaveCSS("color", V138.text);
  await expect(root.locator("#chip-version")).toHaveCSS("background-color", V138.raised);
  await expect(root.locator("#chip-version")).toHaveCSS("color", V138.text);
  await expect(root.locator("#chip-span-disabled")).toHaveCSS("border-top-color", V138.disabledBorder);
  await expect(root.locator("#chip-span-disabled")).toHaveCSS("cursor", "not-allowed");

  // Unit variant scales bounded between 11 px (caption) and 15 px (h3)
  await expect(root.locator("#chip-unit-small")).toHaveCSS("font-size", "11px");
  await expect(root.locator("#chip-unit-hero")).toHaveCSS("font-size", "15px");
});

test("a2.5: toggle code and version J3Chips rest on canvas background", verification({
  component: "j3chip", category: "appearance",
  states: ["default"], variants: ["code", "version", "toggle"],
  note: "Regression for a2.5: button.j3-chip canvas background wins over static .j3-chip--code/.j3-chip--version raised fill per v1.38 cascade.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator("#chip-code-toggle")).toHaveCSS("background-color", V138.canvas);
  await expect(root.locator("#chip-version-toggle")).toHaveCSS("background-color", V138.canvas);
});

test("a2.6: unpressed toggle J3Chip hovers with ghost-hover while static J3Chip hovers with hover", verification({
  component: "j3chip", category: "appearance",
  states: ["hover"], variants: ["toggle", "static"],
  note: "Regression for a2.6: unpressed toggle hover reads --color-v5-ghost-hover and static chip hover reads --color-v5-hover.",
}), async ({ page }) => {
  const root = await fixture(page);
  const forms = root.locator("#chip-forms");
  await forms.evaluate((el) => el.style.setProperty("--color-v5-ghost-hover", "var(--color-v5-track)"));
  await forms.hover();
  await expect(forms).toHaveCSS("background-color", V138.track);
  await forms.evaluate((el) => el.style.removeProperty("--color-v5-ghost-hover"));
  await page.mouse.move(1, 1);

  const staticChip = root.locator("#chip-static");
  await staticChip.evaluate((el) => el.style.setProperty("--color-v5-hover", "var(--color-v5-selected)"));
  await staticChip.hover();
  await expect(staticChip).toHaveCSS("background-color", V138.selected);
  await staticChip.evaluate((el) => el.style.removeProperty("--color-v5-hover"));
});

test("a2.7: disabled selected J3Chip keeps select fill, 38% opacity, transparent border, and no hover change", verification({
  component: "j3chip", category: "appearance",
  states: ["selected", "disabled", "hover"], variants: ["toggle"],
  note: "Regression for a2.7: v1.38 disabled pressed chip keeps select fill and transparent border with no hover feedback.",
}), async ({ page }) => {
  const root = await fixture(page);
  const selectedDisabled = root.locator("#chip-selected-disabled");
  expect(await styleOf(selectedDisabled, ["opacity", "cursor", "background-color", "border-top-color", "color", "font-weight"])).toEqual({
    opacity: "0.38",
    cursor: "not-allowed",
    "background-color": V138.select,
    "border-top-color": "rgba(0, 0, 0, 0)",
    color: V138.heading,
    "font-weight": "700",
  });
  await selectedDisabled.hover({ force: true });
  await expect(selectedDisabled).toHaveCSS("background-color", V138.select);
  await expect(selectedDisabled).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
});

test("J3Chip removable button matches v1.38 geometry (7 px cross, 14 px box, 24 px hit target, 0 px focus ring) and keyboard removal", verification({
  component: "j3chip", category: "keyboard",
  states: ["default", "hover", "focus-visible"], variants: ["removable"],
  note: "Chromium checks remove button geometry, 24 px hit area via elementFromPoint, hover/focus colors, 0 px solid focus ring, and Enter key removal; spec chip.remove.",
}), async ({ page }) => {
  const root = await fixture(page);
  const chip = root.locator("#chip-rem-ready");
  const btn = chip.locator("button.j3-chip-remove");

  await expect(chip).toHaveCSS("column-gap", "4px");
  expect(await styleOf(btn, ["width", "height", "color", "background-color"])).toEqual({
    width: "14px",
    height: "14px",
    color: V138.chipRemove,
    "background-color": "rgba(0, 0, 0, 0)",
  });

  // Verify 24 px invisible hit area around the 14 px button center
  const hitCheck = await btn.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    const ps = getComputedStyle(el, "::after");
    const misses = [];
    for (const dx of [-11, 0, 11]) {
      for (const dy of [-11, 0, 11]) {
        if (!el.contains(document.elementFromPoint(cx + dx, cy + dy))) misses.push([dx, dy]);
      }
    }
    return { hitWidth: ps.width, hitHeight: ps.height, misses };
  });
  expect(hitCheck).toEqual({ hitWidth: "24px", hitHeight: "24px", misses: [] });

  await btn.hover();
  await expect(btn).toHaveCSS("background-color", V138.selected);
  await expect(btn).toHaveCSS("color", V138.accent);
  await page.mouse.move(1, 1);

  await btn.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(btn).toHaveCSS("background-color", V138.selected);
  await expect(btn).toHaveCSS("color", V138.accent);
  await expect(btn).toHaveCSS("outline-style", "solid");
  await expect(btn).toHaveCSS("outline-width", "1px");
  await expect(btn).toHaveCSS("outline-color", V138.focus);
  await expect(btn).toHaveCSS("outline-offset", "0px");

  // Keyboard Enter removes the chip
  await page.keyboard.press("Enter");
  await expect(chip).toHaveCount(0);
  await expect(root.locator("#removed-log")).toHaveText("Ready");

  // Keyboard Space toggles an interactive chip
  const newChip = root.locator("#chip-new");
  await newChip.focus();
  await page.keyboard.press("Space");
  await expect(newChip).toHaveAttribute("aria-pressed", "true");
  await expect(root.locator("#chip-new-badge")).toHaveCSS("background-color", V138.canvas);
});

test("J3Avatar matches v1.38 sizes, text scaling, image error fallback/recovery, and presence dot shapes", verification({
  component: "j3avatar", category: "appearance",
  states: ["default", "small", "medium", "presence", "fallback"],
  variants: ["24", "28", "32", "40", "online", "away", "busy", "offline"],
  note: "Chromium computed style, rem text scaling, broken-image fallback and recovery on src change, and 8 px presence dot geometry/colors; inventory C3 row 3.",
}), async ({ page }) => {
  const root = await fixture(page);
  const av24 = root.locator("#avatar-24");
  const av32 = root.locator("#avatar-32");
  expect(await styleOf(av24, ["color", "background-color", "border-top-color", "border-radius", "font-size", "line-height", "font-weight", "width", "height"])).toEqual({
    color: V138.text,
    "background-color": V138.canvas,
    "border-top-color": V138.line,
    "border-radius": "50%",
    "font-size": "12px",
    "line-height": "12px",
    "font-weight": "700",
    width: "24px",
    height: "24px",
  });
  await expect(av32).toHaveCSS("width", "32px");
  await expect(av32).toHaveCSS("height", "32px");
  await expect(root.locator("#avatar-28")).toHaveCSS("width", "28px");
  await expect(root.locator("#avatar-40")).toHaveCSS("width", "40px");

  // Presence dots
  for (const [kind, color, bg] of [
    ["online", V138.green, V138.green],
    ["away", V138.gold, "rgba(0, 0, 0, 0)"],
    ["busy", V138.danger, V138.danger],
    ["offline", V138.muted, "rgba(0, 0, 0, 0)"],
  ]) {
    const dot = root.locator(`#avatar-${kind} .j3-avatar-presence`);
    expect(await styleOf(dot, ["width", "height", "color", "background-color", "box-shadow", "bottom", "right"]), kind).toEqual({
      width: "8px",
      height: "8px",
      color,
      "background-color": bg,
      "box-shadow": `${V138.canvas} 0px 0px 0px 1px`,
      bottom: "0px",
      right: "0px",
    });
  }
  await expect(root.locator("#avatar-away .j3-avatar-presence")).toHaveCSS("background-image", `linear-gradient(90deg, ${V138.gold} 50%, rgba(0, 0, 0, 0) 50%)`);
  const busyBar = await root.locator("#avatar-busy .j3-avatar-presence").evaluate((el) => {
    const bef = getComputedStyle(el, "::before");
    return { content: bef.content, inset: bef.inset, bg: bef.backgroundColor };
  });
  expect(busyBar).toEqual({ content: '""', inset: "2px 0px", bg: V138.canvas });

  // Broken image falls back to initials and recovers when src changes
  const imgAvatar = root.locator("#avatar-img");
  await expect(imgAvatar).toHaveText("Yu");
  await expect(imgAvatar.locator("img")).toHaveCount(0);
  await root.locator("#avatar-fix-src").click();
  await expect(imgAvatar.locator("img")).toHaveCount(1);
  // a2.11: Verify recovered avatar <img> actually loaded with non-zero intrinsic width.
  await expect.poll(() => imgAvatar.locator("img").evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);

  // Text scaling at 200% scales avatar box proportionally with root font size (rem)
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  await expect(av24).toHaveCSS("width", "48px");
  await expect(av32).toHaveCSS("width", "64px");
});

test("J3Badge, J3Chip, J3Avatar and J3Popover count hydrate from SSR without warnings and have zero horizontal overflow at 1440 and 412", verification({
  component: "j3chip", category: "reflow",
  states: ["default", "hydrated"], variants: ["1440", "412"],
  note: "Chromium SSR hydration without console errors/warnings plus zero horizontal overflow at 1440 px and 412 px.",
}), async ({ page }) => {
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(msg.text());
  });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/labels-ssr.ts").then(() => undefined));
  // a2.1: Wait for SSR broken <img> to finish failing BEFORE hydrate(), then assert fallback to "Ad" after hydration.
  await page.waitForFunction(() => {
    const img = document.querySelector("#ssr-avatar-broken img");
    return Boolean(img && img.complete && img.naturalWidth === 0);
  });
  await page.evaluate(() => window.hydrate());
  expect(issues).toEqual([]);
  await expect(page.locator("#ssr-avatar-broken")).toHaveText("Ad");
  await expect(page.locator("#ssr-avatar-broken img")).toHaveCount(0);

  const toggle = page.locator("#ssr-chip-toggle");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.locator("#ssr-chip-rem button.j3-chip-remove").click();
  await expect(page.locator("#ssr-chip-rem")).toHaveCount(0);
  await expect(page.locator("#ssr-popover .j3-badge")).toHaveText("5");

  // Check zero horizontal overflow at 1440 and 412 on full labels fixture
  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});
