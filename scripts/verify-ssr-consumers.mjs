#!/usr/bin/env node
/* Server-render proof for the packed @j3w1/ui (#882). Builds a Nuxt app and a VitePress site outside the workspace, each
   installing the packed tarball from a local registry, and opens both in Chromium.

   1. scripts/ssr-consumers-entries.mjs must list exactly the components of exports/ui/components.json.
   2. The served HTML must hold every component, read before any script runs.
   3. The page must then hydrate with no mismatch, Vue warning, console error or page error. Components with an `open`
      prop also do this once each, open, on a page of their own.

   Each app is built twice. The first build is the one people ship, with __VUE_PROD_HYDRATION_MISMATCH_DETAILS__ on so
   that a mismatch says where it is. Production Vue has no other warnings, so the second build swaps in Vue's development
   code in the browser. A deliberate mismatch and a deliberate Vue warning must be reported, or the proof fails.

   The entries file must not end in .data.mjs: VitePress runs such a file as a data loader.

   Neither optional peer (shiki, pdfjs-dist) is installed in the apps. */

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
const VUE = "3.5.47";
const NUXT = "3.21.11";
const VITEPRESS = "2.0.0-alpha.21";
// A reader far from the server's zone (UTC on the runner), so a component that renders local time on the server shows it.
const READER_ZONE = "Pacific/Kiritimati";

// Shared by both apps: the page that renders the entries.
const PROOF_JS = String.raw`import { defineComponent, h, onErrorCaptured, onMounted } from "vue";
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

const views = {
  all: () => Object.keys(entries).map((name) => h(Entry, { key: name, name })),
  mismatch: () => [h("p", typeof window === "undefined" ? "server" : "client")],
  warning: () => [h(WrongProp, { probe: "text" })],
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

// The entries whose own markup is missing from the HTML the server sent. The parser runs no scripts.
async function missingFromHtml(parser, url, names) {
  const response = await fetch(url);
  const html = await response.text();
  if (!response.ok) return [`the server answered ${response.status}: ${html.slice(0, 500)}`];
  const wanted = names.map((name) => ({ name, marker: entries[name].marker ?? `[data-j3-cmp="${name}"]` }));
  const missing = await parser.evaluate(([source, list]) => {
    const doc = new DOMParser().parseFromString(source, "text/html");
    return list.filter(({ name, marker }) => !doc.querySelector(`[data-ssr-entry="${name}"]`)?.querySelector(marker));
  }, [html, wanted]);
  return missing.map(({ name, marker }) => `${name} is not in the server HTML (no ${marker})`);
}

// Opens a page, waits for it to hydrate and settle, and returns everything it reported.
async function hydrate(context, url, opened) {
  const page = await context.newPage();
  const problems = [];
  const notes = [];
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
  } catch (error) {
    problems.push(`did not finish: ${error.message.split("\n")[0]}`);
  } finally {
    await page.close();
  }
  return { problems, notes };
}

async function verifyBuild({ app, dir, browser, development, openNames, fail }) {
  const server = await app.serve(dir);
  let context;
  try {
    context = await browser.newContext({ timezoneId: READER_ZONE });
    await context.addInitScript(nameConsoleEntries);
    const parser = await context.newPage();
    const address = (view) => server.url + app.path(view);
    const names = Object.keys(entries);
    const notes = new Set();

    for (const [view, listed, opened] of [
      ["all", names],
      ...openNames.map((name) => [`open/${name}`, [name], `[data-ssr-entry="${name}"] ${entries[name].opened}`]),
    ]) {
      for (const problem of await missingFromHtml(parser, address(view), listed)) fail(`${view}: ${problem}`);
      const result = await hydrate(context, address(view), opened);
      for (const problem of result.problems) fail(`${view}: ${problem}`);
      for (const note of result.notes) notes.add(`${view}: ${note}`);
    }

    const mismatch = (await hydrate(context, address("mismatch"))).problems.join("\n");
    const caught = ["Hydration text content mismatch", "rendered on server: server", "expected on client: client"].every((part) => mismatch.includes(part));
    if (!caught) fail(`the deliberate hydration mismatch was not reported with its details; the page reported: ${mismatch || "nothing"}`);
    if (development) {
      const warning = (await hydrate(context, address("warning"))).problems.join("\n");
      if (!warning.includes("[Vue warn]: Invalid prop")) fail(`the deliberate Vue warning was not reported; the page reported: ${warning || "nothing"}`);
    }

    for (const line of new Set(server.output().match(/\[ssr-entry\] .*$/gm))) fail(`server error: ${line}`);
    for (const note of notes) console.log(`note, not a failure: ${app.name} ${note}`);
    console.log(`${app.name}: checked ${names.length} components, ${openNames.length} of them also open`);
  } finally {
    await context?.close();
    await server.stop();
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
    const views = ["all", ...openNames.map((name) => `open/${name}`), "mismatch", "warning"];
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
    for (const vue of ["production", "development"]) {
      const fail = (message) => failures.push(`${app.name}, ${vue} Vue: ${message}`);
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
