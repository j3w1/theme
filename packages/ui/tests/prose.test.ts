import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref, Teleport, withDirectives } from "vue";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Button, J3Checkbox, J3Code, J3CopyButton, J3Prose, J3Provider, J3Stack, vJ3Selectable } from "../src/index";
import { safeUrl } from "../src/primitives/url";
import ProseSlots from "./fixtures/ProseSlots.vue";
import { HOSTILE, SAMPLE } from "./prose-samples";

afterEach(() => vi.restoreAllMocks());

const ALLOWED_TAGS = new Set(["ARTICLE", "SECTION", "DIV", "ASIDE", "MAIN", "H1", "H2", "H3", "H4", "H5", "H6", "P", "STRONG", "EM", "CODE",
  "WBR", "A", "SPAN", "svg", "path", "HR", "PRE", "BLOCKQUOTE", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "UL", "OL", "LI",
  "DIALOG", "BUTTON"]);

/** Nothing executable: only the renderer's own elements, no event-handler attribute, every href accepted by the link rule. */
export function assertInert(root: Element) {
  for (const el of [root, ...root.querySelectorAll("*")]) {
    expect(ALLOWED_TAGS.has(el.tagName), el.tagName).toBe(true);
    for (const { name, value } of el.attributes) {
      expect(name.toLowerCase().startsWith("on"), `${el.tagName} ${name}`).toBe(false);
      expect(["src", "srcdoc", "formaction", "xlink:href", "action", "autofocus"].includes(name.toLowerCase()), name).toBe(false);
      if (name === "style") expect(value).not.toMatch(/url\(|expression|javascript/i);
    }
    if (el.hasAttribute("href")) {
      const href = el.getAttribute("href")!;
      expect(el.tagName).toBe("A");
      expect(safeUrl(href), href).toBe(href);
    }
  }
}

it("renders its default slot in an article with the content selection default", () => {
  const wrapper = mount(J3Prose, { slots: { default: () => h("p", "Review the latest draft.") } });
  expect(wrapper.element.tagName).toBe("ARTICLE");
  expect(wrapper.classes()).toEqual(["j3-prose"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Prose");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.attributes("data-inline")).toBe("true");
  expect(wrapper.element.innerHTML).toBe("<p>Review the latest draft.</p><!--v-if--><!--v-if-->");
});

it("sets compact, a closed list of outer elements and selectable", async () => {
  const wrapper = mount(J3Prose, { props: { compact: true, as: "section", selectable: "all" }, slots: { default: () => "Note" } });
  expect(wrapper.element.tagName).toBe("SECTION");
  expect(wrapper.classes()).toEqual(["j3-prose", "j3-prose--compact"]);
  expect(wrapper.attributes("data-j3-selectable")).toBe("all");
  for (const as of ["div", "aside", "main"] as const) {
    await wrapper.setProps({ as });
    expect(wrapper.element.tagName).toBe(as.toUpperCase());
  }
  // Anything else falls back to article, so the element is never a script, iframe or form.
  for (const as of ["script", "iframe", "form", "a", "svg"]) {
    await wrapper.setProps({ as: as as "div" });
    expect(wrapper.element.tagName).toBe("ARTICLE");
  }
});

it("renders markdown in place of the slot, as Vue nodes in the v1.38 structure", () => {
  const wrapper = mount(J3Prose, { props: { markdown: SAMPLE }, slots: { default: () => "slot text" } });
  const el = wrapper.element;
  expect(wrapper.text()).not.toContain("slot text");
  expect([...el.children].map((child) => child.tagName)).toEqual(["H2", "P", "UL", "BLOCKQUOTE", "DIV", "DIV", "DIV"]);
  expect(el.children[4]!.classList.contains("j3-code")).toBe(true);
  expect(el.children[4]!.classList.contains("j3-prose-code")).toBe(true);
  expect(el.children[5]!.classList.contains("j3-prose-table")).toBe(true);
  expect(el.children[6]!.classList.contains("j3-prose-callout")).toBe(true);
  expect(el.querySelector("h2")!.textContent).toBe("Packing notes");
  expect(el.querySelector("p strong")!.textContent).toBe("one label");
  expect(el.querySelector("p em")!.textContent).toBe("one mark");
  const [anchor, external] = el.querySelectorAll("a");
  expect(anchor!.outerHTML).toBe('<a class="j3-prose-link" href="#j3barcodelabel"><span class="j3-prose-ink">the label guide</span></a>');
  expect(external!.getAttribute("href")).toBe("https://www.1688.com/");
  expect(external!.getAttribute("target")).toBe("_blank");
  expect(external!.getAttribute("rel")).toBe("noopener noreferrer");
  expect(external!.getAttribute("aria-label")).toBe("1688 seller page (opens in new tab)");
  expect(external!.querySelector("svg.j3-prose-out")!.getAttribute("aria-hidden")).toBe("true");
  const inlineCode = el.querySelector("li code")!;
  expect(inlineCode.textContent).toBe("40 × 20 mm");
  expect(inlineCode.getAttribute("role")).toBe("button");
  expect(inlineCode.getAttribute("tabindex")).toBe("0");
  expect(inlineCode.hasAttribute("data-copy-chip")).toBe(true);
  const code = el.querySelector(".j3-code")!;
  expect(code.getAttribute("data-j3-cmp")).toBe("J3Code");
  expect(code.getAttribute("data-lang")).toBe("shell");
  expect(code.querySelector(".j3-code-label")!.textContent).toBe("shell");
  expect(code.querySelector(".j3-scroll-area-viewport")!.getAttribute("aria-label")).toBe("shell");
  expect(code.querySelector("pre > code")!.textContent).toBe("pnpm add @j3w1/ui");
  expect([...code.querySelectorAll("pre > code > *")].map((line) => line.className)).toEqual(["j3-code-line"]);
  expect(code.querySelector(".j3-code-wrap")).not.toBeNull();
  expect(code.querySelector(".j3-code-screen")).not.toBeNull();
  expect(code.querySelector(".j3-copy-button")).not.toBeNull();
  const table = el.querySelector(".j3-prose-table")!;
  expect(table.querySelector(".j3-scroll-area-viewport")!.getAttribute("aria-label")).toBe("Markdown table");
  expect([...table.querySelectorAll("th")].map((cell) => cell.textContent)).toEqual(["Size", "Use"]);
  expect([...table.querySelectorAll("tbody tr")].map((row) => row.textContent)).toEqual(["40 × 20Product", "100 × 70Carton"]);
  const callout = el.querySelector(".j3-prose-callout")!;
  expect(callout.getAttribute("data-callout")).toBe("warning");
  expect(callout.querySelector(".j3-prose-callout-title")!.textContent).toBe("▲Before you print");
  expect(callout.querySelector(".j3-prose-glyph")!.getAttribute("aria-hidden")).toBe("true");
  expect(callout.querySelector(":scope > p")!.textContent).toBe("Load the 40 mm roll.");
  assertInert(el);
});

it("draws the tip glyph with the idea icon, path code with break points, and task items with readonly J3Checkbox controls", () => {
  const wrapper = mount(J3Prose, { props: { markdown: "> [!tip]\n> Hint\n\nSee `packages/ui/src/index.ts`.\n\n- [x] Done\n- [ ] Open" } });
  const el = wrapper.element;
  expect(el.querySelector(".j3-prose-callout-title .j3-icon.j3-prose-glyph svg")).not.toBeNull();
  expect(el.querySelector(".j3-prose-callout-title")!.textContent).toBe("Tip");
  const path = el.querySelector("code[data-path]")!;
  expect(path.textContent).toBe("packages/ui/src/index.ts");
  expect(path.querySelectorAll("wbr")).toHaveLength(4);
  const boxes = [...(el as HTMLElement).querySelectorAll<HTMLButtonElement>('li.j3-prose-task .j3-checkbox button[role="checkbox"]')];
  expect(boxes.map((box) => [box.getAttribute("aria-checked"), box.getAttribute("aria-readonly"), box.disabled])).toEqual([
    ["true", "true", false],
    ["false", "true", false],
  ]);
  expect(el.querySelectorAll("li.j3-prose-task input")).toHaveLength(0);
});

it("renders fenced code blocks through a real J3Code instance with its public API (A25.3(c))", () => {
  const wrapper = mount(J3Prose, { props: { markdown: SAMPLE } });
  const codeComponent = wrapper.findComponent(J3Code);
  expect(codeComponent.exists()).toBe(true);
  expect(codeComponent.props("lang")).toBe("shell");
  expect(codeComponent.props("label")).toBe("shell");
  expect(codeComponent.props("language")).toBeUndefined();
  expect(codeComponent.props("text")).toBe("pnpm add @j3w1/ui");
  expect(codeComponent.props("copyable")).toBe(true);
  expect(codeComponent.attributes("data-j3-cmp")).toBe("J3Code");
  expect(codeComponent.find(".j3-code-label").text()).toBe("shell");
  expect(codeComponent.find(".j3-code-wrap").exists()).toBe(true);
  expect(codeComponent.find(".j3-code-screen").exists()).toBe(true);
  expect(codeComponent.find(".j3-copy-button").exists()).toBe(true);
});

it("renders Markdown task items through J3Checkbox in readonly mode and deletes the disabled native input fallback (A24.2)", async () => {
  const wrapper = mount(J3Prose, { props: { markdown: "- [x] Done task\n- [ ] Open task" } });
  const checkboxes = wrapper.findAllComponents(J3Checkbox);
  expect(checkboxes).toHaveLength(2);
  expect(checkboxes.map((box) => [box.props("modelValue"), box.props("readonly"), box.props("disabled")])).toEqual([
    [true, true, false],
    [false, true, false],
  ]);
  expect(wrapper.element.querySelectorAll("input")).toHaveLength(0);
  const controls = wrapper.findAll('li.j3-prose-task button[role="checkbox"]');
  expect(controls).toHaveLength(2);
  expect(controls.map((btn) => [btn.attributes("aria-checked"), btn.attributes("aria-readonly"), btn.attributes("disabled"), btn.attributes("aria-label")])).toEqual([
    ["true", "true", undefined, "Done task"],
    ["false", "true", undefined, "Open task"],
  ]);
  await controls[0]!.trigger("click");
  await controls[1]!.trigger("click");
  expect(controls.map((btn) => btn.attributes("aria-checked"))).toEqual(["true", "false"]);
  expect(checkboxes[0]!.emitted("update:modelValue")).toBeUndefined();
  expect(checkboxes[1]!.emitted("update:modelValue")).toBeUndefined();
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const proseCss = readFileSync(path.resolve(dir, "../src/styles/components/j3prose.css"), "utf8");
  expect(proseCss).not.toContain(".j3-prose-task > input");
  expect(proseCss).not.toContain("appearance: auto");
  expect(proseCss).not.toContain("accent-color:");
  // Prose never restyles J3Checkbox or its internals.
  const rules = parseProseCss();
  const checkboxEl = wrapper.element.querySelector(".j3-checkbox")!;
  const controlEl = wrapper.element.querySelector(".j3-checkbox-control")!;
  const boxEl = wrapper.element.querySelector(".j3-checkbox-box")!;
  expect(matchingProseRules(checkboxEl, rules)).toEqual([]);
  expect(matchingProseRules(controlEl, rules)).toEqual([]);
  expect(matchingProseRules(boxEl, rules)).toEqual([]);
});

it("draws each fenced code line as its own line and keeps the code's text exactly, newlines included", () => {
  const source = "const a = 1;\n  indented <b>\n\nlast";
  const wrapper = mount(J3Prose, { props: { markdown: "```ts\n" + source + "\n```" } });
  const code = wrapper.element.querySelector("pre > code")!;
  const lines = [...code.children];
  expect(lines.map((line) => [line.tagName, line.className])).toEqual(Array.from({ length: 4 }, () => ["SPAN", "j3-code-line"]));
  expect(lines.map((line) => line.textContent)).toEqual(["const a = 1;\n", "  indented <b>\n", "\n", "last"]);
  expect(code.textContent).toBe(source);
  expect(code.querySelectorAll("b")).toHaveLength(0);
});

it("renders an empty tree for empty markdown and switches between slot and markdown", async () => {
  const wrapper = mount(J3Prose, { props: { markdown: "" }, slots: { default: () => "slot text" } });
  expect(wrapper.element.children).toHaveLength(0);
  expect(wrapper.text()).toBe("");
  await wrapper.setProps({ markdown: undefined });
  expect(wrapper.text()).toBe("slot text");
  await wrapper.setProps({ markdown: "# Now" });
  expect(wrapper.element.querySelector("h1")?.outerHTML).toBe("<h1>Now</h1>");
});

it("lets nothing executable through: raw HTML, unsafe links and controls stay text", () => {
  const wrapper = mount(J3Prose, { props: { markdown: HOSTILE }, attachTo: document.body });
  const el = wrapper.element;
  assertInert(el);
  expect(el.querySelectorAll("script, iframe, img, object, embed, style, link, form, math, use")).toHaveLength(0);
  expect([...el.querySelectorAll("svg")].filter((svg) => !svg.classList.contains("j3-prose-out") && !svg.closest(".j3-code-actions") && !svg.closest(".j3-checkbox-box"))).toHaveLength(0);
  // Raw markup reads as its own text.
  for (const raw of ["<script>window.__pwned = 1</script>", "<img src=x onerror=\"window.__pwned = 1\">", "<svg onload=\"window.__pwned = 1\">"]) {
    expect(el.textContent).toContain(raw);
  }
  // Refused links keep their label as plain text, never a link.
  const hrefs = [...el.querySelectorAll("a")].map((a) => a.getAttribute("href"));
  expect(hrefs).toEqual([
    "&#106;avascript:window.__pwned=1", "javascript&colon;window.__pwned=1", "%6Aavascript:x",
    "https://en.wikipedia.org/wiki/Code_128_(barcode)", "https://x.y/\"onmouseover=\"alert(1)",
  ]);
  for (const label of ["js", "JS", "data", "vb", "edge", "inner", "net", "back"]) {
    expect([...el.querySelectorAll("a")].some((a) => a.textContent === label), label).toBe(false);
    expect(el.textContent).toContain(label);
  }
  expect(el.textContent).toContain("[unbalanced](https://a.b/(c)");
  expect(el.textContent).toContain("[deep](/a(b(c(d(e)))))");
  expect(el.textContent).not.toMatch(/[\u0000-\u0008\u000b-\u001f\u007f]/);
  expect(el.querySelector(".j3-code")!.getAttribute("data-lang")).toBe("html");
  expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  wrapper.unmount();
});

it("renders on the server without window and hydrates without mismatch warnings", async () => {
  const tree = () => h(J3Provider, null, () => [
    h(J3Prose, { markdown: SAMPLE }),
    h(J3Prose, { compact: true, as: "section" }, () => h("p", "Review the latest draft.")),
    h(J3Prose, { markdown: HOSTILE }),
  ]);
  vi.stubGlobal("window", undefined);
  expect(typeof window).toBe("undefined");
  const html = await renderToString(createSSRApp(tree).use(UI));
  vi.unstubAllGlobals();
  expect(html).toContain('<article class="j3-prose" data-j3-cmp="J3Prose" data-inline="true" data-j3-selectable="true"><!--[--><h2>Packing notes</h2>');
  expect(html).toContain('<section class="j3-prose j3-prose--compact" data-j3-cmp="J3Prose" data-inline="true" data-j3-selectable="true"><!--[--><p>Review the latest draft.</p><!--]-->');
  expect(html).toContain("&lt;script&gt;window.__pwned = 1&lt;/script&gt;");
  expect(html).not.toMatch(/<(script|img|iframe|object|embed|style|link|form|math)\b/i);
  // The server HTML, parsed, holds the same inert elements as the client render.
  const parsed = document.createElement("template");
  parsed.innerHTML = html;
  for (const prose of parsed.content.querySelectorAll(".j3-prose")) assertInert(prose);
  expect(html).toContain('href="&amp;#106;avascript:window.__pwned=1"');
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.filter((args) => String(args[0]).includes("Hydration"))).toEqual([]);
  expect(host.querySelectorAll(".j3-prose")).toHaveLength(3);
  for (const prose of host.querySelectorAll(".j3-prose")) assertInert(prose);
  app.unmount();
  host.remove();
});

it("delegates fenced-code styling to J3Code without interim code-block frame rules in j3prose.css (A25.3(c))", () => {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const proseCss = readFileSync(path.resolve(dir, "../src/styles/components/j3prose.css"), "utf8");
  expect(proseCss).not.toContain(".j3-prose-code-bar");
  expect(proseCss).not.toContain(".j3-prose-code-label");
  expect(proseCss).not.toContain(".j3-prose-code-line");
  expect(proseCss).not.toContain("margin-block-end: 14px");
  const codeCss = readFileSync(path.resolve(dir, "../src/styles/components/j3code.css"), "utf8");
  const from = codeCss.indexOf(".j3-code > .j3-code-bar {");
  expect(from).toBeGreaterThan(-1);
  const rule = codeCss.slice(from, codeCss.indexOf("}", from));
  expect(rule).toContain("background-color: var(--color-v5-strip);");
  expect(rule).not.toContain("--color-v5-hover");
});

interface ParsedRule {
  selector: string;
  body: string;
  scope?: { root: string; limit?: string };
  media?: string;
}

/** Splits a CSS selector list or argument list on top-level commas, respecting parentheses and quotes. */
function splitTopLevel(input: string, sep = ","): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === "\\" ) { i++; continue; }
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === sep && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = input.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

/** Parses j3prose.css into flat rules with their enclosing @scope and @media headers. */
function parseProseCss(): ParsedRule[] {
  const raw = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/components/j3prose.css"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: ParsedRule[] = [];
  function walk(text: string, ctx: { scope?: { root: string; limit?: string }; media?: string }) {
    let i = 0;
    while (i < text.length) {
      while (i < text.length && /\s/.test(text[i])) i++;
      if (i >= text.length) break;
      const start = i;
      let quote = "";
      let paren = 0;
      while (i < text.length) {
        const ch = text[i];
        if (quote) { if (ch === "\\") { i += 2; continue; } if (ch === quote) quote = ""; i++; continue; }
        if (ch === '"' || ch === "'") { quote = ch; i++; continue; }
        if (ch === "(" || ch === "[") paren++;
        else if (ch === ")" || ch === "]") paren--;
        else if ((ch === "{" || ch === ";") && paren === 0) break;
        i++;
      }
      if (i >= text.length) break;
      const header = text.slice(start, i).trim();
      if (text[i] === ";") { i++; continue; }
      let depth = 1;
      const bodyStart = ++i;
      while (i < text.length && depth > 0) {
        const ch = text[i];
        if (quote) { if (ch === "\\") { i += 2; continue; } if (ch === quote) quote = ""; i++; continue; }
        if (ch === '"' || ch === "'") { quote = ch; i++; continue; }
        if (ch === "{") depth++;
        else if (ch === "}") depth--;
        i++;
      }
      const body = text.slice(bodyStart, i - 1).trim();
      if (header.startsWith("@layer")) {
        walk(body, ctx);
      } else if (header.startsWith("@media")) {
        walk(body, { ...ctx, media: header.slice("@media".length).trim() });
      } else if (header.startsWith("@scope")) {
        const rest = header.slice("@scope".length).trim();
        const toIdx = rest.indexOf(") to (");
        const scope = toIdx >= 0
          ? { root: rest.slice(1, toIdx).trim(), limit: rest.slice(toIdx + ") to (".length, -1).trim() }
          : { root: rest.slice(1, -1).trim() };
        walk(body, { ...ctx, scope });
      } else if (header && !header.startsWith("@")) {
        rules.push({ selector: header, body, ...ctx });
      }
    }
  }
  walk(raw, {});
  return rules;
}

/** Exact Selectors Level 4 matcher supporting combinators inside :is/:where/:not, :scope, and pseudo-class states. */
function matchesComplex(el: Element, selectorList: string, opts: { scopeRoot?: Element; pseudos?: Set<string> } = {}): boolean {
  return splitTopLevel(selectorList, ",").some((sel) => matchesSingleComplex(el, sel, opts));
}

function tokenizeComplex(sel: string): Array<{ type: "comb"; value: " " | ">" | "+" } | { type: "compound"; value: string }> {
  const tokens: Array<{ type: "comb"; value: " " | ">" | "+" } | { type: "compound"; value: string }> = [];
  let i = 0;
  const n = sel.length;
  const pushComb = (c: " " | ">" | "+") => {
    const prev = tokens[tokens.length - 1];
    if (!prev) return;
    if (prev.type === "comb") { if (c !== " ") prev.value = c; }
    else tokens.push({ type: "comb", value: c });
  };
  while (i < n) {
    if (/\s/.test(sel[i])) {
      while (i < n && /\s/.test(sel[i])) i++;
      pushComb(" ");
      continue;
    }
    if (sel[i] === ">" || sel[i] === "+") {
      pushComb(sel[i] as ">" | "+");
      i++;
      continue;
    }
    const start = i;
    let depth = 0;
    let quote = "";
    while (i < n) {
      const ch = sel[i];
      if (quote) { if (ch === "\\") { i += 2; continue; } if (ch === quote) quote = ""; i++; continue; }
      if (ch === '"' || ch === "'") { quote = ch; i++; continue; }
      if (ch === "(" || ch === "[") depth++;
      else if (ch === ")" || ch === "]") depth--;
      else if (depth === 0 && (/\s/.test(ch) || ch === ">" || ch === "+")) break;
      i++;
    }
    tokens.push({ type: "compound", value: sel.slice(start, i) });
  }
  if (tokens[tokens.length - 1]?.type === "comb") tokens.pop();
  return tokens;
}

function matchesSingleComplex(el: Element, sel: string, opts: { scopeRoot?: Element; pseudos?: Set<string> }): boolean {
  const tokens = tokenizeComplex(sel.trim());
  if (!tokens.length) return false;
  const check = (node: Element, idx: number): boolean => {
    const tok = tokens[idx];
    if (tok.type !== "compound" || !matchesCompound(node, tok.value, opts)) return false;
    if (idx === 0) return true;
    const comb = tokens[idx - 1];
    if (comb.type !== "comb") return false;
    if (comb.value === ">") return node.parentElement ? check(node.parentElement, idx - 2) : false;
    if (comb.value === "+") return node.previousElementSibling ? check(node.previousElementSibling, idx - 2) : false;
    for (let p = node.parentElement; p; p = p.parentElement) {
      if (check(p, idx - 2)) return true;
    }
    return false;
  };
  return check(el, tokens.length - 1);
}

function matchesCompound(el: Element, compound: string, opts: { scopeRoot?: Element; pseudos?: Set<string> }): boolean {
  let i = 0;
  const n = compound.length;
  while (i < n) {
    if (compound[i] === "*") { i++; continue; }
    if (compound[i] === ".") {
      const start = ++i;
      while (i < n && /[A-Za-z0-9_-]/.test(compound[i])) i++;
      if (!el.classList.contains(compound.slice(start, i))) return false;
      continue;
    }
    if (compound[i] === "[") {
      const start = ++i;
      let quote = "";
      while (i < n && (quote || compound[i] !== "]")) {
        if (quote) { if (compound[i] === quote) quote = ""; }
        else if (compound[i] === '"' || compound[i] === "'") quote = compound[i];
        i++;
      }
      const expr = compound.slice(start, i).trim();
      i++;
      const eq = expr.indexOf("=");
      if (eq < 0) {
        if (!el.hasAttribute(expr)) return false;
      } else {
        const rawAttr = expr.slice(0, eq).trim();
        const val = expr.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
        if (rawAttr.endsWith("~")) {
          const attr = rawAttr.slice(0, -1).trim();
          if (!(el.getAttribute(attr) ?? "").split(/\s+/).includes(val)) return false;
        } else {
          if (el.getAttribute(rawAttr) !== val) return false;
        }
      }
      continue;
    }
    if (compound[i] === ":") {
      if (compound[i + 1] === ":") return false; // pseudo-element rule does not match an element directly
      const start = ++i;
      while (i < n && /[A-Za-z0-9_-]/.test(compound[i])) i++;
      const name = compound.slice(start, i);
      let arg: string | null = null;
      if (compound[i] === "(") {
        let depth = 1;
        const argStart = ++i;
        let quote = "";
        while (i < n && depth > 0) {
          const ch = compound[i];
          if (quote) { if (ch === quote) quote = ""; }
          else if (ch === '"' || ch === "'") quote = ch;
          else if (ch === "(") depth++;
          else if (ch === ")") depth--;
          i++;
        }
        arg = compound.slice(argStart, i - 1).trim();
      }
      if (name === "scope") {
        if (opts.scopeRoot && el !== opts.scopeRoot) return false;
      } else if (name === "first-child") {
        if (el.previousElementSibling !== null) return false;
      } else if (name === "last-child") {
        if (el.nextElementSibling !== null) return false;
      } else if (name === "is" || name === "where") {
        if (!arg || !matchesComplex(el, arg, opts)) return false;
      } else if (name === "not") {
        if (!arg || matchesComplex(el, arg, opts)) return false;
      } else if (name === "hover" || name === "focus" || name === "focus-visible" || name === "active") {
        if (!opts.pseudos?.has(name)) return false;
      } else {
        return false;
      }
      continue;
    }
    const start = i;
    while (i < n && /[A-Za-z0-9_-]/.test(compound[i])) i++;
    const tag = compound.slice(start, i);
    if (!tag || el.tagName.toLowerCase() !== tag.toLowerCase()) return false;
  }
  return true;
}

/** Returns all rules in j3prose.css matching `el` under the optional media and pseudo-class filters. */
function matchingProseRules(
  el: Element,
  rules: ParsedRule[],
  opts: { media?: string; pseudos?: string[] } = {},
): ParsedRule[] {
  const pseudos = new Set(opts.pseudos ?? []);
  return rules.filter((rule) => {
    if ((rule.media ?? undefined) !== opts.media) return false;
    if (rule.scope) {
      let scopeRoot: Element | null = null;
      for (let node: Element | null = el; node; node = node.parentElement) {
        if (matchesComplex(node, rule.scope.root)) { scopeRoot = node; break; }
      }
      if (!scopeRoot) return false;
      if (rule.scope.limit) {
        for (let node: Element | null = el; node && node !== scopeRoot; node = node.parentElement) {
          if (matchesComplex(node, rule.scope.limit, { scopeRoot })) return false;
        }
      }
      return matchesComplex(el, rule.selector, { scopeRoot, pseudos });
    }
    return matchesComplex(el, rule.selector, { pseudos });
  });
}

it("excludes nested J3Button and component roots from prose flow margins while keeping prose tables (A23, finding 1)", async () => {
  const rules = parseProseCss();
  const wrapper = mount(() => h("div", [
    h(J3Prose, { id: "nested-prose" }, () => [
      h("p", { id: "lead" }, "Lead paragraph."),
      h(J3Button, { id: "nested-btn", variant: "primary" }, () => [h("strong", "Save"), " ", h("code", "pnpm")]),
      h(J3CopyButton, { id: "nested-copy", value: "pnpm add @j3w1/ui" }),
      h(J3Stack, { id: "nested-stack" }, () => h("p", "Stack text.")),
      h(J3Code, { id: "nested-code", lang: "ts", label: "slotted.ts", text: "const x = 1;" }),
      h("p", { id: "after" }, "After components."),
    ]),
    h(J3Prose, { id: "md-table-prose", markdown: "Intro.\n\n```shell\npnpm add @j3w1/ui\n```\n\n| A | B |\n| --- | --- |\n| 1 | 2 |" }),
    h(J3Button, { id: "outside-btn", variant: "primary" }, () => [h("strong", "Save"), " ", h("code", "pnpm")]),
  ]), { global: { plugins: [UI] } });
  const marginRules = (el: Element) => matchingProseRules(el, rules).filter((r) => /\bmargin/.test(r.body));
  const nestedBtn = wrapper.element.querySelector("#nested-btn")!;
  const outsideBtn = wrapper.element.querySelector("#outside-btn")!;
  expect(marginRules(nestedBtn)).toEqual(marginRules(outsideBtn));
  expect(marginRules(nestedBtn)).toEqual([]);
  expect(marginRules(wrapper.element.querySelector("#nested-copy")!)).toEqual([]);
  expect(marginRules(wrapper.element.querySelector("#nested-stack")!)).toEqual([]);
  expect(marginRules(wrapper.element.querySelector("#nested-code")!)).toEqual([]);
  // Component internals remain outside the @scope boundary.
  expect(matchingProseRules(nestedBtn.querySelector("strong")!, rules)).toEqual([]);
  expect(matchingProseRules(nestedBtn.querySelector("code")!, rules)).toEqual([]);
  expect(matchingProseRules(wrapper.element.querySelector("#nested-copy code")!, rules)).toEqual([]);
  expect(matchingProseRules(wrapper.element.querySelector("#nested-code pre")!, rules)).toEqual([]);
  expect(matchingProseRules(wrapper.element.querySelector("#md-table-prose .j3-code pre")!, rules)).toEqual([]);
  expect(matchingProseRules(wrapper.element.querySelector("#md-table-prose .j3-code code")!, rules)).toEqual([]);
  // Prose siblings, Markdown tables and Markdown fenced code blocks still receive the 12 px flow margin.
  expect(marginRules(wrapper.element.querySelector("#after")!).some((r) => r.body.includes("margin-block-start: var(--_j3-prose-flow)"))).toBe(true);
  expect(marginRules(wrapper.element.querySelector("#md-table-prose .j3-prose-table")!).some((r) => r.body.includes("margin-block-start: var(--_j3-prose-flow)"))).toBe(true);
  expect(marginRules(wrapper.element.querySelector("#md-table-prose .j3-prose-code")!).some((r) => r.body.includes("margin-block-start: var(--_j3-prose-flow)"))).toBe(true);
  wrapper.unmount();
});

it("keeps prose link styling, underline, A14 focus ring and phone rules on v-j3-selectable slotted links (finding 2)", async () => {
  const rules = parseProseCss();
  const select = (node: ReturnType<typeof h>, value: unknown) => withDirectives(node, [[vJ3Selectable, value]]);
  const tree = () => h(J3Prose, null, () => [
    h("p", [
      h("a", { id: "plain-a", href: "#plain" }, "Plain"),
      " ",
      select(h("a", { id: "dir-a", href: "#dir" }, "Dir"), false),
      " ",
      select(h("a", { id: "custom-a", class: "custom-card-link", href: "#custom" }, "Custom"), false),
      " ",
      select(h("a", { id: "md-dir-a", class: "j3-prose-link", href: "#md" }, [h("span", { class: "j3-prose-ink" }, "MD")]), false),
    ]),
    h("ul", [
      h("li", [
        h("a", { id: "li-plain-a", href: "#li-plain" }, "Plain"),
        " ",
        select(h("a", { id: "li-dir-a", href: "#li-dir" }, "Dir"), "all"),
      ]),
    ]),
  ]);
  const ssrHtml = await renderToString(createSSRApp(tree).use(UI));
  expect(ssrHtml).toContain('class="j3-selectable" data-j3-selectable="false"');
  const wrapper = mount(tree, { global: { plugins: [UI] } });
  const plainA = wrapper.element.querySelector("#plain-a")!;
  const dirA = wrapper.element.querySelector("#dir-a")!;
  const customA = wrapper.element.querySelector("#custom-a")!;
  const mdDirA = wrapper.element.querySelector("#md-dir-a")!;
  const liPlainA = wrapper.element.querySelector("#li-plain-a")!;
  const liDirA = wrapper.element.querySelector("#li-dir-a")!;
  expect(dirA.getAttribute("class")).toBe("j3-selectable");
  // Rest, hover, active, A14 focus-visible, phone/narrow media and forced-colors all match identically.
  for (const state of [
    {},
    { pseudos: ["hover"] },
    { pseudos: ["focus"] },
    { pseudos: ["active"] },
    { pseudos: ["focus-visible"] },
    { media: "(pointer: coarse), (max-width: 800px)" },
    { media: "(forced-colors: active)" },
  ]) {
    expect(matchingProseRules(dirA, rules, state), JSON.stringify(state)).toEqual(matchingProseRules(plainA, rules, state));
  }
  expect(matchingProseRules(dirA, rules).some((r) => r.body.includes("color: var(--_j3-prose-link)"))).toBe(true);
  expect(matchingProseRules(dirA, rules).some((r) => r.body.includes("background-image: linear-gradient"))).toBe(true);
  expect(matchingProseRules(dirA, rules, { pseudos: ["focus-visible"] }).some((r) => r.body.includes("outline: var(--_j3-prose-ring) solid var(--_j3-prose-focus)"))).toBe(true);
  expect(matchingProseRules(dirA, rules, { media: "(pointer: coarse), (max-width: 800px)" }).some((r) => r.body.includes("padding: 0"))).toBe(true);
  expect(matchingProseRules(liDirA, rules, { media: "(pointer: coarse), (max-width: 800px)" })).toEqual(
    matchingProseRules(liPlainA, rules, { media: "(pointer: coarse), (max-width: 800px)" }),
  );
  // A custom-classed link with v-j3-selectable is not hijacked; a Markdown .j3-prose-link with v-j3-selectable is not double-underlined.
  expect(matchingProseRules(customA, rules)).toEqual([]);
  expect(matchingProseRules(mdDirA, rules).some((r) => r.body.includes("background-image: linear-gradient"))).toBe(false);
  wrapper.unmount();
});

it("applies the inline code chip to a direct v-j3-selectable code child and clears it inside a plain anchor (v1.38 html:3181, 3197; finding 3)", async () => {
  const rules = parseProseCss();
  const select = (node: ReturnType<typeof h>, value: unknown) => withDirectives(node, [[vJ3Selectable, value]]);
  const tree = () => h(J3Prose, null, () => [
    select(h("code", { id: "direct-code" }, "INV-123"), "all"),
    h("p", [
      h("a", { id: "plain-anchor", href: "#ref" }, [h("code", { id: "linked-code" }, "token")]),
      " ",
      select(h("a", { id: "dir-anchor", href: "#ref2" }, [h("code", { id: "dir-linked-code" }, "token2")]), false),
    ]),
    h("pre", [h("code", { id: "pre-code" }, "const x = 1;")]),
  ]);
  const ssrHtml = await renderToString(createSSRApp(tree).use(UI));
  expect(ssrHtml).toContain('<code id="direct-code" class="j3-selectable" data-j3-selectable="all">INV-123</code>');
  const wrapper = mount(tree, { global: { plugins: [UI] } });
  const directCode = wrapper.element.querySelector("#direct-code")!;
  const linkedCode = wrapper.element.querySelector("#linked-code")!;
  const dirLinkedCode = wrapper.element.querySelector("#dir-linked-code")!;
  const preCode = wrapper.element.querySelector("#pre-code")!;
  const hasChip = (el: Element) => matchingProseRules(el, rules).some((r) => r.body.includes("box-shadow: inset 0 0 0 var(--_j3-prose-ring) var(--_j3-prose-code-frame)"));
  const hasReset = (el: Element) => matchingProseRules(el, rules).some((r) => r.body.includes("padding: 0; background: none; box-shadow: none; color: inherit;"));
  expect(hasChip(directCode)).toBe(true);
  expect(hasReset(directCode)).toBe(false);
  expect(hasChip(linkedCode)).toBe(true);
  expect(hasReset(linkedCode)).toBe(true);
  expect(hasChip(dirLinkedCode)).toBe(true);
  expect(hasReset(dirLinkedCode)).toBe(true);
  expect(hasChip(preCode)).toBe(false);
  expect(hasReset(preCode)).toBe(false);
  wrapper.unmount();
});

it("classifies the 4 desktop w412 s2 out-of-bounds captures as not comparable and 1600 px as not compared yet without hiding comparable failures (A99)", async () => {
  const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const exclusionsPath = path.join(pkgRoot, "tests/parity/j3prose-exclusions.json");
  const exclusions = JSON.parse(readFileSync(exclusionsPath, "utf8"));
  expect(exclusions.component).toBe("j3prose");
  expect(exclusions.totalNonMatrixComparable).toBe(64);
  expect(exclusions.countedAsPassing).toBe(0);
  expect(exclusions.groups.map((g: { id: string; status: string; count: number; countedAsPassing: boolean; removalTrigger?: number }) => ({
    id: g.id, status: g.status, count: g.count, countedAsPassing: g.countedAsPassing, removalTrigger: g.removalTrigger,
  }))).toEqual([
    { id: "a25-3b-markdown-w412-s2-not-comparable", status: "not comparable", count: 4, countedAsPassing: false, removalTrigger: undefined },
    { id: "a99-wide-1600-not-compared-yet", status: "not compared yet", count: 60, countedAsPassing: false, removalTrigger: 451 },
  ]);

  const classifierUrl = pathToFileURL(path.join(pkgRoot, "tests/parity/tools/classified-report.mjs")).href;
  const { classifyParityReports } = await import(/* @vite-ignore */ classifierUrl);
  const tmp = mkdtempSync(path.join(os.tmpdir(), "j3prose-a99-"));
  try {
    const repDir = path.join(tmp, "report");
    mkdirSync(path.join(repDir, "j3prose"), { recursive: true });
    const baseCaptures = [
      { state: "standard", profile: { width: 1440, touch: false, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 }, unexpected: [], allowed: [], rasterOnly: false, pass: true, status: "pass" },
      { state: "markdown", profile: { width: 412, touch: false, dpr: 1.25, scale: 1.3 }, differences: [], pixels: { changed: 1615 }, unexpected: [], allowed: [], rasterOnly: true, pass: true, status: "raster-only" },
      ...[1, 1.25, 1.5, 2].map((dpr) => ({
        state: "markdown",
        profile: { width: 412, touch: false, dpr, scale: 2 },
        error: 'The crop {"x":21,"y":38,"width":374,"height":864.328125} leaves the 412 x 900 viewport',
        pass: false,
        status: "FAIL",
      })),
    ];
    writeFileSync(path.join(repDir, "parity-report.json"), JSON.stringify({
      schemaVersion: 1,
      ok: false,
      scales: ["1", "1.3", "2"],
      components: [{ component: "j3prose", exitCode: 1, pass: false, summaryPath: "j3prose/summary.json" }],
    }));
    writeFileSync(path.join(repDir, "j3prose/summary.json"), JSON.stringify({
      component: "j3prose",
      pass: false,
      problems: [],
      captures: baseCaptures,
    }));

    const okResult = classifyParityReports({ component: "j3prose", reports: [repDir], exclusionsPath });
    expect(okResult.ok).toBe(true);
    expect(okResult.passingCount).toBe(2);
    expect(okResult.statusCounts["not comparable"]).toBe(4);
    expect(okResult.statusCounts["not compared yet"]).toBe(60);
    expect(okResult.unexpectedFailures).toEqual([]);
    expect(okResult.manifestErrors).toEqual([]);
    expect(okResult.runnerProblems).toEqual([]);

    // A comparable failure must never be hidden by the exclusions manifest.
    writeFileSync(path.join(repDir, "j3prose/summary.json"), JSON.stringify({
      component: "j3prose",
      pass: false,
      problems: [],
      captures: [
        ...baseCaptures,
        { state: "markdown", profile: { width: 1440, touch: false, dpr: 1, scale: 1 }, unexpected: [{ part: "root", property: "color" }], allowed: [], rasterOnly: false, pass: false, status: "FAIL" },
      ],
    }));
    const failResult = classifyParityReports({ component: "j3prose", reports: [repDir], exclusionsPath });
    expect(failResult.ok).toBe(false);
    expect(failResult.unexpectedFailures.map((f: { key: string }) => f.key)).toEqual(["markdown@w1440-dpr1-s1"]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

it("makes standalone Markdown and slotted inline code copyable by default, supports copyable=false, and keeps linked or nested-component code non-copyable (a16.1)", async () => {
  const writes: string[] = [];
  const origClipboard = navigator.clipboard;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (text: string) => { writes.push(text); } },
  });
  try {
    const md = mount(J3Prose, { props: { markdown: "Install with `pnpm install` or read [`docs`](#guide)." }, attachTo: document.body });
    const slot = mount(() => h(J3Prose, null, () => [
      h("p", [h("code", { id: "slot-chip" }, "release-2026"), " ", h("a", { href: "#ref" }, [h("code", { id: "slot-link-code" }, "nav-code")])]),
      h(J3Button, { id: "slot-btn" }, () => [h("code", { id: "btn-code" }, "in-button")]),
    ]), { global: { plugins: [UI] }, attachTo: document.body });
    const optOut = mount(J3Prose, { props: { markdown: "Plain `no-copy`.", copyable: false }, attachTo: document.body });

    const mdChip = md.element.querySelector("p > code") as HTMLElement;
    const mdLinked = md.element.querySelector("a code") as HTMLElement;
    const slotChip = slot.element.querySelector("#slot-chip") as HTMLElement;
    const slotLinked = slot.element.querySelector("#slot-link-code") as HTMLElement;
    const btnCode = slot.element.querySelector("#btn-code") as HTMLElement;
    const optOutChip = optOut.element.querySelector("code") as HTMLElement;

    expect(mdChip.getAttribute("role")).toBe("button");
    expect(mdChip.getAttribute("tabindex")).toBe("0");
    expect(mdChip.hasAttribute("data-copy-chip")).toBe(true);
    expect(slotChip.getAttribute("role")).toBe("button");
    expect(slotChip.getAttribute("tabindex")).toBe("0");
    expect(slotChip.hasAttribute("data-copy-chip")).toBe(true);

    expect(mdLinked.getAttribute("role")).toBeNull();
    expect(mdLinked.getAttribute("tabindex")).toBeNull();
    expect(slotLinked.getAttribute("role")).toBeNull();
    expect(slotLinked.getAttribute("tabindex")).toBeNull();
    expect(btnCode.getAttribute("role")).toBeNull();
    expect(btnCode.getAttribute("tabindex")).toBeNull();
    expect(optOutChip.getAttribute("role")).toBeNull();
    expect(optOutChip.getAttribute("tabindex")).toBeNull();

    mdChip.click();
    await Promise.resolve();
    slotChip.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await Promise.resolve();
    mdLinked.click();
    optOutChip.click();
    await Promise.resolve();
    expect(writes).toEqual(["pnpm install", "release-2026"]);

    await md.setProps({ copyable: false });
    expect(mdChip.getAttribute("role")).toBeNull();
    expect(mdChip.getAttribute("tabindex")).toBeNull();

    md.unmount();
    slot.unmount();
    optOut.unmount();
  } finally {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: origClipboard });
  }
});

it("sizes slotted inline code chips to their content inside grid and flex containers (a16.2)", () => {
  const rules = parseProseCss();
  const wrapper = mount(() => h(J3Prose, null, () => [
    h("div", { style: "display:grid" }, [h("code", { id: "grid-chip" }, "compact-name")]),
  ]), { global: { plugins: [UI] } });
  const chip = wrapper.element.querySelector("#grid-chip")!;
  const matched = matchingProseRules(chip, rules).map((r) => r.body).join("\n");
  expect(matched).toContain("align-self: start;");
  expect(matched).toContain("justify-self: start;");
  expect(matched).toContain("flex: none;");
  expect(matched).toContain("width: fit-content;");
  wrapper.unmount();
});

it("restores v1.38 native pre/code styling in the default slot while leaving Markdown J3Code untouched (a16.3)", () => {
  const rules = parseProseCss();
  const wrapper = mount(() => h("div", [
    h(J3Prose, { id: "slot-prose" }, () => [
      h("p", "Intro"),
      h("pre", { id: "slot-pre" }, [h("code", { id: "slot-pre-code" }, "x".repeat(900))]),
    ]),
    h(J3Prose, { id: "md-prose", markdown: "```shell\npnpm add @j3w1/ui\n```" }),
  ]), { global: { plugins: [UI] } });
  const slotPre = wrapper.element.querySelector("#slot-pre")!;
  const slotPreCode = wrapper.element.querySelector("#slot-pre-code")!;
  const preBody = matchingProseRules(slotPre, rules).map((r) => r.body).join("\n");
  const preCodeBody = matchingProseRules(slotPreCode, rules).map((r) => r.body).join("\n");
  expect(preBody).toContain("background: var(--_j3-prose-code-tint);");
  expect(preBody).toContain("border: var(--_j3-prose-ring) solid var(--_j3-prose-code-line);");
  expect(preBody).toContain("padding: 12px 14px;");
  expect(preBody).toContain("white-space: pre-wrap;");
  expect(preBody).toContain("overflow-wrap: anywhere;");
  expect(preCodeBody).toContain("background: none;");
  expect(preCodeBody).toContain("border: 0;");
  expect(preCodeBody).toContain("padding: 0;");
  expect(preCodeBody).toContain("color: inherit;");
  expect(matchingProseRules(wrapper.element.querySelector("#md-prose .j3-code pre")!, rules)).toEqual([]);
  expect(matchingProseRules(wrapper.element.querySelector("#md-prose .j3-code code")!, rules)).toEqual([]);
  wrapper.unmount();
});

it("preserves v1.38 link styling, external arrow rule, and new-tab accessible suffix for slotted external anchors while respecting A23 (a16.4)", () => {
  const rules = parseProseCss();
  const wrapper = mount(() => h(J3Prose, null, () => [
    h("p", [h("a", { id: "slot-ext", class: "external", href: "https://example.com/reference", target: "_blank", rel: "noopener noreferrer" }, "Reference")]),
    h(J3Stack, { id: "nested-stack" }, () => [
      h("a", { id: "nested-ext", class: "external", href: "https://example.com/nested", target: "_blank", rel: "noopener noreferrer" }, "Nested"),
    ]),
  ]), { global: { plugins: [UI] }, attachTo: document.body });
  const ext = wrapper.element.querySelector("#slot-ext")!;
  const nestedExt = wrapper.element.querySelector("#nested-ext")!;
  const matched = matchingProseRules(ext, rules);
  expect(matched.some((r) => r.body.includes("color: var(--_j3-prose-link)"))).toBe(true);
  expect(matched.some((r) => r.body.includes("background-image: linear-gradient"))).toBe(true);
  expect(matchingProseRules(ext, rules, { pseudos: ["focus-visible"] }).some((r) => r.body.includes("outline: var(--_j3-prose-ring) solid var(--_j3-prose-focus)"))).toBe(true);
  expect(rules.some((r) => r.selector.includes('[target="_blank"]') && r.selector.includes("::after") && r.body.includes("mask:"))).toBe(true);
  expect(ext.getAttribute("aria-label")).toBe("Reference (opens in new tab)");
  // A23 boundary: anchors inside nested kit components are not styled or labeled by J3Prose.
  expect(matchingProseRules(nestedExt, rules)).toEqual([]);
  expect(nestedExt.getAttribute("aria-label")).toBeNull();
  wrapper.unmount();
});

it("does not ship the four A25.3(b)/A32.4 not-comparable captures as permanent differences in j3prose.mjs or permanent-differences.md (a16.5)", () => {
  const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const paritySrc = readFileSync(path.join(pkgRoot, "tests/parity/j3prose.mjs"), "utf8");
  const permDoc = readFileSync(path.resolve(pkgRoot, "../../exports/parity/permanent-differences.md"), "utf8");
  expect(paritySrc).not.toContain("a25-3b-markdown-w412-s2-not-comparable");
  expect(permDoc).not.toContain("a25-3b-markdown-w412-s2-not-comparable");
});

it("rebinds inline copy after replacing the prose element", async () => {
  const wrapper = mount(J3Prose, { props: { markdown: "Use `go`" }, attachTo: document.body });
  const writeText = vi.fn().mockResolvedValue(undefined);
  const original = navigator.clipboard;
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try {
    await wrapper.setProps({ as: "section" });
    const code = wrapper.get("code");
    expect(code.attributes("role")).toBe("button");
    expect(code.attributes("tabindex")).toBe("0");
    await code.trigger("click");
    expect(writeText).toHaveBeenCalledWith("go");
  } finally {
    wrapper.unmount();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: original });
  }
});

it("reconciles a chip when its adjacent copy control appears or disappears", async () => {
  const show = ref(false);
  const view = mount(() => h(J3Prose, null, () => h("p", [
    h("code", "go"), show.value ? h(J3CopyButton, { value: "go" }) : null,
  ])), { attachTo: document.body });
  try {
    for (const visible of [true, false]) {
      show.value = visible;
      await vi.waitFor(() => {
        expect(view.get("code").attributes("role")).toBe(visible ? undefined : "button");
        expect(view.get("code").attributes("tabindex")).toBe(visible ? undefined : "0");
      });
    }
  } finally { view.unmount(); }
});

it("keeps new-tab names current and restores the author's labels", async () => {
  const text = ref("Old guide");
  const target = ref<string | undefined>("_blank");
  const view = mount(() => h(J3Prose, null, () => [
    h("span", { id: "guide-name" }, "Reference"),
    ...[{}, { "aria-label": "Guide" }, { "aria-labelledby": "guide-name" }].map(attrs =>
      h("a", { href: "/guide", target: target.value, ...attrs }, text.value)),
  ]), { attachTo: document.body });
  try {
    const [plain, named, referenced] = view.findAll("a");
    text.value = "New guide";
    await vi.waitFor(() => expect(plain.attributes("aria-label")).toBe("New guide (opens in new tab)"));
    expect(named.attributes("aria-label")).toBe("Guide (opens in new tab)");
    const [source, suffix] = (referenced.attributes("aria-labelledby") ?? "").split(" ");
    expect(source).toBe("guide-name");
    expect(document.getElementById(suffix)?.textContent).toBe("(opens in new tab)");
    target.value = undefined;
    await vi.waitFor(() => expect(plain.attributes("aria-label")).toBeUndefined());
    expect(named.attributes("aria-label")).toBe("Guide");
    expect(referenced.attributes("aria-labelledby")).toBe("guide-name");
  } finally { view.unmount(); }
});

it("paints the slotted external cue in forced colors and scales Markdown fence headers at fractional DPR", () => {
  const rules = parseProseCss();
  expect(rules.some(r => r.media === "(forced-colors: active)" && r.selector.includes('target="_blank"') &&
    r.body.includes("↗") && r.body.includes("LinkText"))).toBe(true);
  for (const dpr of [1.25, 1.5, 1.75]) {
    expect(rules.some(r => r.media?.includes(dpr + "dppx") && r.selector.includes(".j3-prose-code") &&
      r.selector.includes(".j3-code-bar::after") && r.body.includes("scaleY"))).toBe(true);
  }
});

it.each(["role", "data-inline", "data-j3-cmp", "contenteditable"])("retires owned copy controls across a dynamic %s boundary (a19.2)", async attr => {
  const active = ref(false);
  const view = mount(() => h(J3Prose, null, () => h("span", active.value
    ? (attr === "role" ? { role: "button", tabindex: 0 } : { [attr]: "true" }) : {}, [
    h("code", "example"),
  ])), { attachTo: document.body });
  try {
    const chip = view.get("code");
    expect(chip.attributes("role")).toBe("button");
    active.value = true;
    await vi.waitFor(() => expect(chip.attributes("tabindex")).toBeUndefined());
    expect(chip.attributes("role")).toBeUndefined();
    expect(chip.attributes("data-copy-chip")).toBeUndefined();
    active.value = false;
    await vi.waitFor(() => expect(chip.attributes("tabindex")).toBe("0"));
    expect(chip.attributes("role")).toBe("button");
  } finally { view.unmount(); }
});

it("keeps every slotted link as authored, direct and forwarded, and reports nameless ones in development", async () => {
  const Callout = defineComponent({
    setup(_, { slots }) {
      return () => h(J3Prose, null, () => [h("strong", "Note"), slots.default?.()]);
    },
  });
  const content = () => h("p", [
    h("a", { href: "/guide" }, "Guide"),
    h("a", { href: "/photo", target: "_blank" }, [
      h("span", { "aria-hidden": "true" }, "★"), h("img", { alt: "Installation guide" }),
    ]),
    h("a", { href: "/icon" }, [h("img", { alt: "Illustration" })]),
    h("a", { href: "/code", target: "_blank" }, [h("code", "install")]),
    h("a", { href: "/titled", title: "Titled" }, []),
    h("a", { href: "/empty" }, "   "),
    h("a", { href: "/hidden" }, [h("span", { hidden: true }, "Decoration")]),
    h("a", { href: "/missing", "aria-labelledby": "absent" }, []),
  ]);
  const hrefs = ["/guide", "/photo", "/icon", "/code", "/titled", "/empty", "/hidden", "/missing"];
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    for (const component of [J3Prose, Callout]) {
      const render = () => h(component, null, content);
      const html = await renderToString(createSSRApp(render));
      expect(error).not.toHaveBeenCalled();
      const view = mount(render, { attachTo: document.body });
      try {
        const template = document.createElement("template");
        template.innerHTML = html;
        for (const root of [template.content, view.element]) {
          const links = [...root.querySelectorAll("a")];
          expect(links.map(a => a.getAttribute("href"))).toEqual(hrefs);
          // The browser computes the names; Prose writes none. prose.spec.mjs asserts the computed names.
          expect(links.map(a => a.getAttribute("aria-label"))).toEqual(hrefs.map(() => null));
          expect(root.querySelector("[data-copy-chip]")).toBeNull();
        }
        view.get("p").element.append("A later change");
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(error.mock.calls.map(call => (call[1] as Element).getAttribute("href"))).toEqual(["/empty", "/hidden", "/missing"]);
      } finally { view.unmount(); error.mockClear(); }
    }
  } finally { error.mockRestore(); }
});

describe("compiled slot content (review a20)", () => {
  const render = (props: Record<string, unknown> = {}) => h(ProseSlots, {
    items: [{ id: 1, text: "old" }], isNew: false, label: "Text label", ...props,
  });
  /** The server output and the mounted page, so each case is proved in both. */
  const both = async (check: (root: ParentNode) => void) => {
    const template = document.createElement("template");
    template.innerHTML = await renderToString(createSSRApp(() => render()));
    check(template.content);
    const view = mount(() => render(), { attachTo: document.body });
    try { check(view.element); } finally { view.unmount(); }
  };

  it("shows new slot text after the parent replaces its data (a20.1)", async () => {
    const items = ref([{ id: 1, text: "old" }]);
    const view = mount(() => render({ items: items.value }));
    items.value = [{ id: 1, text: "new" }];
    await nextTick();
    expect(view.get(".item").text()).toBe("new");
    view.unmount();
  });

  it("keeps a text link that holds a comment or a v-if (a20.2)", async () => {
    await both(root => {
      expect(root.querySelector("#conditional")?.textContent).toBe("Guide");
      expect(root.querySelector("#links p")?.textContent).toBe("See Guide.");
    });
  });

  it("keeps v-text and component labels (a20.3)", async () => {
    await both(root => {
      expect(root.querySelector("a#v-text")?.textContent).toBe("Text label");
      expect(root.querySelector("a#component-label")?.textContent).toBe("Component label");
    });
  });

  it("keeps an in-page target without reporting it (a20.4)", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await both(root => expect(root.querySelector("a#install")).not.toBeNull());
      expect(error).not.toHaveBeenCalled();
    } finally { error.mockRestore(); }
  });

  it("keeps static rich links and writes no name on them, slotted or from a component (a20.5, a20.6)", async () => {
    await both(root => {
      for (const id of ["photo", "component-photo"]) {
        const link = root.querySelector(`a#${id}`);
        expect(link?.querySelector("img")?.getAttribute("alt")).toBe("Installation guide");
        expect(link?.hasAttribute("aria-label")).toBe(false);
      }
    });
  });
});

it("withdraws the generated name when a text label gains an image", async () => {
  const image = ref(false);
  const view = mount(() => h(J3Prose, null, () => h("a", { href: "/guide", target: "_blank" }, [
    "Guide", image.value ? h("img", { alt: "diagram" }) : null,
  ])), { attachTo: document.body });
  try {
    expect(view.get("a").attributes("aria-label")).toBe("Guide (opens in new tab)");
    image.value = true;
    await vi.waitFor(() => expect(view.get("a").attributes("aria-label")).toBeUndefined());
  } finally { view.unmount(); }
});

it("omits whitespace-only Markdown links, including formatted labels", async () => {
  const render = () => h(J3Prose, { markdown: "[ ](/empty) [` `](https://example.com) [Read](/guide)" });
  const html = await renderToString(createSSRApp(render));
  expect(html.match(/<a /g)).toHaveLength(1);
  const view = mount(render);
  expect(view.findAll("a").map(a => a.text())).toEqual(["Read"]);
  view.unmount();
});

it("omits Markdown links whose label holds only invisible characters", () => {
  const view = mount(() => h(J3Prose, { markdown: "[\u200b](/zero) [**\u2060**](https://example.com) [Read](/guide)" }));
  expect(view.findAll("a").map(a => a.text())).toEqual(["Read"]);
  view.unmount();
});

it("does not adopt code originally managed by a nested inline owner", async () => {
  const nested = ref(true);
  const view = mount(() => h(J3Prose, null, () => h("span", {
    "data-inline": nested.value ? "true" : undefined,
  }, [h("code", "nested")])));
  try {
    expect(view.get("code").attributes("tabindex")).toBeUndefined();
    nested.value = false;
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(view.get("code").attributes("role")).toBeUndefined();
    expect(view.get("code").attributes("tabindex")).toBeUndefined();
  } finally { view.unmount(); }
});

it("preserves native rich link names and drops dangling new-tab references (a19.1)", async () => {
  const show = ref(true);
  const attrs = { href: "/guide", target: "_blank" };
  const view = mount(() => h(J3Prose, null, () => [
    show.value ? h("span", { id: "guide-title" }, "Author name") : null,
    h("a", attrs, [h("span", { "aria-hidden": "true" }, "★"), h("img", { alt: "Installation guide" })]),
    h("a", attrs, [h("img", { alt: "Image only" })]),
    h("a", attrs, [h("code", "install")]),
    h("a", { ...attrs, "aria-labelledby": "guide-title" }, "Fallback"),
  ]), { attachTo: document.body });
  try {
    const links = view.findAll("a");
    for (const link of links.slice(0, 3)) {
      expect(link.attributes("aria-label")).toBeUndefined();
      expect(link.get(".j3-prose-tab-hint").text()).toBe("(opens in new tab)");
    }
    expect(view.get("code").attributes("tabindex")).toBeUndefined();
    show.value = false;
    await vi.waitFor(() => expect(links[3].attributes("aria-labelledby")).toBe("guide-title"));
    expect(links[3].attributes("aria-label")).toBe("Fallback (opens in new tab)");
    show.value = true;
    await vi.waitFor(() => expect(links[3].attributes("aria-labelledby")).toMatch(/^guide-title j3-prose-tab-/));
    expect(links[3].attributes("aria-label")).toBeUndefined();
  } finally { view.unmount(); }
});

it("restores fallback naming when a label outside the prose host disappears", async () => {
  const label = document.createElement("span");
  label.id = "outside-name";
  label.textContent = "External title";
  document.body.append(label);
  const view = mount(() => h(J3Prose, null, () => h("a", {
    href: "/guide", target: "_blank", "aria-labelledby": label.id,
  }, "Guide")), { attachTo: document.body });
  try {
    const link = view.get("a");
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(link.attributes("aria-labelledby")).toMatch(/^outside-name j3-prose-tab-/);
    label.remove();
    await vi.waitFor(() => expect(link.attributes("aria-labelledby")).toBe("outside-name"));
    expect(link.attributes("aria-label")).toBe("Guide (opens in new tab)");
  } finally { view.unmount(); label.remove(); }
});

describe("rich slotted links (#548)", () => {
  const cue = "(opens in new tab)";
  const blank = { href: "/guide", target: "_blank" };
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  /** Mounts links in a prose and returns them once Prose has settled. */
  const links = async (children: () => unknown) => {
    const view = mount(() => h(J3Prose, null, children as never), { attachTo: document.body });
    await settle();
    return { view, all: () => view.findAll("a") };
  };

  it("adds the cue once, after content the author changes or appends later", async () => {
    const extra = ref(false);
    const { view, all } = await links(() => h("a", blank, [h("b", "Guide"), extra.value ? h("img", { alt: "diagram" }) : null]));
    for (const value of [true, false, true]) {
      extra.value = value;
      await settle();
      const [link] = all();
      expect(link.findAll(".j3-prose-tab-hint")).toHaveLength(1);
      expect(link.element.lastElementChild?.textContent).toBe(cue);
      expect(link.findAll("img")).toHaveLength(value ? 1 : 0);
    }
    view.unmount();
  });

  it("never makes the cue a link's only name, and leaves a decorated title as authored", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const star = () => h("span", { "aria-hidden": "true" }, "★");
    const { view, all } = await links(() => [
      h("a", blank, [star()]), h("a", blank, [h("img", { alt: "" })]),
      h("a", { ...blank, title: "Titled" }, [star()]),
      h("span", { id: "blank-name" }, " "), h("a", { ...blank, "aria-labelledby": "blank-name" }, [star()]),
    ]);
    const [decorative, image, titled, empty] = all();
    for (const link of [decorative, image, empty]) {
      expect(link.find(".j3-prose-tab-hint").exists()).toBe(false);
      expect(link.attributes("aria-label")).toBeUndefined();
    }
    expect(empty.attributes("aria-labelledby")).toBe("blank-name");
    expect(titled.html()).toBe('<a href="/guide" target="_blank" title="Titled"><span aria-hidden="true">★</span></a>');
    expect(error).toHaveBeenCalledTimes(3);
    view.unmount();
  });

  it("does not repeat a cue the author already wrote", async () => {
    const { view, all } = await links(() => [
      h("a", blank, [h("b", "Guide"), ` ${cue}`]),
      h("a", blank, [h("img", { alt: `Guide ${cue}` })]),
      h("span", { id: "cued" }, `Guide ${cue}`), h("a", { ...blank, "aria-labelledby": "cued" }, "x"),
    ]);
    for (const link of all()) {
      expect(link.find(".j3-prose-tab-hint").exists()).toBe(false);
      expect(link.attributes("aria-label")).toBeUndefined();
    }
    expect(all()[2].attributes("aria-labelledby")).toBe("cued");
    view.unmount();
  });

  it("follows a label source that gains, loses or changes its name, inside or outside the prose", async () => {
    const outside = document.body.appendChild(document.createElement("span"));
    outside.id = "outside";
    const { view, all } = await links(() => h("a", { ...blank, "aria-labelledby": "outside" }, "Fallback"));
    const [link] = all();
    expect(link.attributes("aria-labelledby")).toBe("outside");
    expect(link.attributes("aria-label")).toBe(`Fallback ${cue}`);
    outside.innerHTML = '<img alt="Diagram">';
    await vi.waitFor(() => expect(link.attributes("aria-labelledby")).toMatch(/^outside j3-prose-tab-/));
    expect(link.attributes("aria-label")).toBeUndefined();
    outside.querySelector("img")!.alt = "";
    await vi.waitFor(() => expect(link.attributes("aria-labelledby")).toBe("outside"));
    expect(link.attributes("aria-label")).toBe(`Fallback ${cue}`);
    outside.setAttribute("aria-label", "Named");
    await vi.waitFor(() => expect(link.attributes("aria-labelledby")).toMatch(/^outside j3-prose-tab-/));
    view.unmount();
    outside.remove();
  });

  it("reports only links without a name when a label is an image, a label, cyclic, or in a shadow tree (a21)", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const content = () => [
      h("img", { id: "by-image", alt: "Diagram" }), h("span", { id: "by-label", "aria-label": "Named" }),
      h("span", { id: "by-text" }, "Text"), h("span", { id: "loop", "aria-labelledby": "loop" }),
      ...["by-image", "by-label", "by-text", "loop"].map(id => h("a", { href: `#${id}`, "aria-labelledby": id })),
    ];
    const detached = document.createElement("div");
    for (const attachTo of [document.body, shadow as unknown as HTMLElement, detached]) {
      const view = mount(() => h(J3Prose, null, content), { attachTo });
      await settle();
      expect(error.mock.calls.map(call => (call[1] as Element).getAttribute("href"))).toEqual(["#loop"]);
      error.mockClear();
      view.unmount();
    }
    host.remove();
  });
});

describe("copy ownership of slotted code (#548)", () => {
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));

  it("leaves no tab stop or link name behind on content that moves out of the prose", async () => {
    const away = document.body.appendChild(document.createElement("div"));
    const moved = ref(false);
    const view = mount(() => h(J3Prose, null, () => h(Teleport, { to: away, disabled: !moved.value }, [
      h("code", "go"), h("a", { href: "/x", target: "_blank" }, "Guide"), h("a", { href: "/y", target: "_blank" }, [h("b", "Rich")]),
    ])), { attachTo: document.body });
    const [code, plain, rich] = [view.get("code").element, ...view.findAll("a").map(a => a.element)];
    for (const value of [false, true, false]) {
      moved.value = value;
      await settle();
      expect(away.contains(code)).toBe(value);
      expect(code.getAttribute("role")).toBe(value ? null : "button");
      expect(code.getAttribute("tabindex")).toBe(value ? null : "0");
      expect(plain.getAttribute("aria-label")).toBe(value ? null : "Guide (opens in new tab)");
      expect(rich.querySelectorAll(".j3-prose-tab-hint")).toHaveLength(value ? 0 : 1);
    }
    view.unmount();
    away.remove();
  });

  it("yields to a role or tab index the author sets later, and takes over again when it goes", async () => {
    const attrs = ref<Record<string, unknown>>({});
    const view = mount(() => h(J3Prose, null, () => h("code", attrs.value, "go")), { attachTo: document.body });
    const code = view.get("code");
    for (const own of [{ role: "note" }, { tabindex: "-1" }]) {
      attrs.value = own;
      await settle();
      expect(code.attributes("data-copy-chip")).toBeUndefined();
      expect(code.attributes("role")).toBe("role" in own ? "note" : undefined);
      expect(code.attributes("tabindex")).toBe("tabindex" in own ? "-1" : undefined);
      attrs.value = {};
      await vi.waitFor(() => expect(code.attributes("tabindex")).toBe("0"));
      expect(code.attributes("role")).toBe("button");
    }
    view.unmount();
  });
});

describe("review a1 of #548", () => {
  const cue = "(opens in new tab)";
  const blank = { href: "/guide", target: "_blank" };
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  const star = () => h("span", { "aria-hidden": "true" }, "★");
  const show = (children: () => unknown) => mount(() => h(J3Prose, null, children as never), { attachTo: document.body });

  it("counts only content the browser renders, and follows v-show (a1.1)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const display = ref("none");
    const view = show(() => [
      h("a", { ...blank, title: "Docs" }, [star(), h("span", { style: { display: display.value } }, "Shown")]),
      h("a", { ...blank, title: "Docs" }, [h("svg", [h("style", ".a{fill:red}"), h("path")])]),
      h("a", blank, [star(), h("span", { style: { visibility: "hidden" } }, "Docs")]),
      h("a", blank, [h("img", { alt: "", title: "Foo" })]),
    ]);
    const all = view.findAll("a");
    await settle();
    expect(all.map(a => a.attributes("aria-label"))).toEqual([undefined, undefined, undefined, undefined]);
    expect(view.find(".j3-prose-tab-hint").exists()).toBe(false);
    // Elements beside a title: the browser's own name stays, without the cue, shown or not.
    for (const next of ["inline", "none"]) {
      display.value = next;
      await settle();
      expect(all[0].attributes("aria-label")).toBeUndefined();
      expect(all[0].find(".j3-prose-tab-hint").exists()).toBe(false);
    }
    view.unmount();
  });

  it("announces the cue once when a label holds a cued link (a1.2)", async () => {
    const view = show(() => [
      h("a", { ...blank, id: "first", "aria-labelledby": "t" }, "Before"),
      h("h3", { id: "t" }, [h("a", blank, [h("code", "x")])]),
      h("h3", { id: "plain" }, [h("a", blank, "Plain")]),
      h("a", { ...blank, id: "m", "aria-labelledby": "plain m" }, "More"),
    ]);
    await settle();
    expect(view.get("h3 .j3-prose-tab-hint").text()).toBe(cue);
    expect(view.get("#first").attributes("aria-labelledby")).toBe("t");
    expect(view.get("#m").attributes("aria-labelledby")).toBe("plain m");
    view.unmount();
  });

  it("leaves a link alone when only a label inside its content could name it (a1.3)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const view = show(() => h("a", blank, [h("span", { role: "img", "aria-labelledby": "cap" })]));
    const cap = document.createElement("span");
    cap.id = "cap";
    cap.textContent = "Diagram";
    for (const present of [true, false, true]) {
      if (present) document.body.append(cap); else cap.remove();
      await settle();
      expect(view.get("a").html()).toBe('<a href="/guide" target="_blank"><span role="img" aria-labelledby="cap"></span></a>');
    }
    cap.remove();
    view.unmount();
  });

  it("keeps following outside labels after the element changes (a1.4)", async () => {
    const as = ref<"div" | "section">("div");
    const view = mount(() => h(J3Prose, { as: as.value }, () => h("a", { ...blank, "aria-labelledby": "late" }, "x")), { attachTo: document.body });
    as.value = "section";
    await settle();
    const late = document.body.appendChild(document.createElement("span"));
    late.id = "late";
    late.textContent = "Late";
    await vi.waitFor(() => expect(view.get("a").attributes("aria-labelledby")).toMatch(/^late j3-prose-tab-/));
    late.remove();
    view.unmount();
  });

  it("keeps every role and tab index the author sets, even with the value Prose used (a1.5)", async () => {
    const attrs = ref<Record<string, unknown>>({});
    const view = show(() => h("code", attrs.value, "go"));
    const code = view.get("code");
    for (const own of [{ role: "link", tabindex: "0" }, { tabindex: "0" }, { role: "button" }, { role: "note" }]) {
      attrs.value = own;
      await settle();
      expect(code.attributes("data-copy-chip")).toBeUndefined();
      expect(code.attributes("role")).toBe("role" in own ? own.role : undefined);
      expect(code.attributes("tabindex")).toBe("tabindex" in own ? own.tabindex : undefined);
      attrs.value = {};
      await vi.waitFor(() => expect(code.attributes("data-copy-chip")).toBe(""));
      expect([code.attributes("role"), code.attributes("tabindex")]).toEqual(["button", "0"]);
    }
    view.unmount();
  });

  it("copies code without the cue of a link inside it (a1.6)", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const original = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const view = show(() => h("code", ["npm i ", h("a", blank, [h("b", "pkg")])]));
    try {
      await settle();
      expect(view.find(".j3-prose-tab-hint").exists()).toBe(true);
      await view.get("code").trigger("click");
      expect(writeText).toHaveBeenCalledWith("npm i pkg");
    } finally {
      view.unmount();
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: original });
    }
  });
});

describe("review a2 of #548", () => {
  const blank = { href: "/guide", target: "_blank" };
  const settle = () => new Promise(resolve => setTimeout(resolve, 0));

  it("names links the same inside a hidden parent, without a false report (a2.1)", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const view = mount(() => h("div", { style: "visibility:hidden" }, h(J3Prose, null, () => [
      h("a", { ...blank, title: "More info" }, "Guide"), h("a", blank, ["Read the ", h("b", "guide")]),
    ])), { attachTo: document.body });
    await settle();
    const [plain, rich] = view.findAll("a");
    expect(plain.attributes("aria-label")).toBe("Guide (opens in new tab)");
    expect(rich.find(".j3-prose-tab-hint").exists()).toBe(true);
    expect(error).not.toHaveBeenCalled();
    view.unmount();
  });

  it("leaves a link that holds elements and has a title as authored, without the cue (A181)", async () => {
    const view = mount(() => h(J3Prose, null, () => h("a", { ...blank, title: "Docs" }, [h("b", "Guide")])), { attachTo: document.body });
    await settle();
    expect(view.get("a").html()).toBe('<a href="/guide" target="_blank" title="Docs"><b>Guide</b></a>');
    view.unmount();
  });

  it("adds the cue to an author's label on a link that holds elements", async () => {
    const view = mount(() => h(J3Prose, null, () => h("a", { ...blank, "aria-label": "Label" }, [h("b", "Guide")])), { attachTo: document.body });
    await settle();
    expect(view.get("a").attributes("aria-label")).toBe("Label (opens in new tab)");
    expect(view.find(".j3-prose-tab-hint").exists()).toBe(false);
    view.unmount();
  });

  it("puts nothing on a rich link but the cue in its content, whatever its id (a3.2 to a3.4)", async () => {
    const labelledby = ref<string | undefined>();
    const view = mount(() => h("div", [h("i", { id: "extra" }, "Extra"), h(J3Prose, null, () => [
      h("a", { ...blank, id: "m", "aria-labelledby": labelledby.value }, [h("b", "Guide")]),
      ...["dup", "dup", "my link"].map(id => h("a", { ...blank, id }, [h("b", "Guide")])),
    ])]), { attachTo: document.body });
    await settle();
    for (const link of view.findAll("a")) {
      expect(link.attributes("aria-labelledby")).toBeUndefined();
      expect(link.findAll(".j3-prose-tab-hint")).toHaveLength(1);
    }
    expect(view.findAll("a").map(a => a.attributes("id"))).toEqual(["m", "dup", "dup", "my link"]);
    labelledby.value = "m extra";
    const [link] = view.findAll("a");
    await vi.waitFor(() => expect(link.attributes("aria-labelledby")).toMatch(/^m extra j3-prose-tab-/));
    labelledby.value = undefined;
    await vi.waitFor(() => expect(link.attributes("aria-labelledby")).toBeUndefined());
    expect(link.findAll(".j3-prose-tab-hint")).toHaveLength(1);
    view.unmount();
  });

  it("names visible content inside an invisible part, without a false report (a3)", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const view = mount(() => h(J3Prose, null, () => h("a", blank, [
      h("span", { style: "visibility:hidden" }, ["Not this", h("b", { style: "visibility:visible" }, "Docs")]),
    ])), { attachTo: document.body });
    await settle();
    expect(view.find(".j3-prose-tab-hint").exists()).toBe(true);
    expect(error).not.toHaveBeenCalled();
    view.unmount();
  });
});

describe("where the new-tab cue goes in slotted links (A187)", () => {
  const cue = "(opens in new tab)";
  const cases = async (bodies: string[]) => {
    const view = mount(() => h(J3Prose, null, () => h("div", { innerHTML: bodies.map(body => `<a href="#x" target="_blank">${body}</a>`).join("") })), { attachTo: document.body });
    await new Promise(resolve => setTimeout(resolve, 0));
    return { view, links: view.findAll("a") };
  };

  it("adds it once to plain text, ordinary inline elements and images with alt", async () => {
    const bodies = ["Read the <b>guide</b>", "<code>install</code>", '<img alt="Diagram">', "<span><em>Deep</em></span>",
      '<picture><img alt="Photo"></picture>', "<kbd>K</kbd>", '<span aria-hidden="true">★</span><img alt="Star">', "Icon <svg><title>GitHub</title></svg>"];
    const { view, links } = await cases(bodies);
    for (const [index, link] of links.entries()) {
      expect(link.findAll(".j3-prose-tab-hint"), bodies[index]).toHaveLength(1);
      expect(link.attributes("aria-label")).toBeUndefined();
    }
    view.unmount();
  });

  it("leaves every other link exactly as written, and reports the nameless ones", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const bodies = ['<figure><img alt="Factory"><figcaption>Our factory</figcaption></figure>', "<svg><title>GitHub</title></svg>",
      "<svg><desc>Logo</desc></svg>", "<h3>Heading</h3>", "<div>Block</div>", '<i title="GitHub"></i>', "<article>Card</article>",
      '<span role="img" aria-label="Chart"></span>', '<b inert="">Off</b>', '<img alt="Photo" role="presentation">', "<x-icon>Icon</x-icon>",
      '<span aria-hidden="true">★</span>'];
    const { view, links } = await cases(bodies);
    for (const [index, link] of links.entries()) expect(link.element.outerHTML).toBe(`<a href="#x" target="_blank">${bodies[index]}</a>`);
    expect(error.mock.calls.map(call => call[1])).toEqual([links.at(-1)!.element]);
    view.unmount();
  });

  it("follows a label only while ordinary content or its own aria-label names it", async () => {
    const view = mount(() => h(J3Prose, null, () => [
      h("div", { id: "figure-label" }, [h("figure", "Factory")]), h("div", { id: "text-label" }, "Guide"),
      ...["figure-label", "text-label"].map(id => h("a", { href: "#x", target: "_blank", "aria-labelledby": id }, "x")),
    ]), { attachTo: document.body });
    await new Promise(resolve => setTimeout(resolve, 0));
    const [figure, text] = view.findAll("a");
    expect(figure.element.outerHTML).toBe('<a href="#x" target="_blank" aria-labelledby="figure-label">x</a>');
    expect(text.attributes("aria-labelledby")).toMatch(/^text-label j3-prose-tab-/);
    expect(text.get(".j3-prose-tab-hint").text()).toBe(cue);
    view.unmount();
  });
});
