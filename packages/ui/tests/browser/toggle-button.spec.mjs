import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

// Chromium, v1.38 actions.js and layout.js markup outside the docs containers (A15).
const canvas = "rgb(0, 0, 0)", rose = "rgb(233, 148, 153)", heading = "rgb(244, 238, 238)";
const select = "rgb(66, 15, 12)", selected = "rgb(20, 8, 8)", bright = "rgb(255, 162, 167)";
const red = "rgb(229, 57, 53)", frame = "rgb(106, 28, 26)";
async function fixture(page) {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/toggle-button.ts").then(() => undefined));
  await page.mouse.move(0, 0);
  return name => page.getByRole("button", { name, exact: true });
}
async function face(button, bg, color, border, weight) {
  await expect(button).toHaveCSS("background-color", bg);
  await expect(button).toHaveCSS("color", color);
  await expect(button).toHaveCSS("border", border);
  await expect(button).toHaveCSS("font-weight", weight);
}
async function ring(button, offset) {
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("outline", "1px solid rgb(229, 57, 53)");
  await expect(button).toHaveCSS("outline-offset", offset);
}

test("toggle has a stable name, latches on release and keeps its disabled look", verification({
  component: "j3togglebutton", category: "rendering", variants: ["secondary", "danger"],
  states: ["off", "on", "hover", "pressed", "disabled"],
  note: "Chromium mouse input on a secondary toggle and disabled danger toggle, including A18 B2.",
}), async ({ page }) => {
  const button = await fixture(page);
  const check = button("Check");
  const off = "1px solid rgb(72, 43, 43)";
  await expect(check).toHaveAttribute("aria-pressed", "false");
  await expect(check).toHaveCSS("height", "24px");
  await expect(check).toHaveCSS("padding", "0px 8px");
  await expect(check).toHaveCSS("font-size", "11.5px");
  await expect(check).toHaveCSS("line-height", "22px");
  await face(check, canvas, rose, off, "400");
  await check.hover();
  await face(check, selected, rose, off, "400");
  await page.mouse.down();
  await face(check, selected, rose, off, "400");
  await expect(check).toHaveAttribute("aria-pressed", "false");
  await page.mouse.up();
  await expect(check).toHaveAttribute("aria-pressed", "true");
  await expect(check).toHaveCSS("outline-style", "none");
  await page.mouse.move(0, 0);
  await face(check, select, heading, "1px solid " + select, "700");
  await check.hover();
  await face(check, "rgb(74, 22, 20)", heading, "1px solid rgb(74, 22, 20)", "700");
  await page.mouse.down();
  await face(check, "rgb(58, 17, 16)", heading, "1px solid rgb(58, 17, 16)", "700");
  await page.mouse.up();
  await expect(check).toHaveAttribute("aria-pressed", "false");
  const locked = button("Locked");
  await expect(locked).toBeDisabled();
  await expect(locked).toHaveCSS("opacity", "0.38");
  await expect(locked).toHaveCSS("cursor", "not-allowed");
  const disabled = () => face(locked, "rgba(0, 0, 0, 0)", "rgb(212, 134, 139)", "1px solid rgb(42, 26, 26)", "700");
  await disabled();
  await locked.hover();
  await disabled();
});

test("Space and Enter toggle, Tab visits each independent group action except disabled", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["button", "toggle"],
  states: ["off", "on", "disabled", "busy", "focus-visible"],
  note: "Chromium native Tab order, keyboard activation, ARIA and inset rings. No screen reader check.",
}), async ({ page }) => {
  const button = await fixture(page);
  const key = k => page.keyboard.press(k);
  await key("Tab");
  const check = button("Check");
  await ring(check, "1px");
  const count = page.locator("output");
  for (const press of ["initial", "repeat"]) {
    await page.keyboard.down("Space");
    await expect(check, press).toHaveAttribute("aria-pressed", "false");
    await expect(count, press).toHaveAttribute("data-activations", "0");
  }
  await page.keyboard.up("Space");
  await expect(check).toHaveAttribute("aria-pressed", "true");
  await expect(count).toHaveAttribute("data-activations", "1");
  await key("Enter");
  await expect(check).toHaveAttribute("aria-pressed", "false");
  await expect(check).not.toHaveAttribute("aria-checked", /.+/);
  await key("Tab");
  await ring(button("Back"), "-3px");
  await expect(button("Back")).toHaveCSS("color", heading);
  await key("ArrowRight");
  await expect(button("Back")).toBeFocused();
  await key("Enter");
  await expect(page.locator("output")).toHaveText("Back");
  await key("Tab");
  const busy = button("Reload");
  await ring(busy, "-3px");
  await expect(busy).toHaveAttribute("aria-busy", "true");
  await expect(busy).toHaveAttribute("aria-disabled", "true");
  await key("Space");
  await key("Enter");
  await expect(page.locator("output")).toHaveText("Back");
  await key("Tab");
  await ring(button("Pin"), "-3px");
  await expect(button("Pin")).toHaveAttribute("aria-pressed", "true");
  await key("Shift+Tab");
  await expect(busy).toBeFocused();
});

test("a single group frame surrounds borderless members and full-strength joins", verification({
  component: "j3buttongroup", category: "rendering", variants: ["secondary", "primary", "toggle"],
  states: ["default", "hover", "pressed", "disabled", "busy", "on"],
  note: "Chromium pointer, computed group and member styles, both sides of a fill, and busy arc geometry.",
}), async ({ page }) => {
  const button = await fixture(page);
  const group = page.getByRole("group", { name: "History" });
  await expect(group).toHaveCSS("border", "1px solid " + frame);
  await expect(group).toHaveCSS("height", "24px");
  await expect(group).toHaveCSS("gap", "0px");
  await expect(group).toHaveCSS("background-color", canvas);
  const back = button("Back"), next = button("Next"), busy = button("Reload");
  await expect(back).toHaveAttribute("data-j3-in-row", "");
  await expect(back).toHaveCSS("height", "22px");
  await expect(back).toHaveCSS("border-width", "0px");
  await expect(back).toHaveCSS("color", rose);
  await expect(next).toBeDisabled();
  await expect(next).toHaveCSS("opacity", "1");
  await expect(next).toHaveCSS("color", bright);
  await expect(next.locator(".j3-button-label")).toHaveCSS("opacity", "0.38");
  await expect(next.locator(".j3-button-label")).toHaveCSS("line-height", "16px");
  await next.hover();
  await expect(next).toHaveCSS("color", bright);
  const arc = busy.locator(".j3-button-arc");
  await expect(arc).toHaveCSS("width", "12px");
  await expect(arc).toHaveCSS("height", "12px");
  await expect(arc).toHaveCSS("color", red);
  await expect(busy).toHaveCSS("-webkit-text-fill-color", "rgba(0, 0, 0, 0)");
  const seam = target => target.evaluate(el => {
    const s = getComputedStyle(el, "::before");
    return [s.width, s.height, s.backgroundImage, s.opacity];
  });
  const join = ["1px", "13.1875px", "linear-gradient(rgba(0, 0, 0, 0), rgb(106, 28, 26) 12%, rgb(106, 28, 26) 88%, rgba(0, 0, 0, 0))", "1"];
  await expect.poll(() => seam(next)).toEqual(join);
  await expect.poll(() => seam(busy)).toEqual(join);
  await expect.poll(() => seam(button("Pin"))).toEqual([...join.slice(0, 3), "0"]);
  await expect.poll(() => seam(button("Save"))).toEqual([...join.slice(0, 3), "0"]);
  await back.hover();
  await expect(back).toHaveCSS("background-color", selected);
  await expect(back).toHaveCSS("color", bright);
  await expect.poll(() => seam(next)).toEqual([...join.slice(0, 3), "0"]);
  await page.mouse.down();
  await expect(back).toHaveCSS("background-color", select);
  await page.mouse.up();
  await expect(back).toHaveCSS("outline-style", "none");
  await busy.hover();
  await expect.poll(() => seam(busy)).toEqual([...join.slice(0, 3), "0"]);
});

test("forced colours distinguish pressed icons and keep both keyboard rings visible", verification({
  component: "j3togglebutton", category: "appearance", variants: ["icon-only", "grouped", "forced-colors"],
  states: ["off", "on", "focus-visible"],
  note: "Chromium emulation, computed names, system colours and outline geometry. No manual Windows pass.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const button = await fixture(page);
  const [highlight, text] = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.cssText = "forced-color-adjust:none; background:Highlight; color:HighlightText";
    const style = getComputedStyle(probe);
    const pair = [style.backgroundColor, style.color];
    probe.remove();
    return pair;
  });
  await button("Save").focus();
  for (const [name, offset, outline] of [["Keep", "1px", highlight], ["Keep file", "-3px", text]]) {
    await page.keyboard.press("Tab");
    const toggle = page.locator("button:focus");
    await expect(toggle).toHaveAccessibleName(name);
    const off = await toggle.evaluate(el => getComputedStyle(el).backgroundColor);
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveAccessibleName(name);
    await expect(toggle).toHaveCSS("outline-style", "solid");
    await expect(toggle).toHaveCSS("outline-width", "1px");
    await expect(toggle).toHaveCSS("outline-offset", offset);
    await expect(toggle).toHaveCSS("outline-color", outline);
    await expect(toggle).toHaveCSS("background-color", highlight);
    await expect(toggle.locator("svg")).toHaveCSS("stroke", text);
    expect(off).not.toBe(highlight);
  }
});

test("forced colours give disabled pressed toggles a distinct system fill and legible content", verification({
  component: "j3togglebutton", category: "appearance", variants: ["icon-only", "grouped", "forced-colors"],
  states: ["on", "disabled"],
  note: "Chromium emulation of system colours on disabled pressed icons and labels. No native Windows check.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const button = await fixture(page);
  const [gray, paper] = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.cssText = "forced-color-adjust:none; background:GrayText; color:Canvas";
    const style = getComputedStyle(probe);
    const pair = [style.backgroundColor, style.color];
    probe.remove();
    return pair;
  });
  for (const name of ["Keep locked file", "Fixed"]) {
    const toggle = button(name);
    await expect(toggle).toBeDisabled();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveCSS("background-color", gray);
    await expect(toggle).toHaveCSS("color", paper);
    await expect(toggle.locator(":scope > *")).toHaveCSS("opacity", "1");
  }
  await expect(button("Keep locked file").locator("svg")).toHaveCSS("stroke", paper);
});

test("system and provider reduced motion cover toggle faces and generated dividers", verification({
  component: "j3buttongroup", category: "motion", variants: ["no-provider", "provider"],
  states: ["reduced-motion"],
  note: "Chromium computed transition durations on the real button and its leading pseudo-element.",
}), async ({ page }) => {
  const button = await fixture(page);
  const durations = (target, pseudo = null) => target.evaluate((el, pseudo) =>
    getComputedStyle(el, pseudo).transitionDuration.split(",").map(value => parseFloat(value)), pseudo);
  const quiet = button("Quiet toggle");
  const bare = button("Unwrapped");
  const divider = button("Reassign current request");
  expect(await durations(bare)).toEqual([0.1, 0.1, 0.1]);
  expect(await durations(divider, "::before")).toEqual([0.14]);
  const reduced = async (target, pseudo) => expect.soft(Math.max(...await durations(target, pseudo))).toBeLessThanOrEqual(0.00001);
  await reduced(quiet);
  await reduced(quiet, "::before");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await reduced(bare);
  await reduced(divider, "::before");
  await reduced(button("Next"), "::before");
});

test("a long row scrolls locally at 320 px and Tab reveals each whole action", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["long", "no-provider"],
  states: ["focus-visible"],
  note: "Chromium at 320 CSS px, native horizontal scrolling and Tab in both directions. No physical touch trial.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const button = await fixture(page);
  const group = page.getByRole("group", { name: "Orders" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(group).toHaveCSS("overflow-x", "auto");
  expect(await group.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await button("Unwrapped").focus();
  for (const [key, index] of [["Tab", 0], ["Tab", 1], ["Tab", 2], ["Shift+Tab", 1], ["Shift+Tab", 0]]) {
    await page.keyboard.press(key);
    const member = group.getByRole("button").nth(index);
    await ring(member, "-3px");
    expect(await member.evaluate(el => {
      const row = el.parentElement.getBoundingClientRect(), box = el.getBoundingClientRect();
      return box.left >= row.left && box.right <= row.right;
    })).toBe(true);
  }
});

test("oversized group members show their full label and inset ring on keyboard focus", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["toggle", "button", "long", "no-provider"],
  states: ["default", "focus-visible"],
  note: "Chromium at 320 CSS px, including an unbroken label with an icon. No manual screen reader check.",
}), async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const button = await fixture(page);
  for (const [group, name, selector] of [
    ["Approvals", "Review pending approvals assigned to the publishing team", ".j3-toggle-label"],
    ["References", "SavePublishingTeamApprovalReferenceWithoutWordBreaks", ".j3-button-text"],
  ]) {
    const row = page.getByRole("group", { name: group });
    const member = button(name);
    const label = member.locator(selector);
    await row.getByRole("button").first().focus();
    await page.keyboard.press("Tab");
    await ring(member, "-3px");
    await expect(member).toHaveAccessibleName(name);
    const geometry = await member.evaluate((el, selector) => {
      const group = el.parentElement;
      const frame = group.getBoundingClientRect(), box = el.getBoundingClientRect();
      const left = frame.left + group.clientLeft, top = frame.top + group.clientTop;
      const range = document.createRange();
      range.selectNodeContents(el.querySelector(selector));
      const lines = [...range.getClientRects()];
      return {
        width: box.width, available: group.clientWidth,
        ringVisible: box.left + 2 >= left && box.right - 2 <= left + group.clientWidth &&
          box.top + 2 >= top && box.bottom - 2 <= top + group.clientHeight,
        lines: lines.length,
        textInsideRing: lines.every(line => line.left >= box.left + 3 && line.right <= box.right - 3 &&
          line.top >= box.top + 3 && line.bottom <= box.bottom - 3),
      };
    }, selector);
    expect(geometry.width).toBeLessThanOrEqual(geometry.available);
    expect(geometry.ringVisible).toBe(true);
    expect(geometry.lines).toBeGreaterThan(1);
    expect(geometry.textInsideRing).toBe(true);
    await page.keyboard.press("Shift+Tab");
    await expect(label).toHaveCSS("text-overflow", "ellipsis");
    await expect(label).toHaveCSS("overflow", "hidden");
    expect(await label.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("grouped icons stay centred beside their text with the icon gap (#430 reviews a3, a4)", verification({
  component: "j3buttongroup", category: "appearance", variants: ["button", "icon", "custom-icon", "no-provider"],
  states: ["default"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports: a J3Icon and a custom SVG in J3Button's icon slot. Geometry only; no manual check.",
}), async ({ page }) => {
  const button = await fixture(page);
  for (const name of ["Store", "Custom"]) {
    const member = button(name);
    const geometry = await member.evaluate(el => {
      const box = el.getBoundingClientRect();
      const glyph = el.querySelector(".j3-button-label > svg, .j3-button-label > [data-j3-cmp=\"J3Icon\"]").getBoundingClientRect();
      const range = document.createRange();
      const label = el.querySelector(".j3-button-label");
      range.selectNodeContents(label.querySelector(":scope > .j3-button-text") ?? [...label.childNodes].find(node => node.nodeType === Node.TEXT_NODE));
      const text = range.getBoundingClientRect();
      return { height: box.height, offset: glyph.top + glyph.height / 2 - (box.top + box.height / 2), gap: text.left - glyph.right };
    });
    expect.soft(geometry.height, name).toBe(22);
    expect.soft(Math.abs(geometry.offset), name).toBeLessThanOrEqual(0.5);
    expect.soft(geometry.gap, name).toBeCloseTo(8, 0);
  }
});

test("a grouped labelled button that fits keeps v1.38's 22 px box on keyboard focus at text scales 0.8, 1, 1.15 and 1.3 (#433 reviews a1, a2, a3; A109)", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["toggle", "button", "icon", "mixed", "custom-icon", "text-scale-0.8", "text-scale-1", "text-scale-1.15", "text-scale-1.3"],
  states: ["default", "focus-visible"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, root font-size 12.8, 16, 18.4 and 20.8 px. The Files group mixes 32 px icon-only toggles with a labelled toggle; the Draft group has labelled buttons only; the Icon members group has labelled buttons with a built-in and a custom 16 px icon, which are taller than the 12.8 px text line at 0.8. v1.38 keeps a grouped button at 22 px on focus and top-aligns it beside taller icon-only members. Geometry only; no manual check.",
}), async ({ page }) => {
  const button = await fixture(page);
  const box = name => button(name).evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), own = el.getBoundingClientRect();
    return { top: own.top - row.top, height: own.height };
  });
  for (const scale of [0.8, 1, 1.15, 1.3]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    for (const [from, name, key] of [["Keep file", "Publish", "Tab"], ["Undo", "Redo", "Tab"], ["Store", "Custom", "Tab"], ["Custom", "Store", "Shift+Tab"]]) {
      await page.mouse.click(1, 1);
      const rest = await box(name);
      expect.soft(rest, `${name} at ${scale}`).toEqual({ top: 1, height: 22 });
      await button(from).focus();
      await page.keyboard.press(key);
      await ring(button(name), "-3px");
      expect.soft(await box(name), `${name} focused at ${scale}`).toEqual(rest);
    }
  }
});

test("a grouped member's slot icon taller than 16 px is drawn at 16 px, so the member keeps 22 px at rest and on keyboard focus at text scales 0.8, 1, 1.15 and 1.3 (#473)", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["button", "custom-icon", "text-scale-0.8", "text-scale-1", "text-scale-1.15", "text-scale-1.3"],
  states: ["default", "focus-visible"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, root font-size 12.8, 16, 18.4 and 20.8 px. The Large icon members group puts a 24 px custom svg in a labelled member's icon slot; J3Button draws labelled icons at 16 px and v1.38 keeps a grouped button at 22 px. Geometry only; no manual check.",
}), async ({ page }) => {
  const button = await fixture(page);
  const large = button("Large");
  const box = () => large.evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), own = el.getBoundingClientRect();
    const icon = el.querySelector(".own-glyph-large").getBoundingClientRect();
    return { top: own.top - row.top, height: own.height, icon: [icon.width, icon.height] };
  });
  for (const scale of [0.8, 1, 1.15, 1.3]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    await page.mouse.click(1, 1);
    const rest = await box();
    expect.soft(rest, `Large at ${scale}`).toEqual({ top: 1, height: 22, icon: [16, 16] });
    await button("Plain").focus();
    await page.keyboard.press("Shift+Tab");
    await ring(large, "-3px");
    expect.soft(await box(), `Large focused at ${scale}`).toEqual(rest);
  }
});

test("a wrapped slot svg and a non-square slot img in a grouped labelled member draw within 16 px and keep their proportions, and the member keeps 22 px on keyboard focus (#473 review a1)", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["button", "custom-icon", "text-scale-0.8", "text-scale-1", "text-scale-1.15", "text-scale-1.3"],
  states: ["default", "focus-visible"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, root font-size 12.8, 16, 18.4 and 20.8 px. The Slot icon shapes group puts a span-wrapped 24 px svg and a 32 x 24 px img with explicit width and height in labelled members' icon slots. Geometry and computed object-fit only; no pixel or manual check.",
}), async ({ page }) => {
  const button = await fixture(page);
  const measure = name => button(name).evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), own = el.getBoundingClientRect();
    const icon = el.querySelector(".own-glyph-wrapped, .own-img"), box = icon.getBoundingClientRect();
    return { top: own.top - row.top, height: own.height, icon: [box.width, box.height], fit: getComputedStyle(icon).objectFit };
  });
  const expected = { Wrapped: { icon: [16, 16], fit: "fill" }, Wide: { icon: [16, 16], fit: "contain" } };
  for (const scale of [0.8, 1, 1.15, 1.3]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    for (const name of ["Wrapped", "Wide"]) {
      await page.mouse.click(1, 1);
      const rest = await measure(name);
      expect.soft(rest, `${name} at ${scale}`).toEqual({ top: 1, height: 22, ...expected[name] });
      await button(name).focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await ring(button(name), "-3px");
      expect.soft(await measure(name), `${name} focused at ${scale}`).toEqual(rest);
    }
  }
});

test("in a grouped labelled member, a slot svg without a viewBox keeps its own size and all its art, and an img inside a capped svg scales with that svg (#473 review a2, A119)", verification({
  component: "j3buttongroup", category: "rendering", variants: ["button", "custom-icon"],
  states: ["default", "focus-visible"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, default root font-size. The Slot icon shapes group puts a 32 x 24 svg with no viewBox (a 12 x 8 rect at 18, 8) and a 32 x 24 viewBox svg whose foreignObject holds a 32 x 24 img in labelled members' icon slots. A119: an svg without a viewBox is not scaled by the group. Geometry only; no pixel or manual check.",
}), async ({ page }) => {
  const button = await fixture(page);
  const measure = () => page.evaluate(() => {
    const rect = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
    const [bx, by, bw, bh] = rect(document.querySelector(".own-glyph-bare"));
    const [ax, ay, aw, ah] = rect(document.querySelector(".own-glyph-bare-art"));
    const [ox, oy, ow, oh] = rect(document.querySelector(".own-glyph-foreign"));
    const [ix, iy, iw, ih] = rect(document.querySelector(".own-foreign-img"));
    return { bare: [bw, bh], art: [ax - bx, ay - by, aw, ah], inner: [iw, ih], innerCentred: [ix - ox, iy - oy, ow, oh] };
  });
  const expected = { bare: [32, 24], art: [18, 8, 12, 8], inner: [16, 12], innerCentred: [0, 2, 16, 16] };
  await page.mouse.click(1, 1);
  expect.soft(await measure(), "at rest").toEqual(expected);
  for (const name of ["Bare", "Inner"]) {
    await button(name).focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await ring(button(name), "-3px");
    expect.soft(await measure(), `${name} focused`).toEqual(expected);
  }
});

test("in a grouped labelled member, an svg two wrappers deep, an img in a picture and a kit J3Icon at size 24 draw within 16 px and keep the member at 22 px on keyboard focus, and a hidden slot wrapper stays hidden (#473 review a3)", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["button", "custom-icon", "text-scale-0.8", "text-scale-1", "text-scale-1.15", "text-scale-1.3"],
  states: ["default", "focus-visible"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, root font-size 12.8, 16, 18.4 and 20.8 px. The Deep slot icons group puts span > span > 24 px viewBox svg, span > picture > 32 x 24 img, J3Icon name save size 24, and a hidden span holding an svg in labelled members' icon slots. Geometry and computed display only; no pixel or manual check.",
}), async ({ page }) => {
  const button = await fixture(page);
  const graphic = { Deep: ".own-glyph-deep", Picture: ".own-picture-img", Kit: ".own-kit-icon" };
  const measure = name => button(name).evaluate((el, selector) => {
    const row = el.parentElement.getBoundingClientRect(), own = el.getBoundingClientRect();
    const box = el.querySelector(selector).getBoundingClientRect();
    return { top: own.top - row.top, height: own.height, icon: [box.width, box.height] };
  }, graphic[name]);
  for (const scale of [0.8, 1, 1.15, 1.3]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    for (const name of ["Deep", "Picture", "Kit"]) {
      await page.mouse.click(1, 1);
      const rest = await measure(name);
      expect.soft(rest, `${name} at ${scale}`).toEqual({ top: 1, height: 22, icon: [16, 16] });
      await button(name).focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await ring(button(name), "-3px");
      expect.soft(await measure(name), `${name} focused at ${scale}`).toEqual(rest);
    }
  }
  const hidden = page.locator(".own-hidden");
  await expect(hidden).toHaveCSS("display", "none");
  expect(await hidden.evaluate(el => el.querySelector("svg").getBoundingClientRect().width)).toBe(0);
});

test("in a grouped labelled member, an icon and text sharing a wrapper stay on one line and keep the member at 22 px on keyboard focus (#473 review a4)", verification({
  component: "j3buttongroup", category: "keyboard", variants: ["button", "custom-icon", "text-scale-0.8", "text-scale-1", "text-scale-1.15", "text-scale-1.3"],
  states: ["default", "focus-visible"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, root font-size 12.8, 16, 18.4 and 20.8 px. The Mixed and registry icons group puts span > span > (12 px viewBox svg, text) and span > span > (J3Icon size 12, text) in labelled members' icon slots. Geometry only; no pixel or manual check.",
}), async ({ page }) => {
  await fixture(page);
  // The wrapper's text joins the accessible name, so the members are found by their label text.
  const button = name => page.locator(".j3-button", { has: page.locator(".j3-button-text", { hasText: new RegExp(`^${name}$`) }) });
  const measure = name => button(name).evaluate(el => {
    const row = el.parentElement.getBoundingClientRect(), own = el.getBoundingClientRect();
    const glyph = el.querySelector(".own-mixed-glyph").getBoundingClientRect();
    const text = [...el.querySelector(".own-mixed-svg, .own-mixed-icon").childNodes].find(n => n.nodeType === 3);
    const range = document.createRange(); range.selectNodeContents(text);
    const t = range.getBoundingClientRect();
    return { top: own.top - row.top, height: own.height, glyph: [glyph.width, glyph.height], textBeside: t.left >= glyph.right && t.top < glyph.bottom && t.bottom > glyph.top };
  });
  for (const scale of [0.8, 1, 1.15, 1.3]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, 16 * scale);
    for (const name of ["MixedSvg", "MixedIcon"]) {
      await page.mouse.click(1, 1);
      const rest = await measure(name);
      expect.soft(rest, `${name} at ${scale}`).toEqual({ top: 1, height: 22, glyph: [12, 12], textBeside: true });
      await button(name).focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await ring(button(name), "-3px");
      expect.soft(await measure(name), `${name} focused at ${scale}`).toEqual(rest);
    }
  }
});

test("in a grouped labelled member, a registry J3Icon whose svg has no viewBox keeps its size and art, and a J3Icon inside an svg's foreignObject scales only with that svg (#473 review a4, A119)", verification({
  component: "j3buttongroup", category: "rendering", variants: ["button", "custom-icon"],
  states: ["default"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, default root font-size. J3Provider.icons registers a 24 px svg with no viewBox (a 6 x 8 rect at 18, 8) used as J3Icon size 24; a J3Icon size 24 sits in the foreignObject of a 32 x 24 svg with and without a viewBox. A119: an svg without a viewBox is not scaled by the group. Geometry only; no pixel or manual check.",
}), async ({ page }) => {
  await fixture(page);
  const box = selector => page.locator(selector).evaluate(el => { const r = el.getBoundingClientRect(); return [r.width, r.height]; });
  const art = await page.locator(".own-registry-svg").evaluate(svg => {
    const s = svg.getBoundingClientRect(), a = svg.querySelector(".own-registry-art").getBoundingClientRect();
    return [a.left - s.left, a.top - s.top, a.width, a.height];
  });
  expect.soft(await box(".own-registry"), "registry holder").toEqual([24, 24]);
  expect.soft(await box(".own-registry-svg"), "registry svg").toEqual([24, 24]);
  expect.soft(art, "registry art").toEqual([18, 8, 6, 8]);
  expect.soft(await box(".own-foreign-icon"), "J3Icon in a viewBox svg").toEqual([12, 12]);
  expect.soft(await box(".own-foreign-bare-icon"), "J3Icon in an svg without a viewBox").toEqual([24, 24]);
});

test("an icon-only grouped member keeps its own slot icon size; the 16 px cap is for labelled members only (#473, Analyst check)", verification({
  component: "j3buttongroup", category: "rendering", variants: ["button", "custom-icon", "icon-only"],
  states: ["default"],
  note: "Chromium at the configured desktop (1280 CSS px) and narrow (360 CSS px) viewports, default root font-size. The Large icon-only member group puts a 24 px svg in an icon-only member's icon slot. Geometry only; no manual check.",
}), async ({ page }) => {
  await fixture(page);
  const member = page.getByRole("button", { name: "Big only" });
  const box = await member.evaluate(el => {
    const own = el.getBoundingClientRect(), icon = el.querySelector(".own-glyph-icon-only").getBoundingClientRect();
    return { member: [own.width, own.height], icon: [icon.width, icon.height] };
  });
  expect(box).toEqual({ member: [32, 32], icon: [24, 24] });
});

test.describe("narrow touch viewport", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } });
  test("swiping a long group scrolls the actions within the frame", verification({
    component: "j3buttongroup", category: "rendering", variants: ["long", "touch"],
    states: ["default"],
    note: "Chromium emulated touch swipe across the row at 320 CSS px. No physical device check.",
  }), async ({ page }) => {
    await fixture(page);
    const row = page.getByRole("group", { name: "Orders" });
    const box = await row.boundingBox();
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 260, y }] });
    for (let x = 240; x >= 60; x -= 20) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
    await expect.poll(() => row.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
});

test("grouped labels reserve bold width without repeating their accessible names", verification({
  component: "j3togglebutton", category: "rendering", variants: ["label", "slot"],
  states: ["off", "on"],
  note: "Chromium with a proportional fallback, comparing both toggle boxes and the following action.",
}), async ({ page }) => {
  const button = await fixture(page);
  const pins = page.getByRole("group", { name: "Pins" });
  const boxes = () => pins.getByRole("button").evaluateAll(buttons => buttons.map(el => {
    const { x, width } = el.getBoundingClientRect();
    return { x, width };
  }));
  const before = await boxes();
  await button("Pin draft").click();
  for (const name of ["Pin draft", "Pin message"]) {
    await expect(button(name)).toHaveAttribute("aria-pressed", "true");
    await expect(button(name)).toHaveCSS("font-weight", "700");
  }
  expect(await boxes()).toEqual(before);
});

test("a pressed primary keeps its group fill at rest", verification({
  component: "j3togglebutton", category: "appearance", variants: ["primary", "grouped"],
  states: ["on"],
  note: "Chromium at rest outside the docs containers, with and without a joined row.",
}), async ({ page }) => {
  const button = await fixture(page);
  const token = name => page.evaluate(name => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.color = "var(--color-v5-" + name + ")";
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);
  await expect(button("Share")).toHaveCSS("background-color", await token("hover"));
  await expect(button("Publish")).toHaveCSS("border-width", "0px");
  await expect(button("Publish")).toHaveCSS("background-color", await token("primary"));
});

test("unfilled disabled members retain both adjoining dividers", verification({
  component: "j3buttongroup", category: "appearance", variants: ["primary", "toggle"],
  states: ["disabled", "on", "hover"],
  note: "Chromium computed divider opacity around adjacent disabled members at rest and under the pointer.",
}), async ({ page }) => {
  const button = await fixture(page);
  const seams = () => page.getByRole("group", { name: "Read only" }).getByRole("button")
    .evaluateAll(buttons => buttons.slice(1).map(el => getComputedStyle(el, "::before").opacity));
  await expect.poll(seams).toEqual(["1", "1", "1"]);
  await button("Fixed").hover();
  await expect.poll(seams).toEqual(["1", "1", "1"]);
});
