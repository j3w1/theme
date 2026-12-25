import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const variants = ["icon", "label"];
const fixture = async (page, scenario = "") => {
  await page.goto(`/tests/browser/harness.html?copy=${scenario}`);
  await page.evaluate(() => import("/tests/browser/copy-button.ts").then(() => undefined));
  await page.mouse.move(0, 0);
};
const bright = "rgb(255, 162, 167)", rose = "rgb(233, 148, 153)", heading = "rgb(244, 238, 238)";
const clear = "rgba(0, 0, 0, 0)", edge = "rgb(152, 111, 114)", disabled = "rgb(42, 26, 26)";
const green = "rgb(130, 217, 160)", danger = "rgb(240, 113, 120)", focus = "rgb(229, 57, 53)";
const hover = "rgb(13, 7, 7)";

test("a value field has a 24 px copy action", verification({
  component: "j3copybutton", category: "appearance", variants: ["value"], states: ["rest"],
  note: "Chromium computed dimensions of the embedded icon action at the default density.",
}), async ({ page }) => {
  await fixture(page, "field");
  await expect(page.locator("#copies code")).toHaveText("pnpm test");
  expect(await page.locator("#copies button").evaluate(button => {
    const { width, height, minWidth, minHeight } = getComputedStyle(button);
    return [width, height, minWidth, minHeight];
  })).toEqual(["24px", "24px", "24px", "24px"]);
});

test("the plugin alone can suppress both result animations", verification({
  component: "j3copybutton", category: "motion", variants: ["icon"], states: ["copied", "error"],
  note: "Chromium animation names with no OS motion preference and no provider wrapper.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await fixture(page, "reduce");
  expect(await page.locator("#copies svg").evaluateAll(icons => icons.map(icon => getComputedStyle(icon).animationName)))
    .toEqual(["none", "none"]);
});

const closeOverlay = el => el instanceof HTMLDialogElement ? el.close() : el.hidePopover();
for (const inner of ["dialog", "popover"]) {
  test(`the status follows the innermost open ${inner} and returns on close`, verification({
    component: "j3copybutton", category: "structure", variants: ["icon"], states: ["copied"],
    note: "Chromium native modal and manual popover. Checks the polite region location, not spoken output.",
  }), async ({ page, context }) => {
    await context.grantPermissions(["clipboard-write"]);
    await fixture(page, inner);
    await expect(page.locator("dialog:modal, :popover-open")).toHaveCount(2);
    await page.locator("#inner .j3-copy-button button").click();
    await expect(page.locator('[role="status"][aria-live="polite"]')).toHaveText("Copied");
    expect(await page.locator('[role="status"]').evaluate(status => status.parentElement.id)).toBe("inner");
    await page.locator("#inner").evaluate(closeOverlay);
    await expect(page.locator('#outer > [role="status"]')).toHaveText("Copied");
    await page.locator("#outer").evaluate(closeOverlay);
    await expect(page.locator('body > [role="status"]')).toHaveText("Copied");
    await expect(page.locator('[role="status"]')).toHaveCount(1);
  });
}

for (const pending of [true, false]) {
  test(`removing the overlay preserves the ${pending ? "pending" : "completed"} announcement`, verification({
    component: "j3copybutton", category: "structure", variants: ["icon"], states: ["copied"],
    note: "Chromium with a paused clock and a surviving button in the modal. Tests DOM text only.",
  }), async ({ page, context }) => {
    await context.grantPermissions(["clipboard-write"]);
    await page.clock.install();
    await fixture(page, "popover");
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.locator("#inner .j3-copy-button button").evaluate(button => button.click());
    const status = page.locator('#inner > [role="status"]');
    await expect(status).toHaveCount(1);
    if (!pending) await page.clock.runFor(32);
    await expect(status).toHaveText(pending ? "" : "Copied");
    await page.locator("#remove").evaluate(button => button.click());
    await expect(page.locator("#inner")).toHaveCount(0);
    await page.clock.runFor(32);
    expect(await page.locator('[role="status"]').allTextContents()).toEqual(["Copied"]);
    await expect(page.locator('#outer > [role="status"]')).toHaveCount(1);
  });
}

test("the status outlives the app's last copy button until it has been read (#403)", verification({
  component: "j3copybutton", category: "structure", variants: ["icon"], states: ["copied"],
  note: "Chromium with a paused clock: onCopy unmounts the only copy button before the message is filled. Tests DOM text only.",
}), async ({ page, context }) => {
  await context.grantPermissions(["clipboard-write"]);
  await page.clock.install();
  await fixture(page, "last");
  await page.clock.pauseAt(Date.now() + 60_000);
  await page.locator(".j3-copy-button button").evaluate(button => button.click());
  await expect(page.locator(".j3-copy-button")).toHaveCount(0);
  // The region is there, empty, before its text changes.
  const status = page.locator('body > [role="status"][aria-live="polite"]');
  await expect(status).toHaveCount(1);
  await expect(status).toHaveText("");
  await page.clock.runFor(32);
  await expect(status).toHaveText("Copied");
  await expect(status).toHaveCSS("clip-path", "inset(50%)");
  await page.clock.runFor(1000);
  await expect(page.locator('[role="status"]')).toHaveCount(0);
});

test("closing a modal opened beside another moves the status to the one still open (#403)", verification({
  component: "j3copybutton", category: "structure", variants: ["icon"], states: ["copied"],
  note: "Chromium: two sibling native modals, a copy in the second, then both close in turn. Checks the region's place, not spoken output.",
}), async ({ page, context }) => {
  await context.grantPermissions(["clipboard-write"]);
  await fixture(page, "siblings");
  await expect(page.locator("dialog:modal")).toHaveCount(2);
  await page.locator("#second .j3-copy-button button").click();
  await expect(page.locator('#second > [role="status"]')).toHaveText("Copied");
  await page.locator("#second").evaluate(closeOverlay);
  await expect(page.locator('#first > [role="status"]')).toHaveText("Copied");
  await page.locator("#first").evaluate(closeOverlay);
  await expect(page.locator('body > [role="status"]')).toHaveText("Copied");
  await expect(page.locator('[role="status"]')).toHaveCount(1);
});

test.describe("copy on a touch device", () => {
  test.use({ hasTouch: true });

  test("a held press leaves the icon clear and fills the labelled action", verification({
    component: "j3copybutton", category: "appearance", variants, states: ["pressed"],
    note: "Chromium with hover none, using the parity tool's held pointer input. No physical device.",
  }), async ({ page }) => {
    await fixture(page);
    expect(await page.evaluate(() => matchMedia("(hover: none)").matches)).toBe(true);
    for (const variant of variants) {
      const button = page.locator(`#${variant}-rest button`);
      await button.hover();
      await page.mouse.down();
      await button.evaluate(async el => {
        await Promise.all(el.getAnimations().map(animation => animation.finished));
      });
      expect(await button.evaluate(el => el.matches(":active"))).toBe(true);
      expect(await button.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(variant === "icon" ? clear : "rgb(66, 15, 12)");
      await page.mouse.up();
    }
  });
});

test("copy states match the standalone v1.38 buttons", verification({
  component: "j3copybutton", category: "appearance", variants,
  states: ["rest", "hover", "pressed", "copied", "error", "disabled"],
  note: "Chromium computed styles against the A15 standalone specimens, with real pointer input. A18 B2 keeps the disabled border. No screen-reader check.",
}), async ({ page }) => {
  await fixture(page);
  for (const variant of variants) {
    const icon = variant === "icon";
    for (const state of ["rest", "copied", "error", "disabled"]) {
      await page.mouse.move(0, 0);
      const button = page.locator(`#${variant}-${state} button`);
      const off = state === "disabled";
      const result = state === "copied" || state === "error";
      const ink = icon ? bright : off ? rose : state === "copied" ? green : bright;
      const border = icon ? result ? `0px none ${bright}` : `1px solid ${edge}` : `1px solid ${off ? disabled : clear}`;
      await expect(button).toHaveAccessibleName(icon ? "Copy token" : "Copy page as Markdown");
      await expect(button).toHaveText(icon ? "" : "Copy page as Markdown");
      for (const name of ["aria-checked", "aria-pressed", "aria-busy"]) expect(await button.getAttribute(name)).toBeNull();
      await expect(button).toHaveCSS("height", icon ? "32px" : "24px");
      if (icon) await expect(button).toHaveCSS("width", "32px");
      await expect(button).toHaveCSS("padding", icon ? "0px" : "0px 8px");
      await expect(button).toHaveCSS("font-size", icon ? "13px" : "11.5px");
      await expect(button).toHaveCSS("line-height", "18px");
      await expect(button).toHaveCSS("border-top", border);
      await expect(button).toHaveCSS("background-color", clear);
      await expect(button).toHaveCSS("color", ink);
      await expect(button).toHaveCSS("opacity", off ? "0.38" : "1");
      await expect(button.locator("svg")).toHaveCSS("width", icon ? "18px" : "16px");
      await expect(button.locator("svg")).toHaveCSS("color", result ? state === "copied" ? green : danger : off ? ink : heading);
      if (!icon) await expect(button.locator(".j3-copy-button-label")).toHaveCSS("color", result ? ink : rose);
      await button.hover();
      if (off) {
        await expect(button).toBeDisabled();
        await expect(button).toHaveAttribute("aria-disabled", "true");
        await expect(button).toHaveCSS("cursor", "not-allowed");
        await expect(button).toHaveCSS("border-top", border);
        await expect(button).toHaveCSS("background-color", clear);
        continue;
      }
      await expect(button).toHaveCSS("background-color", hover);
      if (result) {
        await expect(button).toHaveCSS("color", state === "copied" ? green : danger);
        continue;
      }
      if (icon) await expect(button).toHaveCSS("border-top", `0px none ${focus}`);
      await page.mouse.down();
      await expect(button).toHaveCSS("background-color", hover);
      await page.mouse.up();
      await expect(button).toHaveCSS("outline-style", "none");
    }
  }
});

test("Tab, Enter and Space copy the exact text and leave the button focused", verification({
  component: "j3copybutton", category: "keyboard", variants,
  states: ["focus", "pressed", "copied", "disabled", "rest"],
  note: "Chromium with read/write permission. Tests the status text and keyboard ring, not assistive technology speech.",
}), async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await fixture(page);
  const status = page.getByRole("status");
  for (const variant of variants) {
    const button = page.locator(`#${variant}-rest button`);
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline", `1px solid ${focus}`);
    await expect(button).toHaveCSS("outline-offset", "2px");
    const key = variant === "icon" ? "Enter" : "Space";
    await page.keyboard.down(key);
    if (key === "Space") await expect(button).toHaveCSS("background-color", "rgb(66, 15, 12)");
    await page.keyboard.up(key);
    await expect(status).toHaveText("Copied");
    await expect(button.locator("svg")).toHaveCSS("color", green);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(variant === "icon" ? "var(--color-v5-primary)" : "# Page");
    await expect(button.locator("svg")).toHaveCSS("color", heading);
    await expect(button).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
  }
});

test("beside other controls the copy button takes the row's colours and keeps those of its result", verification({
  component: "j3copybutton", category: "appearance", variants,
  states: ["rest", "hover", "focus-visible", "copied", "error"],
  note: "Chromium: next to a J3Button, in a plain flex box and in a J3Cluster, the icon rests in rose, is bright under the pointer and heading on keyboard focus (v1.38 in-action-row and .j3-copy rules); the check stays green and the cross stays danger; alone the icon keeps heading. Not Firefox or WebKit.",
}), async ({ page }) => {
  await fixture(page, "row");
  const button = id => page.locator(`#${id} button`);
  for (const id of ["beside", "row-rest"]) {
    await expect(button(id)).toHaveAttribute("data-j3-in-row", "");
    await expect(button(id)).toHaveCSS("color", rose);
    await expect(button(id).locator("svg")).toHaveCSS("color", rose);
    await button(id).hover();
    await expect(button(id).locator("svg")).toHaveCSS("color", bright);
    await page.mouse.move(0, 0);
    await expect(button(id).locator("svg")).toHaveCSS("color", rose);
  }
  await page.locator("section#copies button").first().focus();
  await page.keyboard.press("Tab");
  await expect(button("beside")).toBeFocused();
  await expect(button("beside").locator("svg")).toHaveCSS("color", heading);
  await expect(button("row-label").locator("svg")).toHaveCSS("color", rose);
  for (const [id, ink] of [["row-copied", green], ["row-error", danger], ["row-label-copied", green]]) {
    await expect(button(id)).toHaveAttribute("data-j3-in-row", "");
    await expect(button(id).locator("svg"), id).toHaveCSS("color", ink);
    await button(id).hover();
    await expect(button(id).locator("svg"), `${id} under the pointer`).toHaveCSS("color", ink);
    await page.mouse.move(0, 0);
  }
  const words = id => button(id).locator(".j3-copy-button-label");
  await expect(words("row-label-copied")).toHaveCSS("color", green);
  await button("row-label").focus();
  await page.keyboard.press("Tab");
  await expect(button("row-label-copied")).toBeFocused();
  await expect(words("row-label-copied")).toHaveCSS("color", green);
  await expect(button("row-label-error")).toHaveAttribute("data-j3-in-row", "");
  await expect(words("row-label-error")).toHaveCSS("color", bright);
  await expect(button("row-label-error").locator("svg")).toHaveCSS("color", danger);
  await expect(button("alone")).not.toHaveAttribute("data-j3-in-row");
  await expect(button("alone").locator("svg")).toHaveCSS("color", heading);
  // A529: a value field is a control of its own, so its icon does not go quiet beside a button; the button does.
  await expect(page.locator("#field-peer")).toHaveAttribute("data-j3-in-row", "");
  await expect(button("field-beside")).not.toHaveAttribute("data-j3-in-row");
  await expect(button("field-beside").locator("svg")).toHaveCSS("color", heading);
});
