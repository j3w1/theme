import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { parse } from "parse5";
import { listFiles, readJson, readText, repoRoot } from "../scripts/lib/fs.mjs";
import { PORTS } from "../scripts/ci/shards.mjs";
import { attribute, walkMarkup } from "../scripts/lib/markup.mjs";

const LITERAL_COLOR_RE = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;

const textOf = (node) =>
  node.nodeName === "#text"
    ? node.value
    : (node.childNodes ?? []).map(textOf).join("");

function extractInlineScripts(doc) {
  const scripts = [];
  walkMarkup(doc, (node) => {
    if (node.tagName === "script" && !attribute(node, "src")) {
      scripts.push(textOf(node));
    }
  });
  return scripts;
}

function runRedirectScript(scriptSource, { pathname, search = "", hash = "" }) {
  let replacedUrl = null;
  const location = {
    pathname,
    search,
    hash,
    replace(url) {
      replacedUrl = String(url);
    },
  };
  const sandbox = {
    window: { location },
    location,
    decodeURIComponent,
    URL,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(scriptSource, sandbox, { timeout: 1000 });
  return replacedUrl;
}

test("redirect table covers all /reference/*, legacy sections, ports, and 4.x component slugs without colliding with canonical routes", async () => {
  const { buildRouteTable } = await import("../site/lib/routes.mjs");
  const { buildRedirectContext, listLegacyComponentSlugs, renderRedirectHtml } = await import(
    "../site/lib/redirects.mjs"
  );

  const routeTable = await buildRouteTable();
  const canonicalPaths = new Set(routeTable.routes.map((r) => r.path));
  const canonicalOutputs = new Set(routeTable.routes.map((r) => r.outputHtml));
  const legacySlugs = await listLegacyComponentSlugs();
  assert.ok(legacySlugs.length >= 60, `expected legacy spec/components/*.md slugs, got ${legacySlugs.length}`);

  const { redirects, routeIndex } = await buildRedirectContext();
  const byFrom = new Map(redirects.map((entry) => [entry.from, entry]));
  assert.equal(byFrom.size, redirects.length, "redirect table must not contain duplicate source paths");

  for (const entry of redirects) {
    assert.ok(!canonicalPaths.has(entry.from), `redirect collides with canonical route: ${entry.from}`);
    assert.ok(!canonicalOutputs.has(entry.outputHtml), `redirect output collides with canonical HTML: ${entry.outputHtml}`);
    assert.ok(canonicalPaths.has(entry.to), `redirect target is not a canonical route: ${entry.from} -> ${entry.to}`);
    assert.ok(entry.from.startsWith("/") && entry.from.endsWith("/"), `trailing slash required on from: ${entry.from}`);
    assert.ok(entry.to.startsWith("/") && entry.to.endsWith("/"), `trailing slash required on to: ${entry.to}`);
    assert.equal(entry.toFullPath, `/theme/${entry.to.slice(1)}`);
    assert.equal(entry.toUrl, `https://j3w1.github.io/theme/${entry.to.slice(1)}`);
  }

  // Required static legacy redirects
  for (const [from, expectedTo] of [
    ["/reference/", "/introduction/"],
    ["/reference/contrast/", "/contrast/"],
    ["/reference/decisions/", "/changelog/"],
    ["/reference/fixtures/", "/checklist/"],
    ["/foundations/", "/colour/"],
    ["/ports/", "/app-themes/"],
    ["/agents/", "/use-with-agents/"],
  ]) {
    const entry = byFrom.get(from);
    assert.ok(entry, `missing required redirect for ${from}`);
    assert.equal(entry.to, expectedTo, `wrong redirect target for ${from}`);
  }

  // All permanent ports redirect from /ports/<id>/ -> /app-themes/<id>/
  for (const port of PORTS) {
    const entry = byFrom.get(`/ports/${port}/`);
    assert.ok(entry, `missing port redirect for /ports/${port}/`);
    assert.equal(entry.to, `/app-themes/${port}/`);
  }

  // All 4.x component slugs in spec/components/*.md are covered
  for (const slug of legacySlugs) {
    const from = `/components/${slug}/`;
    if (canonicalPaths.has(from)) continue;
    const entry = byFrom.get(from);
    assert.ok(entry, `missing legacy component redirect for ${from}`);
    assert.ok(
      entry.to === "/components/" || /^\/components\/j3[a-z0-9]+\/$/.test(entry.to),
      `unexpected legacy component target for ${from}: ${entry.to}`,
    );
  }

  // Landed v5 components map directly; unlanded 4.x components fall back cleanly to /components/
  assert.equal(byFrom.get("/components/button/")?.to, "/components/j3button/");
  assert.equal(byFrom.get("/components/checkbox/")?.to, "/components/j3checkbox/");
  assert.equal(byFrom.get("/components/tooltip/")?.to, "/components/j3tooltip/");
  assert.equal(byFrom.get("/components/popover/")?.to, "/components/j3popover/");
  assert.equal(byFrom.get("/components/avatar/")?.to, "/components/j3avatar/");
  assert.equal(byFrom.get("/components/badge/")?.to, "/components/j3badge/");
  assert.equal(byFrom.get("/components/chip/")?.to, "/components/j3chip/");
  assert.equal(byFrom.get("/components/progress/")?.to, "/components/j3progress/");
  assert.equal(byFrom.get("/components/skeleton/")?.to, "/components/j3skeleton/");
  assert.equal(byFrom.get("/components/scrollbar/")?.to, "/components/j3scrollarea/");
  assert.equal(byFrom.get("/components/text-field/")?.to, "/components/");
  assert.equal(byFrom.get("/components/radio-group/")?.to, "/components/");
  assert.equal(byFrom.get("/components/sidebar-nav/")?.to, "/components/");

  // Dynamic mapping automatically picks up future v5 components once they land in exports/ui/components.json
  const baseComponents = await readJson("exports/ui/components.json");
  const sample = baseComponents.components[0];
  const syntheticComponents = [
    ...baseComponents.components,
    {
      ...sample,
      id: "j3textfield",
      name: "J3TextField",
      group: "Forms > Text entry",
      docsUrl: "https://j3w1.github.io/theme/components/j3textfield/",
      markdownUrl: "https://j3w1.github.io/theme/components/j3textfield.md",
    },
    {
      ...sample,
      id: "j3radiogroup",
      name: "J3RadioGroup",
      group: "Forms > Choices",
      docsUrl: "https://j3w1.github.io/theme/components/j3radiogroup/",
      markdownUrl: "https://j3w1.github.io/theme/components/j3radiogroup.md",
    },
    {
      ...sample,
      id: "j3sidebarnav",
      name: "J3SidebarNav",
      group: "Navigation > App shell",
      docsUrl: "https://j3w1.github.io/theme/components/j3sidebarnav/",
      markdownUrl: "https://j3w1.github.io/theme/components/j3sidebarnav.md",
    },
  ];
  const synthetic = await buildRedirectContext({
    componentsExport: { ...baseComponents, components: syntheticComponents },
    legacyComponentSlugs: ["button", "text-field", "radio-group", "sidebar-nav", "j3button", "wizard"],
  });
  const syntheticMap = new Map(synthetic.redirects.map((e) => [e.from, e]));
  assert.equal(syntheticMap.get("/components/text-field/")?.to, "/components/j3textfield/");
  assert.equal(syntheticMap.get("/components/radio-group/")?.to, "/components/j3radiogroup/");
  assert.equal(syntheticMap.get("/components/sidebar-nav/")?.to, "/components/j3sidebarnav/");
  assert.equal(syntheticMap.get("/components/wizard/")?.to, "/components/");
  assert.equal(syntheticMap.has("/components/j3button/"), false, "colliding canonical component slug must be skipped");

  // Never hand-write redirect pages under site/pages/
  const pageFiles = await listFiles("site/pages");
  assert.deepEqual(
    pageFiles.sort(),
    ["site/pages/[route].md", "site/pages/[route].paths.mjs"],
    "redirect pages must be generated at build time, never hand-written under site/pages/",
  );

  // Determinism check (no timestamps or commit hashes)
  const firstHtml = renderRedirectHtml(byFrom.get("/reference/"), routeIndex);
  const secondHtml = renderRedirectHtml(byFrom.get("/reference/"), routeIndex);
  assert.equal(firstHtml, secondHtml, "generated redirect HTML must be byte-deterministic");
  assert.doesNotMatch(firstHtml, /\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}/);
  assert.doesNotMatch(firstHtml, /\b[0-9a-f]{40}\b/i);
});

test("resolveLegacyHash translates 4.x hub anchors and v1.38 aliases, preserves query strings, and safely no-ops on normal/unknown hashes", async () => {
  const { resolveLegacyHash, applyLegacyHashTranslation } = await import("../site/lib/legacy-hash.mjs");
  const { buildRedirectContext } = await import("../site/lib/redirects.mjs");
  const { routeIndex } = await buildRedirectContext();

  // 4.x component hub anchors
  assert.deepEqual(resolveLegacyHash("/theme/", "#c-button", "?from=bookmark", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "",
    search: "?from=bookmark",
    url: "/theme/components/j3button/?from=bookmark",
    samePage: false,
    targetId: "",
  });

  assert.deepEqual(resolveLegacyHash("/theme/reference/", "#c-button--states", "?tab=1", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "#states",
    search: "?tab=1",
    url: "/theme/components/j3button/?tab=1#states",
    samePage: false,
    targetId: "states",
  });

  assert.deepEqual(resolveLegacyHash("/theme/", "#c-button--keyboard-and-accessibility", "", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "#accessibility",
    search: "",
    url: "/theme/components/j3button/#accessibility",
    samePage: false,
    targetId: "accessibility",
  });

  assert.deepEqual(resolveLegacyHash("/theme/", "#c-button--do-and-dont", "", routeIndex), {
    path: "/components/j3button/",
    fullPath: "/theme/components/j3button/",
    hash: "#usage",
    search: "",
    url: "/theme/components/j3button/#usage",
    samePage: false,
    targetId: "usage",
  });

  assert.equal(resolveLegacyHash("/theme/", "#c-checkbox", "", routeIndex)?.url, "/theme/components/j3checkbox/");
  assert.equal(resolveLegacyHash("/theme/", "#c-dialog", "", routeIndex)?.url, "/theme/components/");

  // Future component in custom routeIndex
  const futureIndex = { ...routeIndex, components: [...routeIndex.components, "j3textfield"] };
  assert.equal(
    resolveLegacyHash("/theme/", "#c-text-field--api", "?v=5", futureIndex)?.url,
    "/theme/components/j3textfield/?v=5#api",
  );

  // 4.x document, decision, token, family, and specimen hub anchors
  assert.equal(resolveLegacyHash("/theme/", "#d-identity", "?q=1", routeIndex)?.url, "/theme/introduction/?q=1");
  assert.equal(resolveLegacyHash("/theme/", "#d-foundations", "", routeIndex)?.url, "/theme/colour/");
  assert.equal(resolveLegacyHash("/theme/", "#d-accessibility", "", routeIndex)?.url, "/theme/checklist/");
  assert.equal(resolveLegacyHash("/theme/", "#d-decisions", "", routeIndex)?.url, "/theme/changelog/");
  assert.equal(
    resolveLegacyHash("/theme/reference/", "#d-decisions--d-024", "?ref=old", routeIndex)?.url,
    "/theme/changelog/?ref=old#d-024",
  );
  assert.equal(
    resolveLegacyHash("/theme/", "#t-color-text-default", "?profile=default", routeIndex)?.url,
    "/theme/tokens/?profile=default#t-color-text-default",
  );
  assert.equal(
    resolveLegacyHash("/theme/tokens/", "#t-color-text-default", "", routeIndex),
    null,
    "token anchor on /tokens/ itself must no-op to avoid redirect loops",
  );
  assert.equal(resolveLegacyHash("/theme/", "#f-actions", "", routeIndex)?.url, "/theme/components/#cat-actions");
  assert.equal(resolveLegacyHash("/theme/", "#f-display", "", routeIndex)?.url, "/theme/components/#cat-data-display");
  assert.equal(resolveLegacyHash("/theme/", "#f-foundations", "", routeIndex)?.url, "/theme/colour/");
  assert.equal(resolveLegacyHash("/theme/", "#s-text-ladder", "", routeIndex)?.url, "/theme/colour/#canvas-and-text");
  assert.equal(
    resolveLegacyHash("/theme/", "#s-selection-focus", "", routeIndex)?.url,
    "/theme/focus-and-selection/#focus-rings",
  );

  // v1.38 renamed section aliases (same-page)
  const samePageChecks = [
    ["/theme/components/j3button/", "#keyboard-and-accessibility", "?x=1", "/theme/components/j3button/?x=1#accessibility", "accessibility"],
    ["/theme/components/j3button/", "#do-and-dont", "", "/theme/components/j3button/#usage", "usage"],
    ["/theme/install/", "#add-the-package", "?pm=pnpm", "/theme/install/?pm=pnpm#install-the-package", "install-the-package"],
    ["/theme/install/", "#without-vue", "", "/theme/install/#install-the-package", "install-the-package"],
    ["/theme/type/", "#scale", "", "/theme/type/#type-scale", "type-scale"],
    ["/theme/type/", "#numbers", "", "/theme/type/#numerals", "numerals"],
    ["/theme/components/", "#cat-data", "", "/theme/components/#cat-data-display", "cat-data-display"],
    ["/theme/components/", "#cat-media", "", "/theme/components/#cat-documents-and-media", "cat-documents-and-media"],
  ];
  for (const [pathname, hash, search, expectedUrl, expectedTargetId] of samePageChecks) {
    const res = resolveLegacyHash(pathname, hash, search, routeIndex);
    assert.ok(res, `expected translation for ${pathname}${hash}`);
    assert.equal(res.samePage, true, `${pathname}${hash} should be same-page`);
    assert.equal(res.url, expectedUrl);
    assert.equal(res.targetId, expectedTargetId);
  }

  // Safe no-ops: canonical anchors, unknown anchors, empty, #main, malformed encoding
  for (const [pathname, hash] of [
    ["/theme/", ""],
    ["/theme/", "#"],
    ["/theme/", "#main"],
    ["/theme/", "#overview"],
    ["/theme/", "#unknown-anchor"],
    ["/theme/", "#%E0%A4%A"],
    ["/theme/components/j3button/", "#api"],
    ["/theme/components/j3button/", "#accessibility"],
    ["/theme/components/j3button/", "#unknown"],
    ["/theme/spacing-and-density/", "#scale"],
    ["/theme/type/", "#type-scale"],
    ["/theme/components/", "#cat-data-display"],
    ["/theme/", "#d-not-a-real-doc"],
    ["/theme/components/j3button/", "#constructor"],
    ["/theme/type/", "#toString"],
  ]) {
    assert.equal(resolveLegacyHash(pathname, hash, "", routeIndex), null, `expected no-op for ${pathname}${hash}`);
  }
  assert.equal(resolveLegacyHash("/theme/", "#c-constructor", "", routeIndex)?.url, "/theme/components/");

  // Browser helper: cross-page uses location.replace
  let replaced = null;
  const crossWin = {
    location: { pathname: "/theme/", hash: "#c-button", search: "?a=1", replace: (u) => { replaced = u; } },
    history: { state: null, replaceState: () => { throw new Error("replaceState must not be called for cross-page"); } },
    document: { getElementById: () => null },
  };
  applyLegacyHashTranslation(routeIndex, crossWin);
  assert.equal(replaced, "/theme/components/j3button/?a=1");

  // Browser helper: same-page uses history.replaceState + scroll + focus
  let pushedUrl = null;
  let scrolled = false;
  let focusedOpts = null;
  const attrs = new Map();
  const targetEl = {
    scrollIntoView: () => { scrolled = true; },
    hasAttribute: (k) => attrs.has(k),
    setAttribute: (k, v) => { attrs.set(k, v); },
    focus: (opts) => { focusedOpts = opts; },
  };
  const sameWin = {
    location: {
      pathname: "/theme/components/j3button/",
      hash: "#keyboard-and-accessibility",
      search: "?b=2",
      replace: () => { throw new Error("location.replace must not be called for same-page"); },
    },
    history: { state: { k: 1 }, replaceState: (_s, _t, u) => { pushedUrl = u; } },
    document: { getElementById: (id) => (id === "accessibility" ? targetEl : null) },
  };
  applyLegacyHashTranslation(routeIndex, sameWin);
  assert.equal(pushedUrl, "/theme/components/j3button/?b=2#accessibility");
  assert.equal(scrolled, true);
  assert.equal(attrs.get("tabindex"), "-1");
  assert.deepEqual(focusedOpts, { preventScroll: true });
});

test("built site emits valid redirect pages and real prerendered 404.html under dist/", async (t) => {
  const { buildRedirectContext } = await import("../site/lib/redirects.mjs");
  const { redirects } = await buildRedirectContext();

  const outDir = await fs.mkdtemp(path.join(tmpdir(), "site-links-dist-"));
  const cacheDir = await fs.mkdtemp(path.join(tmpdir(), "site-links-cache-"));
  t.after(async () => {
    await fs.rm(outDir, { recursive: true, force: true });
    await fs.rm(cacheDir, { recursive: true, force: true });
  });

  const build = spawnSync("pnpm", ["exec", "vitepress", "build", "site", "--outDir", outDir, "--cacheDir", cacheDir], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  assert.equal(build.status, 0, `vitepress build failed:\n${build.stdout}\n${build.stderr}`);

  // Crawl every generated redirect HTML in the built output
  for (const entry of redirects) {
    const htmlPath = path.join(outDir, entry.outputHtml);
    const html = await fs.readFile(htmlPath, "utf8");
    assert.match(html, /^<!doctype html>/i, `${entry.outputHtml}: missing doctype`);
    assert.doesNotMatch(html, /\/_astro\//, `${entry.outputHtml}: leftover _astro reference`);
    assert.doesNotMatch(html, LITERAL_COLOR_RE, `${entry.outputHtml}: contains literal colour`);
    assert.doesNotMatch(html, /81\.25%/, `${entry.outputHtml}: must not set 81.25% root font-size`);

    const doc = parse(html);
    let refreshContent = null;
    let canonicalHref = null;
    let robotsContent = null;
    let fallbackLinkHref = null;
    let mainFound = false;
    const badPaths = [];

    walkMarkup(doc, (node) => {
      if (node.tagName === "meta") {
        const httpEquiv = (attribute(node, "http-equiv") ?? "").toLowerCase();
        const name = (attribute(node, "name") ?? "").toLowerCase();
        if (httpEquiv === "refresh") refreshContent = attribute(node, "content");
        if (name === "robots") robotsContent = attribute(node, "content");
      }
      if (node.tagName === "link" && attribute(node, "rel") === "canonical") {
        canonicalHref = attribute(node, "href");
      }
      if (node.tagName === "main" && attribute(node, "id") === "main") {
        mainFound = true;
      }
      if (node.tagName === "a" && !fallbackLinkHref) {
        fallbackLinkHref = attribute(node, "href");
      }
      for (const attrName of ["href", "src"]) {
        const val = attribute(node, attrName);
        if (val && val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) {
          badPaths.push(`${attrName}=${val}`);
        }
      }
    });

    assert.equal(refreshContent, `0;url=${entry.toFullPath}`, `${entry.outputHtml}: wrong meta refresh`);
    assert.equal(canonicalHref, entry.toUrl, `${entry.outputHtml}: wrong canonical href`);
    assert.equal(robotsContent, "noindex", `${entry.outputHtml}: missing noindex robots meta`);
    assert.equal(mainFound, true, `${entry.outputHtml}: missing <main id="main">`);
    assert.equal(fallbackLinkHref, entry.toFullPath, `${entry.outputHtml}: missing accessible fallback link`);
    assert.deepEqual(badPaths, [], `${entry.outputHtml}: root-absolute links outside /theme/`);

    const scripts = extractInlineScripts(doc);
    assert.ok(scripts.length >= 1, `${entry.outputHtml}: missing inline redirect script`);
    assert.match(scripts[0], /location\.replace\(/, `${entry.outputHtml}: inline script must use location.replace`);
    assert.match(scripts[0], /location\.search/, `${entry.outputHtml}: inline script must preserve location.search`);
    assert.match(scripts[0], /location\.hash/, `${entry.outputHtml}: inline script must read location.hash`);
  }

  // Execute the built inline redirect scripts in Node VM to verify query/hash preservation & translation
  const refDoc = parse(await fs.readFile(path.join(outDir, "reference/index.html"), "utf8"));
  const refScript = extractInlineScripts(refDoc)[0];
  assert.equal(
    runRedirectScript(refScript, { pathname: "/theme/reference/", search: "?q=1", hash: "" }),
    "/theme/introduction/?q=1",
  );
  assert.equal(
    runRedirectScript(refScript, { pathname: "/theme/reference/", search: "?q=1", hash: "#c-button--keyboard-and-accessibility" }),
    "/theme/components/j3button/?q=1#accessibility",
  );
  assert.equal(
    runRedirectScript(refScript, { pathname: "/theme/reference/", search: "?q=1", hash: "#d-decisions--d-024" }),
    "/theme/changelog/?q=1#d-024",
  );
  assert.equal(
    runRedirectScript(refScript, { pathname: "/theme/reference/", search: "?q=1", hash: "#custom-anchor" }),
    "/theme/introduction/?q=1#custom-anchor",
  );

  const btnDoc = parse(await fs.readFile(path.join(outDir, "components/button/index.html"), "utf8"));
  const btnScript = extractInlineScripts(btnDoc)[0];
  assert.equal(
    runRedirectScript(btnScript, { pathname: "/theme/components/button/", search: "?tab=vue", hash: "#do-and-dont" }),
    "/theme/components/j3button/?tab=vue#usage",
  );
  assert.equal(
    runRedirectScript(btnScript, { pathname: "/theme/components/button/", search: "?tab=vue", hash: "#api" }),
    "/theme/components/j3button/?tab=vue#api",
  );

  const winPortDoc = parse(await fs.readFile(path.join(outDir, "ports/windows/index.html"), "utf8"));
  const winPortScript = extractInlineScripts(winPortDoc)[0];
  assert.equal(
    runRedirectScript(winPortScript, { pathname: "/theme/ports/windows/", search: "?v=5", hash: "#install" }),
    "/theme/app-themes/windows/?v=5#install",
  );

  // Verify real prerendered dist/404.html
  const notFoundHtml = await fs.readFile(path.join(outDir, "404.html"), "utf8");
  assert.match(notFoundHtml, /^<!doctype html>/i, "dist/404.html: missing doctype");
  assert.doesNotMatch(notFoundHtml, /\/_astro\//, "dist/404.html: leftover _astro reference");

  const notFoundDoc = parse(notFoundHtml);
  let nfMainFound = false;
  let nfH1 = "";
  const nfLinks = new Set();
  const nfBadPaths = [];

  walkMarkup(notFoundDoc, (node) => {
    if (node.tagName === "main" && attribute(node, "id") === "main") nfMainFound = true;
    if (node.tagName === "h1" && !nfH1) nfH1 = textOf(node).trim();
    if (node.tagName === "a") {
      const href = attribute(node, "href");
      if (href) nfLinks.add(href);
    }
    for (const attrName of ["href", "src"]) {
      const val = attribute(node, attrName);
      if (val && val.startsWith("/") && !val.startsWith("//") && !val.startsWith("/theme/")) {
        nfBadPaths.push(`${attrName}=${val}`);
      }
    }
  });

  assert.equal(nfMainFound, true, 'dist/404.html: missing <main id="main">');
  assert.equal(nfH1, "Page not found", "dist/404.html: <h1> must be 'Page not found'");
  for (const expectedLink of ["/theme/", "/theme/introduction/", "/theme/components/", "/theme/tokens/"]) {
    assert.ok(nfLinks.has(expectedLink), `dist/404.html: missing recovery link ${expectedLink}`);
  }
  assert.deepEqual(nfBadPaths, [], "dist/404.html: root-absolute links outside /theme/");

  // Layout.vue must remain token-styled (no literal colours, no 81.25%)
  const layoutText = await readText("site/.vitepress/theme/Layout.vue");
  assert.doesNotMatch(layoutText, LITERAL_COLOR_RE, "Layout.vue must not contain literal colours");
  assert.doesNotMatch(layoutText, /81\.25%/, "Layout.vue must not set 81.25% root font-size");
});
