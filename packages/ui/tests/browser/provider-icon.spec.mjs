import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/provider-icon.ts").then(() => undefined));
  return page.locator("#provider-icons");
};

test("provider scopes keep editing available and reduce motion", verification({
  component: "j3provider", category: "appearance",
  states: ["chrome", "content", "reduced-motion"], variants: ["default"],
  note: "Chromium computed selection and motion styles in nested scopes. No manual keyboard or screen reader claim.",
}), async ({ page }) => {
  const root = await fixture(page);
  await expect(root.locator('[data-j3-cmp="J3Provider"]')).toHaveCount(2);
  await expect(root.getByText("Chrome")).toHaveCSS("user-select", "none");
  await expect(root.getByText("Content")).toHaveCSS("user-select", "text");
  await expect(root.locator("input")).toHaveCSS("user-select", "text");
  await expect(root.locator("code")).toHaveCSS("user-select", "all");
  const duration = await root.locator("p").evaluate(el => getComputedStyle(el).transitionDuration);
  expect(parseFloat(duration)).toBeLessThanOrEqual(0.00001);
});

test("decorative icons inherit their container colour, density, stroke and explicit size", verification({
  component: "j3icon", category: "appearance",
  states: ["default", "secondary", "active", "brand-off", "brand-on"], variants: ["default", "j3w1"],
  note: "Chromium computed styles and mark loading. J3Icon has no colour of its own: each container supplies the light icon, muted or active role, and brand mode adds only its class, so brand on and off in a heading container both resolve to heading. Stroke width is 1.8 user units of the 24-unit viewBox (D-051), not CSS pixels. No platform brand colours (C5) or manual accessibility coverage.",
}), async ({ page }) => {
  const root = await fixture(page);
  const icons = root.locator('[data-j3-cmp="J3Icon"]');
  await expect(icons).toHaveCount(6);
  const roles = ["--color-v5-icon", "--color-v5-muted", "--color-v5-active", "--color-v5-heading", "--color-v5-heading"];
  for (const [i, role] of roles.entries()) {
    const icon = icons.nth(i);
    await expect(icon).toHaveAttribute("aria-hidden", "true");
    const expected = await icon.evaluate((el, token) => {
      const probe = el.parentElement.appendChild(document.createElement("span"));
      probe.style.color = `var(${token})`;
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    }, role);
    await expect(icon).toHaveCSS("color", expected);
    const glyph = icon.locator("svg");
    await expect(glyph).toHaveAttribute("viewBox", "0 0 24 24");
    await expect(glyph).toHaveCSS("stroke", expected);
    // Chromium reports SVG user units with a px suffix; inside the 24-unit viewBox this is 1.8 units.
    await expect(glyph).toHaveCSS("stroke-width", "1.8px");
  }
  await expect(icons.nth(3)).not.toHaveClass(/j3-icon-brand/);
  await expect(icons.nth(4)).toHaveClass(/j3-icon-brand/);
  await expect(icons.first()).toHaveCSS("width", "12px");
  await root.evaluate(el => el.dataset.density = "comfortable");
  // The mode is removed: the attribute changes nothing.
  await expect(icons.first()).toHaveCSS("width", "12px");
  await expect(icons.nth(2)).toHaveCSS("width", "18px");
  const image = icons.last().locator("img");
  await image.evaluate(el => el.decode());
  await expect(image).toHaveCSS("height", "24px");
  // The mark keeps its 290 x 318 viewBox ratio with no added side margin.
  for (const box of [await icons.last().boundingBox(), await image.boundingBox()]) {
    expect(box.width).toBeCloseTo(24 * 290 / 318, 1);
  }
});

test("a hidden icon is not displayed, alone or in a wrapper inside a grouped button", verification({
  component: "j3icon", category: "appearance",
  states: ["hidden"], variants: ["default", "explicit-size", "j3w1"],
  note: "Chromium layout boxes with and without the hidden attribute. An icon without it keeps its box.",
}), async ({ page }) => {
  await fixture(page);
  const icons = page.locator("#hidden-icons");
  for (const id of ["alone", "sized", "mark", "grouped"]) {
    await expect(icons.locator(`#hidden-${id}`), id).toHaveCSS("display", "none");
    expect(await icons.locator(`#hidden-${id}`).boundingBox(), id).toBeNull();
  }
  await expect(icons.locator("#shown-icon")).toHaveCSS("display", "inline-flex");
  expect((await icons.locator("#shown-icon").boundingBox())?.width).toBe(18);
});

test("pull-request state icons carry default status colours, accessible labels and allow caller colour override", verification({
  component: "j3icon", category: "appearance",
  states: ["pr-draft", "pr-running", "pr-failed", "pr-ready", "pr-merged", "pr-closed", "override"], variants: ["default"],
  note: "Chromium computed colours, stroke width and role=img aria-label for the six D-109 PR state icons.",
}), async ({ page }) => {
  await fixture(page);
  const root = page.locator("#pr-icons");
  const tokenColour = token => root.evaluate((el, name) => {
    const probe = el.appendChild(document.createElement("span"));
    probe.style.color = `var(${name})`;
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
  const expected = [
    ["pr-draft", "--color-v5-muted", "Draft pull request"],
    ["pr-running", "--color-v5-gold", "Pull request checks running"],
    ["pr-failed", "--color-v5-danger", "Pull request checks failed"],
    ["pr-ready", "--color-v5-status-ok", "Pull request ready"],
    ["pr-merged", "--color-v5-status-merged", "Merged pull request"],
    ["pr-closed", "--color-v5-danger", "Closed pull request"],
  ];
  for (const [id, token, label] of expected) {
    const icon = root.locator(`#${id}`);
    const colour = await tokenColour(token);
    await expect(icon, id).not.toHaveAttribute("aria-hidden", "true");
    await expect(icon, id).toHaveCSS("color", colour);
    const glyph = icon.locator("svg");
    await expect(glyph, id).toHaveAttribute("viewBox", "0 0 24 24");
    await expect(glyph, id).toHaveAttribute("role", "img");
    await expect(glyph, id).toHaveAttribute("aria-label", label);
    await expect(glyph, id).toHaveCSS("stroke", colour);
    await expect(glyph, id).toHaveCSS("stroke-width", "1.8px");
  }
  const override = root.locator("#pr-override");
  const heading = await tokenColour("--color-v5-heading");
  await expect(override).toHaveCSS("color", heading);
  await expect(override.locator("svg")).toHaveCSS("stroke", heading);
});

test("role icons draw all seven distinct glyphs on the 24x24, 1.8 stroke grid in J3Icon and J3NodeChip (#1199)", verification({
  component: "j3icon", category: "appearance",
  states: ["director", "lead", "orchestrator", "reviewer", "scout", "analyst", "challenger"], variants: ["default", "node-chip"],
  note: "Chromium computed viewBox, 1.8 stroke width, filled director star paint, and pairwise distinct SVG paths across all seven roles in both J3Icon and J3NodeChip.",
}), async ({ page }) => {
  await fixture(page);
  const root = page.locator("#role-icons");
  const roles = ["director", "lead", "orchestrator", "reviewer", "scout", "analyst", "challenger"];
  const paths = new Set();
  for (const role of roles) {
    const icon = root.locator(`#role-icon-${role}`);
    const glyph = icon.locator("svg");
    const pathEl = glyph.locator("path");
    await expect(glyph, role).toHaveAttribute("viewBox", "0 0 24 24");
    await expect(glyph, role).toHaveCSS("stroke-width", "1.8px");
    const iconColor = await icon.evaluate((el) => getComputedStyle(el).color);
    const pathFill = await pathEl.evaluate((el) => getComputedStyle(el).fill);
    if (role === "director") {
      expect(pathFill, "director star is filled").toBe(iconColor);
    } else {
      expect(pathFill, `${role} icon is stroke-only`).toBe("none");
    }
    const d = await pathEl.getAttribute("d");
    expect(d, role).toBeTruthy();
    paths.add(d);

    const chipPath = root.locator(`#role-chip-${role} .j3-node-chip-glyph path`);
    await expect(chipPath, `chip ${role}`).toHaveAttribute("d", d);
  }
  expect(paths.size).toBe(7);
});
