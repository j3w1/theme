#!/usr/bin/env node
/* Server-render proof for the packed @j3w1/ui (#882). Builds a Nuxt app and a VitePress site outside the workspace, each
   installing the packed tarball from a local registry, and opens both in Chromium.

   1. scripts/ssr-consumers-entries.mjs must list exactly the components of exports/ui/components.json.
   2. The served HTML must hold every component with its content, read before any script runs. What the content is comes
      from the hydrated page: a root that has text, elements or a graphic only there was not rendered on the server, and
      every text of an open part must be in the served HTML too.
   3. The page must then hydrate with no mismatch, Vue warning, console error or page error. Components with an `open`
      prop also do this once each, open, on a page of their own.

   Each app is built twice. The first build is the one people ship, with __VUE_PROD_HYDRATION_MISMATCH_DETAILS__ on so
   that a mismatch says where it is. Production Vue has no other warnings, so the second build swaps in Vue's development
   code in the browser. A deliberate mismatch, a deliberate Vue warning and a deliberate root that fills itself only after
   mount must be reported, or the proof fails.

   The entries file must not end in .data.mjs: VitePress runs such a file as a data loader.

   The apps do not add the optional peers (shiki, pdfjs-dist) and do not import @j3w1/ui/code or @j3w1/ui/documents. */

import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { entries } from "./ssr-consumers-entries.mjs";
import { pnpmLaunch } from "./tooling/npm.mjs";
import { resolveTarball, startDistServer, startLocalRegistry, verifyTarballContract } from "./verify-clean-install.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VUE = "3.5.48";
const NUXT = "3.21.11";
const VITEPRESS = "2.0.0-alpha.21";
// A reader far from the server's zone (UTC on the runner), so a component that renders local time on the server shows it.
const READER_ZONE = "Pacific/Kiritimati";

// Shared by both apps: the page that renders the entries.
const PROOF_JS = String.raw`import { defineComponent, h, onErrorCaptured, onMounted, ref } from "vue";
import * as core from "@j3w1/ui";
import * as docs from "@j3w1/ui/docs";
import { entries } from "./ssr-consumers-entries.mjs";

const kit = { ...core, ...docs };
const nodes = (value) => [value].flat().map((item) => (item && typeof item === "object" ? element(item) : item));
function element({ is, props, slots = {} }) {
  if (!is.startsWith("J3")) return h(is, props, nodes(slots.default ?? []));
  if (!kit[is]) throw new Error("the packed @j3w1/ui does not export " + is);
  return h(kit[is], props, Object.fromEntries(Object.entries(slots).map(([name, value]) => [name, () => nodes(value)])));
}

const Specimen = defineComponent({
  name: "SsrSpecimen",
  props: { spec: { type: Object, required: true } },
  setup: (props) => () => element(props.spec),
});

// Catches a component's own error, so one failure is named and the others still render.
const Entry = defineComponent({
  name: "SsrEntry",
  props: { name: { type: String, required: true }, open: Boolean },
  setup(props) {
    onErrorCaptured((error) => {
      console.error("[ssr-entry] " + props.name + ": " + String(error?.stack ?? error).split("\n").slice(0, 4).join(" | "));
      return false;
    });
    return () => {
      const { props: given, slots } = entries[props.name];
      const spec = { is: props.name, props: props.open ? { ...given, open: true } : given, slots };
      return h("section", { "data-ssr-entry": props.name }, [h(Specimen, { spec })]);
    };
  },
});

const WrongProp = defineComponent({ name: "SsrWrongProp", props: { probe: Number }, render: () => h("p", "probe") });

const Late = defineComponent({
  name: "SsrLate",
  setup() {
    const mounted = ref(false);
    onMounted(() => { mounted.value = true; });
    return () => h("div", { "data-j3-cmp": "late" }, mounted.value ? "late" : undefined);
  },
});

const views = {
  all: () => Object.keys(entries).map((name) => h(Entry, { key: name, name })),
  mismatch: () => [h("p", typeof window === "undefined" ? "server" : "client")],
  warning: () => [h(WrongProp, { probe: "text" })],
  late: () => [h("section", { "data-ssr-entry": "late" }, [h(Late)])],
};

export const SsrProof = defineComponent({
  name: "SsrProof",
  props: { view: { type: String, required: true } },
  setup(props) {
    onMounted(() => { document.documentElement.dataset.ssrHydrated = props.view; });
    return () => h("div", { "data-ssr-proof": props.view },
      props.view.startsWith("open/") ? [h(Entry, { name: props.view.slice(5), open: true })] : views[props.view]());
  },
});
`;

// Shared by both apps: Vite settings. SSR_PROOF_VUE=development keeps Vue's development code in the browser bundle.
const VITE_JS = String.raw`const vueFile = /[\\/](?:vue|@vue[\\/][\w-]+)[\\/]dist[\\/][\w.-]+\.esm-bundler\.js/;

export const vite = {
  define: { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: true },
  plugins: process.env.SSR_PROOF_VUE === "development" ? [{
    name: "ssr-proof-vue-development",
    enforce: "pre",
    transform: (code, id) => vueFile.test(id) ? { code: code.replaceAll("process.env.NODE_ENV", '"development"'), map: null } : null,
  }] : [],
};
`;

const NUXT_APP = {
  name: "Nuxt",
  dependencies: { nuxt: NUXT },
  bin: "nuxt",
  args: ["build"],
  env: { NUXT_TELEMETRY_DISABLED: "1", NITRO_PRESET: "node-server" },
  files: () => ({
    "nuxt.config.mjs": `import { vite } from "./ssr/vite.mjs";

export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  devtools: { enabled: false },
  css: ["@j3w1/ui/styles.css"],
  vite,
});
`,
    "plugins/j3w1-ui.js": `import J3w1UI from "@j3w1/ui";

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(J3w1UI);
});
`,
    "app.vue": "<template><NuxtPage /></template>\n",
    "pages/[...view].vue": `<script setup>
import { SsrProof } from "../ssr/proof.js";

const view = [useRoute().params.view ?? []].flat().join("/") || "all";
</script>

<template><SsrProof :view="view" /></template>
`,
  }),
  serve: startNuxtServer,
  path: (view) => (view === "all" ? "" : view),
};

const VITEPRESS_APP = {
  name: "VitePress",
  dependencies: { vitepress: VITEPRESS },
  bin: "vitepress",
  args: ["build"],
  env: {},
  files: (views) => ({
    ".vitepress/config.mjs": `import { defineConfig } from "vitepress";
import { vite } from "../ssr/vite.mjs";

export default defineConfig({ title: "SSR proof", vite });
`,
    ".vitepress/theme/index.js": `import DefaultTheme from "vitepress/theme";
import J3w1UI from "@j3w1/ui";
import "@j3w1/ui/styles.css";
import { SsrProof } from "../../ssr/proof.js";

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.use(J3w1UI);
    app.component("SsrProof", SsrProof);
  },
};
`,
    ...Object.fromEntries(views.map((view) => [
      view === "all" ? "index.md" : `${view}.md`,
      `---\nlayout: page\n---\n\n<SsrProof view="${view}" />\n`,
    ])),
  }),
  async serve(dir) {
    const { server, url } = await startDistServer(path.join(dir, ".vitepress/dist"));
    return {
      url,
      output: () => "",
      stop: () => new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      }),
    };
  },
  path: (view) => (view === "all" ? "" : `${view}.html`),
};

// What the component list and the entries disagree on. `open` props decide which components also render open.
function coverageProblems(components, listed) {
  const known = new Map(components.map((component) => [component.name, component]));
  return [
    ...[...known.keys()].filter((name) => !listed[name]).map((name) => `${name} is in components.json but has no entry`),
    ...Object.keys(listed).filter((name) => !known.has(name)).map((name) => `${name} has an entry but is not in components.json`),
    ...Object.entries(listed).filter(([name]) => known.has(name)).flatMap(([name, { opened }]) => {
      const canOpen = "open" in known.get(name).props;
      if (canOpen && !opened) return [`${name} has an open prop, so its entry needs \`opened\``];
      return !canOpen && opened ? [`${name} has no open prop, so its entry must not have \`opened\``] : [];
    }),
  ];
}

// Runs a command with its output shown, and returns that output.
function run({ command, args, options = {} }, { cwd, env }) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { ...options, cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    for (const [from, to] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
      from.setEncoding("utf8");
      from.on("data", (chunk) => {
        output += chunk;
        to.write(chunk);
      });
    }
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code === 0) resolve(output);
      else reject(new Error(`${path.basename(command)} ${args.join(" ")} failed (exit ${code ?? signal}):\n${output.slice(-4000)}`));
    });
  });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function startNuxtServer(dir) {
  const port = await freePort();
  const child = spawn(process.execPath, [".output/server/index.mjs"], {
    cwd: dir,
    env: { ...process.env, NODE_ENV: "production", NITRO_HOST: "127.0.0.1", NITRO_PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  const exited = new Promise((resolve) => child.once("close", resolve));
  const stop = () => {
    child.kill("SIGKILL");
    return exited;
  };
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`the Nuxt server did not start in 30 s:\n${output}`)), 30_000);
      const settle = (done, value) => {
        clearTimeout(timer);
        done(value);
      };
      for (const stream of [child.stdout, child.stderr]) {
        stream.setEncoding("utf8");
        stream.on("data", (chunk) => {
          output += chunk;
          if (output.includes("Listening on")) settle(resolve);
        });
      }
      child.once("error", (error) => settle(reject, error));
      child.once("exit", (code) => settle(reject, new Error(`the Nuxt server stopped (exit ${code}):\n${output}`)));
    });
  } catch (error) {
    await stop();
    throw error;
  }
  return { url: `http://127.0.0.1:${port}/`, output: () => output, stop };
}

// Runs in the page before its scripts: names the entry a console message is about while its element is still in place.
function nameConsoleEntries() {
  for (const method of ["warn", "error"]) {
    const original = console[method].bind(console);
    console[method] = (...args) => {
      const node = args.find((arg) => arg instanceof Node);
      const owner = (node instanceof Element ? node : node?.parentElement)?.closest("[data-ssr-entry]")?.dataset.ssrEntry;
      original(...(owner ? [`<${owner}>`] : []), ...args.map((arg) => {
        if (arg instanceof Element) return arg.cloneNode().outerHTML;
        return arg instanceof Node ? JSON.stringify(arg.textContent) : arg;
      }));
    };
  }
}

// Runs in the page: what each wanted component's root holds, or null when the root is not there.
function readContent([source, wanted]) {
  const doc = source === null ? document : new DOMParser().parseFromString(source, "text/html");
  const graphic = "svg, img, canvas, video, input, textarea, select, progress, meter";
  return wanted.map(({ name, marker }) => {
    const root = doc.querySelector(`[data-ssr-entry="${name}"]`)?.querySelector(marker);
    return root ? {
      text: root.textContent.trim() !== "",
      elements: root.childElementCount > 0,
      graphic: root.matches(graphic) || root.querySelector(graphic) !== null,
      all: root.closest("[data-ssr-entry]").textContent,
    } : null;
  });
}

// The texts inside an element, one per text node.
function readTexts(element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) if (walker.currentNode.data.trim()) texts.push(walker.currentNode.data.trim());
  return texts;
}

/* Opens a view: reads the served HTML in a parser that runs no scripts, then lets a page hydrate and settle, and returns
   everything that went wrong. `opened` selects the open part. */
async function checkView({ context, parser, url, wanted = [], opened }) {
  const problems = [];
  const notes = [];
  const response = await fetch(url);
  const html = await response.text();
  if (!response.ok) return { problems: [`the server answered ${response.status}: ${html.slice(0, 500)}`], notes, finished: false };
  const served = await parser.evaluate(readContent, [html, wanted]);
  wanted.forEach(({ name, marker }, index) => {
    if (!served[index]) problems.push(`${name} is not in the server HTML (no ${marker})`);
  });

  let finished = false;
  const page = await context.newPage();
  page.on("pageerror", (error) => problems.push(`page error: ${error.stack ?? error.message}`));
  page.on("console", (message) => {
    const line = `console ${message.type()}: ${message.text()}`;
    if (message.type() === "error" || message.text().includes("[Vue warn]")) problems.push(line);
    else if (message.type() === "warning") notes.push(line);
  });
  try {
    await page.goto(url);
    await page.waitForFunction(() => document.documentElement.dataset.ssrHydrated !== undefined, null, { timeout: 20_000 });
    if (opened) await page.locator(opened).first().waitFor({ state: "visible", timeout: 5_000 });
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const hydrated = await page.evaluate(readContent, [null, wanted]);
    wanted.forEach(({ name, textLate }, index) => {
      if (!served[index]) return;
      const only = ["text", "elements", "graphic"].filter((kind) => hydrated[index]?.[kind] && !served[index][kind] && !(kind === "text" && textLate));
      if (only.length) problems.push(`${name} has ${only.join(" and ")} only after mount, not in the server HTML`);
    });
    if (opened && served[0]) {
      const texts = await page.locator(opened).first().evaluate(readTexts);
      if (!texts.length) problems.push(`the open part of ${wanted[0].name} has no text, so nothing shows that the server rendered it`);
      const missing = texts.filter((text) => !served[0].all.includes(text));
      if (missing.length && !wanted[0].textLate) problems.push(`the open part of ${wanted[0].name} has text that is not in the server HTML: ${missing.join(" | ")}`);
    }
    finished = true;
  } catch (error) {
    problems.push(`did not finish: ${error.message.split("\n")[0]}`);
  } finally {
    await page.close();
  }
  return { problems, notes, finished };
}

async function verifyBuild({ app, dir, browser, development, openNames, fail }) {
  const server = await app.serve(dir);
  let context;
  try {
    context = await browser.newContext({ timezoneId: READER_ZONE });
    await context.addInitScript(nameConsoleEntries);
    const parser = await context.newPage();
    const check = (view, options) => checkView({ context, parser, url: server.url + app.path(view), ...options });
    const names = Object.keys(entries);
    const wanted = (name) => ({ name, marker: entries[name].marker ?? `[data-j3-cmp="${name}"]`, textLate: entries[name].textLate });
    const notes = new Set();

    for (const [view, options] of [
      ["all", { wanted: names.map(wanted) }],
      ...openNames.map((name) => [`open/${name}`, {
        wanted: [wanted(name)],
        opened: `[data-ssr-entry="${name}"] ${entries[name].opened}`,
      }]),
    ]) {
      const result = await check(view, options);
      for (const problem of result.problems) fail(`${view}: ${problem}`);
      for (const note of result.notes) notes.add(`${view}: ${note}`);
      // Every other view would wait for its time limit as well, past the time limit of the job.
      if (view === "all" && !result.finished) return;
    }

    const reported = async (view, options) => (await check(view, options)).problems.join("\n");
    const mismatch = await reported("mismatch");
    const caught = ["Hydration text content mismatch", "rendered on server: server", "expected on client: client"].every((part) => mismatch.includes(part));
    if (!caught) fail(`the deliberate hydration mismatch was not reported with its details; the page reported: ${mismatch || "nothing"}`);
    const late = await reported("late", { wanted: [{ name: "late", marker: '[data-j3-cmp="late"]' }] });
    if (!late.includes("late has text only after mount")) fail(`the deliberate root that fills itself after mount was not reported; the page reported: ${late || "nothing"}`);
    if (development) {
      const warning = await reported("warning");
      if (!warning.includes("[Vue warn]: Invalid prop")) fail(`the deliberate Vue warning was not reported; the page reported: ${warning || "nothing"}`);
    }

    for (const line of new Set(server.output().match(/\[ssr-entry\] .*$/gm))) fail(`server error: ${line}`);
    for (const note of notes) console.log(`note, not a failure: ${app.name} ${note}`);
    console.log(`${app.name}: checked ${names.length} components, ${openNames.length} of them also open`);
  } finally {
    if (server.output()) console.log(`${app.name} server output:\n${server.output()}`);
    try {
      await context?.close();
    } finally {
      await server.stop();
    }
  }
}

async function verifyApp({ app, version, registryUrl, browser, openNames, failures }) {
  const started = performance.now();
  const seconds = (from) => `${((performance.now() - from) / 1000).toFixed(1)} s`;
  const times = [];
  const timed = async (label, work) => {
    const from = performance.now();
    try {
      return await work();
    } finally {
      times.push(`${label} ${seconds(from)}`);
    }
  };
  const dir = mkdtempSync(path.join(os.tmpdir(), `j3w1-ssr-${app.name.toLowerCase()}-`));
  try {
    const views = ["all", ...openNames.map((name) => `open/${name}`), "mismatch", "late", "warning"];
    const files = {
      "package.json": `${JSON.stringify({
        name: `j3w1-ssr-proof-${app.name.toLowerCase()}`,
        private: true,
        type: "module",
        dependencies: { "@j3w1/ui": version, vue: VUE, ...app.dependencies },
      }, null, 2)}\n`,
      ".npmrc": `@j3w1:registry=${registryUrl}/\n`,
      // One Vue for the app, the framework and the kit. Dependencies' install scripts are skipped, not run.
      "pnpm-workspace.yaml": `overrides:\n  vue: ${VUE}\nstrictDepBuilds: false\n`,
      "ssr/proof.js": PROOF_JS,
      "ssr/vite.mjs": VITE_JS,
      ...app.files(views),
    };
    for (const [file, content] of Object.entries(files)) {
      const full = path.join(dir, file);
      mkdirSync(path.dirname(full), { recursive: true });
      writeFileSync(full, content);
    }
    copyFileSync(path.join(repoRoot, "scripts/ssr-consumers-entries.mjs"), path.join(dir, "ssr/ssr-consumers-entries.mjs"));

    await timed("install", () => run(pnpmLaunch(["install", "--no-lockfile"]), { cwd: dir }));
    const vueModes = process.env.SSR_PROOF_DEV === "0" ? ["production"] : ["production", "development"];
    for (const vue of vueModes) {
      const fail = (message) => {
        failures.push(`${app.name}, ${vue} Vue: ${message}`);
        console.error(failures.at(-1));
      };
      try {
        const output = await timed(`${vue} build`, () => run(
          { command: path.join(dir, "node_modules/.bin", app.bin), args: app.args },
          { cwd: dir, env: { ...app.env, SSR_PROOF_VUE: vue } },
        ));
        for (const line of new Set(output.match(/\[ssr-entry\] .*$/gm))) fail(`server error: ${line}`);
        await timed(`${vue} browser`, () => verifyBuild({ app, dir, browser, development: vue === "development", openNames, fail }));
      } catch (error) {
        fail(error.message);
      }
    }
  } catch (error) {
    failures.push(`${app.name}: ${error.message}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    console.log(`${app.name} took ${seconds(started)} (${times.join(", ")})`);
  }
}

async function main(argv) {
  const { components } = JSON.parse(readFileSync(path.join(repoRoot, "exports/ui/components.json"), "utf8"));
  const uncovered = coverageProblems(components, entries);
  if (uncovered.length) throw new Error(`scripts/ssr-consumers-entries.mjs does not match exports/ui/components.json:\n${uncovered.join("\n")}`);
  const openNames = Object.keys(entries).filter((name) => entries[name].opened);

  const tarball = resolveTarball(argv);
  const { pkg } = verifyTarballContract(tarball);
  const registry = await startLocalRegistry(tarball, pkg);
  const failures = [];
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    for (const app of [NUXT_APP, VITEPRESS_APP]) {
      await verifyApp({ app, version: pkg.version, registryUrl: registry.url, browser, openNames, failures });
    }
  } finally {
    await browser?.close();
    registry.server.closeAllConnections();
    await new Promise((resolve) => registry.server.close(resolve));
  }
  if (failures.length) {
    console.error(`SSR consumer proof FAILED with ${failures.length} problem(s):\n${failures.map((failure) => `- ${failure}`).join("\n")}`);
    process.exitCode = 1;
    return;
  }
  console.log("SSR consumer proof PASSED");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
