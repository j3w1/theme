import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V5 = {
  raised: "rgb(7, 3, 3)",
  dataRule: "rgb(36, 20, 20)",
  select: "rgb(66, 15, 12)",
  itemTitle: "rgb(233, 148, 153)",
  subtle: "rgb(166, 106, 110)",
  muted: "rgb(189, 120, 125)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/document-gallery.ts").then(() => undefined));
  const root = page.locator("#document-gallery-fixture");
  await expect(root.locator("#gallery-main")).toBeVisible();
  return root;
};

test("J3DocumentCard and J3DocumentGallery match v5 roles, press-and-hold redaction, and keyboard navigation", verification({
  component: "j3documentgallery",
  category: "keyboard",
  states: ["redacted-default", "selected", "superseded", "list", "grid-multi-select"],
  variants: ["grid", "list"],
  note: "Chromium computed styles for D-073 viewer data-rule, color.v5.raised, color.v5.select, press-and-hold redaction reveal restoring on release, and gallery ArrowRight + Enter keyboard journey.",
}), async ({ page }) => {
  const root = await fixture(page);

  const defaultCard = root.locator('[data-test="card-default"]');
  await expect(defaultCard.locator(".j3-doc-card-thumb")).toHaveCSS("background-color", V5.raised);
  await expect(defaultCard.locator(".j3-doc-card-thumb")).toHaveCSS("border-bottom-color", V5.dataRule);
  await expect(defaultCard.locator(".j3-doc-card-title")).toHaveCSS("color", V5.itemTitle);
  await expect(defaultCard.locator(".j3-doc-card-meta")).toHaveCSS("color", V5.subtle);

  const selectedCard = root.locator('[data-test="card-selected"]');
  await expect(selectedCard).toHaveCSS("background-color", V5.select);
  await expect(selectedCard.locator(".j3-doc-card-meta")).toHaveCSS("color", V5.muted);

  // Press-and-hold redaction reveal removes blur only while held.
  const img = defaultCard.locator(".j3-doc-card-img");
  const reveal = defaultCard.locator("button.j3-doc-card-redact");
  await expect(img).toHaveClass(/j3-doc-card-img--blurred/);
  await reveal.focus();
  await page.keyboard.down("Space");
  await expect(img).not.toHaveClass(/j3-doc-card-img--blurred/);
  await page.keyboard.up("Space");
  await expect(img).toHaveClass(/j3-doc-card-img--blurred/);

  // Gallery keyboard ArrowRight moves focus to the next card and Enter opens it.
  const gallery = root.locator("#gallery-main");
  await expect(gallery.locator(".j3-doc-gallery-scroll")).toHaveCSS("border-top-color", V5.dataRule);
  const firstCard = gallery.locator(".j3-doc-card").first();
  await firstCard.focus();
  await page.keyboard.press("ArrowRight");
  const secondCard = gallery.locator(".j3-doc-card").nth(1);
  await expect(secondCard).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(root.locator("#doc-open-log")).toHaveText('["doc-w15"]');

  // Selecting superseded doc-st1 lifts its revision text from subtle to muted on the select fill (D-102).
  const supersededCard = gallery.locator(".j3-doc-card").nth(2);
  await expect(supersededCard.locator(".j3-doc-card-revision > small")).toHaveCSS("color", V5.subtle);
  await supersededCard.locator(".j3-doc-card-check .j3-checkbox-control").click();
  await expect(supersededCard).toHaveCSS("background-color", V5.select);
  await expect(supersededCard.locator(".j3-doc-card-revision > small")).toHaveCSS("color", V5.muted);
});

test("J3DocumentCard and J3DocumentGallery have zero horizontal overflow at 1440 px and 412 px and hydrate SSR cleanly", verification({
  component: "j3documentcard",
  category: "reflow",
  states: ["desktop-1440", "mobile-412", "ssr-hydrate"],
  variants: ["grid", "list"],
  note: "Chromium 1440 px and 412 px reflow with zero horizontal overflow, plus SSR hydration with zero console/page errors or warnings.",
}), async ({ browser }) => {
  for (const width of [1440, 412]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    try {
      await fixture(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `zero horizontal overflow at ${width} px`).toBeLessThanOrEqual(0);
    } finally {
      await context.close();
    }
  }

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") errors.push(`${msg.type()}: ${msg.text()}`);
  });
  try {
    await page.goto("/tests/browser/harness.html");
    await page.evaluate(() => import("/tests/browser/document-gallery-ssr.ts").then(() => undefined));
    await page.evaluate(() => (window).hydrate());
    await expect(page.locator('[data-test="ssr-doc-card"]')).toBeVisible();
    await expect(page.locator("#ssr-doc-gallery")).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
