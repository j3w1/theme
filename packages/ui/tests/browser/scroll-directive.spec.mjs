import { expect, test } from "../../../../tests/browser/evidence-fixture.mjs";
import { verification } from "../../../../tests/browser/verification.mjs";

const fixture = async page => {
  await page.goto("/tests/browser/harness.html");
  await page.evaluate(() => import("/tests/browser/scroll-directive.ts").then(() => undefined));
  const root = page.locator("#scroll-directive");
  await expect(root.locator("#log + .j3-scroll-overlay .j3-scroll-area-thumb")).toHaveCount(1);
  return root;
};
const rect = locator => locator.evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });

test("v-j3-scroll draws the j3w1 bar over its element without a wrapper or any layout change", verification({
  component: "j3scrollarea", category: "structure",
  states: ["rest"], variants: ["v-j3-scroll"],
  note: "Chromium: a bordered, padded overflow auto box with the directive beside an identical box without it, in a flex row with a gap. The overlay is the element's next sibling, placed over its padding box; the element and its neighbour keep the same geometry as the control row.",
}), async ({ page }) => {
  const root = await fixture(page);
  const log = root.locator("#log");
  const plain = root.locator("#plain");
  expect(await log.evaluate(el => [el.parentElement.id, el.nextElementSibling.className, el.classList.contains("j3-scroll")]))
    .toEqual(["log-row", "j3-scroll-overlay", true]);
  expect(await log.evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("none");
  expect(await plain.evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("auto");
  const [a, b] = [await rect(log), await rect(plain)];
  expect({ x: a.x, width: a.width, height: a.height }).toEqual({ x: b.x, width: b.width, height: b.height });
  expect((await rect(root.locator("#log-after"))).x).toBe((await rect(root.locator("#plain-after"))).x);
  for (const id of ["log", "odd"]) {
    const gutter = await rect(root.locator(`#${id} + .j3-scroll-overlay > .j3-scroll-area-gutter`));
    const inner = await root.locator("#" + id).evaluate(el => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const b = side => parseFloat(s.getPropertyValue(`border-${side}-width`));
      return { top: r.top + b("top"), right: r.right - b("right"), bottom: r.bottom - b("bottom") };
    });
    expect({ top: gutter.y, right: gutter.x + gutter.width, bottom: gutter.y + gutter.height }).toEqual(inner);
  }
  expect(await root.locator("#log + .j3-scroll-overlay > .j3-scroll-area-gutter").count()).toBe(1);
  expect(await root.locator("#wide + .j3-scroll-overlay > .j3-scroll-area-gutter--across").count()).toBe(1);
  expect(await root.locator("#wide + .j3-scroll-overlay > .j3-scroll-area-gutter").count()).toBe(1);
  expect(await root.locator("#short + .j3-scroll-overlay > .j3-scroll-area-gutter").count()).toBe(0);
});

test("the directive's bar shows on hover and scrolls its element by drag, page and wheel, like J3ScrollArea", verification({
  component: "j3scrollarea", category: "keyboard",
  states: ["hover", "expanded", "dragging"], variants: ["v-j3-scroll"],
  note: "Chromium with a real mouse: hover over the element shows the indicator, the gutter widens, dragging the thumb, pressing the gutter below it and a wheel on the gutter each scroll the element itself.",
}), async ({ page }) => {
  const root = await fixture(page);
  const log = root.locator("#log");
  const gutter = root.locator("#log + .j3-scroll-overlay > .j3-scroll-area-gutter");
  const box = await rect(log);
  await page.mouse.move(box.x + 50, box.y + 50);
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--shown/);
  const g = await rect(gutter);
  await page.mouse.move(g.x + g.width / 2, g.y + 20);
  await expect(gutter).toHaveClass(/j3-scroll-area-gutter--expanded/);
  const thumb = await rect(gutter.locator(".j3-scroll-area-thumb"));
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 5);
  await page.mouse.down();
  await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + 45, { steps: 4 });
  await page.mouse.up();
  const dragged = await log.evaluate(el => el.scrollTop);
  expect(dragged).toBeGreaterThan(100);
  await page.mouse.click(g.x + g.width / 2, g.y + g.height - 15);
  const paged = await log.evaluate(el => el.scrollTop);
  expect(paged).toBeGreaterThan(dragged);
  await log.evaluate(el => (el.scrollTop = 0));
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => log.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.mouse.move(box.x + box.width + 300, box.y + 50);
  await expect(gutter).not.toHaveClass(/j3-scroll-area-gutter--shown/, { timeout: 3000 });
});

test("the overlay of an element as wide as its page or pane never widens it when the window gets narrower, even before it is placed again", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["rest"], variants: ["v-j3-scroll"],
  note: "Chromium page width at 800 px right after 1440 px, with every ResizeObserver callback held back, for an element as wide as the page, and the same for a bordered pane of 480.24 px that gets 266.8 px wide. Then the bars of both and of a 200 px element are back over their elements, the last one also while the page is only 150 px wide and after it is 800 px again. No claim about what is painted in between.",
}), async ({ page }) => {
  await page.addInitScript(() => {
    const Native = window.ResizeObserver;
    window.ResizeObserver = class extends Native {
      constructor(callback) { super((...args) => { if (!window.holdResize) callback(...args); }); }
    };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  const root = await fixture(page);
  const thumb = root.locator("#full + .j3-scroll-overlay .j3-scroll-area-thumb");
  await expect(thumb).toHaveCount(1);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => { window.holdResize = true; });
  await page.setViewportSize({ width: 800, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "overflow at 800 px").toBeLessThanOrEqual(0);
  expect(await root.locator("#pane").evaluate(el => el.scrollWidth - el.clientWidth), "overflow in the pane").toBeLessThanOrEqual(0);

  await page.evaluate(() => { window.holdResize = false; });
  const ends = async (id, side) => {
    // At its top left: the shown bar covers the middle of an element of one line.
    await root.locator("#" + id).hover({ position: { x: 10, y: 2 } });
    const inner = await root.locator("#" + id).evaluate(el => { const r = el.getBoundingClientRect(); return r.right - parseFloat(getComputedStyle(el).borderRightWidth); });
    const gutter = root.locator(`#${id} + .j3-scroll-overlay > .j3-scroll-area-gutter${side}`);
    await expect.poll(async () => { const r = await rect(gutter); return Math.abs(r.x + r.width - inner); }, { message: `${id}: the bar ends where its element ends, to the layout unit` }).toBeLessThanOrEqual(1 / 64 + 0.001);
  };
  await ends("full", "--across");
  await ends("held", "--across");
  await ends("log", "");
  // A 200 px element that sticks out of a 150 px page keeps its whole bar, and widens nothing once there is room again.
  await page.setViewportSize({ width: 150, height: 900 });
  await ends("log", "");
  // Away from it, and its bar hidden: a shown bar is placed again in every frame.
  const over = await rect(root.locator("#log"));
  await page.mouse.move(10, over.y > 20 ? over.y - 10 : over.y + over.height + 10);
  await expect(root.locator("#log + .j3-scroll-overlay > .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)")).not.toHaveClass(/j3-scroll-area-gutter--shown/, { timeout: 3000 });
  await page.setViewportSize({ width: 800, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "overflow back at 800 px").toBeLessThanOrEqual(0);
  await ends("log", "");
});

test("unmounting the element removes the overlay and nothing is left behind", verification({
  component: "j3scrollarea", category: "structure",
  states: ["unmounted"], variants: ["v-j3-scroll"],
  note: "Chromium: the element is removed by a reactive toggle; its overlay host goes with it.",
}), async ({ page }) => {
  const root = await fixture(page);
  await page.evaluate(() => (window.directiveShown.value = false));
  await expect(root.locator("#log")).toHaveCount(0);
  await expect(root.locator("#log-row > .j3-scroll-overlay")).toHaveCount(0);
  expect(await root.locator("#log-row").evaluate(el => [...el.children].map(c => c.id))).toEqual(["log-after"]);
});

test("forced colours keep the system bar on the directive's element and draw no overlay", verification({
  component: "j3scrollarea", category: "appearance",
  states: ["forced-colors"], variants: ["v-j3-scroll"],
  note: "Chromium forced-colors emulation; the native bar itself cannot be measured headless, so the check is its computed scrollbar-width and the hidden gutters.",
}), async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const root = await fixture(page);
  expect(await root.locator("#log").evaluate(el => getComputedStyle(el).scrollbarWidth)).toBe("auto");
  await expect(root.locator("#log + .j3-scroll-overlay > .j3-scroll-area-gutter")).toBeHidden();
});

const cases = async page => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" || message.type() === "warning") errors.push(message.text()); });
  const root = await fixture(page);
  const set = (key, value) => page.evaluate(([key, value]) => { window.directiveCases[key] = value; }, [key, value]);
  return { root: page.locator("#scroll-directive-cases"), set, errors, outer: root };
};
const overlayOf = (root, id) => root.locator(`#${id} + .j3-scroll-overlay`);
/** The vertical gutter's box against the element's padding box. */
const aligned = async (root, id) => {
  const gutter = await rect(overlayOf(root, id).locator("> .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)"));
  const inner = await root.locator("#" + id).evaluate(el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return { top: r.top + parseFloat(s.borderTopWidth), right: r.right - parseFloat(s.borderRightWidth) };
  });
  return { top: gutter.y - inner.top, right: gutter.x + gutter.width - inner.right };
};
const show = async (page, root, id) => {
  await root.locator("#" + id).evaluate(el => el.scrollIntoView({ block: "center" }));
  const box = await rect(root.locator("#" + id));
  await page.mouse.move(box.x + 30, box.y + 30);
  await expect(overlayOf(root, id).locator("> .j3-scroll-area-gutter").first()).toHaveClass(/j3-scroll-area-gutter--shown/);
};

test("compiled v-if, v-else and Transition around a v-j3-scroll element patch cleanly and leave no overlay behind", verification({
  component: "j3scrollarea", category: "structure",
  states: ["unmounted", "remounted"], variants: ["v-j3-scroll", "v-if", "v-else", "transition"],
  note: "Chromium with an SFC template compiled by Vite: toggling a v-if/v-else pair and a v-if inside Transition twice, with no page error or Vue warning.",
}), async ({ page }) => {
  const { root, set, errors } = await cases(page);
  await set("shown", false);
  await expect(root.locator("#branch-else")).toBeVisible();
  await expect(root.locator("#fade")).toHaveCount(0);
  expect(await root.locator("#branch-row").evaluate(el => [...el.children].map(c => c.id))).toEqual(["branch-else", "branch-tail"]);
  expect(await root.locator("#fade-row .j3-scroll-overlay").count()).toBe(0);
  await set("shown", true);
  await expect(overlayOf(root, "branch").locator(".j3-scroll-area-thumb")).toHaveCount(1);
  expect(await root.locator("#branch-row").evaluate(el => [...el.children].map(c => c.id || c.className))).toEqual(["branch", "j3-scroll-overlay", "branch-tail"]);
  await expect(overlayOf(root, "fade")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("the overlay follows its element through a layout shift and a keyed reorder, and a stale one never takes a press", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["layout-shift", "reorder"], variants: ["v-j3-scroll"],
  note: "Chromium, compiled template: an 80 px block inserted above the element, then a keyed v-for reversed. The hidden overlay is inert; shown, it is beside and over its own element.",
}), async ({ page }) => {
  const { root, set, errors } = await cases(page);
  // Without scroll anchoring the insert really moves the element under a still viewport.
  await page.addStyleTag({ content: "html { overflow-anchor: none; }" });
  await root.locator("#shift-row").evaluate(el => el.scrollIntoView({ block: "start" }));
  const before = await rect(overlayOf(root, "shift").locator("> .j3-scroll-area-gutter"));
  await set("shifted", true);
  await expect(root.locator("#spacer")).toBeVisible();
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [before.x + 6, before.y + 40]);
  expect(hit).toBe("spacer");
  // Placed again right after the patch, before it is shown.
  expect(await aligned(root, "shift")).toEqual({ top: 0, right: 0 });
  await show(page, root, "shift");
  expect(await aligned(root, "shift")).toEqual({ top: 0, right: 0 });
  await set("items", ["c", "a", "b"]);
  await expect(root.locator("#list > [id^=item-]").first()).toHaveId("item-c");
  // Beside and over its own element right after the patch, before any is shown.
  expect(await root.locator("#list").evaluate(el => [...el.children].map(c => c.id || "overlay"))).toEqual(["item-c", "overlay", "item-a", "overlay", "item-b", "overlay"]);
  for (const id of ["item-c", "item-a", "item-b"]) expect(await aligned(root, id)).toEqual({ top: 0, right: 0 });
  for (const id of ["item-c", "item-a", "item-b"]) {
    await show(page, root, id);
    expect(await aligned(root, id)).toEqual({ top: 0, right: 0 });
  }
  expect(await root.locator("#list").evaluate(el => [...el.children].map(c => c.id || "overlay"))).toEqual(["item-c", "overlay", "item-a", "overlay", "item-b", "overlay"]);
  expect(errors).toEqual([]);
});

test("under reduced motion the overlay stays on its element and never makes the page taller", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["layout-shift", "reduced-motion"], variants: ["v-j3-scroll"],
  note: "Chromium with prefers-reduced-motion inside .j3-provider, where the base layer gives every element a 0.01 ms transition: the overlay is over its element after mounting and after an 80 px block is inserted above it, and hiding all overlays leaves the page as tall as before.",
}), async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => document.body.classList.add("j3-provider")));
  const { root, set, errors } = await cases(page);
  expect(await root.locator("#shift").evaluate(el => getComputedStyle(el).transitionDuration)).toBe("1e-05s");
  for (const id of ["branch", "shift", "item-a", "item-c"]) expect(await aligned(root, id)).toEqual({ top: 0, right: 0 });
  await set("shifted", true);
  await expect(root.locator("#spacer")).toBeVisible();
  expect(await aligned(root, "shift")).toEqual({ top: 0, right: 0 });
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await page.addStyleTag({ content: ".j3-scroll-overlay { display: none; }" });
  expect(await height()).toBe(before);
  expect(errors).toEqual([]);
});
test("inside a scrolling pane that is not positioned, the overlay follows the pane's scroll and is clipped to it", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["nested-scroll"], variants: ["v-j3-scroll"],
  note: "Chromium, compiled template: a v-j3-scroll pre inside an overflow auto pane with no position; the pane scrolls 80 px while the pointer is over the pre, so the pre starts 20 px above the pane.",
}), async ({ page }) => {
  const { root } = await cases(page);
  await show(page, root, "code");
  await root.locator("#pane").evaluate(el => (el.scrollTop = 80));
  await expect.poll(() => aligned(root, "code")).toEqual({ top: 0, right: 0 });
  const pane = await rect(root.locator("#pane"));
  const code = await rect(root.locator("#code"));
  expect(code.y).toBeLessThan(pane.y);
  const inset = await overlayOf(root, "code").evaluate(el => el.style.clipPath);
  expect(inset).toBe(`inset(${pane.y - code.y}px 0px 0px)`);
});

test("an element where neither axis scrolls gets no bar, and both axes keep the corner clear", verification({
  component: "j3scrollarea", category: "appearance",
  states: ["no-overflow-axis", "both-axes"], variants: ["v-j3-scroll"],
  note: "Chromium, compiled template: overflow hidden draws no gutter and keeps the class off; overflow auto on both axes shortens each gutter by the other's width, as J3ScrollArea does, so the down arrow scrolls down.",
}), async ({ page }) => {
  const { root } = await cases(page);
  expect(await overlayOf(root, "still").locator(".j3-scroll-area-gutter").count()).toBe(0);
  expect(await root.locator("#still").evaluate(el => el.classList.contains("j3-scroll"))).toBe(false);
  await show(page, root, "both");
  const overlay = overlayOf(root, "both");
  const vertical = await rect(overlay.locator("> .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across)"));
  const across = await rect(overlay.locator("> .j3-scroll-area-gutter--across"));
  expect(vertical.y + vertical.height).toBe(across.y);
  expect(across.x + across.width).toBe(vertical.x);
  await page.mouse.move(vertical.x + 6, vertical.y + 20);
  const down = overlay.locator("> .j3-scroll-area-gutter:not(.j3-scroll-area-gutter--across) .j3-scroll-area-arrow--end");
  await down.click();
  const both = root.locator("#both");
  expect(await both.evaluate(el => [el.scrollTop > 0, el.scrollLeft])).toEqual([true, 0]);
});

/** Show the element's bar and check that it is drawn whole: no clip, the gutter as tall as the element's padding box. */
const whole = async (page, root, id) => {
  await show(page, root, id);
  await expect.poll(() => overlayOf(root, id).evaluate(el => el.style.clipPath)).toBe("");
  const gutter = await rect(overlayOf(root, id).locator("> .j3-scroll-area-gutter"));
  expect(gutter.height).toBe(await root.locator("#" + id).evaluate(el => el.clientHeight));
  return gutter;
};

test("with html and body at full height and body hiding sideways overflow, an element below the first screen keeps its whole bar", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["nested-scroll"], variants: ["v-j3-scroll", "full-height-body"],
  note: "Chromium, compiled template: html, body { height: 100% } and body { overflow-x: hidden }, whose body overflow propagates to the viewport; the element is scrolled into view below the first screen, its bar is not clipped and a gutter press scrolls it.",
}), async ({ page }) => {
  const { root } = await cases(page);
  await page.addStyleTag({ content: "html, body { height: 100%; } body { overflow-x: hidden; }" });
  const gutter = await whole(page, root, "shift");
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(await page.evaluate(() => innerHeight));
  await page.mouse.click(gutter.x + gutter.width / 2, gutter.y + gutter.height - 20);
  await expect.poll(() => root.locator("#shift").evaluate(el => el.scrollTop)).toBeGreaterThan(0);
});

test("an absolute element escaping a clipping card that is not positioned keeps its whole bar", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["escaping"], variants: ["v-j3-scroll", "absolute"],
  note: "Chromium, compiled template: a 160 px absolute element inside a 40 px overflow hidden card with no position; its containing block is above the card, so neither it nor its overlay is clipped.",
}), async ({ page }) => {
  const { root } = await cases(page);
  await whole(page, root, "escape");
});

test("a fixed element inside a clipping wrapper keeps its whole bar", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["escaping"], variants: ["v-j3-scroll", "fixed"],
  note: "Chromium, compiled template: a fixed element inside a 20 px overflow hidden wrapper with no position; its overlay is fixed too, so the wrapper clips neither and no clip is applied.",
}), async ({ page }) => {
  const { root, set } = await cases(page);
  await set("fixed", true);
  await expect(root.locator("#fixed + .j3-scroll-overlay .j3-scroll-area-thumb")).toHaveCount(1);
  await whole(page, root, "fixed");
});

test("a fixed element inside a positioned clipping wrapper keeps a bar that takes presses", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["escaping"], variants: ["v-j3-scroll", "fixed"],
  note: "Chromium, compiled template: a fixed element inside a 20 px overflow hidden wrapper with position relative; its overlay is fixed too, so the wrapper clips neither, and a press on the gutter's lower half reaches the gutter and scrolls the element.",
}), async ({ page }) => {
  const { root, set } = await cases(page);
  await set("held", true);
  await expect(root.locator("#held + .j3-scroll-overlay .j3-scroll-area-thumb")).toHaveCount(1);
  const gutter = await whole(page, root, "held");
  const point = [gutter.x + gutter.width / 2, gutter.y + gutter.height - 20];
  expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest("#held + .j3-scroll-overlay"), point)).toBe(true);
  await page.mouse.click(point[0], point[1]);
  await expect.poll(() => root.locator("#held").evaluate(el => el.scrollTop)).toBeGreaterThan(0);
});

test("a clipping card that is not positioned clips the bar through display contents and inline wrappers, and a display contents node's own overflow clips nothing", verification({
  component: "j3scrollarea", category: "reflow",
  states: ["nested-scroll"], variants: ["v-j3-scroll"],
  note: "Chromium, compiled template: 200 px elements in 40 px overflow hidden cards with no position, one inside a display contents node with position relative, one inside a display contents node with overflow hidden, one inside an inline span with transform, filter and paint containment; no wrapper is a containing block and a display contents node draws no box to clip, so each bar is clipped to its card only and takes no press below it.",
}), async ({ page }) => {
  const { root } = await cases(page);
  for (const [id, card] of [["in-contents", "contents-card"], ["in-hidden-contents", "hidden-contents-card"], ["in-inline", "inline-card"]]) {
    // scrollIntoView on the element would scroll the hidden card too, so show the card and hover inside it.
    await root.locator("#" + card).evaluate(el => el.scrollIntoView({ block: "center" }));
    const box = await rect(root.locator("#" + card));
    await page.mouse.move(box.x + 30, box.y + 20);
    await expect(overlayOf(root, id).locator("> .j3-scroll-area-gutter").first()).toHaveClass(/j3-scroll-area-gutter--shown/);
    await expect.poll(() => overlayOf(root, id).evaluate(el => el.style.clipPath)).toBe("inset(0px 0px 160px)");
    const gutter = await rect(overlayOf(root, id).locator("> .j3-scroll-area-gutter"));
    expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".j3-scroll-overlay"), [gutter.x + gutter.width / 2, gutter.y + 80])).toBe(false);
  }
});

