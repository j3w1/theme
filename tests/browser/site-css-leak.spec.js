import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import vue from "@vitejs/plugin-vue";
import { createServer as createViteServer } from "vite";
import { test, expect } from "./evidence-fixture.mjs";
import { verification } from "./verification.mjs";
import { readJson, repoRoot } from "../../scripts/lib/fs.mjs";
import { serveTree } from "../../scripts/tooling/static-server.mjs";
import { visualClock } from "../../scripts/ci/visual.mjs";
import { OPENS_ON_PRESS } from "../../scripts/ci/rc-site-quality.mjs";
import {
  evaluateComponentLeak,
  MEASURED_STYLE_PROPERTIES,
  summarizeCssLeakRun,
} from "../../site/lib/css-leak.mjs";

let scratchDir = "";
let builtDistDir = "";
let siteServer;
let siteOrigin = "";
let viteServer;
let standaloneOrigin = "";

const VIEWPORT = { width: 1280, height: 800 };

test.beforeAll(async () => {
  test.setTimeout(180_000);
  const envDist = process.env.J3W1_SITE_DIST?.trim();
  if (envDist && existsSync(path.resolve(repoRoot, envDist, "index.html"))) {
    builtDistDir = path.resolve(repoRoot, envDist);
  } else {
    const { withVitePressBuildLock } = await import("../../site/lib/build-lock.mjs");
    scratchDir = await fs.mkdtemp(path.join(tmpdir(), "site-css-leak-"));
    builtDistDir = path.join(scratchDir, "dist");
    const res = await withVitePressBuildLock(() =>
      spawnSync(
        "pnpm",
        ["exec", "vitepress", "build", "site", "--outDir", builtDistDir, "--cacheDir", path.join(scratchDir, "cache")],
        { cwd: repoRoot, encoding: "utf8" },
      ),
    );
    expect(res.status, `vitepress build failed:\n${res.stdout}\n${res.stderr}`).toBe(0);
  }

  siteServer = serveTree({ root: builtDistDir, base: "/theme/" });
  await new Promise((resolve) => siteServer.listen(0, "127.0.0.1", resolve));
  siteOrigin = `http://127.0.0.1:${siteServer.address().port}`;

  viteServer = await createViteServer({
    root: repoRoot,
    configFile: false,
    logLevel: "error",
    plugins: [vue()],
    optimizeDeps: { include: ["vue"] },
    server: {
      host: "127.0.0.1",
      port: 0,
      strictPort: false,
      hmr: false,
    },
  });
  await viteServer.listen();
  const viteAddr = viteServer.httpServer?.address();
  expect(viteAddr && typeof viteAddr === "object", "Vite standalone server must bind a loopback port").toBe(true);
  standaloneOrigin = `http://127.0.0.1:${viteAddr.port}`;
});

test.afterAll(async () => {
  if (viteServer) await viteServer.close();
  if (siteServer) await new Promise((resolve) => siteServer.close(resolve));
  if (scratchDir) await fs.rm(scratchDir, { recursive: true, force: true });
});

async function lockToOrigin(context, allowedOrigin) {
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === allowedOrigin || url.protocol === "data:") return route.continue();
    return route.abort("blockedbyclient");
  });
  await context.routeWebSocket("**/*", (socket) => socket.close());
}

/**
 * Locate the component's own root element and measure MEASURED_STYLE_PROPERTIES
 * on the root and every visible HTML descendant in deterministic structural order.
 */
async function measureComponentInPage(page, { id, name, scopeSelector, searchDocument = false, properties }) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 4; i += 1) {
      await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    }
  });

  // Wait for graph fit if this example renders J3Graph.
  await page
    .waitForFunction(
      (sel) => {
        const root = document.querySelector(sel);
        if (!root) return true;
        const planes = [...root.querySelectorAll(".j3-graph-plane")];
        return planes.length === 0 || planes.every((el) => el.style.transform !== "translate(0px, 0px) scale(1)");
      },
      scopeSelector,
      { timeout: 3000, polling: 50 },
    )
    .catch(() => {});

  // Wait briefly for Shiki syntax highlighting if a non-plain code surface (J3Code, J3Prose fence, J3CodeEditor, J3DiffView) is present.
  await page
    .waitForFunction(
      (sel) => {
        const root = document.querySelector(sel);
        if (!root) return true;
        const blocks = [
          ...root.querySelectorAll(
            '[data-j3-cmp="J3Code"]:not(.j3-code--inline), .j3-prose-code, [data-j3-cmp="J3CodeEditor"], [data-j3-cmp="J3DiffView"]',
          ),
        ];
        if (!blocks.length) return true;
        return blocks.every((b) => {
          if (!b.matches('[data-j3-cmp="J3CodeEditor"], [data-j3-cmp="J3DiffView"]')) {
            const lang = (b.getAttribute("data-lang") || b.querySelector("[data-lang]")?.getAttribute("data-lang") || "").toLowerCase();
            if (!lang || lang === "text" || lang === "plain" || lang === "plaintext") return true;
          }
          return b.querySelectorAll('span[style*="--j3-code-token-"]').length > 0;
        });
      },
      scopeSelector,
      { timeout: 3000, polling: 50 },
    )
    .catch(() => {});

  return page.evaluate(
    ({ compId, compName, scopeSel, docWide, props }) => {
      const scope = document.querySelector(scopeSel);
      if (!scope) return { found: false, error: `Missing scope ${scopeSel}`, values: {}, width: null, context: null };

      const isOwn = (el) =>
        el.dataset?.j3Cmp?.toLowerCase() === compId ||
        [...el.classList].some((c) => c.replaceAll("-", "") === compId);

      const isVisibleBox = (el) => {
        const s = getComputedStyle(el);
        if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
        if (s.display === "contents") {
          return [...el.children].some((child) => child instanceof HTMLElement && isVisibleBox(child));
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };

      const isChromeOutsideExample = (el) =>
        Boolean(
          el.closest("header.docs-bar, .docs-side, .docs-outline, .docs-footer, .j3-example-frame-bar, .j3-example-frame-code"),
        );

      const searchRoot = docWide ? document.body : scope;
      const candidates = [...searchRoot.querySelectorAll("[data-j3-cmp], [class*='j3-']")].filter((el) => {
        if (!isOwn(el)) return false;
        if (docWide && isChromeOutsideExample(el)) return false;
        return isVisibleBox(el);
      });

      const rootEl = candidates[0] ?? null;
      if (!rootEl) {
        return {
          found: false,
          error: `No visible ${compName} specimen found in ${docWide ? "document" : scopeSel}`,
          values: {},
          width: null,
          context: {
            inDocsLayout: Boolean(scope.closest(".j3-docs-layout")),
            inMain: Boolean(scope.closest("main, #main")),
            inProse: Boolean(scope.closest(".j3-prose")),
          },
        };
      }

      // Measure the content width of the example host container so standalone gets the exact same layout room.
      const host = scope.querySelector(":scope > .docs-nav-box, :scope > .docs-actions-box") || scope;
      const hostStyle = getComputedStyle(host);
      const hostContentWidth = Math.max(
        1,
        Math.round(
          host.clientWidth -
            (parseFloat(hostStyle.paddingLeft) || 0) -
            (parseFloat(hostStyle.paddingRight) || 0),
        ),
      );

      const readStyle = (el) => {
        const style = getComputedStyle(el);
        return Object.fromEntries(props.map((p) => [p, style.getPropertyValue(p)]));
      };

      const values = { root: readStyle(rootEl) };
      const walk = (parent, prefix) => {
        let index = 0;
        for (const child of parent.children) {
          const idx = index;
          index += 1;
          if (!(child instanceof HTMLElement)) continue;
          if (!isVisibleBox(child)) continue;
          const tag = child.tagName.toLowerCase();
          const key = prefix ? `${prefix}/${idx}:${tag}` : `${idx}:${tag}`;
          values[key] = readStyle(child);
          walk(child, key);
        }
      };
      walk(rootEl, "");

      // For top-layer overlays opened via a button inside the example, verify the example scope's docs context.
      const ctxAnchor = docWide ? scope : rootEl;
      return {
        found: true,
        values,
        width: hostContentWidth,
        context: {
          inDocsLayout: Boolean(ctxAnchor.closest(".j3-docs-layout")),
          inMain: Boolean(ctxAnchor.closest("main, #main")),
          inProse: Boolean(ctxAnchor.closest(".j3-prose")),
        },
      };
    },
    { compId: id, compName: name, scopeSel: scopeSelector, docWide: searchDocument, props: MEASURED_STYLE_PROPERTIES },
  );
}

async function openPressComponent(page, scopeSelector, id) {
  const buttons = page
    .locator(`${scopeSelector} button:enabled`)
    .filter({ visible: true });
  const count = Math.min(3, await buttons.count());
  for (let i = 0; i < count; i += 1) {
    await buttons.nth(i).click({ timeout: 2000 }).catch(() => {});
    const appeared = await page
      .waitForFunction(
        (compId) =>
          [...document.querySelectorAll("[data-j3-cmp], [class*='j3-']")].some((el) => {
            const match =
              el.dataset?.j3Cmp?.toLowerCase() === compId ||
              [...el.classList].some((c) => c.replaceAll("-", "") === compId);
            if (!match) return false;
            if (el.closest("header.docs-bar, .docs-side, .docs-outline, .docs-footer")) return false;
            const s = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0 && r.width > 0 && r.height > 0;
          }),
        id,
        { timeout: 1500, polling: 50 },
      )
      .then(() => true)
      .catch(() => false);
    if (appeared) return true;
    await page.keyboard.press("Escape").catch(() => {});
  }
  return false;
}

async function checkSingleComponent({ sitePage, standalonePage, component }) {
  const { id, name } = component;
  const route = `/theme/components/${id}/`;
  const opensOnPress = OPENS_ON_PRESS.includes(id);
  const siteScope = "#example .docs-example-live";
  const standaloneScope = "#leak-stage";

  const response = await sitePage.goto(`${siteOrigin}${route}`, { waitUntil: "networkidle" });
  expect(response?.status(), `HTTP status for ${route}`).toBe(200);
  await sitePage.locator(siteScope).waitFor({ state: "attached", timeout: 10_000 });
  // Wait for async example SFC inside .docs-example-live to render.
  await sitePage
    .waitForFunction((sel) => (document.querySelector(sel)?.children.length ?? 0) > 0, siteScope, { timeout: 10_000 })
    .catch(() => {});

  // Read container width before opening any top-layer overlay.
  const containerWidth = await sitePage.evaluate((sel) => {
    const scope = document.querySelector(sel);
    if (!scope) return 736;
    const host = scope.querySelector(":scope > .docs-nav-box, :scope > .docs-actions-box") || scope;
    const s = getComputedStyle(host);
    return Math.max(
      1,
      Math.round(host.clientWidth - (parseFloat(s.paddingLeft) || 0) - (parseFloat(s.paddingRight) || 0)),
    );
  }, siteScope);

  const exampleProps =
    name === "J3CopyButton"
      ? { markdown: "# J3CopyButton\n\nCopy a value or Markdown snippet.\n" }
      : {};

  await standalonePage.evaluate(
    ({ compName, props, width }) => window.__mountStandaloneExample(compName, props, width),
    { compName: name, props: exampleProps, width: containerWidth },
  );

  if (opensOnPress) {
    const siteOpened = await openPressComponent(sitePage, siteScope, id);
    const standaloneOpened = await openPressComponent(standalonePage, standaloneScope, id);
    if (!siteOpened || !standaloneOpened) {
      return evaluateComponentLeak({
        component: id,
        route,
        standalone: {},
        inPage: {},
        context: { inDocsLayout: false, inMain: false, inProse: false },
      });
    }
  }

  // Park the mouse at (0, 0) (outside both the docs article and standalone's 32 px margin) so neither side hovers.
  await sitePage.mouse.move(0, 0);
  await standalonePage.mouse.move(0, 0);

  const [inPageMeasured, standaloneMeasured] = await Promise.all([
    measureComponentInPage(sitePage, {
      id,
      name,
      scopeSelector: siteScope,
      searchDocument: opensOnPress,
      properties: MEASURED_STYLE_PROPERTIES,
    }),
    measureComponentInPage(standalonePage, {
      id,
      name,
      scopeSelector: standaloneScope,
      searchDocument: opensOnPress,
      properties: MEASURED_STYLE_PROPERTIES,
    }),
  ]);

  if (opensOnPress) {
    await sitePage.keyboard.press("Escape").catch(() => {});
    await standalonePage.keyboard.press("Escape").catch(() => {});
  }

  return evaluateComponentLeak({
    component: id,
    route,
    standalone: standaloneMeasured.found ? standaloneMeasured.values : {},
    inPage: inPageMeasured.found ? inPageMeasured.values : {},
    context: inPageMeasured.context ?? { inDocsLayout: false, inMain: false, inProse: false },
  });
}

test(
  "A61 per-component docs-CSS leak check: every shipped component keeps identical computed styles inside its docs page and standalone",
  verification({
    component: "page",
    category: "rendering",
    states: ["default"],
    variants: ["a61-docs-css-leak"],
    note: "Compares computed styles (P5 property set plus margins) of all 153 shipped @j3w1/ui components inside /theme/components/<id>/ (within J3DocsLayout + <main> + J3Prose) against a standalone @j3w1/ui mount without docs chrome or VitePress CSS.",
  }),
  async ({ browser }) => {
    test.setTimeout(240_000);
    const catalogue = await readJson("exports/ui/components.json");
    const components = catalogue.components.map(({ id, name }) => ({ id, name }));
    expect(components.length).toBeGreaterThanOrEqual(150);

    const siteCtx = await browser.newContext({ viewport: VIEWPORT, reducedMotion: "reduce", colorScheme: "dark" });
    const standaloneCtx = await browser.newContext({ viewport: VIEWPORT, reducedMotion: "reduce", colorScheme: "dark" });
    try {
      await lockToOrigin(siteCtx, siteOrigin);
      await lockToOrigin(standaloneCtx, standaloneOrigin);

      const sitePage = await siteCtx.newPage();
      const standalonePage = await standaloneCtx.newPage();
      await sitePage.clock.setFixedTime(visualClock);
      await standalonePage.clock.setFixedTime(visualClock);

      const harnessRes = await standalonePage.goto(
        `${standaloneOrigin}/tests/browser/standalone-leak-harness.html`,
        { waitUntil: "networkidle" },
      );
      expect(harnessRes?.status(), "standalone leak harness HTTP status").toBe(200);

      const results = [];
      for (const component of components) {
        results.push(await checkSingleComponent({ sitePage, standalonePage, component }));
      }

      const summary = summarizeCssLeakRun({
        expectedComponents: components.map((c) => c.id),
        results,
      });
      console.log(
        `A61 docs-CSS leak check: ${summary.passedCount}/${summary.expectedCount} components matched standalone (${summary.failedComponents.length} failed)`,
      );
      if (!summary.ok) {
        console.error(JSON.stringify(summary.failedComponents, null, 2));
      }
      expect(summary.ok, `A61 docs-CSS leaks detected: ${JSON.stringify(summary.failedComponents.slice(0, 5))}`).toBe(true);
      expect(summary.passedCount).toBe(components.length);
      expect(summary.missingComponents).toEqual([]);
    } finally {
      await siteCtx.close();
      await standaloneCtx.close();
    }
  },
);

test(
  "A61 docs-CSS leak check fails closed when docs CSS overrides a component's computed style",
  verification({
    component: "j3button",
    category: "rendering",
    states: ["default"],
    variants: ["a61-docs-css-leak-negative"],
    note: "Injects a docs-scoped CSS override on /theme/components/j3button/ and verifies the A61 leak check fails with the exact leaked properties.",
  }),
  async ({ browser }) => {
    test.setTimeout(60_000);
    const siteCtx = await browser.newContext({ viewport: VIEWPORT, reducedMotion: "reduce", colorScheme: "dark" });
    const standaloneCtx = await browser.newContext({ viewport: VIEWPORT, reducedMotion: "reduce", colorScheme: "dark" });
    try {
      await lockToOrigin(siteCtx, siteOrigin);
      await lockToOrigin(standaloneCtx, standaloneOrigin);

      const sitePage = await siteCtx.newPage();
      const standalonePage = await standaloneCtx.newPage();
      await sitePage.clock.setFixedTime(visualClock);
      await standalonePage.clock.setFixedTime(visualClock);

      await standalonePage.goto(`${standaloneOrigin}/tests/browser/standalone-leak-harness.html`, {
        waitUntil: "networkidle",
      });

      // Inject a docs-prose CSS leak targeting buttons on the site page before checking J3Button.
      await sitePage.addInitScript(() => {
        const inject = () => {
          const style = document.createElement("style");
          style.textContent = ".docs-prose button { padding-top: 19px !important; color: rgb(12, 34, 56) !important; }";
          (document.head || document.documentElement).appendChild(style);
        };
        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", inject, { once: true });
        } else {
          inject();
        }
      });

      const result = await checkSingleComponent({
        sitePage,
        standalonePage,
        component: { id: "j3button", name: "J3Button" },
      });

      expect(result.ok).toBe(false);
      expect(result.gateEligible).toBe(true);
      expect(result.differences.some((d) => d.part === "root" && d.property === "padding-top")).toBe(true);
      expect(result.differences.some((d) => d.part === "root" && d.property === "color")).toBe(true);
    } finally {
      await siteCtx.close();
      await standaloneCtx.close();
    }
  },
);
