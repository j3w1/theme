import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/cjk.ts").then(() => undefined));
  await expect(page.locator("#zh-button")).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
};

test("Chinese text draws in the J3 CJK face, 10 % wider than the system font alone, in Hack and in Inter text", verification({
  component: "j3provider", category: "appearance",
  states: ["rest"], variants: ["hack", "inter"],
  note: "Chromium with fonts/fonts.css. The same Chinese line at 20 px is measured in the token's own stack and in that stack without J3 CJK, which leaves the system's Chinese font at 100 % (A220). Needs one of the face's system fonts, such as Noto Sans CJK SC; without one the face cannot load and the test fails.",
}), async ({ page }) => {
  await fixture(page);
  const status = await page.evaluate(async () => {
    const faces = [...document.fonts].filter(face => face.family.replaceAll('"', "") === "J3 CJK");
    await Promise.allSettled(faces.map(face => face.load()));
    return faces.map(face => ({ status: face.status, weight: face.weight, size: face.sizeAdjust ?? null }));
  });
  expect(status).toHaveLength(1);
  expect(status[0].status, "one of the face's system fonts is installed").toBe("loaded");
  expect(status[0].weight).toBe("400 900");
  for (const id of ["hack", "inter"]) {
    const widths = await page.locator(`#${id}`).evaluate(el => {
      const width = () => el.getBoundingClientRect().width;
      const family = getComputedStyle(el).fontFamily;
      const face = width();
      el.style.fontFamily = family.replace('"J3 CJK", ', "");
      return { family, plain: getComputedStyle(el).fontFamily, face, system: width() };
    });
    expect(widths.family, id).toContain('"J3 CJK", ');
    expect(widths.plain, id).not.toContain("J3 CJK");
    expect(widths.face / widths.system, id).toBeCloseTo(1.1, 3);
  }
});

test("A Chinese page gets v1.38's 1.6 line height and small-text minimum, and a component's own line height still wins", verification({
  component: "j3provider", category: "appearance",
  states: ["rest"], variants: ["locale zh", "locale en"],
  note: "Chromium computed style for v1.38's :lang(zh) rules (html:2384-2385, A220) in the base layer. Its 1rem on the 13 px root is kept as calc(1rem * 0.8125), 13 px.",
}), async ({ page }) => {
  await fixture(page);
  await expect(page.locator("#en-text")).toHaveCSS("line-height", "18px");
  await expect(page.locator("#zh-text")).toHaveCSS("line-height", "20.8px");
  await expect(page.locator("#zh-small")).toHaveCSS("font-size", "13px");
  await expect(page.locator("#zh-small-body")).toHaveCSS("font-size", "13px");
  const button = page.locator("#zh-button");
  const heights = await button.evaluate(el => {
    const height = () => el.getBoundingClientRect().height;
    const zh = height();
    const provider = el.closest("[lang]");
    provider.lang = "en";
    return { zh, en: height() };
  });
  expect(heights.zh).toBe(heights.en);
});
