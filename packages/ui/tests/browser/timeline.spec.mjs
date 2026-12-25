import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const V138 = {
  text: "rgb(233, 148, 153)",
  heading: "rgb(244, 238, 238)",
  muted: "rgb(212, 134, 139)",
  edge: "rgb(152, 111, 114)",
  line: "rgb(72, 43, 43)",
  track: "rgb(36, 20, 20)",
  accent: "rgb(247, 63, 53)",
  moneyIn: "rgb(130, 217, 160)",
};

const fixture = async (page) => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/timeline.ts").then(() => undefined));
  const root = page.locator("#timeline-harness");
  await expect(root.locator("#tl-done")).toBeVisible();
  return root;
};

test("J3Timeline progress nodes, meta rows, stepper connectors and day lanes match v1.38 final cascade", verification({
  component: "j3timeline",
  category: "appearance",
  states: ["done", "current", "pending"],
  variants: ["progress", "meta", "stepper", "day"],
  note: "Chromium computed styles for J3Timeline Done, Current and Pending progress nodes (inventory C3 row 10), meta subgrid, horizontal stepper with connectors and bounded 24-hour day lanes on approved v5 tokens.",
}), async ({ page }) => {
  const root = await fixture(page);

  const done = root.locator("#tl-done > li");
  await expect(done).toHaveCSS("font-size", "13px");
  await expect(done).toHaveCSS("line-height", "18px");
  await expect(done).toHaveCSS("color", V138.text);
  const doneAfter = await done.evaluate((el) => {
    const s = getComputedStyle(el, "::after");
    return { content: s.content, color: s.color, borderColor: s.borderTopColor, width: s.width, height: s.height };
  });
  expect(doneAfter).toEqual({
    content: '"✓"',
    color: V138.moneyIn,
    borderColor: V138.moneyIn,
    width: "10px",
    height: "10px",
  });

  const current = root.locator("#tl-current > li");
  await expect(current).toHaveAttribute("aria-current", "step");
  await expect(current).toHaveCSS("color", V138.heading);
  await expect(current).toHaveCSS("font-weight", "700");
  const currentAfter = await current.evaluate((el) => {
    const s = getComputedStyle(el, "::after");
    return { backgroundColor: s.backgroundColor, borderColor: s.borderTopColor, width: s.width, height: s.height };
  });
  expect(currentAfter).toEqual({
    backgroundColor: V138.accent,
    borderColor: V138.accent,
    width: "10px",
    height: "10px",
  });

  const pending = root.locator("#tl-pending > li");
  await expect(pending).toHaveCSS("color", V138.muted);
  const pendingAfter = await pending.evaluate((el) => {
    const s = getComputedStyle(el, "::after");
    return { borderColor: s.borderTopColor, width: s.width, height: s.height };
  });
  expect(pendingAfter).toEqual({ borderColor: V138.edge, width: "10px", height: "10px" });

  // Meta row styling and non-bold status chip on current step.
  const metaRow = root.locator("#tl-meta > li").nth(1);
  await expect(metaRow.locator(".j3-timeline-meta")).toHaveCSS("color", V138.muted);
  await expect(metaRow.locator(".j3-timeline-meta")).toHaveCSS("font-size", "11px");
  await expect(metaRow.locator(".j3-status")).toHaveCSS("font-weight", "400");

  // A finished step before the current one: tick without a ring in a list, with a ring in the stepper (A364).
  const node = (selector) => root.locator(selector).evaluate((el) => {
    const s = getComputedStyle(el, "::after");
    return { content: s.content, ring: s.borderTopWidth, lineHeight: s.lineHeight };
  });
  expect(await node("#tl-meta > li:first-child")).toEqual({ content: '"✓"', ring: "0px", lineHeight: "10px" });
  expect(await node("#tl-stepper > li:first-child")).toEqual({ content: '"✓"', ring: "1px", lineHeight: "10px" });
  expect(await node("#tl-done > li")).toMatchObject({ content: '"✓"', ring: "1px" });

  // Horizontal stepper connectors and day-lane bar geometry.
  const stepper = root.locator("#tl-stepper");
  await expect(stepper).toHaveCSS("display", "flex");
  await expect(stepper.locator("li").nth(0)).toHaveCSS("padding-left", "18px");
  await expect(stepper.locator("li").nth(1)).toHaveCSS("padding-left", "16px");
  const connector = await stepper.locator("li").nth(1).evaluate((el) => {
    const s = getComputedStyle(el, "::before");
    return { width: s.width, borderTopColor: s.borderTopColor, borderTopWidth: s.borderTopWidth };
  });
  expect(connector).toEqual({ width: "26px", borderTopColor: V138.line, borderTopWidth: "1px" });

  const dayLane = root.locator("#tl-day .j3-timeline-day-lane").first();
  await expect(dayLane).toHaveCSS("background-color", V138.track);
  await expect(dayLane).toHaveCSS("height", "4px");
  await expect(dayLane.locator(".j3-timeline-day-bar")).toHaveCSS("background-color", V138.accent);
});

test("J3Timeline reflows without horizontal overflow at 1440, 412 and 320 px and at 200% text scale", verification({
  component: "j3timeline",
  category: "reflow",
  states: ["done", "current", "pending"],
  variants: ["progress", "meta", "stepper", "day"],
  note: "Chromium viewport reflow at 1440, 412 and 320 px plus 200% root text scale confirming zero horizontal overflow, and the row gap of a stepper that wraps.",
}), async ({ page }) => {
  await fixture(page);
  for (const width of [1440, 412, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
  // A stepper that wraps keeps its own 8 px between the rows (A377).
  await page.setViewportSize({ width: 412, height: 900 });
  const rows = await page.locator("#tl-wrap > li").evaluateAll((items) => items.map((item) => {
    const box = item.getBoundingClientRect();
    return { top: box.top, bottom: box.bottom };
  }));
  expect(rows.map((row) => row.top > rows[0].top)).toEqual([false, false, false, true]);
  expect(rows[3].top - rows[0].bottom).toBeCloseTo(8, 1);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "32px"; });
  const scaledOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(scaledOverflow, "overflow at 320px / 200% text").toBeLessThanOrEqual(0);
});
