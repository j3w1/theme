/* What may leave the site: outside hosts, data: links, script paths, page ids and the .nojekyll marker (#731). */
import fs from "node:fs/promises";
import path from "node:path";
import { parse } from "parse5";
import { attribute, walkMarkup } from "../../scripts/lib/markup.mjs";
import { SITE_BASE, SITE_URL } from "./routes.mjs";

/** Hosts a page may link to. Text in a code sample is not a link. */
export const OUTSIDE_HOSTS = ["github.com"];
/** The sample link in J3Prose; nothing may be loaded from there. */
const isSampleLink = (tag, host) => tag === "a" && host === "www.1688.com";
/** The one page a reader needs outside: which Node.js versions Vue supports. No other address of that host is allowed. */
const isVueGuideLink = (tag, name, url) =>
  tag === "a" && name === "href" && url.href === "https://vuejs.org/guide/quick-start.html";
/** The made-up catalogue that a sample message on the Chat page links to. No other address of that host is allowed. */
const isSampleCatalogue = (tag, name, url) =>
  tag === "a" && name === "href" && url.href === "https://example.com/catalogo";
/** The one place for data: in a page: a picture that the build put into its own <img>. */
const isInlinePicture = (tag, name, value) => tag === "img" && name === "src" && /^data:image\//i.test(value);
/**
 * Never requested: VitePress's base placeholder and the file name it gives a folder, and the /deep/ selector in the
 * Less grammar of the code highlighter.
 */
export const SCRIPT_CONSTANTS = ["/__VP_BASE__/", "/index", "/deep/"];

const URL_ATTRIBUTES = ["href", "src", "action", "formaction", "poster"];
const CSS_URL_RE = /(?:url\(\s*|@import\s*)["']?\s*((?:https?:)?\/\/[^"')\s;]+)/gi;
const SCRIPT_PATH_RE = /["'`](\/[a-z0-9_.][a-z0-9_./-]*)\\?["'`]/gi;

export async function checkSiteOutput(distDir) {
  const root = path.resolve(distDir);
  const errors = [];
  const fail = (file, rule, message) => errors.push({ file, line: 1, rule, message });
  let files = [];
  try {
    const entries = await fs.readdir(root, { recursive: true, withFileTypes: true });
    files = entries
      .filter((entry) => entry.isFile())
      .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
      .sort();
  } catch (error) {
    fail(root, "missing-dist", error.message);
  }
  const all = new Set(files);
  const pages = files.filter((file) => file.endsWith(".html"));
  if (!pages.length) fail(root, "empty-dist", "No HTML files found in the build output");
  if (!all.has(".nojekyll")) fail(".nojekyll", "nojekyll", "The site has no .nojekyll file");

  const site = new URL(SITE_URL);
  const checkUrl = (file, tag, attr, raw) => {
    const value = raw.trim();
    const name = attr ? `<${tag} ${attr}>` : tag;
    if (/^data:/i.test(value)) {
      if (!isInlinePicture(tag, attr, value)) fail(file, "data-link", `${name} holds a data: link: ${value.slice(0, 60)}`);
      return;
    }
    if (!/^(?:https?:)?\/\//i.test(value)) return;
    const url = URL.canParse(value, site) ? new URL(value, site) : null;
    if (!url) fail(file, "outside-host", `${name} is not a valid address: ${value}`);
    else if (url.host === site.host ? !url.pathname.startsWith(SITE_BASE) : !OUTSIDE_HOSTS.includes(url.host) && !isSampleLink(tag, url.host) && !isVueGuideLink(tag, attr, url) && !isSampleCatalogue(tag, attr, url)) {
      fail(file, "outside-host", `${name} leaves the site for an address that is not on the list: ${value}`);
    }
  };

  // Icons in a stylesheet are data: pictures and stay; only a load from another host counts here.
  const checkCss = (file, name, css) => {
    for (const [, value] of css.matchAll(CSS_URL_RE)) checkUrl(file, name, "", value);
  };

  for (const file of files.filter((name) => name.endsWith(".css"))) {
    checkCss(file, "The stylesheet", await fs.readFile(path.join(root, file), "utf8"));
  }
  for (const file of pages) {
    const seen = new Set();
    const repeated = new Set();
    walkMarkup(parse(await fs.readFile(path.join(root, file), "utf8")), (node) => {
      const id = attribute(node, "id");
      if (id && seen.has(id)) repeated.add(id);
      if (id) seen.add(id);
      for (const name of URL_ATTRIBUTES) {
        const value = attribute(node, name);
        if (value) checkUrl(file, node.tagName, name, value);
      }
      for (const candidate of (attribute(node, "srcset") ?? "").split(/,\s+/)) {
        if (candidate.trim()) checkUrl(file, node.tagName, "srcset", candidate.trim().split(/\s+/)[0]);
      }
      checkCss(file, "A style attribute", attribute(node, "style") ?? "");
      if (node.tagName === "style") checkCss(file, "A <style> element", (node.childNodes ?? []).map((child) => child.value ?? "").join(""));
    });
    for (const id of repeated) fail(file, "repeated-id", `The id "${id}" is used more than once`);
  }

  // A page's own route ("/components/") is data that the router puts behind the base. Any other path that
  // starts at the root is requested as written, and GitHub Pages answers it with 404.
  for (const file of files.filter((name) => name.endsWith(".js"))) {
    const text = await fs.readFile(path.join(root, file), "utf8");
    const paths = new Set([...text.matchAll(SCRIPT_PATH_RE)].map(([, value]) => value));
    for (const value of paths) {
      if (value.startsWith(SITE_BASE) || SCRIPT_CONSTANTS.includes(value)) continue;
      if (value.endsWith("/") && all.has(`${value.slice(1)}index.html`)) continue;
      fail(file, "script-path", `The path "${value}" does not start with ${SITE_BASE}`);
    }
  }
  return { ok: errors.length === 0, check: "site-output", errors, stats: { pages: pages.length, files: files.length } };
}
