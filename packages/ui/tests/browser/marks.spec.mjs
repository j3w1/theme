import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");

// v1.38 final cascade computed values measured in Chromium on docs-site-v1.38.html#j3platformmark.
const V138 = {
  north: "rgb(255, 162, 167)",
  east: "rgb(7, 193, 96)",
  studio: "rgb(217, 166, 255)",
  aliwangwang: "rgb(22, 117, 203)",
  telegram: "rgb(38, 165, 228)",
  wechat: "rgb(7, 193, 96)",
  active: "rgb(229, 57, 53)",
  text: "rgb(233, 148, 153)",
  white: "rgb(255, 255, 255)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/marks.ts").then(() => undefined));
  const root = page.locator("#marks");
  await expect(root.locator("#mark-north")).toBeVisible();
  return root;
};

const styleOf = (locator, properties) => locator.evaluate((el, properties) => {
  const style = getComputedStyle(el);
  return Object.fromEntries(properties.map((name) => [name, style.getPropertyValue(name)]));
}, properties);

test("J3PlatformMark matches v1.38 computed styles for registered, pre-registered aliwangwang, brand on/off, and B&W marks", verification({
  component: "j3platformmark", category: "appearance",
  states: ["brand-on", "brand-off", "black-and-white", "fallback"],
  variants: ["registered", "aliwangwang", "built-in", "size"],
  note: "Chromium computed style check against v1.38 final cascade (.j3-platform, A15) covering registered masks, pre-registered aliwangwang isolation, built-in brand on/off, white-only marks, j3w1 dots, and grid fallback.",
}), async ({ page }) => {
  const root = await fixture(page);
  const markProps = [
    "display", "place-items", "width", "height", "isolation", "font-size",
    "color", "background-color", "mask-repeat", "mask-position", "mask-size",
    "opacity", "filter", "mix-blend-mode",
  ];

  expect(await styleOf(root.locator("#mark-north"), markProps)).toEqual({
    display: "grid",
    "place-items": "center",
    width: "16px",
    height: "16px",
    isolation: "isolate",
    "font-size": "12px",
    color: V138.north,
    "background-color": V138.north,
    "mask-repeat": "no-repeat",
    "mask-position": "50% 50%",
    "mask-size": "contain",
    opacity: "1",
    filter: "none",
    "mix-blend-mode": "normal",
  });

  await expect(root.locator("#mark-east")).toHaveCSS("background-color", V138.east);
  await expect(root.locator("#mark-studio")).toHaveCSS("background-color", V138.studio);
  await expect(root.locator("#mark-aliwangwang")).toHaveCSS("background-color", V138.aliwangwang);
  await expect(root.locator("#mark-aliwangwang")).toHaveCSS("isolation", "isolate");
  await expect(root.locator("#mark-aliwangwang")).toHaveCSS("opacity", "1");
  // Brand off switches masked aliwangwang to surrounding theme currentColor (J3Chip text colour).
  await expect(root.locator("#mark-aliwang-mono")).toHaveCount(0);
  await expect(root.locator("#mark-aliwangwang-mono")).toHaveCSS("background-color", V138.text);

  // Built-in brand on vs off.
  await expect(root.locator("#mark-telegram-on > svg")).toHaveCSS("color", V138.telegram);
  await expect(root.locator("#mark-telegram-off > svg")).toHaveCSS("color", V138.text);
  await expect(root.locator("#mark-wechat-on > svg")).toHaveCSS("color", V138.wechat);
  await expect(root.locator("#mark-wechat-off > svg")).toHaveCSS("color", V138.text);
  await expect(root.locator("#mark-tmall-16 > svg")).toHaveCSS("color", V138.active);
  await expect(root.locator("#mark-tmall-16 > svg")).toHaveAttribute("viewBox", "19 25 110 53");
  await expect(root.locator("#mark-tmall-24 > svg")).toHaveAttribute("viewBox", "19 25 110 75");
  await expect(root.locator("#mark-tmall-24")).toHaveCSS("width", "24px");
  await expect(root.locator("#mark-tmall-24")).toHaveCSS("height", "24px");

  // Black-and-white marks stay white even when brand is false.
  for (const name of ["tiktok", "apple", "x", "github", "ios", "apple-pay"]) {
    const pathEl = root.locator(`#mark-bw-${name} > svg > path`).first();
    await expect(pathEl, `${name} stays white`).toHaveCSS("fill", V138.white);
  }

  // j3w1 keeps active-red dots when brand is false while letters take theme currentColor.
  const j3OffPaths = root.locator("#mark-j3w1-off > svg > path");
  await expect(j3OffPaths.nth(0)).toHaveCSS("fill", V138.text);
  await expect(j3OffPaths.nth(4)).toHaveCSS("fill", V138.active);
  await expect(j3OffPaths.nth(5)).toHaveCSS("fill", V138.active);

  // Unknown mark falls back to J3Icon grid; unnamed mark is aria-hidden.
  await expect(root.locator("#mark-unknown")).toHaveAttribute("role", "img");
  await expect(root.locator("#mark-unknown")).toHaveAttribute("aria-label", "not-a-brand");
  await expect(root.locator('#mark-unknown > [data-j3-cmp="J3Icon"]')).toHaveCount(1);
  await expect(root.locator("#mark-empty")).toHaveAttribute("aria-hidden", "true");
  await expect(root.locator("#mark-empty")).not.toHaveAttribute("role");
  await expect(root.locator("#mark-by-name")).toHaveAttribute("aria-label", "sol");
  await expect(root.locator("#mark-by-name")).toHaveCSS("width", "20px");
});

test("J3PlatformMark register completeness matches docs/brand-sources.md and produces zero horizontal overflow at 1440 and 412", verification({
  component: "j3platformmark", category: "reflow",
  states: ["brand-on"], variants: ["register-all-44", "viewport-1440", "viewport-412"],
  note: "Verifies all 44 marks from docs/brand-sources.md render without fallback and produce zero horizontal overflow at 1440 px and 412 px.",
}), async ({ page }) => {
  const register = readFileSync(path.join(repoRoot, "docs/brand-sources.md"), "utf8");
  const expectedMarks = [...register.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map((m) => m[1]);
  expect(expectedMarks.length).toBe(44);
  expect(register).toContain("Creative Commons Attribution 3.0");

  for (const width of [1440, 412]) {
    await page.setViewportSize({ width, height: 900 });
    const root = await fixture(page);
    const rendered = await root.locator("[data-register-mark]").evaluateAll((els) =>
      els.map((el) => ({
        name: el.getAttribute("data-register-mark"),
        hasFallback: Boolean(el.querySelector('[data-j3-cmp="J3Icon"]')),
        box: el.getBoundingClientRect().toJSON(),
      })),
    );
    expect(rendered.map((r) => r.name).sort()).toEqual([...expectedMarks].sort());
    for (const item of rendered) {
      expect(item.hasFallback, `${item.name} must not fall back`).toBe(false);
      expect(item.box.width, `${item.name} width`).toBe(16);
      expect(item.box.height, `${item.name} height`).toBe(16);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `zero horizontal overflow at ${width}px`).toBe(0);
  }
});

test("J3PlatformMark SSR markup has unique scoped SVG IDs and hydrates with zero errors or warnings", verification({
  component: "j3platformmark", category: "rendering",
  states: ["ssr", "hydrated"], variants: ["registered", "gradient", "cut-mask", "black-and-white", "fallback"],
  note: "Real renderToString + createSSRApp hydration in Chromium checking unique gradient/mask IDs and zero hydration warnings.",
}), async ({ page }) => {
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(msg.text());
  });

  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/marks-ssr.ts").then(() => undefined));

  const ssrIds = await page.evaluate(() => {
    const html = window.ssrHtml ?? "";
    return [...html.matchAll(/\bid="(j3-mark-[^"]+)"/g)].map((m) => m[1]);
  });
  expect(ssrIds.length).toBe(6);
  expect(new Set(ssrIds).size).toBe(ssrIds.length);

  await page.evaluate(() => window.hydrate());
  const hydrated = await page.evaluate(() => Boolean(window.ssrHydrated));
  expect(hydrated).toBe(true);
  await expect(page.locator("#ssr-aliwangwang")).toHaveCSS("background-color", V138.aliwangwang);
  await expect(page.locator("#ssr-github > svg > path")).toHaveCSS("fill", V138.white);
  await expect(page.locator('#ssr-unknown > [data-j3-cmp="J3Icon"]')).toHaveCount(1);
  expect(issues).toEqual([]);
});
