import { readdirSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { cleanupSharedSiteDist, getSharedSiteDist } from "../helpers/site-dist.mjs";
import { test, expect } from "./evidence-fixture.mjs";
import { verification } from "./verification.mjs";
import { repoRoot } from "../../scripts/lib/fs.mjs";
import { buildRouteTable } from "../../site/lib/routes.mjs";
import { serveTree } from "../../scripts/tooling/static-server.mjs";

function readBreadcrumb(selector) {
  const found = [...document.querySelectorAll(selector)].filter((node) => node.getClientRects().length);
  if (found.length !== 1) return null;
  const { x, y, width, height } = found[0].getBoundingClientRect();
  const levels = [...found[0].querySelectorAll("li")].map((level) => level.textContent.replace(/\s+/g, " ").trim());
  return { box: [x, y, width, height], levels };
}

function readReleaseTexts() {
  const texts = (selector) => [...document.querySelectorAll(selector)].map((node) => node.textContent.replace(/\s+/g, " ").trim());
  const footer = texts(".docs-footer-meta > span");
  const dated = (text) => text.startsWith("Last updated");
  return {
    "version switch": texts(".docs-version .j3-menu-trigger-label"),
    "sidebar foot": texts(".docs-side-foot"),
    "footer version": footer.filter((text) => !dated(text)),
    "footer date": footer.filter(dated),
  };
}

let server;
let origin = "";

// In order and on one site build, but a failure does not skip the tests after it.
test.describe.configure({ mode: "default" });

test.beforeAll(async () => {
  test.setTimeout(180_000);
  const dist = await getSharedSiteDist();
  server = serveTree({ root: dist, base: "/theme/" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}/theme/`;
});

test.afterAll(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await cleanupSharedSiteDist();
});

const scope = (states, note) =>
  verification({ component: "page", category: "enhancements", states, variants: ["docs-shell"], note });
const article = (page) => page.locator(".docs-article .j3-scroll-area-viewport").first();
const articleTop = (page) => article(page).evaluate((el) => Math.round(el.scrollTop));
// The address changes before the new page is drawn, so a step on the new page waits for its title too.
const arrived = async (page, url, title) => {
  await expect(page).toHaveURL(url);
  await expect(page.locator(".docs-page-head h1")).toHaveText(title);
};
const windowOverflow = (page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    return [root.scrollHeight - window.innerHeight, root.scrollWidth - window.innerWidth, window.scrollY];
  });

test(
  "the article column scrolls, the outline follows it and the window stays still",
  scope(["default"], "Outline link, active section and marker at 1440 px. No screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    const active = page.locator('.docs-outline a[data-active="true"]');
    await expect(active).toHaveText("Example");
    await page.locator(".docs-outline").getByRole("link", { name: "API", exact: true }).click();
    await expect(active).toHaveText("API");
    expect(await articleTop(page)).toBeGreaterThan(200);
    expect(await windowOverflow(page)).toEqual([0, 0, 0]);
    await page.getByRole("button", { name: "Back to top" }).click();
    await expect.poll(() => articleTop(page)).toBe(0);
  },
);

// Active outline entry geometry and D-106 soft-tint styling (no side marker).
const markerAndLink = (page) =>
  page.locator(".docs-outline").evaluate((outline) => {
    const link = outline.querySelector('a[data-active="true"]');
    const rect = link?.getBoundingClientRect() ?? { top: 0, height: 0 };
    return [[0, 0], [Math.round(rect.top), Math.round(rect.height)]];
  });
const markerFits = async (page) => {
  await expect(page.locator(".j3-docs-outline-marker")).toHaveCount(0);
  const active = page.locator('.docs-outline a[data-active="true"][aria-current="location"]');
  await expect(active).toHaveCSS("background-color", "rgb(13, 7, 7)");
  await expect(active).toHaveCSS("color", "rgb(244, 238, 238)");
  await expect(active).toHaveCSS("font-weight", "700");
};

test(
  "a related component's name opens a card with its purpose, first props and import line",
  scope(["hover", "focus-visible"], "J3Button's page at 1440 px, with a mouse and with the keyboard. No screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    const link = page.locator("#related").getByRole("link", { name: "J3Dialog", exact: true });
    const card = page.getByRole("dialog", { name: "Component J3Dialog" });
    await expect(card).toHaveCount(0);
    await link.hover();
    await expect(card).toBeVisible();
    await expect(card).toContainText("Overlays");
    await expect(card).toContainText("Pause a workflow for one decision.");
    await expect(card.locator("dt")).toHaveText(["Key props", "Import"]);
    await expect(card.locator("dd").first().locator("code").first()).toBeVisible();
    await expect(card).toContainText("import { J3Dialog } from '@j3w1/ui'");
    await expect(card.getByRole("button", { name: "Copy import" })).toBeVisible();
    await expect(card.getByRole("link", { name: "Open J3Dialog" })).toHaveAttribute("href", "/theme/components/j3dialog/");
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);
    await page.mouse.move(0, 0);
    await link.focus();
    await expect(card).toBeVisible();
    const copy = card.getByRole("button", { name: "Copy import" });
    for (let stop = 0; stop < 5 && !(await copy.evaluate((el) => el === document.activeElement)); stop++) await page.keyboard.press("Tab");
    await expect(copy).toBeFocused();
    await page.keyboard.press("Escape");

    // A click still opens the page, and inside the site: the document is not loaded again.
    await page.evaluate(() => { window.sameDocument = true; });
    await link.click();
    await arrived(page, `${origin}components/j3dialog/`, "J3Dialog");
    expect(await page.evaluate(() => window.sameDocument)).toBe(true);
  },
);

test.describe("cards on links, with touch", () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test(
    "a tap on a related component, an icon or a sample opens its card and stays on the page",
    scope(["pressed"], "J3Button's page, Icons and J3HoverCard's page at 412 px with touch. No screen reader."),
    async ({ page }) => {
      const url = `${origin}components/j3button/`;
      await page.goto(url, { waitUntil: "networkidle" });
      await page.locator("#related").getByRole("link", { name: "J3Dialog", exact: true }).tap();
      const card = page.getByRole("dialog", { name: "Component J3Dialog" });
      await expect(card.getByRole("button", { name: "Copy import" })).toBeVisible();
      await expect(page).toHaveURL(url);
      await card.getByRole("link", { name: "Open J3Dialog" }).tap();
      await arrived(page, `${origin}components/j3dialog/`, "J3Dialog");

      await page.goto(`${origin}icons/`, { waitUntil: "networkidle" });
      await page.locator("#icon-search a").tap();
      await expect(page.getByRole("dialog", { name: "Icon search" })).toBeVisible();
      await expect(page).toHaveURL(`${origin}icons/`);

      const own = `${origin}components/j3hovercard/`;
      await page.goto(own, { waitUntil: "networkidle" });
      const sample = page.getByRole("dialog", { name: "Token accent" });
      for (const section of ["#example", "#examples", "#states"]) {
        await page.locator(section).getByRole("link", { name: "--accent" }).tap();
        await expect(sample, section).toBeVisible();
        await expect(page).toHaveURL(own);
        await expect.poll(() => sample.evaluate((card) => card.contains(document.activeElement)), section).toBe(true);
        await page.keyboard.press("Escape");
        await expect(sample, section).toHaveCount(0);
      }
    },
  );
});

test(
  "the outline marker follows a label that wraps to two lines after the page has loaded",
  scope(["default"], "The first entry's text made longer by the test, at 1440 px. A late web font has the same effect."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    await markerFits(page);
    const [, before] = await markerAndLink(page);
    await page.locator('.docs-outline a[data-active="true"]').evaluate((el) => { el.textContent = "A label that needs two lines in this narrow list"; });
    expect((await markerAndLink(page))[1][1]).toBeGreaterThan(before[1]);
    await markerFits(page);
  },
);

test(
  "the outline marker is there again after View as Markdown and back, and still follows its entry",
  scope(["default"], "At the top of a page, without scrolling, at 1440 px."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    await markerFits(page);
    await page.getByRole("button", { name: "View as Markdown" }).click();
    await expect(page.locator(".j3-docs-outline-marker")).toHaveCount(0);
    await page.getByRole("button", { name: "View page" }).click();
    await markerFits(page);
    expect(await articleTop(page)).toBe(0);
    await page.locator('.docs-outline a[data-active="true"]').evaluate((el) => { el.textContent = "A label that needs two lines in this narrow list"; });
    await markerFits(page);
  },
);

test(
  "a new page opens at its top and Back returns to the same place, also after a section link",
  scope(["default"], "Pager link then browser Back from an address with a #section, at 1440 px."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/#api`, { waitUntil: "networkidle" });
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    // A place that is not the section itself, so the browser's own jump to #api cannot pass for a restore.
    await article(page).evaluate((el) => { el.scrollTop = 150; });
    await expect.poll(() => articleTop(page)).toBe(150);
    await page.locator(".docs-footer a").last().dispatchEvent("click");
    await arrived(page, /j3iconbutton\/$/, "J3IconButton");
    await expect.poll(() => articleTop(page)).toBe(0);
    await page.goBack();
    await arrived(page, /j3button\/#api$/, "J3Button");
    await expect.poll(() => articleTop(page)).toBe(150);
  },
);

test(
  "Back returns to the last place even when a link is followed before the scroll event",
  scope(["default"], "The scroll event is held back until the next page shows, so only leaving the page can save the place."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/#api`, { waitUntil: "networkidle" });
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    await article(page).evaluate((el) => {
      window.addEventListener("scroll", (event) => {
        if (document.querySelector(".docs-page-head h1")?.textContent !== "J3IconButton") event.stopImmediatePropagation();
      }, { capture: true });
      el.scrollTop = 150;
      [...document.querySelectorAll(".docs-footer a")].at(-1).click();
    });
    await arrived(page, /j3iconbutton\/$/, "J3IconButton");
    await page.goBack();
    await arrived(page, /j3button\/#api$/, "J3Button");
    await expect.poll(() => articleTop(page)).toBe(150);
  },
);

test(
  "Back within one page returns to its place, and a later link to that page still opens at the top",
  scope(["default"], "Two history entries of one page, then an ordinary link to a page visited before."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3iconbutton/`, { waitUntil: "networkidle" });
    // Leave and return first: only then do both history entries share one loaded page.
    await page.locator(".docs-footer a").first().dispatchEvent("click");
    await arrived(page, /j3button\/$/, "J3Button");
    await expect.poll(() => articleTop(page)).toBe(0);
    await article(page).evaluate((el) => { el.scrollTop = 120; });
    await page.waitForTimeout(100);
    await page.locator(".docs-outline").getByRole("link", { name: "API", exact: true }).click();
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    await page.goBack();
    await arrived(page, /j3button\/$/, "J3Button");
    await expect.poll(() => articleTop(page)).toBe(120);
    await page.locator(".docs-footer a").last().dispatchEvent("click");
    await arrived(page, /j3iconbutton\/$/, "J3IconButton");
    await page.locator(".docs-footer a").first().dispatchEvent("click");
    await arrived(page, /j3button\/$/, "J3Button");
    await page.waitForTimeout(200);
    expect(await articleTop(page)).toBe(0);
  },
);

test(
  "Back returns to the place on the page the reader landed on, however late its data arrives",
  scope(["default"], "Landing page with only its small first script, whose full script is held back 300 ms."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let held = 0;
    await page.route(/components_j3button_index\.md\.[^/]*(?<!\.lean)\.js$/, async (route) => {
      held += 1;
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.continue();
    });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    held = 0;
    const outline = page.locator(".docs-outline");
    await outline.getByRole("link", { name: "API", exact: true }).click();
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    await article(page).evaluate((el) => { el.scrollTop = 120; });
    await page.waitForTimeout(100);
    await outline.getByRole("link", { name: "States", exact: true }).click();
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    const states = await articleTop(page);
    await page.goBack();
    await expect(page).toHaveURL(/#api$/);
    // Long enough for the held script, the late jump to #api and the restore after it.
    await page.waitForTimeout(700);
    expect(held, "the full page script was fetched on Back").toBeGreaterThan(0);
    expect(await articleTop(page)).toBe(120);
    await page.goForward();
    await expect(page).toHaveURL(/#states$/);
    await expect.poll(() => articleTop(page)).toBe(states);
  },
);

test(
  "a link to the section already in the address goes there again",
  scope(["default"], "The same outline link used twice with a scroll between, at 1440 px."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    const link = page.locator(".docs-outline").getByRole("link", { name: "API", exact: true });
    await link.click();
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    const section = await articleTop(page);
    await article(page).evaluate((el) => { el.scrollTop = 120; });
    await page.waitForTimeout(100);
    await link.click();
    // Past the two frames in which a saved place would be put back.
    await page.waitForTimeout(300);
    expect(await articleTop(page)).toBe(section);
  },
);

test(
  "a #section typed in the address bar and an index.html address keep their places too",
  scope(["default"], "location.hash stands in for typing. Then Back to a landing address ending in index.html."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const scrollArticle = async (top) => {
      await article(page).evaluate((el, value) => { el.scrollTop = value; }, top);
      await page.waitForTimeout(100);
    };
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    await scrollArticle(120);
    await page.evaluate(() => { window.location.hash = "states"; });
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    await scrollArticle(300);
    await page.goBack();
    await expect.poll(() => articleTop(page)).toBe(120);
    await page.goForward();
    await expect.poll(() => articleTop(page)).toBe(300);

    await page.goto(`${origin}components/j3button/index.html`, { waitUntil: "networkidle" });
    await scrollArticle(120);
    await page.locator(".docs-footer a").last().dispatchEvent("click");
    await arrived(page, /j3iconbutton\/$/, "J3IconButton");
    await scrollArticle(200);
    await page.goBack();
    await expect(page.locator(".docs-page-head h1")).toHaveText("J3Button");
    await expect.poll(() => articleTop(page)).toBe(120);
  },
);

// Holds the full script of a page back until the test lets it go. Pages fetch it on the first Back after landing.
const holdScript = async (page, id) => {
  const script = new RegExp(`components_${id}_index\\.md\\.[^/]*(?<!\\.lean)\\.js$`);
  let gate = Promise.resolve();
  let open = () => {};
  let held = 0;
  await page.route(script, async (route) => {
    held += 1;
    await gate;
    await route.continue();
  });
  return {
    close() {
      held = 0;
      gate = new Promise((resolve) => { open = resolve; });
    },
    waiting: () => expect.poll(() => held, `the full ${id} script is waiting`).toBeGreaterThan(0),
    async release() {
      const loaded = page.waitForResponse(script);
      open();
      await (await loaded).finished();
      // Past the late jump to a #section and the two frames in which a saved place is put back.
      await page.waitForTimeout(300);
    },
  };
};
const scrollTo = async (page, top) => {
  await article(page).evaluate((el, value) => { el.scrollTop = value; }, top);
  await page.waitForTimeout(100);
};

// A late load jumps to the old section for one frame, then the reader's place is back. A fixed wait can end in that
// frame on a slow machine, so the place is read three frames after the jump.
const watchJump = (page, from) =>
  article(page).evaluate((view, top) => {
    window.placeAfterJump = new Promise((done) => {
      let frames = 0;
      const look = () => {
        if (frames || Math.round(view.scrollTop) !== top) frames += 1;
        if (frames > 3) done(Math.round(view.scrollTop));
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
  }, from);
const placeAfterJump = (page) => page.evaluate(() => window.placeAfterJump);

test(
  "a #section typed on an index.html address keeps the place before it",
  scope(["default"], "location.hash stands in for typing, on a landing address ending in index.html."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/index.html`, { waitUntil: "networkidle" });
    await scrollTo(page, 120);
    await page.evaluate(() => { window.location.hash = "states"; });
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    await scrollTo(page, 300);
    await page.goBack();
    await expect.poll(() => articleTop(page)).toBe(120);
  },
);

test(
  "a Back that loads late does not move a reader who has used a newer section link",
  scope(["default"], "Landing page whose full script is held until after the newer link, at 1440 px."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const script = await holdScript(page, "j3button");
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    const section = (name) => page.locator(".docs-outline").getByRole("link", { name, exact: true }).click();
    await section("Example");
    await page.waitForTimeout(100);
    const example = await articleTop(page);
    await section("API");
    await expect.poll(() => articleTop(page)).toBeGreaterThan(example);
    await section("States");
    script.close();
    await page.goBack();
    await expect(page).toHaveURL(/#api$/);
    await script.waiting();
    await section("Example");
    await expect.poll(() => articleTop(page)).toBe(example);
    await watchJump(page, example);
    await script.release();
    expect(await placeAfterJump(page)).toBe(example);
    await expect(page).toHaveURL(/#example$/);
    expect(await articleTop(page)).toBe(example);
  },
);

test(
  "a Back that loads before the newer link's first scroll event does not move the reader",
  scope(["default"], "As the test above, with every scroll event held back: the newer link's place is not known yet. At 1440 px."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const script = await holdScript(page, "j3button");
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    const section = (name) => page.locator(".docs-outline").getByRole("link", { name, exact: true }).click();
    await section("Example");
    await page.waitForTimeout(100);
    const example = await articleTop(page);
    await section("API");
    await expect.poll(() => articleTop(page)).toBeGreaterThan(example);
    await section("States");
    script.close();
    await page.goBack();
    await expect(page).toHaveURL(/#api$/);
    await script.waiting();
    await page.evaluate(() => window.addEventListener("scroll", (event) => event.stopImmediatePropagation(), true));
    await section("Example");
    await expect.poll(() => articleTop(page)).toBe(example);
    await watchJump(page, example);
    await script.release();
    expect(await placeAfterJump(page)).toBe(example);
    await expect(page).toHaveURL(/#example$/);
  },
);

test(
  "a page keeps its place while a newer page is still loading",
  scope(["default"], "Back on the landing page, then a link to another page; both scripts are held."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const first = await holdScript(page, "j3button");
    const second = await holdScript(page, "j3iconbutton");
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    await page.locator(".docs-outline").getByRole("link", { name: "API", exact: true }).click();
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    first.close();
    second.close();
    await page.goBack();
    await expect(page).toHaveURL(/j3button\/$/);
    await first.waiting();
    const before = await articleTop(page);
    expect(before).toBeGreaterThan(200);
    await page.locator(".docs-footer a").last().dispatchEvent("click");
    await expect(page).toHaveURL(/j3iconbutton\/$/);
    await second.waiting();
    await first.release();
    await expect(page.locator(".docs-page-head h1")).toHaveText("J3Button");
    expect(await articleTop(page)).toBe(before);
    await second.release();
    await arrived(page, /j3iconbutton\/$/, "J3IconButton");
    await expect.poll(() => articleTop(page)).toBe(0);
  },
);

test(
  "a link to a #section the new page does not have opens that page at its title",
  scope(["default", "focus"], "In-site link with an unknown #section, at 1440 px. No screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    await scrollTo(page, 300);
    await page.locator(".docs-footer a").last().evaluate((el) => {
      el.setAttribute("href", `${el.getAttribute("href")}#no-such-section`);
      el.click();
    });
    await arrived(page, /j3iconbutton\/#no-such-section$/, "J3IconButton");
    await expect.poll(() => articleTop(page)).toBe(0);
    await expect(page.locator(".docs-page-head h1")).toBeFocused();
  },
);

test(
  "a touch screen of any width has v1.38's bar and one column, and a mouse keeps its layout",
  scope(["default", "expanded"], "J3Button, the tools gallery and the graph gallery's full-width view. Touch at 412, 768, 1180 and 1366 px, also with a page shorter than the screen, a mouse at 412, 1024 and 1440 px. Places as measured in v1.38 at 412 px."),
  async ({ browser }) => {
    test.setTimeout(120_000);
    const open = async (width, height, touch, path) => {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      const page = await context.newPage();
      await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
      const box = (selector) => page.locator(selector).first().evaluate((el) => {
        const { x, y, width: w, height: h } = el.getBoundingClientRect();
        return [x, y, w, h];
      });
      return { context, page, box };
    };
    for (const [width, height] of [[412, 915], [768, 1024], [1180, 820], [1366, 1024]]) {
      for (const path of ["components/j3button/", "gallery-tools/", "gallery-graph/#crown"]) {
        const at = `${path} touch ${width}`;
        const { context, page, box } = await open(width, height, true, path);
        // An address with a #section may open at that section. The places below are those of the page's top.
        const toTop = () => page.locator("main").evaluate((el) => { for (let view = el; view; view = view.parentElement) view.scrollTop = 0; });
        await expect.poll(async () => { await toTop(); return (await box("main")).slice(0, 3); }, { message: at }).toEqual([12, 64, width - 24]);
        expect((await box(".docs-bar"))[3], at).toBe(48);
        // Menu, name, search and settings, each in its own place and as small as with a mouse.
        const across = async (selector) => [(await box(selector))[0], (await box(selector))[2]];
        expect(await across(".docs-nav-toggle"), at).toEqual([14, 32]);
        expect((await across(".docs-brand"))[0], at).toBe(56);
        expect(await across(".docs-search button"), at).toEqual([width - 93, 30]);
        expect(await across(".docs-settings-toggle"), at).toEqual([width - 42, 24]);
        for (const gone of [".docs-side", ".docs-outline", ".docs-tabs", ".docs-github-link"]) {
          await expect(page.locator(gone).filter({ visible: true }), `${at} ${gone}`).toHaveCount(0);
        }
        expect(await windowOverflow(page), at).toEqual([0, 0, 0]);
        if (path === "components/j3button/") {
          await page.getByRole("button", { name: "Contents" }).tap();
          await expect(page.getByRole("menuitem", { name: "API", exact: true }), at).toBeVisible();
          await page.keyboard.press("Escape");
          await page.getByRole("button", { name: "Open navigation" }).tap();
          await expect(page.locator("dialog[open]").getByRole("link", { name: "Principles", exact: true }), at).toBeVisible();
        }
        if (path === "components/j3button/") {
          // A page shorter than the screen still starts right under the bar.
          await page.keyboard.press("Escape");
          await page.locator("main").evaluate((el) => {
            const line = document.createElement("div");
            line.textContent = "One line.";
            el.replaceChildren(line);
          });
          await expect.poll(async () => (await box("main")).slice(0, 3), { message: `${at}, short page` }).toEqual([12, 64, width - 24]);
        }
        await context.close();
      }
    }
    for (const [width, columns] of [[412, 1], [1024, 2], [1440, 3]]) {
      const { context, page, box } = await open(width, 900, false, "components/j3button/");
      expect((await box(".docs-bar"))[3], `mouse ${width}`).toBe(40);
      await expect(page.locator(".docs-github-link")).toBeVisible();
      await expect(page.locator(".docs-side")).toBeVisible({ visible: columns > 1 });
      await expect(page.locator(".docs-outline")).toBeVisible({ visible: columns > 2 });
      if (columns === 1) expect((await box("main")).slice(0, 3)).toEqual([16, 56, 384]);
      await context.close();
    }
  },
);

test(
  "a narrow page head folds the extra page actions, and a touch screen has no version picker",
  scope(["default"], "J3Badge at 1440 and 412 px with a mouse, then at 412 px as a touch phone."),
  async ({ page, browser }) => {
    const url = `${origin}components/j3badge/`;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url, { waitUntil: "networkidle" });
    const head = page.locator(".docs-page-head");
    await expect(head.getByRole("link", { name: /Edit on GitHub/ })).toBeVisible();
    await expect(head.locator(".j3-page-actions-more")).toBeHidden();
    await expect(page.locator(".docs-version")).toBeVisible();
    await page.setViewportSize({ width: 412, height: 915 });
    await expect(head.getByRole("link", { name: /Edit on GitHub/ })).toBeHidden();
    await expect(head.locator(".j3-page-actions-more")).toBeVisible();
    // An icon in a link that was folded away on arrival is trimmed like the others once the link shows.
    await page.reload({ waitUntil: "networkidle" });
    const edit = head.getByRole("link", { name: /Edit on GitHub/ });
    await expect(edit).toBeHidden();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(edit).toBeVisible();
    await expect(edit.locator("svg").first()).toHaveAttribute("preserveAspectRatio", "xMaxYMid meet");

    const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    try {
      const touch = await phone.newPage();
      await touch.goto(url, { waitUntil: "networkidle" });
      await expect(touch.locator(".docs-page-head h1")).toBeVisible();
      await expect(touch.locator(".docs-version")).toBeHidden();
    } finally {
      await phone.close();
    }
  },
);

test(
  "J3PageActions' own samples fold the extra page actions in a narrow box",
  scope(["default"], "The main example on J3PageActions' page and its sample in the documentation gallery, at 1440 and 412 px with a mouse."),
  async ({ page }) => {
    for (const [path, box] of [["components/j3pageactions/", "#example .docs-actions-box"], ["gallery-docs/", ".docs-gallery-live"]]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
      const sample = page.locator(`${box} > .j3-page-actions`);
      const edit = sample.getByRole("link", { name: /Edit on GitHub/ });
      const more = sample.getByRole("button", { name: "More page actions" });
      await expect(edit, path).toBeVisible();
      await expect(more, path).toBeHidden();
      await page.setViewportSize({ width: 412, height: 915 });
      await expect(edit, path).toBeHidden();
      await more.click();
      await expect(page.getByRole("menuitem", { name: /Edit on GitHub/ }), path).toBeVisible();
    }
  },
);

test(
  "a touch screen has v1.38's spaces between links, playground controls and chat filters, and above the crown link",
  scope(["default"], "Type, Motion, Finance patterns, Components, Scrollbar, Gallery Graph, Playground (J3Badge), J3ChatRow and J3Drawer at 412 px, as a touch phone and with a mouse."),
  async ({ browser }) => {
    const measured = [];
    for (const touch of [false, true]) {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: touch, isMobile: touch });
      try {
        const page = await context.newPage();
        const open = (path) => page.goto(origin + path, { waitUntil: "networkidle" });
        await open("type/");
        const links = await page.locator(".docs-link-row").evaluate((row) => getComputedStyle(row).columnGap);
        await open("motion/");
        const related = await page.locator(".docs-next-links").evaluate((row) => getComputedStyle(row).columnGap);
        await open("finance-patterns/");
        const finance = await page.locator(".docs-next-links").evaluate((row) => getComputedStyle(row).rowGap);
        await open("components/j3drawer/");
        const drawers = await page.locator(".docs-stage > .side").evaluateAll((frames) =>
          frames.map((frame) => [Math.round(frame.getBoundingClientRect().width), Math.round(frame.parentElement.clientWidth)]));
        await open("gallery-graph/");
        const [link, sample] = await page.evaluate(() => {
          const top = (selector) => document.querySelector(selector).getBoundingClientRect().top;
          return ["#crown a", ".docs-gallery-second-view + .docs-section"].map((selector) => top(selector) - top(".docs-gallery-nav"));
        });
        await open("components/j3chatrow/");
        const filters = await page.getByRole("group", { name: "Filter chats" }).evaluate((row) => {
          const [first, second] = [...row.children].map((button) => button.getBoundingClientRect());
          return Math.round(second.left - first.right);
        });
        await open("components/");
        const specimens = await page.locator(".docs-specimens").evaluate((list) => {
          const [first, second] = [...list.children].map((row) => row.getBoundingClientRect());
          return Math.round(second.top - first.bottom);
        });
        await open("scrollbar/");
        const beside = await page.locator("#live-areas").evaluate((area) => {
          const [heading, control] = ["h2", ".docs-direction"].map((part) => area.querySelector(part).getBoundingClientRect());
          return control.left >= heading.right && control.top < heading.bottom;
        });
        await open("playground/?c=j3badge");
        await expect(page.locator(".docs-play-controls > *").nth(1)).toBeVisible();
        const controls = await page.locator(".docs-play-controls").evaluate((box) => {
          const all = [...box.children].map((control) => control.getBoundingClientRect());
          return { lefts: new Set(all.map(({ left }) => Math.round(left))).size, gaps: [...new Set(all.slice(1).map(({ top }, i) => Math.round(top - all[i].bottom)))] };
        });
        measured.push({ links, related, finance, drawers, link, sample, filters, specimens, beside, controls });
      } finally {
        await context.close();
      }
    }
    const [mouse, touch] = measured;
    expect([mouse.links, mouse.related, mouse.filters]).toEqual(["16px", "16px", 4]);
    expect([touch.links, touch.related, touch.filters]).toEqual(["8px", "8px", 8]);
    expect([mouse.finance, touch.finance]).toEqual(["12px", "8px"]);
    expect([mouse.specimens, touch.specimens]).toEqual([0, 8]);
    expect([mouse.beside, touch.beside], "the direction control stands beside its heading").toEqual([true, true]);
    expect(mouse.drawers.map(([width]) => width)).toEqual([200, 200]);
    expect(touch.drawers).toHaveLength(2);
    for (const [width, room] of touch.drawers) {
      expect(room).toBeGreaterThan(300);
      expect(width).toBe(room);
    }
    expect(touch.link - mouse.link).toBeCloseTo(8, 1);
    expect(touch.sample - mouse.sample).toBeCloseTo(8, 1);
    expect(touch.controls).toEqual({ lefts: 1, gaps: [8] });
  },
);

test(
  "the samples, Components and Use in Vue keep v1.38's colours, spaces and sizes",
  scope(["default"], "Computed styles and sizes of eleven samples, the Components page, the Guides links and the draft field at 1440 px with a mouse (A529, A534, A536). Not the parts' own look."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const open = (path) => page.goto(origin + path, { waitUntil: "networkidle" });
    const style = (selector, ...names) => page.locator(selector).first().evaluate((el, list) => list.map((name) => getComputedStyle(el)[name]), names);
    const text = "rgb(233, 148, 153)";
    await open("components/j3datepicker/");
    expect(await style(".docs-date-work", "backgroundColor")).toEqual(["rgb(0, 0, 0)"]);
    for (const [path, small] of [["j3shortcutsdialog", "#examples .j3-code ~ small"], ["j3textarea", ".docs-textarea-grow > small"], ["j3skiplink", ".skip-landmarks > small"]]) {
      await open(`components/${path}/`);
      expect(await style(small, "color"), path).toEqual([text]);
    }
    await open("components/j3money/");
    expect(await style(".movements .j3-row-content > small", "color")).toEqual(["rgb(166, 106, 110)"]);
    expect(await style(".sizes > .size", "borderBottomColor")).toEqual(["rgb(26, 16, 16)"]);
    expect(await style(".movements .total .j3-status", "height")).toEqual(["14px"]);
    await open("components/j3chip/");
    expect(await style("#states .j3-chip:disabled", "borderTopColor")).toEqual(["rgb(152, 111, 114)"]);
    await open("components/j3panel/");
    for (const section of ["examples", "states"]) await expect(page.locator(`#${section} .j3-panel--compact`), section).not.toHaveCount(0);
    await open("components/j3textfield/");
    expect(await style("#examples .j3-text-field-addon--prefix .j3-icon", "width")).toEqual(["14px"]);
    await open("components/j3filebrowser/");
    expect(await style('.tile[aria-pressed="true"] strong', "color")).toEqual(["rgb(244, 238, 238)"]);
    await open("components/j3messagelist/");
    expect(await style(".thread > .composer", "paddingLeft", "paddingRight")).toEqual(["8px", "8px"]);
    expect(await style(".empty .day", "marginTop", "marginBottom", "color")).toEqual(["8px", "0px", text]);
    await open("components/j3chart/");
    const diagram = page.locator(".diagram .j3-graph");
    await expect(diagram).toHaveCSS("border-top-width", "1px");
    expect(await diagram.evaluate((el) => el.getBoundingClientRect().height)).toBeCloseTo(286, 1);
    expect(await style(".docs-related-guides", "columnGap")).toEqual(["16px"]);
    await open("components/");
    expect(await style("#all-apis > p", "fontSize", "height")).toEqual(["12px", "44px"]);
    expect(await style(".docs-overview-rules", "fontSize")).toEqual(["12px"]);
    await open("use-in-vue/");
    expect(await style(".docs-draft", "width")).toEqual(["300px"]);
  },
);

test(
  "on touch the text starts 20 px under the page head, and a page with a closer start keeps its 16 px",
  scope(["default"], "Distances in the page head at 412 px, with a mouse and as a touch phone. Not the look of the parts."),
  async ({ browser }) => {
    const room = (target) => target.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const [lead, actions, menu] = [".docs-lead", ".docs-page-head .j3-page-actions", ".docs-contents-menu"].map(box);
      const text = document.querySelector(".docs-gallery-nav, .docs-intro, .docs-prose .docs-section").getBoundingClientRect();
      return [actions.top - lead.bottom, menu.top - actions.bottom, text.top - menu.bottom].map(Math.round);
    });
    for (const [touch, guide] of [[false, [10, 10, 32]], [true, [12, 8, 20]]]) {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: touch, isMobile: touch });
      try {
        const page = await context.newPage();
        for (const path of ["icons/", "components/j3badge/", "gallery-status/", "forms/", "scrollbar/", "use-in-vue/"]) {
          await page.goto(origin + path, { waitUntil: "networkidle" });
          const closer = !["icons/", "components/j3badge/"].includes(path);
          expect(await room(page), `${path} ${touch ? "touch" : "mouse"}`).toEqual(closer ? [...guide.slice(0, 2), 16] : guide);
        }
      } finally {
        await context.close();
      }
    }
  },
);

test(
  "on touch a reference table keeps its first column on one line",
  scope(["default"], "Contrast, Motion and the terminal colours at 412 px as a touch phone. A table in running text may still wrap."),
  async ({ browser }) => {
    const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    try {
      const page = await phone.newPage();
      for (const path of ["contrast/", "editor-terminal/", "motion/"]) {
        await page.goto(origin + path, { waitUntil: "networkidle" });
        const lines = await page.locator(".docs-table.is-reference td:first-child").evaluateAll((cells) => cells.map((cell) => {
          const range = document.createRange();
          range.selectNodeContents(cell);
          return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
        }));
        expect(lines.length, path).toBeGreaterThan(5);
        expect(Math.max(...lines), path).toBe(1);
      }
      // On Motion, scroll the long state names to the end and check the second column.
      const cells = page.locator("#reduced-motion .docs-table.is-reference tbody tr:first-child td");
      await expect(cells).toHaveCount(2);
      await cells.nth(1).scrollIntoViewIfNeeded();
      const covered = await cells.nth(1).evaluate((cell) => {
        const table = cell.closest("table");
        let view = table.parentElement;
        while (!/auto|scroll/.test(getComputedStyle(view).overflowX)) view = view.parentElement;
        view.scrollLeft = view.scrollWidth;
        const { left, right, top, bottom } = cell.getBoundingClientRect();
        const middle = (top + bottom) / 2;
        return [left + 6, (left + right) / 2].filter((x) => !cell.contains(document.elementFromPoint(x, middle)));
      });
      expect(covered, "places of the second column that something covers").toEqual([]);
    } finally {
      await phone.close();
    }
  },
);

test(
  "a component page shows its anatomy, live examples and states, and API descriptions beside long types",
  scope(["default"], "J3Badge at 1440 px; its tone prop lists more values than fit on one line."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3badge/`, { waitUntil: "networkidle" });
    await expect(page.locator("#usage").getByRole("heading", { name: "Anatomy" })).toBeVisible();
    await expect(page.locator("#usage .docs-anatomy-list li")).toHaveCount(1);
    for (const id of ["example", "examples", "states"]) {
      await expect(page.locator(`#${id} [data-j3-cmp="J3Badge"]`), id).toHaveText(["ok", "warning", "error", "info"]);
    }
    const table = page.getByRole("table", { name: "J3Badge API" });
    await expect(table.getByText("Semantic colour treatment.")).toBeVisible();
    // The table fits its column, so no description is scrolled out of view.
    expect(await table.evaluate((el) => {
      const rail = el.closest(".j3-scroll-area-viewport");
      return rail.scrollWidth - rail.clientWidth;
    })).toBeLessThanOrEqual(0);
  },
);

test(
  "Usage and Accessibility on a component page keep v1.38's text and spacing",
  scope(["default"], "J3Callout, J3ApiTable, J3Graph, J3Alert and J3Funnel at 1440 and 412 px; computed styles and boxes."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // The Do card repeats this page's summary, so the summary is left out.
    await page.goto(`${origin}components/j3callout/`, { waitUntil: "networkidle" });
    const advice = await page.locator('#usage [data-j3-cmp="J3DosAndDonts"] p').first().innerText();
    await expect(page.locator("#usage").getByText(advice, { exact: true })).toHaveCount(1);

    // The Anatomy note may use the whole column: v1.38 draws these 84 characters on one line.
    await page.goto(`${origin}components/j3apitable/`, { waitUntil: "networkidle" });
    const note = await page.locator("#usage .docs-anatomy > p").evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    expect(note).toBeCloseTo(1, 1);

    // A heading in the middle of a section: the 12 px gap and its own 12 px, as in v1.38.
    await page.goto(`${origin}components/j3graph/`, { waitUntil: "networkidle" });
    const middle = await page.locator("#usage > h3").first().evaluate((el) => el.getBoundingClientRect().top - el.previousElementSibling.getBoundingClientRect().bottom);
    expect(middle).toBeCloseTo(24, 0);

    await page.goto(`${origin}components/j3alert/`, { waitUntil: "networkidle" });
    const parts = await page.locator("#usage .docs-anatomy-list > li").evaluateAll((items) => items.map((item) => item.getBoundingClientRect()).map(({ top, bottom }) => [top, bottom]));
    expect(parts.length).toBeGreaterThan(1);
    expect(parts[1][0] - parts[0][1]).toBeCloseTo(6, 1);
    await expect(page.locator("#usage .docs-anatomy-list b").first()).toHaveCSS("color", "rgb(233, 148, 153)");

    await page.goto(`${origin}components/j3funnel/`, { waitUntil: "networkidle" });
    const row = page.locator("#accessibility .docs-key-row").first();
    const look = () => row.evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.paddingTop, style.paddingBottom, style.rowGap, style.columnGap, style.gridTemplateColumns.split(" ").length];
    });
    expect(await look()).toEqual(["9px", "9px", "12px", "12px", 2]);
    await page.setViewportSize({ width: 412, height: 900 });
    expect(await look()).toEqual(["9px", "9px", "8px", "8px", 1]);
  },
);

test(
  "long types leave the API descriptions room to read",
  scope(["default"], "The three component pages with the longest types, at 1440 and 1024 px."),
  async ({ page }) => {
    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const id of ["j3graph", "j3datatable", "j3filebrowser"]) {
        await page.goto(`${origin}components/${id}/`, { waitUntil: "networkidle" });
        const table = page.locator("#api .j3-api-table").first();
        await expect(table).toBeVisible();
        const facts = await table.evaluate((el) => {
          const rail = el.closest(".j3-scroll-area-viewport");
          return {
            sideways: rail.scrollWidth - rail.clientWidth,
            description: el.querySelector(".j3-api-table-note").getBoundingClientRect().width,
            cut: [...el.querySelectorAll(".j3-api-table-name, .j3-api-table-type")]
              .filter((cell) => cell.scrollWidth > cell.clientWidth).map((cell) => cell.textContent),
          };
        });
        expect(facts.sideways, `${id} at ${width}`).toBeLessThanOrEqual(0);
        expect(facts.cut, `${id} at ${width}`).toEqual([]);
        if (width === 1440) expect(facts.description, id).toBeGreaterThanOrEqual(300);
      }
    }
  },
);

test(
  "a gallery and a toolbar page do not scroll sideways on a narrow screen",
  scope(["default"], "gallery-fields at 320 px, and J3Toolbar at 360 px with the root text size doubled."),
  async ({ page }) => {
    for (const { path: at, sample, width, scale } of [
      { path: "gallery-fields/", sample: ".j3-text-field", width: 320, scale: 1 },
      { path: "components/j3toolbar/", sample: ".j3-toolbar", width: 360, scale: 2 },
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}${at}`, { waitUntil: "networkidle" });
      await expect(article(page).locator(sample).first()).toBeVisible();
      await page.evaluate((k) => {
        const root = document.documentElement;
        root.style.fontSize = `${parseFloat(getComputedStyle(root).fontSize) * k}px`;
      }, scale);
      await expect.poll(() => article(page).evaluate((el) => el.scrollWidth - el.clientWidth), { message: at }).toBeLessThanOrEqual(1);
    }
  },
);

test(
  "the focus follows a page change and Back to top to the page title",
  scope(["focus"], "Keyboard activation of the pager and Back to top. No screen reader."),
  async ({ page }) => {
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    await page.locator(".docs-footer a").last().focus();
    await page.keyboard.press("Enter");
    await arrived(page, /j3iconbutton\/$/, "J3IconButton");
    await expect(page.locator(".docs-page-head h1")).toBeFocused();
    await page.getByRole("button", { name: "Back to top" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".docs-page-head h1")).toBeFocused();
  },
);

test(
  "the outline still follows the article after a 404 page, and ignores an outline inside an example",
  scope(["default"], "In-site link from the 404 page, then the J3DocsOutline page's own live example."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    // An in-site link to a missing page shows the 404 layout without a reload, which removes the article.
    await page.locator(".docs-footer a").last().evaluate((el) => { el.setAttribute("href", "/theme/no-such-page/"); el.click(); });
    await expect(page.locator("#not-found-title")).toBeVisible();
    await page.goBack();
    await expect(page.locator(".docs-page-head h1")).toHaveText("J3Button");
    const active = page.locator('.docs-outline a[data-active="true"]');
    await article(page).evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(active).toHaveText("Related");

    await page.goto(`${origin}components/j3docsoutline/`, { waitUntil: "networkidle" });
    await article(page).evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(active).toHaveText("Related");
    await markerFits(page);
  },
);

test(
  "the outline marks the first section of a page that cannot scroll, and the last at the end of one that can",
  scope(["default"], "Analyst A439. Editor diff at 1440 × 900, and the same page in a window too low for it."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}editor-diff/`, { waitUntil: "networkidle" });
    const room = () => article(page).evaluate((el) => el.scrollHeight - el.clientHeight);
    const active = page.locator('.docs-outline a[data-active="true"]');
    expect(await room()).toBe(0);
    await expect(active).toHaveText("Side by side");
    await page.setViewportSize({ width: 1440, height: 500 });
    await expect.poll(room).toBeGreaterThan(0);
    await article(page).evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(active).toHaveText("Inline");
  },
);

test(
  "the folded search button shows its whole focus ring",
  scope(["focus-visible"], "Every ancestor inside the bar leaves room for the ring at 1024 and 412 px."),
  async ({ page }) => {
    for (const width of [1024, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
      const search = page.getByRole("button", { name: "Search Ctrl K" });
      await page.locator(".docs-brand").focus();
      await page.keyboard.press("Tab");
      await expect(search).toBeFocused();
      const clippers = await search.evaluate((button) => {
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(button);
        const reach = outlineStyle === "none" ? NaN : parseFloat(outlineWidth) + parseFloat(outlineOffset);
        const ring = button.getBoundingClientRect();
        const found = Number.isFinite(reach) && reach > 0 ? [] : ["no ring"];
        for (let el = button.parentElement; el && el !== document.body; el = el.parentElement) {
          const box = el.getBoundingClientRect();
          const clips = getComputedStyle(el).overflowX !== "visible";
          if (clips && (box.left > ring.left - reach || box.right < ring.right + reach)) found.push(el.className);
        }
        return found;
      });
      expect(clippers, `${width} px`).toEqual([]);
    }
  },
);

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test(
    "the primary sections are plain links and a phone keeps the sidebar",
    scope(["default"], "JavaScript disabled at 1440 and 412 px."),
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${origin}components/j3button/`);
      const sections = page.getByRole("navigation", { name: "Sections" }).getByRole("link");
      await expect(sections.filter({ hasText: "Components" })).toHaveAttribute("aria-current", "page");
      await sections.filter({ hasText: "Tokens" }).click();
      await expect(page).toHaveURL(/tokens\/$/);
      await page.setViewportSize({ width: 412, height: 900 });
      await expect(page.locator(".docs-side")).toBeVisible();
      await expect(page.locator(".docs-nav-toggle")).toBeHidden();
      await expect(page.locator(".docs-contents-menu")).toBeHidden();
    },
  );

  test(
    "the Components overview links to what it draws by script",
    scope(["default"], "Both long tables give way to a link, and the rules follow without an empty gap."),
    async ({ page }) => {
      await page.goto(`${origin}components/`);
      const late = page.locator(".docs-late");
      await expect(late).toHaveCount(2);
      await expect(late.nth(0).getByRole("link", { name: "J3Button" })).toHaveAttribute("href", /components\/j3button\/#api$/);
      await expect(late.nth(1).getByRole("link", { name: "Token reference" })).toHaveAttribute("href", /\/tokens\/$/);
      for (const block of await late.all()) expect((await block.boundingBox()).height).toBeLessThan(80);
      await expect(page.locator("#interaction-rules dt").first()).toHaveText("Selection");
      expect(await page.locator(".docs-overview-card").count()).toBeGreaterThanOrEqual(153);
      await expect(page.locator("#cat-layout h2")).toContainText("Layout");
      const specimens = page.locator(".docs-specimen");
      expect(await specimens.count()).toBeGreaterThan(0);
      for (const link of await specimens.all()) {
        await expect(link).toHaveText(/\S/);
        await expect(link).toHaveAttribute("href", /./);
        await expect(link.locator(".j3-icon"), "the icons are drawn by script").toHaveCount(0);
      }
    },
  );

  test(
    "a guide page and a component page can be read",
    scope(["default"], "Title, text and tables with JavaScript disabled at 1440 px."),
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const [route, title, text, tableName] of [
        ["introduction/", "Introduction", "#principles", "Orders"],
        ["components/j3button/", "J3Button", "#usage", "J3Button API"],
      ]) {
        await page.goto(`${origin}${route}`);
        await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
        await expect(page.locator(".docs-lead")).toBeVisible();
        await expect(page.locator(`${text} h2`)).toBeVisible();
        const table = page.getByRole("table", { name: tableName, exact: true });
        await expect(table).toBeVisible();
        const cells = table.getByRole("row").nth(1).getByRole("cell");
        await expect(cells.nth(2)).toBeVisible();
        for (const cell of await cells.all()) await expect(cell).toBeVisible();
      }
    },
  );
});

/** The focused element: which part of the frame it is in, its name, and whether it draws a solid 1 px ring. */
const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    const { outlineStyle, outlineWidth } = getComputedStyle(el);
    const part = [".docs-search", ".docs-settings-toggle", ".docs-side", ".docs-outline", ".docs-nav-toggle", ".docs-contents-menu"]
      .find((selector) => el.closest(selector));
    return { part, name: (el.getAttribute("aria-label") ?? el.textContent).trim(), ring: `${outlineStyle} ${outlineWidth}` };
  });
/** Presses Tab until the focus is in `part`, on `name` when given; every stop on the way must show its ring. */
const tabTo = async (page, part, name) => {
  for (let presses = 0; presses < 60; presses += 1) {
    await page.keyboard.press("Tab");
    const stop = await focused(page);
    expect(stop.ring, `${stop.part ?? "page"}: ${stop.name}`).toBe("solid 1px");
    if (stop.part === part && (!name || stop.name === name)) return;
  }
  throw new Error(`60 Tab presses did not reach ${name ?? part}`);
};

test(
  "the keyboard alone reaches and works the skip link, search, Settings, sidebar and Contents",
  scope(["focus-visible"], "Tab from the top of a guide page at 1440 px, with the ring checked at each stop. No screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}principles/`, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    expect(await focused(page)).toMatchObject({ name: "Skip to content", ring: "solid 1px" });

    await tabTo(page, ".docs-search");
    await page.keyboard.press("Enter");
    await expect(page.locator("dialog[open]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page.locator(".docs-search button")).toBeFocused();

    await tabTo(page, ".docs-settings-toggle");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("switch", { name: "Motion" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("switch", { name: "Motion" })).toBeHidden();
    await expect(page.locator(".docs-settings-toggle")).toBeFocused();

    await tabTo(page, ".docs-side", "Introduction");
    await page.keyboard.press("Enter");
    await arrived(page, /introduction\/$/, "Introduction");

    await page.goto(`${origin}principles/`, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
    await tabTo(page, ".docs-outline", "Made for people and agents");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/principles\/#people-and-agents$/);
  },
);

test(
  "on a phone the keyboard opens the drawer, which takes the focus and gives it back",
  scope(["focus-visible", "expanded"], "Drawer and Contents menu by keyboard at 412 px. No screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    await page.goto(`${origin}principles/`, { waitUntil: "networkidle" });
    await tabTo(page, ".docs-nav-toggle");
    await page.keyboard.press("Enter");
    const drawer = page.locator("dialog[open]");
    await expect(drawer).toBeVisible();
    await expect.poll(() => drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
    await expect(page.locator(".docs-nav-toggle")).toBeFocused();

    await tabTo(page, ".docs-contents-menu");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem").first()).toBeFocused();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/principles\/#[a-z-]+$/);
  },
);

test(
  "a long page prints in full, dark on white, without the frame around it",
  verification({
    component: "page",
    category: "print",
    states: ["default"],
    variants: ["docs-shell"],
    note: "The J3Link page as an A4 PDF, read back sheet by sheet with PDF.js.",
  }),
  async ({ page }) => {
    await page.goto(`${origin}components/j3link/`, { waitUntil: "networkidle" });
    await page.emulateMedia({ media: "print" });
    for (const part of [".docs-bar", ".docs-side", ".docs-outline"]) await expect(page.locator(part)).toBeHidden();
    const colours = await page.locator(".docs-main").evaluate((main) => {
      const shown = [...main.querySelectorAll("*")].filter((el) => el.checkVisibility() && el.textContent.trim());
      return [...new Set(shown.map((el) => getComputedStyle(el).color))];
    });
    expect(colours).toEqual(["rgb(0, 0, 0)"]);
    await expect(page.locator("html")).toHaveCSS("background-color", "rgb(255, 255, 255)");

    const fromKit = createRequire(path.join(repoRoot, "packages/ui/package.json"));
    const { getDocument } = await import(pathToFileURL(fromKit.resolve("pdfjs-dist/legacy/build/pdf.mjs")).href);
    const task = getDocument({ data: new Uint8Array(await page.pdf({ format: "A4" })) });
    const pdf = await task.promise;
    const sheets = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const { items } = await (await pdf.getPage(number)).getTextContent();
      sheets.push(items.map((item) => item.str).join("").replace(/\s+/g, ""));
    }
    await task.destroy();
    expect(sheets.length).toBeGreaterThan(1);
    expect(sheets[0]).toContain("J3Link");
    expect(sheets.at(-1)).toContain("Related");
    const all = sheets.join("");
    for (const heading of ["Usage", "States", "Accessibility", "API"]) expect(all).toContain(heading);
    expect(all).toContain("(https://github.com/j3w1/theme/releases)");
    expect(all).not.toContain("Reportanissue");
  },
);

test(
  "phones browse the docs in a drawer and jump through the Contents menu",
  scope(["default", "expanded"], "Drawer and Contents menu at 412 px with a fine pointer."),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    expect(await windowOverflow(page)).toEqual([0, 0, 0]);
    await page.getByRole("button", { name: "Contents" }).click();
    await page.getByRole("menuitem", { name: "API", exact: true }).click();
    await expect.poll(() => articleTop(page)).toBeGreaterThan(200);
    await page.getByRole("button", { name: "Open navigation" }).click();
    const drawer = page.locator("dialog[open]");
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Principles", exact: true }).click();
    await expect(page).toHaveURL(/principles\/$/);
    await expect(drawer).toHaveCount(0);
  },
);

test(
  "the Introduction shows its principles beside a working dispatch screen",
  scope(["default"], "Pointing at a principle, sending an order, switching the view, and the links' columns on a touch phone."),
  async ({ page, browser }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}introduction/#principles`, { waitUntil: "networkidle" });
    await expect(page.locator("#principles h2")).toBeInViewport();
    const links = page.locator(".docs-principles a");
    await expect(links).toHaveCount(8);
    await expect(page.locator("#related")).toHaveCount(0);

    const screen = page.locator("#identity-in-one-screen");
    await links.filter({ hasText: "Black first" }).focus();
    await expect(screen).toHaveCSS("outline-style", "solid");
    await links.filter({ hasText: "Nothing jumps" }).focus();
    await expect(screen).toHaveCSS("outline-style", "none");
    await expect(screen.locator(".docs-dispatch-actions")).toHaveCSS("outline-style", "solid");

    const order = screen.getByRole("row").filter({ hasText: "R22" });
    await expect(order).toContainText("Queued");
    await screen.getByRole("button", { name: "Send R22" }).click();
    await expect(order).toContainText("Sent");
    await screen.getByRole("button", { name: "Archive" }).click();
    await expect(order).toHaveCount(0);
    await screen.getByRole("button", { name: "Reset" }).click();
    await expect(order).toContainText("Queued");

    await links.last().click();
    await arrived(page, /principles\/#people-and-agents$/, "Principles");
    await expect(page.locator("#people-and-agents h2")).toBeInViewport();

    const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    try {
      const touch = await phone.newPage();
      await touch.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
      const lefts = await touch.locator(".docs-principles a").evaluateAll((items) => items.map((item) => item.getBoundingClientRect().left));
      expect(new Set(lefts).size, "v1.38 shows one column on a touch phone").toBe(1);
    } finally {
      await phone.close();
    }
  },
);

test(
  "the header, sidebar and page actions sit where v1.38 puts them",
  scope(["default"], "Measured boxes at 1440 px and the header's phone order (ruling A285)."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
    const box = async (selector) => {
      const { x, y, width, height } = await page.locator(selector).first().boundingBox();
      return [x, y, width, height].map(Math.round);
    };
    expect(await box(".docs-brand")).toEqual([12, 11, 116, 18]);
    expect((await box(".docs-search button")).filter((_, i) => i !== 1)).toEqual([144, 200, 24]);
    expect(await box(".docs-tabs")).toEqual([364, 0, 435, 39]);
    const [x, , width, height] = await box(".docs-settings-toggle");
    expect([x + width, width, height]).toEqual([1428, 24, 24]);
    await expect(page.locator(".docs-bar")).toHaveCSS("border-width", "0px 0px 1px");
    await expect(page.locator(".docs-bar :is(.j3-app-bar-version, .j3-app-bar-stamp-fallback)")).toHaveCount(0);
    expect((await box(".docs-side-nav"))[2]).toBe(227);
    // v1.38's text is 11.499995 px: a build that rounds it to 11.5 moves this label to 757.5 and its glyphs by a pixel.
    const editText = await page.getByText("Edit on GitHub", { exact: true }).boundingBox();
    expect(editText.x).toBeLessThan(757.5);
    await expect(page.locator(".docs-rail-link").first()).toHaveCSS("padding-left", "8px");
    await expect(page.locator(".docs-rail-link").first()).toHaveCSS("column-gap", "3px");
    // Both links leave the site: v1.38's 12 px arrow, a new tab, and a name that says so.
    for (const name of ["Report an issue", "View source"]) {
      const link = page.getByRole("link", { name: `${name} (opens in a new tab)`, exact: true });
      await expect(link).toHaveAttribute("target", "_blank");
      expect((await link.locator(".docs-link-out").boundingBox()).width).toBe(12);
    }
    // The colours and drawings measured in v1.38's header, sidebar foot and link icons.
    const colour = (selector) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).color);
    const [rose, bright, heading] = ["rgb(233, 148, 153)", "rgb(255, 162, 167)", "rgb(244, 238, 238)"];
    expect({
      brand: await colour(".docs-brand"), search: await colour(".docs-search button svg"), settings: await colour(".docs-settings-toggle svg"),
      foot: await colour(".docs-side-foot svg"),
    }).toEqual({ brand: rose, search: bright, settings: rose, foot: rose });
    // #1136 (D-101): doc page action buttons (Copy page as Markdown, View as Markdown, Edit on GitHub, Open in Playground) stay rose.
    for (const action of await page.locator(".docs-page-head .j3-page-actions > .j3-page-actions-copy > .j3-button, .docs-page-head .j3-page-actions > .j3-page-actions-toggle, .docs-page-head .j3-page-actions > .j3-page-actions-link").all()) {
      await expect(action).toHaveCSS("color", rose);
    }
    await expect(page.locator(".docs-tabs > [aria-current]")).toHaveCSS("border-bottom", "2px solid rgb(247, 63, 53)");
    const viewBox = (selector) => page.locator(selector).first().evaluate((el) => el.getAttribute("viewBox").split(" ").map((n) => Math.round(n * 10) / 10));
    expect(await viewBox(".docs-rail-link svg")).toEqual([0.6, 2.1, 22.8, 19.8]);
    expect(await viewBox(".docs-page-head a[href*='github'] svg")).toEqual([2.1, 3.1, 18.8, 18.8]);

    await page.setViewportSize({ width: 412, height: 900 });
    const left = async (selector) => (await box(selector))[0];
    const order = [".docs-nav-toggle", ".docs-brand", ".docs-settings-toggle", ".docs-github-link", ".docs-search button"];
    const starts = await Promise.all(order.map(left));
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    const search = await box(".docs-search button");
    expect(search[0] + search[2]).toBeLessThanOrEqual(404);
    expect({ menu: await colour(".docs-nav-toggle svg"), contents: await colour(".docs-contents-menu button[aria-haspopup]") })
      .toEqual({ menu: bright, contents: rose });
  },
);

test(
  "J3Chart page: the gauge in the numbered charts shows its reading, the other captions stay hidden (#378)",
  scope(["default"], "J3Chart page, numbered charts, at 1440 and 412 px: what is painted at the middle of the text."),
  async ({ page }) => {
    // toBeVisible ignores clip-path, so ask the browser what it paints at the middle of the text.
    const painted = (locator) =>
      locator.evaluate((el) => {
        el.scrollIntoView({ block: "center" });
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return hit !== null && el.contains(hit);
      });
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}components/j3chart/`, { waitUntil: "networkidle" });
      const cells = page.locator("#examples .cell");
      const detail = cells.locator(".j3-chart-gauge svg text").last();
      await expect(detail).toHaveText("41.2 / 60 KB gzip");
      await expect.poll(() => painted(detail), `gauge reading at ${width}`).toBe(true);
      // Only the page hides the bar chart's caption; the kit itself hides an empty one, such as the line chart's.
      await expect(cells.locator(".j3-chart-hbar > figcaption")).toHaveCSS("clip-path", "inset(50%)");
    }
  },
);

test(
  "turning Motion off in Settings reaches the whole page",
  scope(["default"], "Settings popover switch and the provider's motion mark."),
  async ({ page }) => {
    await page.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("switch", { name: "Motion" }).click();
    await expect(page.locator(".docs-app")).toHaveAttribute("data-j3-motion", "reduce");
  },
);

test(
  "a gallery page switches group from its picker, and the graph page opens its second view at full width",
  scope(["gallery-group", "gallery-crown"], "The overview group picker opens the chosen page, and #crown hides both side columns until the reader returns, by link or Back, at 1440 and 412 px. Focus by keyboard; no screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}components/j3graph/`);
    await page.getByRole("link", { name: "See it with its group in Live specimens" }).click();
    await arrived(page, `${origin}gallery-graph/`, "Graph and nodes");
    const outline = page.locator(".docs-outline");
    await expect(outline).toBeVisible();

    await page.getByRole("link", { name: "Open compact crown layout at full width" }).click();
    await expect(page.getByRole("heading", { name: "Fixed layout · compact nodes" })).toBeVisible();
    await expect(outline).toBeHidden();
    const title = page.locator(".docs-page-head h1");
    await page.getByRole("link", { name: "Return to examples" }).press("Enter");
    await expect(outline).toBeVisible();
    await expect(title, "the link that had the focus is gone").toBeFocused();

    // Back leaves the view too. A window taller than the page has no empty band above the article.
    await page.setViewportSize({ width: 1440, height: 2400 });
    await page.getByRole("link", { name: "Open compact crown layout at full width" }).press("Enter");
    const back = page.getByRole("link", { name: "Return to examples" });
    await expect(back).toBeVisible();
    const bar = await page.locator(".docs-bar").boundingBox();
    expect((await page.locator(".docs-page-head").boundingBox()).y - (bar.y + bar.height)).toBeLessThan(200);
    await back.focus();
    await page.goBack();
    await expect(outline).toBeVisible();
    await expect(title).toBeFocused();
    await page.setViewportSize({ width: 412, height: 915 });
    await page.getByRole("link", { name: "Open compact crown layout at full width" }).press("Enter");
    await back.press("Enter");
    await expect(back).toHaveCount(0);
    await expect(title).toBeFocused();
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto(`${origin}gallery-shell/`);
    await page.locator(".docs-gallery-nav").getByRole("button", { name: /Overview group/ }).click();
    await page.getByRole("option", { name: "Chat and composer" }).click();
    await arrived(page, `${origin}gallery-messages/`, "Chat and composer");
  },
);

test(
  "the main example has v1.38's small heading, 12 px around J3Fieldset's sample, and no second box around a card",
  scope(["default"], "J3Button (a heading), J3Badge (none), J3Fieldset (a kit component as the sample's root) and J3Ledger (a card) at 1280 px."),
  async ({ page }) => {
    const heading = page.locator("#example > h3");
    await page.goto(`${origin}components/j3button/`, { waitUntil: "networkidle" });
    await expect(heading).toHaveText("Save a draft");
    await page.goto(`${origin}components/j3badge/`, { waitUntil: "networkidle" });
    await expect(heading).toHaveCount(0);

    await page.goto(`${origin}components/j3fieldset/`, { waitUntil: "networkidle" });
    const room = await page.locator("#example .docs-example").evaluate((frame) => {
      const outer = frame.getBoundingClientRect();
      const inner = frame.querySelector(".j3-fieldset").getBoundingClientRect();
      const border = parseFloat(getComputedStyle(frame).borderLeftWidth);
      return { left: inner.left - outer.left - border, right: outer.right - inner.right - border, top: inner.top - outer.top - border };
    });
    expect(room.left).toBeCloseTo(12, 1);
    expect(room.right).toBeCloseTo(12, 1);
    expect(room.top).toBeCloseTo(12, 1);

    // The sample's own text setting (13 px on 18 px), not the article's.
    const sample = page.locator("#example .docs-example-live");
    await expect(sample).toHaveCSS("font-size", "13px");
    await expect(sample).toHaveCSS("line-height", "18px");

    // A sample that is a card itself: no second box, and the bar under it keeps its line.
    await page.goto(`${origin}components/j3ledger/`, { waitUntil: "networkidle" });
    await expect(page.locator("#example .docs-example")).toHaveCSS("border-top-width", "0px");
    await expect(sample).toHaveCSS("padding", "0px");
    const bar = page.locator("#example .docs-example-live + div");
    await expect(bar).toHaveCSS("padding-left", "0px");
    await expect(bar).toHaveCSS("border-top-width", "1px");
  },
);

test(
  "the Playground opens the component in the address, changes its props and writes them into the code",
  scope(["playground"], "A changed prop reaches the live example and the code, Reset clears both, and another component starts clean."),
  async ({ page }) => {
    await page.goto(`${origin}playground/?c=j3badge`);
    const view = page.locator(".docs-play-view");
    const code = page.locator(".docs-play pre");
    const first = view.locator(".j3-badge").first();
    await expect(first).toContainText("ok");
    const label = page.locator(".docs-play-controls").getByLabel("Label", { exact: true });
    await label.fill("ready to ship");
    await expect(first).toContainText("ready to ship");
    await expect(code).toContainText('label="ready to ship"');
    const status = page.locator(".docs-play-status");
    await expect(status).toHaveText("label → ready to ship");
    await label.fill("");
    await expect(status).toHaveText("label → empty");
    await label.fill("ready to ship");
    await page.locator(".docs-play").getByRole("button", { name: "Reset" }).click();
    await expect(first).not.toContainText("ready to ship");
    await expect(code).not.toContainText("ready to ship");
    await expect(status).toHaveText("Runs Vue · local example");

    await label.fill("ready to ship");
    await page.locator(".docs-play-pick").getByRole("button", { name: /Component/ }).click();
    await page.getByRole("option", { name: "J3Terminal", exact: true }).click();
    await expect(page).toHaveURL(/\?c=j3terminal$/);
    await expect(page.locator(".docs-play-status")).toHaveText("Runs Vue · local example");
    await expect(view.locator(".j3-terminal")).toBeVisible();
  },
);

test(
  "two pages' own drawings keep v1.38's colour and room",
  scope(["default"], "The step names on Spacing and density and the sent bubble on App themes at 1440 and 1024 px. Values measured on v1.38."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}spacing-and-density/`, { waitUntil: "networkidle" });
    await expect(page.locator(".docs-steps code").first()).toHaveCSS("color", "rgb(216, 187, 190)");

    for (const width of [1440, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}app-themes/`, { waitUntil: "networkidle" });
      const sent = page.locator(".docs-theme-card-picture.is-chat > .is-own").first();
      // The text ends inside the bubble's 6 px of padding, and the bubble inside its picture.
      const room = await sent.evaluate((el) => {
        const text = document.createRange();
        text.selectNodeContents(el);
        const box = el.getBoundingClientRect();
        return [box.right - 7 - text.getBoundingClientRect().right, el.parentElement.getBoundingClientRect().right - box.right];
      });
      expect(Math.min(...room), `${width}: ${room}`).toBeGreaterThan(-0.5);
    }
  },
);

test(
  "the link to the graph gallery's full-width view lands where its address does, at the graph",
  scope(["gallery-crown"], "The link followed on a fresh page, against a direct visit, at 1440 and 412 px. v1.38 lands at one place for both."),
  async ({ browser }) => {
    for (const width of [1440, 412]) {
      const tops = [];
      for (const path of ["gallery-graph/#crown", "gallery-graph/"]) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await context.newPage();
        await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
        if (!path.includes("#")) await page.getByRole("link", { name: "Open compact crown layout at full width" }).click();
        await expect(page.getByRole("heading", { name: "Fixed layout · compact nodes" })).toBeVisible();
        await page.waitForLoadState("networkidle");
        const top = () => page.locator("#crown").evaluate((el) => Math.round(el.getBoundingClientRect().top));
        await expect.poll(top, { message: `${width} ${path}` }).toBeGreaterThanOrEqual(0);
        tops.push(await top());
        // 40 px of bar and 12 px of room. Without scrolling the graph starts far lower, so that fails too.
        expect(tops.at(-1), `${width} ${path}`).toBeLessThan(100);
        await context.close();
      }
      expect(Math.abs(tops[0] - tops[1]), `${width}: ${tops}`).toBeLessThanOrEqual(1);
    }
  },
);

test(
  "a sample drawer keeps its title whole, and amounts stay on a narrow page with large text",
  scope(["default"], "J3Drawer's page at 1440 and 412 px; J3Money's page at 360 px with 200% text."),
  async ({ page }) => {
    // The sample drawer's one-word title stays on one line.
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}components/j3drawer/`, { waitUntil: "networkidle" });
      const title = page.locator(".j3-dialog-title", { hasText: "Navigation" }).first();
      expect(await title.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)))).toBe(1);
    }

    await page.setViewportSize({ width: 360, height: 900 });
    await page.goto(`${origin}components/j3money/`, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    await expect(page.locator("html")).toHaveCSS("font-size", "32px");
    await expect.poll(() => article(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    // Too wide for the page, the amount scrolls in its own box, so no digit is lost.
    expect(await page.locator(".j3-money--hero > .j3-money-val").first().evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  },
);

test(
  "the Components overview draws its two long tables before they are reached and moves nothing",
  scope(["default"], "The API table and the token rows are absent until they come near. A link to the interaction rules lands on them, and the layout shift stays within the limit."),
  async ({ page }) => {
    await page.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((list) => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shift += entry.value; })
        .observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(`${origin}components/`, { waitUntil: "networkidle" });
    await expect(page.locator("[data-docs-late]")).toHaveCount(2);
    for (const link of await page.locator(".docs-specimen").all()) {
      await expect(link.locator(".j3-icon").last()).toBeVisible();
      await expect(link.locator(":scope > i"), "every icon has taken its room").toHaveCount(0);
    }
    await expect(page.getByRole("radiogroup", { name: "Token group" }), "a control comes with its block").toHaveCount(0);
    await page.locator("#all-apis").scrollIntoViewIfNeeded();
    await expect(page.getByRole("table", { name: "J3Button API", exact: true })).toBeVisible();
    await page.locator("#theme-tokens").scrollIntoViewIfNeeded();
    await expect(page.locator(".docs-overview-tokens [role=row]:not(.is-head)").first()).toBeVisible();
    await expect(page.locator("[data-docs-late]")).toHaveCount(0);
    // v1.38 trims the empty sides of an icon in a link, also in a block that came late.
    const boxOf = (icon) => icon.evaluate((el) => el.getAttribute("viewBox").split(" ").map((n) => Math.round(Number(n) * 10) / 10));
    const arrow = [3.1, 5.1, 17.8, 13.8];
    expect(await boxOf(page.locator(".docs-specimen svg").first())).toEqual([2.1, 2.1, 19.8, 19.8]);
    expect(await boxOf(page.locator(".docs-specimen").first().locator("svg").last())).toEqual(arrow);
    const gallery = page.locator("#all-apis .docs-arrow-links a");
    expect(await boxOf(gallery.locator("svg"))).toEqual(arrow);
    await expect(gallery).toHaveCSS("font-size", "12px");

    // And on a page opened by a link, where the row is drawn before it is on the page.
    await page.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
    await page.locator('a[href="/theme/principles/"]').first().click();
    await expect(page.locator("h1")).toHaveText("Principles");
    expect(await boxOf(page.locator(".docs-arrow-links svg").first())).toEqual(arrow);
    await page.goto(`${origin}components/#interaction-rules`, { waitUntil: "networkidle" });
    const heading = page.locator("#interaction-rules h2");
    await expect(heading).toBeInViewport();
    await expect(page.locator(".docs-overview-tokens")).toBeVisible();
    await expect(heading).toBeInViewport();
    expect(await page.evaluate(() => window.shift)).toBeLessThanOrEqual(0.05);
  },
);

test(
  "the spacing steps keep name, size and bar apart, and the bars keep their proportions on a phone",
  scope(["default"], "All nine rows at 1440 and 412 px: nothing touches, and each bar is its step's share of the longest."),
  async ({ page }) => {
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}spacing-and-density/`, { waitUntil: "networkidle" });
      const rows = await page.locator(".docs-steps > div").evaluateAll((all) => all.map((row) => {
        const [name, size, bar] = ["code", "small", "i"].map((tag) => row.querySelector(tag).getBoundingClientRect());
        return { step: Number.parseInt(row.querySelector("small").textContent, 10), gaps: [size.left - name.right, bar.left - size.right], bar: bar.width };
      }));
      expect(rows.map(({ step }) => step)).toEqual([2, 4, 6, 8, 10, 12, 16, 20, 24]);
      const longest = rows.at(-1).bar;
      for (const { step, gaps, bar } of rows) {
        for (const gap of gaps) expect(gap, `${step} at ${width} px`).toBeGreaterThan(0);
        expect(Math.abs(bar - (longest * step) / 24), `${step} at ${width} px`).toBeLessThanOrEqual(1);
      }
      if (width === 1440) expect(longest).toBe(288);
    }
  },
);

test(
  "a table of short values keeps its rows on one line, and scrolls on a phone only when it must",
  scope(["default"], "Both tables of the Contrast page at 412 px: the short one fits, the wide one scrolls, and no value wraps."),
  async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 900 });
    await page.goto(`${origin}contrast/`, { waitUntil: "networkidle" });
    const table = page.getByRole("table", { name: "Scrollbar contrast" });
    await expect(table).toBeVisible();
    const { inner, outer } = await table.evaluate((node) => {
      const view = node.closest(".j3-scroll-area-viewport");
      return { inner: view.scrollWidth, outer: view.clientWidth };
    });
    expect(inner).toBeLessThanOrEqual(outer);
    const heights = await page.getByRole("table", { name: "Text contrast" }).locator("tbody tr")
      .evaluateAll((rows) => rows.map((row) => Math.round(row.getBoundingClientRect().height)));
    expect(heights).toHaveLength(29);
    expect(new Set(heights).size, `row heights ${heights}`).toBe(1);
    expect(heights[0]).toBeLessThan(60);
  },
);

test(
  "Token reference holds every token in the page, and each row works once it is reached",
  scope(["default", "filtered"], "Every row is in the served HTML. The last row opens its card on keyboard focus, before anything scrolled to it, and the filter works on rows that were never seen."),
  async ({ page }) => {
    const html = await (await page.request.get(`${origin}tokens/`)).text();
    const served = html.match(/<div role="row" class="docs-token"/g)?.length ?? 0;
    expect(served).toBeGreaterThan(150);
    await page.goto(`${origin}tokens/`, { waitUntil: "networkidle" });
    const rows = page.locator(".docs-token:not(.is-head)");
    await expect(rows).toHaveCount(served);
    // Every second row is shaded, also where one block of rows ends and the next begins.
    const shades = await rows.evaluateAll((all) => all.slice(0, 20).map((row) => getComputedStyle(row).backgroundColor));
    expect(new Set(shades).size).toBe(2);
    shades.forEach((shade, index) => { expect(shade, `row ${index + 1}`).toBe(shades[index % 2]); });

    const last = rows.last().locator(".docs-token-name");
    const name = (await last.textContent()).trim();
    const before = rows.nth(served - 2);
    const beforeName = before.locator(".docs-token-name");
    await beforeName.focus();
    await before.getByRole("button", { name: `Copy ${(await beforeName.textContent()).trim()}`, exact: true }).focus();
    await page.keyboard.press("Tab");
    await expect(last).toBeFocused();
    await expect(page.getByRole("dialog", { name: `Token ${name}` })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.goto(`${origin}tokens/`, { waitUntil: "networkidle" });
    await page.getByLabel("Filter tokens").fill(name);
    await expect(rows.first().locator("mark").first()).toBeVisible();
    await expect(rows.filter({ hasText: name }).first()).toBeVisible();
    await page.getByRole("textbox", { name: "Filter tokens" }).fill("");
    await expect(rows).toHaveCount(served);
  },
);

test(
  "the article keeps 12 px on its right once while it scrolls, and v1.38's whole margin when it does not",
  scope(["default"], "Introduction at 1440, 1024 and 412 px, in a short and a very tall window, with a mouse, and at 412 px as a touch phone."),
  async ({ page, browser }) => {
    const room = (target) => target.locator(".docs-main-wrap").evaluate((wrap) => {
      const column = wrap.closest(".docs-article").getBoundingClientRect();
      return Math.round((column.right - wrap.getBoundingClientRect().right + parseFloat(getComputedStyle(wrap).paddingRight)) * 100) / 100;
    });
    const scrolls = (target) => article(target).evaluate((view) => view.scrollHeight > view.clientHeight);
    for (const width of [1440, 1024, 412]) {
      for (const [height, scrolling] of [[900, true], [9000, false]]) {
        await page.setViewportSize({ width, height });
        await page.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
        expect(await scrolls(page), `${width} x ${height}`).toBe(scrolling);
        const margin = scrolling ? 12 : width > 840 ? 32 : 16;
        await expect.poll(() => room(page), { message: `${width} x ${height}` }).toBe(margin);
      }
    }
    const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    try {
      const touch = await phone.newPage();
      await touch.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
      expect(await room(touch)).toBe(12);
    } finally {
      await phone.close();
    }
  },
);

test(
  "the fixed agents maps are larger on touch, and a stat's trend line keeps clear of its value",
  scope(["default", "gallery-crown"], "Map sizes at 412 px with a mouse and as a touch phone; J3Stat's example at 360 and 412 px as a touch phone."),
  async ({ browser }) => {
    for (const [touch, size] of [[false, [1260, 550]], [true, [1500, 720]]]) {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: touch, isMobile: touch });
      try {
        const page = await context.newPage();
        await page.goto(`${origin}gallery-graph/`, { waitUntil: "networkidle" });
        const agentsMap = page.getByRole("group", { name: "Agents map" });
        await expect(agentsMap).toBeVisible();
        const agentsBox = await agentsMap.evaluate((el) => ({
          width: el.offsetWidth,
          height: el.offsetHeight,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }));
        expect(agentsBox.width, `gallery-graph/ ${touch ? "touch" : "mouse"} width`).toBeGreaterThan(0);
        expect(agentsBox.width, `gallery-graph/ ${touch ? "touch" : "mouse"} fits 412`).toBeLessThanOrEqual(412);
        expect(agentsBox.height, `gallery-graph/ ${touch ? "touch" : "mouse"} height`).toBeGreaterThan(0);
        expect(agentsBox.overflow, `gallery-graph/ ${touch ? "touch" : "mouse"} no sideways scroll`).toBeLessThanOrEqual(0);
        await expect(agentsMap).toHaveAttribute("data-j3-phone-list", "true");
        await expect(agentsMap.locator(".j3-graph-phone-list")).toBeVisible();
        await expect(agentsMap.locator(".j3-graph-fleet-more").first()).toBeVisible();
        const zoomGraphRoot = page.locator(".j3-graph-root:has(.j3-graph-zoom-output)").first();
        await expect(zoomGraphRoot.getByRole("button", { name: "Fit to view" })).toBeVisible();
        const zoomOutput = zoomGraphRoot.locator(".j3-graph-zoom-output");
        const zoomBefore = parseInt((await zoomOutput.textContent()) ?? "0", 10);
        await zoomGraphRoot.getByRole("button", { name: "Zoom in" }).click();
        await expect.poll(async () => parseInt((await zoomOutput.textContent()) ?? "0", 10)).toBeGreaterThan(zoomBefore);

        await page.goto(`${origin}gallery-graph/#crown`, { waitUntil: "networkidle" });
        const crownMap = page.getByRole("region", { name: "Crown layout, scrolls sideways" }).locator(".j3-graph");
        await expect(crownMap).toBeVisible();
        expect(await crownMap.evaluate((el) => [el.offsetWidth, el.offsetHeight]), `gallery-graph/#crown ${touch ? "touch" : "mouse"}`).toEqual(size);
        if (!touch) continue;
        for (const width of [360, 412]) {
          await page.setViewportSize({ width, height: 915 });
          await page.goto(`${origin}components/j3stat/`, { waitUntil: "networkidle" });
          const room = await page.locator("#example .j3-stat").first().evaluate((stat) => {
            const range = document.createRange();
            range.selectNodeContents(stat.querySelector(".j3-stat-value"));
            return stat.querySelector(".j3-sparkline svg").getBoundingClientRect().left - range.getBoundingClientRect().right;
          });
          expect(room, `${width} px`).toBeGreaterThan(4);
        }
      } finally {
        await context.close();
      }
    }
  },
);

test(
  "a section address typed in the graph page's full-width view opens that section",
  scope(["gallery-crown"], "The address changes as it does when typed, without a click, at 1440 px. No screen reader."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}gallery-graph/#crown`, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Fixed layout · compact nodes" })).toBeVisible();
    await page.evaluate(() => { window.location.hash = "#sample-j3nodechip"; });
    await expect(page.locator(".docs-outline")).toBeVisible();
    const section = page.locator("#sample-j3nodechip");
    await expect(section).toBeFocused();
    await expect(section.locator("h2")).toBeInViewport();
  },
);

test(
  "the forms page keeps a draft through a failed save and moves focus to each result",
  scope(["pattern-forms"], "Invalid tag, failed save, retry and confirmation on the simulated release form, Reset with an emptied number field, and focus after a repeated row is removed."),
  async ({ page }) => {
    await page.goto(`${origin}forms/`, { waitUntil: "networkidle" });
    const tag = page.getByRole("textbox", { name: "Release tag" });
    const saveDraft = page.getByRole("button", { name: "Save draft" });
    await tag.fill("5.1");
    await saveDraft.click();
    await expect(tag).toBeFocused();
    await expect(page.getByText("Enter a version such as v5.0.0.")).toBeVisible();

    await tag.fill("v5.1.0");
    await saveDraft.click();
    const retry = page.getByRole("button", { name: "Retry" });
    await expect(retry).toBeFocused();
    await expect(tag).toHaveValue("v5.1.0");
    await retry.click();
    // The button that shows the progress takes the focus until the result is there.
    await expect(saveDraft).toBeFocused();
    const saved = page.getByRole("status").filter({ hasText: "Draft v5.1.0 saved with 4 workers." });
    await expect(saved).toBeFocused();

    // Reset also replaces a field that was emptied and never became a number.
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    const workers = page.getByRole("spinbutton", { name: "Workers", exact: true });
    await workers.fill("");
    await workers.blur();
    await expect(workers).toHaveAttribute("aria-invalid", "true");
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(workers).toHaveValue("4");
    await expect(workers).not.toHaveAttribute("aria-invalid", "true");

    const add = page.getByRole("button", { name: "Add check" });
    await add.click();
    await add.click();
    // The last row has none after it, so the row before it takes the focus.
    await page.getByRole("button", { name: "Remove check 3" }).press("Enter");
    await expect(page.getByRole("button", { name: "Remove check 2" })).toBeFocused();
    await page.getByRole("button", { name: "Remove check 1" }).press("Enter");
    await expect(page.getByRole("button", { name: "Remove check 2" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(add).toBeFocused();
  },
);

test(
  "the tables page keeps checked rows through a filter, and the chat page filters its list",
  scope(["pattern-tables", "pattern-chat"], "The text of one full order row, the selected count after filtering, focus after the table's Retry, the letters and name of the open chat's avatar, and the pressed chat filter with an empty search."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}tables-and-filters/`, { waitUntil: "networkidle" });
    const queue = page.locator("#sorting-and-filtering");
    const order = queue.getByRole("row", { name: /Shelf markers/ });
    for (const text of ["Shelf markers", "42", "ok"]) await expect(order.getByText(text, { exact: true })).toBeVisible();
    // The table's own bar shows the count too; this is the page's status line, which stays through a filter.
    const selected = queue.getByRole("status").filter({ hasText: /^1 selected item$/ });
    await order.getByRole("checkbox").click();
    await expect(selected).toBeVisible();
    // The line about the review ends with the next change of the selection.
    await queue.getByRole("button", { name: "Review selected" }).click();
    await expect(queue.getByRole("status").filter({ hasText: /^Reviewing R16$/ })).toBeVisible();
    const other = queue.getByRole("row", { name: /Return labels/ }).getByRole("checkbox");
    await other.click();
    await expect(queue.getByRole("status").filter({ hasText: /^2 selected items$/ })).toBeVisible();
    await other.click();
    await expect(selected).toBeVisible();
    await queue.getByRole("tab", { name: "Failed" }).click();
    await expect(queue.getByRole("row", { name: /Shelf markers/ })).toHaveCount(0);
    await expect(selected).toBeVisible();

    const states = page.getByRole("radiogroup", { name: "Table state" });
    await states.getByRole("radio", { name: "Error" }).click();
    await page.getByRole("button", { name: "Retry" }).press("Enter");
    await expect(states.getByRole("radio", { name: "Ready" })).toBeFocused();
    await expect(states.getByRole("radio", { name: "Ready" })).toBeChecked();

    await page.goto(`${origin}chat/`, { waitUntil: "networkidle" });
    // The thread's avatar shows the open chat's letters, and speaks its whole name.
    await expect(page.locator(".is-thread").getByRole("img", { name: "Pedidos Arequipa", exact: true }).first()).toHaveText("PA");
    const list = page.getByRole("group", { name: "Chat list", exact: true });
    // Text typed for one chat does not follow into another.
    const reply = page.locator(".docs-chat-desktop .is-thread").getByRole("textbox", { name: "Message", exact: true });
    await reply.fill("hola");
    await list.getByText("Mei Chen").first().click();
    await expect(page.getByRole("group", { name: "Mei Chen", exact: true })).toBeVisible();
    await expect(reply).toHaveValue("");
    await list.getByRole("button", { name: /^Groups/ }).click();
    await expect(list.getByText("Quality checks")).toBeVisible();
    await expect(list.getByText("Mei Chen")).toHaveCount(0);
    await list.getByRole("textbox", { name: "Search chats" }).fill("no such chat");
    await expect(list.getByText("No chats match.")).toBeVisible();
  },
);

test(
  "the finance page gives its converter, budget and calendar the values they show",
  scope(["pattern-finance"], "The converter's fee and received amount, the budget's period and the weekday column of December 1, 2026."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}finance-patterns/`, { waitUntil: "networkidle" });
    // 10,000 less the 0.25% fee, at 7.2485.
    await expect(page.locator(".j3-fxc-result-val")).toContainText("72,303.79");
    await expect(page.locator(".j3-fxc-fee")).toContainText("25.00");
    await expect(page.getByText("Dec 2026 · day 14 of 31")).toBeVisible();
    const calendar = page.locator('[data-j3-cmp="J3PnLCalendar"]');
    const first = await calendar.locator(".j3-heat-cell").first().boundingBox();
    const tuesday = await calendar.getByText("Tue", { exact: true }).boundingBox();
    expect(Math.abs(first.x + first.width / 2 - tuesday.x - tuesday.width / 2)).toBeLessThan(2);
  },
);

test(
  "the finance page keeps its quick actions at the bottom of a phone screen",
  scope(["pattern-finance"], "One bar: at 412 px it sticks to the screen's bottom while its section scrolls and ends below the last row; at 1440 px it stands in the balance."),
  async ({ page }) => {
    const bar = page.locator('[data-j3-cmp="J3QuickActions"]');
    const section = page.locator("#balance-and-privacy");
    const footer = section.locator(".j3-balance-hero-footer");
    await page.setViewportSize({ width: 412, height: 700 });
    await page.goto(`${origin}finance-patterns/`, { waitUntil: "networkidle" });
    await expect(footer).toHaveCount(0);
    await expect(bar).toHaveCount(1);
    const bottom = () => bar.evaluate((el) => Math.round(innerHeight - el.getBoundingClientRect().bottom));

    // Halfway down the section the bar is at the screen's bottom, on top, and the section goes on below it.
    await section.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect.poll(() => articleTop(page)).toBeGreaterThan(0);
    await expect.poll(bottom).toBe(0);
    expect(await section.evaluate((el) => el.getBoundingClientRect().bottom > innerHeight)).toBe(true);
    expect(await bar.getByRole("button").first().evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    })).toBe(true);

    // At the section's end it lies under the last row and covers nothing.
    const middle = await articleTop(page);
    await section.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
    await expect.poll(() => articleTop(page)).toBeGreaterThan(middle);
    const [row, own] = await Promise.all([section.locator(".docs-panels").boundingBox(), bar.boundingBox()]);
    expect(row.y + row.height).toBeLessThanOrEqual(own.y);

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(bar).toHaveCount(1);
    await expect(footer.locator('[data-j3-cmp="J3QuickActions"]')).toHaveCount(1);
  },
);

test(
  "keyboard focus never ends behind the finance page's quick actions on a phone",
  scope(["pattern-finance"], "Tab and Shift+Tab through the section at 412 and 320 px; the scrolling area's bottom scroll-padding on a phone, at 1440 px and on another page."),
  async ({ page }) => {
    const bar = page.locator('.docs-balance [data-j3-cmp="J3QuickActions"]');
    // The focused control of the section: whether the row covers all of it, or null once the focus is in the row.
    const focused = () => page.evaluate(() => {
      const row = document.querySelector('[data-j3-cmp="J3QuickActions"]');
      const active = document.activeElement;
      if (row.contains(active)) return null;
      const [own, over] = [active.getBoundingClientRect(), row.getBoundingClientRect()];
      return { inside: Boolean(active.closest(".docs-balance")), covered: own.top >= over.top && own.bottom <= over.bottom };
    });
    for (const width of [412, 320]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(`${origin}finance-patterns/`, { waitUntil: "networkidle" });
      await expect(page.locator(".j3-balance-hero-footer")).toHaveCount(0);
      const height = await bar.evaluate((el) => el.offsetHeight);
      await expect(article(page)).toHaveCSS("scroll-padding-bottom", `${height + 4}px`);

      await page.locator(".j3-balance-hero-eye").focus();
      let forwards = 0;
      for (; forwards < 40; forwards++) {
        await page.keyboard.press("Tab");
        const now = await focused();
        if (!now) break;
        expect(now).toEqual({ inside: true, covered: false });
      }
      expect(forwards).toBeGreaterThan(2);
      expect(forwards).toBeLessThan(40);

      // Within the row the page stays where it is.
      const top = await articleTop(page);
      await page.keyboard.press("Tab");
      expect(await focused()).toBeNull();
      expect(await articleTop(page)).toBe(top);

      await page.keyboard.press("Shift+Tab");
      for (let back = 0; back < forwards; back++) {
        await page.keyboard.press("Shift+Tab");
        expect(await focused()).toEqual({ inside: true, covered: false });
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(article(page)).toHaveCSS("scroll-padding-bottom", "auto");
    await page.setViewportSize({ width: 412, height: 700 });
    await expect(article(page)).not.toHaveCSS("scroll-padding-bottom", "auto");
    const next = page.locator(".docs-next-links a").first();
    const destination = new URL(await next.getAttribute("href"), page.url()).href;
    await next.click();
    await expect(page).toHaveURL(destination);
    await expect(page).not.toHaveURL(/finance-patterns/);
    await expect(bar).toHaveCount(0);
    await expect(article(page)).toHaveCSS("scroll-padding-bottom", "auto");
  },
);

test(
  "the finance page's quick actions keep the focus when they move, and hydrate without a warning on a phone",
  scope(["pattern-finance"], "Focus set before the page's scripts run at 412 px, and across the 480 px limit in both directions; console messages about hydration."),
  async ({ page }) => {
    const problems = [];
    page.on("console", (message) => { if (/hydrat|mismatch/i.test(message.text())) problems.push(message.text()); });
    page.on("pageerror", (error) => problems.push(String(error)));
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await page.route("**/*.js", async (route) => { await held; await route.continue(); });

    await page.setViewportSize({ width: 412, height: 700 });
    await page.goto(`${origin}finance-patterns/`, { waitUntil: "commit" });
    const bar = page.locator('[data-j3-cmp="J3QuickActions"]');
    const footer = page.locator("#balance-and-privacy .j3-balance-hero-footer");
    const second = bar.getByRole("button").nth(1);
    // The server's page has the bar in the balance.
    await expect(footer).toHaveCount(1);
    await second.focus();
    release();
    await expect(footer).toHaveCount(0);
    await expect(second).toBeFocused();
    expect(problems).toEqual([]);

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(footer).toHaveCount(1);
    await expect(second).toBeFocused();
    await page.setViewportSize({ width: 412, height: 700 });
    await expect(footer).toHaveCount(0);
    await expect(second).toBeFocused();
  },
);

test(
  "the header's icons sit where v1.38 puts them on a narrow window and a phone",
  scope(["default"], "Measured icon positions at 1024 and 412 px, the search label's colour at 1440 px, and how the settings icon is drawn."),
  async ({ page }) => {
    const place = async (selector) => {
      const { x, width } = await page.locator(selector).first().boundingBox();
      return [x, width];
    };
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
    await expect(page.locator(".docs-search button")).toHaveCSS("color", "rgb(255, 162, 167)");
    await expect(page.locator(".docs-settings-toggle svg")).toHaveCSS("stroke-linejoin", "round");
    expect(await place(".docs-github-link svg")).toEqual([1377, 14]);
    await expect(page.locator(".docs-github-link svg")).toHaveCSS("padding-left", "0.875px");

    await page.setViewportSize({ width: 1024, height: 900 });
    await expect.poll(() => place(".docs-search button svg")).toEqual([151, 16]);

    await page.setViewportSize({ width: 412, height: 900 });
    await expect.poll(() => place(".docs-search button svg")).toEqual([380, 16]);
    expect(await place(".docs-github-link")).toEqual([336, 24]);
    expect(await place(".docs-settings-toggle")).toEqual([304, 24]);
  },
);

test(
  "a page that only fits with the narrow margin settles on it",
  scope(["default"], "Introduction at 1024 px with two added boxes that share a line only beside the narrow margin, in one window height between the two page heights, with a mouse."),
  async ({ page }) => {
    const height = (margin) => page.evaluate((right) => {
      const wrap = document.querySelector(".docs-main-wrap");
      wrap.style.paddingRight = right;
      const { height: used } = wrap.getBoundingClientRect();
      wrap.style.paddingRight = "";
      return Math.ceil(used);
    }, margin);
    await page.setViewportSize({ width: 1024, height: 9000 });
    await page.goto(`${origin}introduction/`, { waitUntil: "networkidle" });
    // The column is 740 px wide beside 12 px and 720 px beside 32, so 2 x 365 px need a second line there.
    await page.evaluate(() => {
      const line = document.createElement("div");
      for (let i = 0; i < 2; i += 1) {
        const box = document.createElement("span");
        box.style.cssText = "display: inline-block; width: 365px; height: 60px";
        line.append(box);
      }
      document.querySelector(".docs-main").append(line);
    });
    const bar = 9000 - await article(page).evaluate((view) => view.clientHeight);
    const [narrow, wide] = [await height("12px"), await height("32px")];
    expect(wide - narrow).toBeGreaterThanOrEqual(60);
    // The page fits with 12 px here and not with 32.
    await page.setViewportSize({ width: 1024, height: bar + narrow + Math.floor((wide - narrow) / 2) });
    const wrap = page.locator(".docs-main-wrap");
    await expect(wrap).toHaveCSS("padding-right", "12px");
    const seen = await wrap.evaluate(async (el) => {
      const pads = new Set();
      for (let i = 0; i < 30; i += 1) {
        await new Promise((done) => requestAnimationFrame(done));
        pads.add(getComputedStyle(el).paddingRight);
      }
      return [...pads];
    });
    expect(seen).toEqual(["12px"]);
  },
);

test(
  "the gallery's time sample hydrates cleanly, then counts back from the reader's clock",
  scope(["gallery-relative-time"], "Three labels after mount at a fixed clock, and no hydration message in the console."),
  async ({ page }) => {
    const messages = [];
    page.on("console", (message) => messages.push(message.text()));
    page.on("pageerror", (error) => messages.push(String(error)));
    await page.clock.setFixedTime(new Date("2026-01-01T12:00:00Z"));
    await page.goto(`${origin}gallery-timeline/`, { waitUntil: "networkidle" });
    await expect(page.locator("#sample-j3relativetime time")).toHaveText(["3 min ago", "4 hr ago", "Nov 22"]);
    expect(messages.filter((text) => /hydrat|mismatch/i.test(text))).toEqual([]);
  },
);

test(
  "reading text is 72ch wide and 80ch in a window above 1440 px, in the page's own text as in J3Prose",
  scope(["default"], "Computed maximum widths on one component page at 1440 and 1600 px."),
  async ({ page }) => {
    for (const [width, measure] of [[1440, 72], [1600, 80]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}components/j3prose/`, { waitUntil: "networkidle" });
      for (const selector of [".docs-lead", ".docs-section > p", ".j3-prose:not(.docs-prose) p"]) {
        const [actual, expected] = await page.locator(selector).first().evaluate((el, ch) => {
          const before = getComputedStyle(el).maxWidth;
          el.style.maxWidth = `${ch}ch`;
          return [before, getComputedStyle(el).maxWidth];
        }, measure);
        expect(actual, `${selector} at ${width} px`).toBe(expected);
      }
    }
  },
);

test(
  "Home starts where v1.38 has it: 12 px of room, the mark level with the title, the lead beside it or on touch below it",
  scope(["default"], "Positions of the page head only: a mouse at 1440 and 412 px, a touch phone at 412 px. Not the page's own content."),
  async ({ page, browser }) => {
    const head = (target) => target.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const start = box("#main").top;
      const mark = box(".docs-hero-mark");
      const [title, top, bottom, lead] = [box(".docs-page-head h1").top, mark.top, mark.bottom, box(".docs-lead").top].map((y) => Math.round(y - start));
      return { title, top, bottom, lead };
    });
    for (const width of [1440, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(origin, { waitUntil: "networkidle" });
      expect(await head(page), `${width} px`).toEqual({ title: 36, top: 36, bottom: 92, lead: 69 });
    }
    const phone = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    try {
      const touch = await phone.newPage();
      await touch.goto(origin, { waitUntil: "networkidle" });
      const { bottom, lead } = await head(touch);
      expect(lead).toBe(bottom);
    } finally {
      await phone.close();
    }
  },
);

test(
  "J3SkipLink's page shows the real link on Tab, Enter moves to Usage, and the picture takes no focus",
  scope(["default", "focus-visible"], "The main example at 1280 px and at 412 px: a held picture and a working link in one box."),
  async ({ page }) => {
    for (const width of [1280, 412]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}components/j3skiplink/`, { waitUntil: "networkidle" });
      const real = page.locator("#example .docs-example-live a.j3-skip-link");
      const picture = page.locator("#example .docs-stage a.j3-skip-link");
      await expect(picture).toBeVisible();
      expect(await picture.evaluate((el) => { el.focus(); return el === document.activeElement; })).toBe(false);
      await expect(real).toHaveCSS("clip-path", "inset(50%)");

      // Start from the last control before the link, as a keyboard user does.
      await real.evaluate((link) => {
        const stops = [...document.querySelectorAll("a[href], button")]
          .filter((el) => el.tabIndex >= 0 && !el.disabled && !el.closest("[inert]") && el.checkVisibility({ visibilityProperty: true }));
        stops[stops.indexOf(link) - 1].focus();
      });
      await page.keyboard.press("Tab");
      await expect(real).toBeFocused();
      await expect(real).toHaveCSS("clip-path", "none");
      const box = (locator) => locator.boundingBox();
      const [link, held, text] = await Promise.all([box(real), box(picture), box(page.locator("#example .docs-example-live p"))]);
      expect(link.x, `${width}: beside the picture`).toBeGreaterThan(held.x + held.width);
      expect(link.y + link.height, `${width}: over the sentence`).toBeLessThanOrEqual(text.y);

      await page.keyboard.press("Enter");
      await expect(page.locator("#usage")).toBeFocused();
    }
  },
);

test(
  "the Usage sentence stands under the Do and Don't card on J3Status, J3Dialog, J3Code and J3Table, and over it elsewhere",
  scope(["default"], "Order of the sentence and the card on these four pages and on J3Badge."),
  async ({ page }) => {
    for (const [id, below] of [["j3status", true], ["j3dialog", true], ["j3code", true], ["j3table", true], ["j3badge", false]]) {
      await page.goto(`${origin}components/${id}/`, { waitUntil: "networkidle" });
      const sentence = page.locator("#usage > p");
      await expect(sentence, id).toHaveCount(1);
      const [text, card] = await Promise.all([sentence.boundingBox(), page.locator("#usage .j3-dos-and-donts").boundingBox()]);
      expect(text.y > card.y, id).toBe(below);
    }
  },
);

test(
  "a still picture beside the main example is drawn in place and is not in Show code",
  scope(["default"], "J3Popover's page at 1280 px: the picture takes no input, the live example beside it still opens and hides the picture while it is open, and the code holds only the live example. J3DatePicker's picture hides too, J3TimePicker's stays."),
  async ({ page }) => {
    await page.goto(`${origin}components/j3popover/`, { waitUntil: "networkidle" });
    const frame = page.locator("#example .docs-example");
    const still = frame.locator("> .docs-stage");
    await expect(still).toHaveCount(1);
    await expect(still).toHaveAttribute("inert", "");
    await expect(still.locator(".j3-popover-panel")).toBeVisible();
    await expect(page.locator(":popover-open")).toHaveCount(0);

    // The scrim behind the panel is a popover as well, so only panels are counted.
    // The open live panel takes the picture's place, and the frame keeps its height (A520).
    const height = (await frame.boundingBox()).height;
    await frame.locator(".docs-example-live button").first().click();
    await expect(page.locator(".j3-popover-panel:popover-open")).toHaveCount(1);
    await expect(still.locator(".j3-popover-panel")).toBeHidden();
    expect((await frame.boundingBox()).height).toBe(height);
    await page.keyboard.press("Escape");
    await expect(page.locator(":popover-open")).toHaveCount(0);
    await expect(still.locator(".j3-popover-panel")).toBeVisible();

    await frame.getByRole("button", { name: "Show code" }).click();
    const code = frame.locator(".j3-example-frame-code");
    await expect(code).toContainText("J3Popover");
    await expect(code).not.toContainText("Stage");

    // J3TimePicker's picture is a second field beside the live one, so it stays.
    for (const [id, stays] of [["j3datepicker", false], ["j3timepicker", true]]) {
      await page.goto(`${origin}components/${id}/`, { waitUntil: "networkidle" });
      const panel = page.locator("#example .docs-example > .docs-stage .j3-popover-panel").first();
      await expect(panel, id).toBeVisible();
      await page.locator("#example .docs-example-live button[aria-expanded]").first().click();
      await expect(page.locator(".j3-popover-panel:popover-open"), id).toHaveCount(1);
      await expect(panel, id).toBeVisible({ visible: stays });
      await page.keyboard.press("Escape");
      await expect(page.locator(":popover-open"), id).toHaveCount(0);
      await expect(panel, id).toBeVisible();
    }
  },
);

// The part of a component that a held cell paints, and the element that takes the focus when that is another one.
const HELD_PARTS = [
  // Before the checkbox: a table with row selection holds checkboxes too.
  [".j3-data-table tbody td"],
  [".j3-split-button-main"],
  [".j3-text-field-box", "input"],
  [".j3-textarea-box", "textarea"],
  [".j3-range-thumb"],
  [".j3-checkbox-control"],
  [".j3-radio"],
  [".j3-splitter-handle"],
  [".j3-breadcrumbs-link"],
  [".j3-tree-option"],
  [".j3-sidebar-nav-item"],
  [".j3-list-row.j3-row-has-action", ".j3-row-action"],
  [".j3-menu-item"],
  ["a.j3-card"],
  ["button.j3-thumbnail"],
  ["button.j3-chip"],
  [".j3-skip-link"],
  [".j3-link"],
  [".j3-button"],
];
// These two pages show one state at a time, chosen with a button that carries the state's name.
const HELD_PICKERS = { J3Button: ["hover", "focus-visible", "pressed"], J3DatePicker: ["focus-visible"] };

// One test for each page with held cells, so that a fault on one page does not hide the others.
const HELD_DIR = path.join(repoRoot, "packages/ui/examples/states");
const HELD_PAGES = readdirSync(HELD_DIR).sort()
  .filter((file) => /docs-state-render--(hover|focus|pressed)/.test(readFileSync(path.join(HELD_DIR, file), "utf8")))
  .map((file) => file.slice(0, -4));
if (!HELD_PAGES.length) throw new Error("No page has a held cell, so the held looks would go untested.");

const look = (part) => part.evaluate((el) => {
  const css = getComputedStyle(el);
  const sides = ["top", "right", "bottom", "left"].map((side) =>
    ["style", "width", "color"].map((key) => css.getPropertyValue(`border-${side}-${key}`)).join(" "));
  const outline = css.outlineStyle === "none" ? "none" : [css.outlineStyle, css.outlineWidth, css.outlineColor, css.outlineOffset].join(" ");
  // J3Link draws its underline as the background of an inner span, and dims while pressed.
  const ink = el.querySelector(".j3-link-ink");
  const underline = ink ? getComputedStyle(ink).backgroundImage : "none";
  return { color: css.color, fill: css.backgroundColor, border: sides, outline, opacity: css.opacity, underline };
});

async function compareHeld(page, cell, label) {
  const kind = await cell.evaluate((el) => /docs-state-render--(hover|focus|pressed)/.exec(el.className)[1]);
  let part;
  let target;
  for (const [selector, inner] of HELD_PARTS) {
    if (!(await cell.locator(selector).count())) continue;
    part = cell.locator(selector).first();
    target = inner ? part.locator(inner).first() : part;
    break;
  }
  expect(part, `${label}: no known part in the held cell`).toBeTruthy();
  await page.mouse.move(0, 0);
  const held = await look(part);
  await cell.evaluate((el, name) => el.classList.remove(name), `docs-state-render--${kind}`);
  const rest = await look(part);
  expect.soft(held, `${label}: the held ${kind} look equals the rest look`).not.toEqual(rest);
  if (kind === "focus") {
    // A Tab first, so that the browser treats the focus as keyboard focus.
    await page.keyboard.press("Tab");
    await target.focus();
    expect(await target.evaluate((el) => el.matches(":focus-visible")), label).toBe(true);
  } else {
    // An open menu is drawn as a picture that takes no input, so the real pointer needs it switched back on.
    await cell.evaluate((el) => el.querySelectorAll("[inert]").forEach((picture) => picture.removeAttribute("inert")));
    await target.hover();
    if (kind === "pressed") await page.mouse.down();
  }
  const real = await look(part);
  if (kind === "pressed") {
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
  expect.soft(held, `${label}: held ${kind}`).toEqual(real);
}

for (const name of HELD_PAGES) {
  test(
    `the held looks in ${name}'s States equal the real hover, keyboard focus and press`,
    scope(["default"], "Text colour, fill, border, outline, opacity and link underline of every held cell at 1280 px with a mouse (ruling A286)."),
    async ({ page }) => {
      page.setDefaultTimeout(10_000);
      await page.goto(`${origin}components/${name.toLowerCase()}/`, { waitUntil: "networkidle" });
      await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
      const section = page.locator("#states");
      const held = section.locator('[class*="docs-state-render--hover"], [class*="docs-state-render--focus"], [class*="docs-state-render--pressed"]');
      if (HELD_PICKERS[name]) {
        for (const state of HELD_PICKERS[name]) {
          await section.getByRole("button", { name: state, exact: true }).click();
          await expect(held).toHaveCount(1);
          // Comparing removes the class that finds the cell, so the cell gets its own mark first.
          await held.evaluate((el) => el.setAttribute("data-held", "picked"));
          const cell = section.locator('[data-held="picked"]');
          await compareHeld(page, cell, `${name} ${state}`);
          await cell.evaluate((el) => el.removeAttribute("data-held"));
        }
        return;
      }
      await expect(held.first(), name).toBeVisible();
      for (const [index, cell] of (await held.elementHandles()).entries()) {
        // Comparing a cell removes its class, so each cell gets its own mark first.
        await cell.evaluate((el, at) => el.setAttribute("data-held", String(at)), index);
      }
      const total = await section.locator("[data-held]").count();
      for (let index = 0; index < total; index += 1) {
        await compareHeld(page, section.locator(`[data-held="${index}"]`), `${name} cell ${index + 1}`);
      }
    },
  );
}

test(
  "J3ShortcutsDialog's sample opens its list on ? and shows the shortcut it registered",
  scope(["default"], "useHotkeys on the component page at 1280 px: the key, the registered row and Escape. No screen reader."),
  async ({ page }) => {
    await page.goto(`${origin}components/j3shortcutsdialog/`, { waitUntil: "networkidle" });
    const list = page.locator("dialog[open]");
    await expect(list).toHaveCount(0);
    await page.keyboard.press("?");
    await expect(list).toHaveCount(1);
    await expect(list.getByText("Open shortcuts", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);
  },
);

test(
  "leaving the graph's full-width view within the frame it opened in still puts the focus on the title",
  scope(["gallery-crown"], "Both links followed before the next frame, at 1280 px. Focus only; no screen reader."),
  async ({ page }) => {
    await page.goto(`${origin}gallery-graph/`, { waitUntil: "networkidle" });
    // The view's code loads on its first opening. After that it opens without waiting for anything.
    await page.getByRole("link", { name: "Open compact crown layout at full width" }).click();
    await page.getByRole("link", { name: "Return to examples" }).click();
    await expect(page.getByRole("link", { name: "Open compact crown layout at full width" })).toBeVisible();
    await expect(page.locator(".docs-page-head h1")).toBeFocused();
    const focused = await page.evaluate(async () => {
      for (let i = 0; i < 4; i += 1) await new Promise((done) => requestAnimationFrame(done));
      document.activeElement.blur();
      const link = (text) => [...document.querySelectorAll("#crown a")].find((a) => a.textContent.includes(text));
      const until = async (text) => {
        // Promises only, so no frame runs in between.
        for (let i = 0; i < 1000 && !link(text); i += 1) await Promise.resolve();
        return link(text);
      };
      let frames = 0;
      requestAnimationFrame(() => { frames += 1; });
      (await until("Open compact crown layout")).click();
      (await until("Return to examples")).click();
      await until("Open compact crown layout");
      const before = frames;
      for (let i = 0; i < 4; i += 1) await new Promise((done) => requestAnimationFrame(done));
      return { before, tag: document.activeElement?.tagName, text: document.activeElement?.textContent.trim() };
    });
    expect(focused).toEqual({ before: 0, tag: "H1", text: "Graph and nodes" });
  },
);

test(
  "the published page shows the package version and its breadcrumb matches the heading",
  scope(["rest"], "The Principles page at 1440 px, including the version menu, sidebar, footer and breadcrumb."),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}principles/`, { waitUntil: "networkidle" });
    const html = () => page.evaluate(() => document.body.innerHTML);
    const before = await html();
    const ours = await page.evaluate(readReleaseTexts);
    expect(await html()).toBe(before);
    const { version } = JSON.parse(await fs.readFile(path.join(repoRoot, "packages/ui/package.json"), "utf8"));
    expect(ours["version switch"]).toEqual([version]);
    for (const place of ["version switch", "sidebar foot", "footer version"]) expect(ours[place], place).toHaveLength(1);
    expect(ours["footer version"][0]).toContain(ours["version switch"][0]);
    expect(ours["footer date"].length).toBeLessThan(2);
    const trail = await page.evaluate(readBreadcrumb, ".docs-page-head .j3-breadcrumbs");
    expect(trail.levels.at(-1)).toBe((await page.locator(".docs-page-head h1").textContent()).trim());
    expect(await page.evaluate(readBreadcrumb, "li")).toBeNull();
  },
);

test(
  "the version menu lists the releases of the deployed site and opens another one as its own page",
  scope(["expanded"], "Menu items from a stubbed versions.json, then a full page load of a stubbed 5.0.0, at 1440 px."),
  async ({ page }) => {
    await page.route("**/theme/versions.json", (route) => route.fulfill({
      json: {
        current: "5.1.0",
        base: "/theme/",
        versions: [
          { version: "5.1.0", path: "/theme/v/5.1.0/", isCurrent: true },
          { version: "5.0.0", path: "/theme/v/5.0.0/", isCurrent: false },
        ],
      },
    }));
    await page.route("**/theme/v/5.0.0/", (route) => route.fulfill({ contentType: "text/html", body: "<title>Older release</title>" }));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}principles/`, { waitUntil: "networkidle" });
    await page.locator(".docs-version").getByRole("button").click();
    await expect(page.getByRole("menuitem")).toHaveText(["5.1.0 · current", "5.0.0", "Changelog"]);
    await page.getByRole("menuitem", { name: "5.0.0", exact: true }).click();
    await expect(page).toHaveTitle("Older release");
    await expect(page).toHaveURL(/\/theme\/v\/5\.0\.0\/$/);
  },
);

test(
  "the dashboards main page example keeps aligned edges and zero horizontal overflow at 412, 768 and desktop",
  scope(["pattern-dashboards"], "The /dashboards/ main-page example at 412 px, 768 px and 1440 px: no horizontal overflow, aligned left and right section edges, one search control, sparklines only where history exists, and interactive period, metric and filter controls."),
  async ({ page }) => {
    for (const viewport of [
      { width: 412, height: 844 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(`${origin}dashboards/`, { waitUntil: "networkidle" });
      const example = page.locator('#main-page [data-j3-cmp="J3Page"]');
      await expect(example).toBeVisible();

      const layout = await example.evaluate((el) => {
        const doc = document.documentElement;
        const pageRect = el.getBoundingClientRect();
        const children = [...el.children].map((child) => {
          const r = child.getBoundingClientRect();
          return {
            tag: child.tagName.toLowerCase(),
            cmp: child.getAttribute("data-j3-cmp") || child.className,
            left: Math.round(r.left * 10) / 10,
            right: Math.round(r.right * 10) / 10,
            width: Math.round(r.width * 10) / 10,
          };
        });
        return {
          docOverflow: doc.scrollWidth - doc.clientWidth,
          exampleOverflow: el.scrollWidth - el.clientWidth,
          pageWidth: Math.round(pageRect.width * 10) / 10,
          children,
        };
      });

      expect(layout.docOverflow, `document horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(0);
      expect(layout.exampleOverflow, `example horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(1);
      expect(layout.children.length, `expected 5 top-level sections at ${viewport.width}px`).toBe(5);
      const [first, ...rest] = layout.children;
      for (const part of rest) {
        expect(Math.abs(part.left - first.left), `${part.cmp} left edge at ${viewport.width}px`).toBeLessThanOrEqual(1.5);
        expect(Math.abs(part.right - first.right), `${part.cmp} right edge at ${viewport.width}px`).toBeLessThanOrEqual(1.5);
      }

      if (viewport.width === 1440) {
        expect(layout.pageWidth, "1440px example width >= 1100px").toBeGreaterThanOrEqual(1100);
      }

      if (viewport.width === 412) {
        // Phone figure values remain readable (>= 19 px) and Status column stays visible without horizontal table scroll.
        const phoneCheck = await example.evaluate((el) => {
          const statCards = [...el.querySelectorAll('.db-kpi-grid [data-j3-cmp="J3Stat"]')];
          const statSizes = statCards.map((c) => parseFloat(getComputedStyle(c.querySelector("strong")).fontSize));
          const row1SameTop = statCards.length >= 2 && Math.abs(statCards[0].getBoundingClientRect().top - statCards[1].getBoundingClientRect().top) <= 1;
          const table = el.querySelector('[data-j3-cmp="J3Table"]');
          const viewportEl = table?.querySelector(".j3-scroll-area-viewport") ?? table;
          const statusHeader = [...el.querySelectorAll('[data-j3-cmp="J3Table"] thead th')].find((th) =>
            th.textContent?.trim() === "Status",
          );
          const tableRect = viewportEl?.getBoundingClientRect();
          const statusRect = statusHeader?.getBoundingClientRect();
          return {
            minStatPx: Math.min(...statSizes),
            row1SameTop,
            tableOverflow: viewportEl ? viewportEl.scrollWidth - viewportEl.clientWidth : 999,
            statusVisible: Boolean(statusRect && tableRect && statusRect.right <= tableRect.right + 1),
          };
        });
        expect(phoneCheck.minStatPx, "phone KPI figure font-size >= 19px").toBeGreaterThanOrEqual(19);
        expect(phoneCheck.row1SameTop, "phone KPI boxes sit two per row").toBe(true);
        expect(phoneCheck.tableOverflow, "412px queue table has no hidden columns").toBeLessThanOrEqual(1);
        expect(phoneCheck.statusVisible, "412px Status column is visible").toBe(true);
      }
    }

    // Desktop composition, alignment, uniform figure anatomy, status tones, stable columns and interaction checks (already at 1440x900).
    const example = page.locator('#main-page [data-j3-cmp="J3Page"]');
    const kpiGrid = example.locator(".db-kpi-grid");
    await expect(example.locator('[data-j3-cmp="J3SearchField"]')).toHaveCount(1);
    await expect(kpiGrid.locator('[data-j3-cmp="J3Stat"]')).toHaveCount(4);
    await expect(kpiGrid.locator('[data-j3-cmp="J3Sparkline"].j3-sparkline--full')).toHaveCount(4);
    await expect(kpiGrid.locator('[data-j3-cmp="J3Sparkline"] polygon')).toHaveCount(4);
    await expect(example).toContainText("Dispatched cartons · count · Dec 26–Today");
    // Overview area chart uses default series-1 red stroke with soft gradient fill and dashed previous-period comparison line.
    await expect(example.locator('[data-j3-cmp="J3Chart"] line:not(.j3-chart-comparison)').last()).toHaveAttribute("stroke", "var(--color-v5-accent)");
    await expect(example.locator('[data-j3-cmp="J3Chart"] polygon')).toHaveCount(1);
    expect(await example.locator('[data-j3-cmp="J3Chart"] line.j3-chart-comparison').count()).toBeGreaterThan(0);
    // Delayed orders shows green gain badge for downward movement (fewer delayed orders).
    await expect(kpiGrid.locator('[data-j3-cmp="J3Stat"]').nth(3).locator(".j3-stat-change")).toHaveClass(/j3-stat-change--gain/);

    // Equal height, white heading colour and uniform value font-size across all 4 KPI cards in the desktop row.
    const statMetrics = await kpiGrid.locator('[data-j3-cmp="J3Stat"]').evaluateAll((els) =>
      els.map((el) => {
        const strong = el.querySelector("strong");
        const style = getComputedStyle(strong);
        return {
          height: Math.round(el.getBoundingClientRect().height * 10) / 10,
          fontSize: parseFloat(style.fontSize),
          color: style.color,
        };
      }),
    );
    for (const m of statMetrics) {
      expect(m.color, "KPI figure value uses white heading role").toBe("rgb(244, 238, 238)");
    }
    for (const m of statMetrics.slice(1)) {
      expect(Math.abs(m.height - statMetrics[0].height), "KPI card heights in desktop row").toBeLessThanOrEqual(1);
      expect(Math.abs(m.fontSize - statMetrics[0].fontSize), "KPI value font-size uniformity").toBeLessThanOrEqual(0.5);
    }

    // 2/3 overview + 1/3 focus split sits side-by-side at 1440 px.
    const splitBoxes = await example.locator(".db-main-split > section").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, width: r.width, top: r.top };
      }),
    );
    expect(splitBoxes).toHaveLength(2);
    expect(Math.abs(splitBoxes[0].top - splitBoxes[1].top), "2/3 and 1/3 panels align on top").toBeLessThanOrEqual(1);
    expect(splitBoxes[0].width, "overview panel is wider than focus card").toBeGreaterThan(splitBoxes[1].width * 1.5);

    // Regression (a2.1): Q-419 uses valid "working" state (D-109 gold working tone), never falling back to unknown/quiet.
    const packingStatus = example.getByRole("row", { name: /Q-419/ }).locator('[data-j3-cmp="J3Status"]');
    await expect(packingStatus).toHaveClass(/j3-status--working/);

    // Regression (a2.2 / a7.1): filtering preserves shared column positions via :column-set="orders" + explicit Status width.
    const headerLefts = () =>
      example.locator('[data-j3-cmp="J3Table"] thead th').evaluateAll((els) =>
        els.map((el) => Math.round(el.getBoundingClientRect().left * 10) / 10),
      );
    const beforeFilterLefts = await headerLefts();

    await example.getByRole("button", { name: "30 d", exact: true }).click();
    await expect(example).toContainText("566");
    await expect(example).toContainText("Dispatched cartons · count · Dec 3–Today");
    const overviewSvg = example.locator('.db-panel [data-j3-cmp="J3Chart"] svg.j3-point').first();
    await expect(overviewSvg).toHaveAttribute("data-columns", "30");
    // Last dot renders unclipped inside the chart's right padding.
    const dotInBounds = await overviewSvg.evaluate((svg) => {
      const fig = svg.closest("figure.j3-chart");
      const circles = svg.querySelectorAll("circle");
      const last = circles[circles.length - 1];
      if (!fig || !last) return false;
      return getComputedStyle(svg).overflow === "visible" && last.getBoundingClientRect().right <= fig.getBoundingClientRect().right - 1;
    });
    expect(dotInBounds).toBe(true);
    // Hover readout sits inside the chart and does not cover the View as table button.
    const box = await overviewSvg.boundingBox();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.4);
    const tip = example.locator(".db-panel figcaption.j3-chart-tip-inline").first();
    await expect(tip).toBeVisible();
    const toggleBox = await example.getByRole("button", { name: "View as table" }).boundingBox();
    const tipBox = await tip.boundingBox();
    expect(tipBox.y).toBeGreaterThanOrEqual(toggleBox.y + toggleBox.height - 1);
    await example.getByRole("radio", { name: "Weight", exact: true }).click();
    await expect(example).toContainText("Dispatched weight · kg · Dec 3–Today");
    await example.getByRole("tab", { name: "Delayed", exact: true }).click();
    await expect(example.getByRole("row", { name: /Q-418/ })).toBeVisible();
    await expect(example.getByRole("row", { name: /Q-420/ })).toHaveCount(0);
    for (const label of ["Delayed", "Ready"]) {
      await example.getByRole("tab", { name: label, exact: true }).click();
      const afterFilterLefts = await headerLefts();
      expect(afterFilterLefts).toHaveLength(beforeFilterLefts.length);
      for (let i = 0; i < beforeFilterLefts.length; i += 1) {
        expect(Math.abs(afterFilterLefts[i] - beforeFilterLefts[i]), `column ${i} left edge after ${label}`).toBeLessThanOrEqual(1);
      }
    }
    // Empty search filter also preserves column positions.
    await example.getByRole("textbox", { name: "Filter queue" }).fill("no-matching-order");
    await expect(example).toContainText("No orders match the current filter.");
    const emptyFilterLefts = await headerLefts();
    expect(emptyFilterLefts).toHaveLength(beforeFilterLefts.length);
    for (let i = 0; i < beforeFilterLefts.length; i += 1) {
      expect(Math.abs(emptyFilterLefts[i] - beforeFilterLefts[i]), `column ${i} left edge on empty search`).toBeLessThanOrEqual(1);
    }
  },
);

test(
  "Scrollbars page drawn states match the live J3ScrollArea component (#1197)",
  scope(
    ["rest", "hover"],
    "Chromium desktop at 1440x900: drawn scrollbar states on /scrollbar/ match live J3ScrollArea thumb and arrow colours (#482b2b indicator, #986f72 expanded thumb and arrows).",
  ),
  async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(origin + "scrollbar/", { waitUntil: "networkidle" });

    const held = await page.locator(".docs-held").evaluateAll((cards) =>
      cards.map((card) => {
        const label = card.getAttribute("aria-label") ?? "";
        const gutter = card.querySelector(".docs-held-gutter");
        if (!gutter) return { label, hasGutter: false };
        const thumb = gutter.querySelector("i");
        const arrow = gutter.querySelector(".docs-held-arrow");
        const thumbStyle = getComputedStyle(thumb);
        const arrowStyle = getComputedStyle(arrow);
        return {
          label,
          hasGutter: true,
          expanded: gutter.classList.contains("is-expanded"),
          thumbWidth: thumbStyle.width,
          thumbBg: thumbStyle.backgroundColor,
          arrowColor: arrowStyle.color,
          arrowOpacity: arrowStyle.opacity,
        };
      }),
    );

    expect(held).toEqual([
      { label: "Scrollbar state: Rest", hasGutter: false },
      {
        label: "Scrollbar state: Indicator",
        hasGutter: true,
        expanded: false,
        thumbWidth: "2px",
        thumbBg: "rgb(72, 43, 43)",
        arrowColor: "rgb(72, 43, 43)",
        arrowOpacity: "0",
      },
      {
        label: "Scrollbar state: Expanded",
        hasGutter: true,
        expanded: true,
        thumbWidth: "4px",
        thumbBg: "rgb(152, 111, 114)",
        arrowColor: "rgb(152, 111, 114)",
        arrowOpacity: "1",
      },
      {
        label: "Scrollbar state: Pressed / drag",
        hasGutter: true,
        expanded: true,
        thumbWidth: "4px",
        thumbBg: "rgb(152, 111, 114)",
        arrowColor: "rgb(152, 111, 114)",
        arrowOpacity: "1",
      },
    ]);

    // Compare against the real live J3ScrollArea on the same page when expanded (poll past the 80 ms transition).
    const liveGutter = page.locator(".docs-log > .j3-scroll-area-gutter").first();
    await liveGutter.hover();
    await expect(liveGutter).toHaveClass(/j3-scroll-area-gutter--expanded/);
    await expect
      .poll(() =>
        liveGutter.evaluate((el) => {
          const thumb = el.querySelector(".j3-scroll-area-thumb");
          const arrow = el.querySelector(".j3-scroll-area-arrow");
          return {
            thumbBg: getComputedStyle(thumb, "::before").backgroundColor,
            arrowColor: getComputedStyle(arrow).color,
          };
        }),
      )
      .toEqual({
        thumbBg: "rgb(152, 111, 114)",
        arrowColor: "rgb(152, 111, 114)",
      });
  },
);

test(
  "public pages and kit demos have no native light grey scrollbar and no old red thumb text (#1197)",
  scope(
    ["default"],
    "Chromium desktop at 1440x900 across all built public routes: no overflowing scroll container keeps an unstyled native scrollbar (except J3Money's documented thin dark-rose bar), and no page renders old 'red thumb' copy.",
  ),
  async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const { routes } = await buildRouteTable();
    const violations = [];

    for (const route of routes) {
      const rel = route.path.replace(/^\/+/, "");
      await page.goto(origin + rel, { waitUntil: "domcontentloaded" });
      await page.locator("main, .docs-page-head h1").first().waitFor({ state: "attached", timeout: 10_000 });
      const report = await page.evaluate(() => {
        const text = (document.body?.innerText ?? "").toLowerCase();
        const hasRedThumb = text.includes("red thumb");
        const nativeBars = [];
        for (const el of document.querySelectorAll("*")) {
          const style = getComputedStyle(el);
          const ox = style.overflowX;
          const oy = style.overflowY;
          const scrollsY = (oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1;
          const scrollsX = (ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1;
          if (!scrollsX && !scrollsY) continue;
          if (style.scrollbarWidth === "none") continue;
          if (el.classList.contains("j3-money-val") && style.scrollbarWidth === "thin" && style.scrollbarColor.includes("rgb(72, 43, 43)")) {
            continue;
          }
          nativeBars.push({
            tag: el.tagName.toLowerCase(),
            cls: typeof el.className === "string" ? el.className : "",
            scrollbarWidth: style.scrollbarWidth,
            scrollbarColor: style.scrollbarColor,
          });
        }
        return { hasRedThumb, nativeBars };
      });
      if (report.hasRedThumb) violations.push({ path: route.path, issue: "old 'red thumb' text" });
      if (report.nativeBars.length) violations.push({ path: route.path, issue: "native scrollbar", bars: report.nativeBars });
    }

    expect(violations).toEqual([]);
  },
);
