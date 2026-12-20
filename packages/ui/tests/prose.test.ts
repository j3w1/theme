import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Prose, J3Provider } from "../src/index";
import { safeUrl } from "../src/primitives/url";
import { HOSTILE, SAMPLE } from "./prose-samples";

afterEach(() => vi.restoreAllMocks());

const ALLOWED_TAGS = new Set(["ARTICLE", "SECTION", "DIV", "ASIDE", "MAIN", "H1", "H2", "H3", "H4", "H5", "H6", "P", "STRONG", "EM", "CODE",
  "WBR", "A", "SPAN", "svg", "path", "HR", "PRE", "BLOCKQUOTE", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "UL", "OL", "LI", "INPUT"]);

/** Nothing executable: only the renderer's own elements, no event-handler attribute, every href accepted by the link rule. */
export function assertInert(root: Element) {
  for (const el of [root, ...root.querySelectorAll("*")]) {
    expect(ALLOWED_TAGS.has(el.tagName), el.tagName).toBe(true);
    for (const { name, value } of el.attributes) {
      expect(name.toLowerCase().startsWith("on"), `${el.tagName} ${name}`).toBe(false);
      expect(["src", "srcdoc", "formaction", "xlink:href", "action", "autofocus"].includes(name.toLowerCase()), name).toBe(false);
      if (name === "style") expect(value).not.toMatch(/url\(|expression|javascript/i);
    }
    if (el.tagName === "INPUT") {
      expect(el.getAttribute("type")).toBe("checkbox");
      expect(el.hasAttribute("disabled")).toBe(true);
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
  expect(wrapper.html()).toBe('<article class="j3-prose" data-j3-cmp="J3Prose" data-j3-selectable="true">\n  <p>Review the latest draft.</p>\n</article>');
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
  expect([...el.children].map((child) => child.tagName + (child.className ? "." + child.className.split(" ")[0] : ""))).toEqual(
    ["H2", "P", "UL", "BLOCKQUOTE", "DIV.j3-prose-code", "DIV.j3-scroll-area", "DIV.j3-prose-callout"]);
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
  expect(el.querySelector("li code")!.outerHTML).toBe("<code>40 × 20 mm</code>");
  const code = el.querySelector(".j3-prose-code")!;
  expect(code.getAttribute("data-lang")).toBe("shell");
  expect(code.querySelector(".j3-prose-code-label")!.textContent).toBe("shell");
  expect(code.querySelector(".j3-scroll-area-viewport")!.getAttribute("aria-label")).toBe("shell");
  expect(code.querySelector("pre > code")!.textContent).toBe("pnpm add @j3w1/ui");
  // No syntax colours and no Copy button until J3Code.
  expect([...code.querySelectorAll("pre > code > *")].map((line) => line.className)).toEqual(["j3-prose-code-line"]);
  expect(code.querySelectorAll("pre span:not(.j3-prose-code-line), .j3-prose-code-line *, button")).toHaveLength(0);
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

it("draws the tip glyph with the idea icon, path code with break points, and task items with disabled checkboxes", () => {
  const wrapper = mount(J3Prose, { props: { markdown: "> [!tip]\n> Hint\n\nSee `packages/ui/src/index.ts`.\n\n- [x] Done\n- [ ] Open" } });
  const el = wrapper.element;
  expect(el.querySelector(".j3-prose-callout-title .j3-icon.j3-prose-glyph svg")).not.toBeNull();
  expect(el.querySelector(".j3-prose-callout-title")!.textContent).toBe("Tip");
  const path = el.querySelector("code[data-path]")!;
  expect(path.textContent).toBe("packages/ui/src/index.ts");
  expect(path.querySelectorAll("wbr")).toHaveLength(4);
  const boxes = [...(el as HTMLElement).querySelectorAll<HTMLInputElement>("li.j3-prose-task > input")];
  expect(boxes.map((box) => [box.type, box.disabled, box.checked])).toEqual([["checkbox", true, true], ["checkbox", true, false]]);
});

it("draws each fenced code line as its own line and keeps the code's text exactly, newlines included", () => {
  const source = "const a = 1;\n  indented <b>\n\nlast";
  const wrapper = mount(J3Prose, { props: { markdown: "```ts\n" + source + "\n```" } });
  const code = wrapper.element.querySelector("pre > code")!;
  const lines = [...code.children];
  expect(lines.map((line) => [line.tagName, line.className])).toEqual(Array.from({ length: 4 }, () => ["SPAN", "j3-prose-code-line"]));
  expect(lines.map((line) => line.textContent)).toEqual(["const a = 1;\n", "  indented <b>\n", "\n", "last"]);
  expect(code.textContent).toBe(source);
  expect(code.querySelectorAll("b, .j3-prose-code-line *")).toHaveLength(0);
});

it("renders an empty tree for empty markdown and switches between slot and markdown", async () => {
  const wrapper = mount(J3Prose, { props: { markdown: "" }, slots: { default: () => "slot text" } });
  expect(wrapper.element.children).toHaveLength(0);
  expect(wrapper.text()).toBe("");
  await wrapper.setProps({ markdown: undefined });
  expect(wrapper.text()).toBe("slot text");
  await wrapper.setProps({ markdown: "# Now" });
  expect(wrapper.element.innerHTML).toBe("<h1>Now</h1>");
});

it("lets nothing executable through: raw HTML, unsafe links and controls stay text", () => {
  const wrapper = mount(J3Prose, { props: { markdown: HOSTILE }, attachTo: document.body });
  const el = wrapper.element;
  assertInert(el);
  expect(el.querySelectorAll("script, iframe, img, object, embed, style, link, form, math, use")).toHaveLength(0);
  expect(el.querySelectorAll("svg:not(.j3-prose-out)")).toHaveLength(0);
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
  expect(el.querySelector(".j3-prose-code")!.getAttribute("data-lang")).toBe("html");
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
  expect(html).toContain('<article class="j3-prose" data-j3-cmp="J3Prose" data-j3-selectable="true"><!--[--><h2>Packing notes</h2>');
  expect(html).toContain('<section class="j3-prose j3-prose--compact" data-j3-cmp="J3Prose" data-j3-selectable="true"><!--[--><p>Review the latest draft.</p><!--]--></section>');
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

it("J3Prose draws the fenced-code title bar on the D-060 strip role, never the pointer hover role (A17)", () => {
  const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/components/j3prose.css"), "utf8");
  const from = css.indexOf(".j3-prose .j3-prose-code-bar {");
  expect(from).toBeGreaterThan(-1);
  const rule = css.slice(from, css.indexOf("}", from));
  expect(rule).toContain("background: var(--color-v5-strip);");
  expect(rule).not.toContain("--color-v5-hover");
});
