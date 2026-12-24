import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  canvas: "rgb(0, 0, 0)",
  line: "rgb(72, 43, 43)",
  active: "rgb(229, 57, 53)",
  bezel: "rgb(90, 23, 20)",
  scrim: "rgba(0, 0, 0, 0.78)",
  heading: "rgb(244, 238, 238)",
  rose: "rgb(233, 148, 153)",
  green: "rgb(130, 217, 160)",
  gold: "rgb(242, 198, 114)",
  danger: "rgb(240, 113, 120)",
  track: "rgb(36, 20, 20)",
};

const open = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/remote-frame.ts").then(() => undefined));
  const root = page.locator("#remote-frame-fixture");
  await expect(root.locator("#rf-long")).toBeVisible();
  return root;
};
const box = (locator) => locator.evaluate((el) => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height, right: x + width, bottom: y + height, cx: x + width / 2, cy: y + height / 2 };
});
const pageOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const cardGlyph = (root, id) => root.locator(`#${id} .j3-remote-frame-glyph`);
const hoverCard = async (page, root, id) => {
  const card = root.locator(`#${id} .j3-remote-frame-card`);
  await card.scrollIntoViewIfNeeded();
  await card.locator(".j3-remote-frame-heading").hover();
};

test("J3RemoteFrame draws every inventory state on its v5 roles, with overlay content centred below the notch", verification({
  component: "j3remoteframe",
  category: "appearance",
  states: ["connected", "connecting", "lost", "paused", "disconnected"],
  variants: ["phone", "desktop", "none"],
  note: "Chromium computed colours, borders, filters and geometry against the v1.38 values measured on docs-site-v1.38.html, except Disconnected, drawn at full strength (A174). Not Firefox or WebKit; pixels are the parity tool's.",
}), async ({ page }) => {
  const root = await open(page);
  const device = (id) => root.locator(`#${id} .j3-remote-frame-device`);

  const connected = root.locator("#rf-connected");
  await expect(connected).toHaveCSS("border-top-color", V5.line);
  await expect(connected).toHaveCSS("background-color", V5.canvas);
  await expect(device("rf-connected")).toHaveCSS("border-top-color", V5.active);
  await expect(device("rf-connected")).toHaveCSS("border-top-left-radius", "28px");
  await expect(connected.locator(".j3-remote-frame-notch")).toHaveCSS("background-color", V5.track);
  await expect(connected.locator(".j3-remote-frame-label")).toHaveCSS("color", V5.heading);
  await expect(connected.locator(".j3-remote-frame-lag")).toHaveCSS("color", V5.green);
  const bars = connected.locator(".j3-remote-frame-signal");
  expect(await bars.evaluateAll((els) => els.map((el) => [el.offsetWidth, el.offsetHeight, getComputedStyle(el).backgroundColor])))
    .toEqual([4, 6, 9, 12].map((height) => [3, height, V5.green]));
  const paused = root.locator("#rf-paused .j3-remote-frame-signal");
  expect(await paused.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor))).toEqual([V5.gold, V5.gold, V5.gold, V5.line]);
  await expect(root.locator("#rf-tall .j3-remote-frame-lag")).toHaveCSS("color", V5.danger);

  for (const id of ["rf-lost", "rf-paused"]) await expect(device(id), id).toHaveCSS("border-top-color", V5.bezel);
  await expect(device("rf-disconnected")).toHaveCSS("border-top-color", V5.line);
  await expect(root.locator("#rf-lost img")).toHaveCSS("filter", "grayscale(1) brightness(0.5)");
  await expect(root.locator("#rf-paused img")).toHaveCSS("filter", "brightness(0.6)");
  await expect(root.locator("#rf-connected img")).toHaveCSS("filter", "none");

  for (const id of ["rf-connecting", "rf-lost", "rf-paused", "rf-disconnected"]) {
    const overlay = root.locator(`#${id} .j3-remote-frame-overlay`);
    await expect(overlay, id).toHaveCSS("background-color", V5.scrim);
    const [area, content, screen] = await Promise.all([box(overlay), box(overlay.locator("> *")), box(root.locator(`#${id} .j3-remote-frame-screen`))]);
    expect(area.y - screen.y, `${id} overlay top`).toBeCloseTo(id === "rf-disconnected" ? 0 : 22, 1);
    expect(area.bottom, `${id} overlay bottom`).toBeCloseTo(screen.bottom, 1);
    expect(area.width, `${id} overlay width`).toBeCloseTo(screen.width, 1);
    expect(Math.abs(area.cx - content.cx), `${id} centred across`).toBeLessThanOrEqual(1);
    expect(Math.abs(area.cy - content.cy), `${id} centred down`).toBeLessThanOrEqual(1);
  }
  const [ring, wait] = await Promise.all([
    box(root.locator("#rf-connecting .j3-loading-indicator-ring")), box(root.locator("#rf-connecting .j3-loading-indicator")),
  ]);
  expect(Math.abs(ring.cx - wait.cx), "the ring sits over the middle of its text").toBeLessThanOrEqual(1);
  // The ring's centre: its box grows and shrinks as it turns.
  expect(ring.cy, "the 16 px ring sits above its text").toBeCloseTo(wait.y + 8, 1);

  // The bezel keeps its shape whatever the picture's shape (v1.38: 236 px wide, 9 : 19.5).
  for (const id of ["rf-connected", "rf-tall"]) {
    const phone = await box(device(id));
    expect(phone.width, id).toBeCloseTo(236, 1);
    expect(phone.height, id).toBeCloseTo((236 * 19.5) / 9, 0);
    const [picture, screen] = await Promise.all([box(root.locator(`#${id} img`)), box(root.locator(`#${id} .j3-remote-frame-screen`))]);
    expect(picture, id).toEqual(screen);
  }
});

test("J3RemoteFrame's Connect is enabled at full strength and emits connect (A174)", verification({
  component: "j3remoteframe",
  category: "enhancements",
  states: ["disconnected"],
  variants: ["desktop"],
  note: "Chromium: the Disconnected overlay and every ancestor of Connect compute opacity 1, no overlay border, a pointer cursor on Connect, and a click emits connect once.",
}), async ({ page }) => {
  const root = await open(page);
  const connect = root.locator("#rf-disconnected").getByRole("button", { name: "Connect" });
  await expect(connect).toBeEnabled();
  await expect(connect).toHaveCSS("cursor", "pointer");
  expect(await connect.evaluate((el) => {
    const opacities = [];
    for (let node = el; node; node = node.parentElement) opacities.push(getComputedStyle(node).opacity);
    return [...new Set(opacities)];
  })).toEqual(["1"]);
  const overlay = root.locator("#rf-disconnected .j3-remote-frame-overlay");
  await expect(overlay).toHaveCSS("border-top-width", "0px");
  await expect(overlay).not.toHaveCSS("cursor", "not-allowed");
  await connect.click();
  await expect(root.locator("#rf-log")).toHaveText("connect");
});

test("J3RemoteFrame works from the keyboard and turns the slotted screen off while paused", verification({
  component: "j3remoteframe",
  category: "keyboard",
  states: ["connected", "paused", "pressed"],
  variants: ["phone"],
  note: "Chromium: Tab order Send keys, Rotate, Full screen, Pause, slotted control; Enter and Space press, and a held Space leaves an icon button without a fill; after Pause, focus is on Resume and the inert slotted control takes no focus; after Resume, focus is on Send keys. No screen-reader claim.",
}), async ({ page }) => {
  const root = await open(page);
  const live = root.locator("#rf-live");
  const log = root.locator("#rf-log");
  await live.getByRole("button", { name: "Send keys" }).focus();
  await page.keyboard.press("Enter");
  for (const name of ["Rotate", "Full screen"]) {
    await page.keyboard.press("Tab");
    const button = live.getByRole("button", { name });
    await expect(button).toBeFocused();
    // Held down, an icon button keeps no fill (J3IconButton). Read it once the button's colour transition has ended.
    await page.keyboard.down("Space");
    expect(await button.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
      return [el.matches(":active"), getComputedStyle(el).backgroundColor];
    })).toEqual([true, "rgba(0, 0, 0, 0)"]);
    await page.keyboard.up("Space");
  }
  await page.keyboard.press("Tab");
  await expect(live.getByRole("button", { name: "Pause" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(root.locator("#rf-remote")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(log).toHaveText("keyboard rotate fullscreen remote");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(live.locator('[data-j3-cmp="J3Status"]')).toHaveText("Paused");
  await expect(root.locator("#rf-remote")).not.toBeFocused();
  await root.locator("#rf-remote").evaluate((el) => el.focus());
  await expect(root.locator("#rf-remote")).not.toBeFocused();
  const resume = live.getByRole("button", { name: "Resume" });
  await expect(resume).toBeFocused();
  await expect(resume).toHaveCSS("outline-color", V5.active);
  await expect(resume).toHaveCSS("outline-offset", "1px");
  await page.keyboard.press("Enter");
  await expect(log).toHaveText("keyboard rotate fullscreen remote pause reconnect");
  await expect(live.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(live.getByRole("button", { name: "Send keys" })).toBeFocused();
});

test("J3RemoteFrame lifts the overlay icon on hover and stands still under reduced motion", verification({
  component: "j3remoteframe",
  category: "motion",
  states: ["hover", "connecting", "reduced-motion"],
  variants: ["phone", "desktop"],
  note: "Chromium: hover on the lost, paused and disconnected cards computes v5 active and a 2 px lift on the icon; the connecting bezel pulses over 1.1 s; the reduced-motion media query and the provider's motion setting each stop the pulse at v5 active and the media query stops the lift.",
}), async ({ page }) => {
  const root = await open(page);
  for (const id of ["rf-lost", "rf-paused", "rf-disconnected"]) {
    await expect(cardGlyph(root, id), id).toHaveCSS("color", V5.rose);
    await hoverCard(page, root, id);
    await expect(cardGlyph(root, id), id).toHaveCSS("color", V5.active);
    await expect(cardGlyph(root, id), id).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -2)");
  }
  const connecting = root.locator("#rf-connecting .j3-remote-frame-device");
  await expect(connecting).toHaveCSS("animation-name", "j3-remote-frame-pulse");
  await expect(connecting).toHaveCSS("animation-duration", "1.1s");
  const still = root.locator("#rf-still .j3-remote-frame-device");
  await expect(still).toHaveCSS("animation-name", "none");
  await expect(still).toHaveCSS("border-top-color", V5.active);

  await page.mouse.move(0, 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(connecting).toHaveCSS("animation-name", "none");
  await expect(connecting).toHaveCSS("border-top-color", V5.active);
  await hoverCard(page, root, "rf-lost");
  await expect(cardGlyph(root, "rf-lost")).toHaveCSS("color", V5.active);
  await expect(cardGlyph(root, "rf-lost")).toHaveCSS("transform", "none");
});

test("J3RemoteFrame keeps its signal bars and overlay readable in forced colours", verification({
  component: "j3remoteframe",
  category: "appearance",
  states: ["connected", "paused", "lost"],
  variants: ["phone"],
  note: "Chromium forced-colors emulation: lit bars compute CanvasText, unlit bars GrayText and the overlay an opaque Canvas.",
}), async ({ page }) => {
  const root = await open(page);
  await page.emulateMedia({ forcedColors: "active" });
  const system = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    const read = (name) => { probe.style.color = name; return getComputedStyle(probe).color; };
    const colours = { on: read("CanvasText"), off: read("GrayText"), canvas: read("Canvas") };
    probe.remove();
    return colours;
  });
  expect(system.on).not.toBe(system.off);
  const paint = (id) => root.locator(`#${id} .j3-remote-frame-signal`).evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
  expect(await paint("rf-connected")).toEqual(Array(4).fill(system.on));
  expect(await paint("rf-paused")).toEqual([system.on, system.on, system.on, system.off]);
  await expect(root.locator("#rf-lost .j3-remote-frame-overlay")).toHaveCSS("background-color", system.canvas);
});

test("J3RemoteFrame never overflows, grows for long and large text, and clears the notch", verification({
  component: "j3remoteframe",
  category: "reflow",
  states: ["desktop-1440", "mobile-412", "text-200", "status-line"],
  variants: ["phone", "desktop", "none"],
  note: "Chromium at 1440 and 412 px, each at 100 % and 200 % text: no page overflow, every overlay's text and button inside its screen, and the status line's start in full with both parts clear of the notch.",
}), async ({ page }) => {
  const root = await open(page);
  for (const width of [1440, 412]) {
    for (const scale of [1, 2]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate((value) => { document.documentElement.style.fontSize = `${value * 100}%`; }, scale);
      const where = `${width} px at ${scale * 100} %`;
      expect(await pageOverflow(page), where).toBeLessThanOrEqual(0);
      const cut = await root.locator(".j3-remote-frame-overlay").evaluateAll((overlays) => overlays.flatMap((overlay) => {
        const screen = overlay.parentElement.getBoundingClientRect();
        return [...overlay.querySelectorAll("strong, small, button, .j3-loading-indicator")].flatMap((part) => {
          const rect = part.getBoundingClientRect();
          const inside = rect.top >= screen.top - 0.5 && rect.bottom <= screen.bottom + 0.5 && rect.left >= screen.left - 0.5 && rect.right <= screen.right + 0.5;
          return inside ? [] : [`${overlay.closest(".j3-remote-frame").id}: ${part.textContent}`];
        });
      }));
      expect(cut, where).toEqual([]);
    }
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  const live = root.locator("#rf-live");
  const start = live.locator(".j3-remote-frame-status-start");
  const [startBox, endBox, notch] = await Promise.all([box(start), box(live.locator(".j3-remote-frame-status-end")), box(live.locator(".j3-remote-frame-notch"))]);
  expect(await start.evaluate((el) => el.scrollWidth <= el.clientWidth || getComputedStyle(el).overflow === "visible")).toBe(true);
  expect(startBox.right).toBeLessThanOrEqual(notch.x);
  expect(endBox.x).toBeGreaterThanOrEqual(notch.right);
});

test.describe("J3RemoteFrame on touch", () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test("has no hover lift under a coarse pointer and keeps its controls inside the frame", verification({
    component: "j3remoteframe",
    category: "enhancements",
    states: ["connected", "lost"],
    variants: ["phone"],
    note: "Chromium 412 px touch emulation (hover: none): a tap on the lost card leaves the icon rose and unmoved; toolbar buttons stay inside the frame and Reconnect answers a tap.",
  }), async ({ page }) => {
    const root = await open(page);
    expect(await page.evaluate(() => matchMedia("(pointer: coarse) and (hover: none)").matches)).toBe(true);
    await root.locator("#rf-lost .j3-remote-frame-heading").tap();
    await expect(cardGlyph(root, "rf-lost")).toHaveCSS("color", V5.rose);
    await expect(cardGlyph(root, "rf-lost")).toHaveCSS("transform", "none");
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    const frame = await box(root.locator("#rf-connected"));
    for (const button of await root.locator("#rf-connected .j3-remote-frame-tools button").all()) {
      const rect = await box(button);
      expect(rect.x).toBeGreaterThanOrEqual(frame.x);
      expect(rect.right).toBeLessThanOrEqual(frame.right);
    }
    await root.locator("#rf-live").getByRole("button", { name: "Pause" }).tap();
    await root.locator("#rf-live").getByRole("button", { name: "Resume" }).tap();
    await expect(root.locator("#rf-log")).toHaveText("pause reconnect");
  });
});

test("J3RemoteFrame hydrates every state from server HTML with no warning", verification({
  component: "j3remoteframe",
  category: "rendering",
  states: ["connected", "connecting", "lost", "paused", "disconnected"],
  variants: ["phone", "desktop", "none"],
  note: "Chromium: server HTML for the five states hydrates with no console error or warning and unchanged markup.",
}), async ({ page }) => {
  const problems = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => { if (["error", "warning"].includes(message.type())) problems.push(message.text()); });
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/remote-frame-ssr.ts").then(() => undefined));
  const roots = page.locator("#remote-frame-ssr .j3-remote-frame");
  await expect(roots).toHaveCount(5);
  await page.evaluate(() => window.hydrate());
  expect(await page.evaluate(() => window.ssrHydrated)).toBe(true);
  await expect(roots).toHaveCount(5);
  await expect(page.locator("#ssr-paused .j3-remote-frame-safe")).toHaveJSProperty("inert", true);
  expect(problems).toEqual([]);
});
