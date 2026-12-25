// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MARKDOWN_MAX_DEPTH, parseMarkdown, type J3MarkdownBlock, type J3MarkdownInline } from "../src/primitives/markdown";
import { linkAttrs, safeUrl } from "../src/primitives/url";

const text = (value: string): J3MarkdownInline => ({ type: "text", text: value });
const para = (markdown: string) => {
  const [block] = parseMarkdown(markdown);
  expect(block?.type).toBe("paragraph");
  return (block as Extract<J3MarkdownBlock, { type: "paragraph" }>).children;
};
const links = (nodes: readonly J3MarkdownInline[]): Extract<J3MarkdownInline, { type: "link" }>[] =>
  nodes.flatMap((node) => node.type === "link" ? [node, ...links(node.children)] : "children" in node ? links(node.children) : []);
const plain = (nodes: readonly J3MarkdownInline[]): string =>
  nodes.map((node) => node.type === "text" || node.type === "code" ? node.text : plain(node.children)).join("");
/** Every href anywhere in a tree. */
const hrefs = (list: readonly J3MarkdownBlock[]): string[] => list.flatMap((block) => {
  switch (block.type) {
    case "heading": case "paragraph": return links(block.children).map((link) => link.href);
    case "quote": return hrefs(block.children);
    case "callout": return [...links(block.title).map((link) => link.href), ...hrefs(block.children)];
    case "table": return [...block.head, ...block.rows.flat()].flatMap((cell) => links(cell).map((link) => link.href));
    case "list": return block.items.flatMap((item) => links(item.children).map((link) => link.href));
    default: return [];
  }
});
const timed = (input: string) => {
  const start = performance.now();
  const tree = parseMarkdown(input);
  return { tree, ms: performance.now() - start };
};

describe("the link rule (v1.38 url.js)", () => {
  it("allows http(s) with a host, mailto, anchors, queries and relative paths, in any case", () => {
    for (const ok of ["https://example.com/a", "HTTP://EXAMPLE.COM", "hTtPs://x.y", "mailto:a@b.c", "MAILTO:a@b.c",
      "#j3barcodelabel", "?q=1", "/docs", "./a.md", "../b", "notes/c.md"]) expect(safeUrl(ok), ok).toBe(ok);
    expect(linkAttrs("https://x.y")).toEqual({ href: "https://x.y", external: true });
    expect(linkAttrs("#a")).toEqual({ href: "#a", external: false });
  });

  it("refuses every other scheme, network paths, hostless http and controls; edges are trimmed first", () => {
    for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "DATA:image/svg+xml,x",
      "vbscript:msgbox(1)", "VBScript:x", "file:///etc/passwd", "ftp://x.y", "tel:123", "blob:https://x.y/1",
      "//evil.example", "\\\\evil.example", "/\\evil.example", "http://", "https:evil.example", "mailto:",
      "java\u0000script:alert(1)", "java\tscript:alert(1)", "https://x.y/\u0085", "https://x.y/\u001fz", "", "   ",
      " javascript:alert(1)", "\u0001javascript:alert(1)", "javascript:alert(1)\u0000"]) {
      expect(safeUrl(bad), JSON.stringify(bad)).toBeNull();
    }
    expect(safeUrl(" \u0000https://x.y\u001f ")).toBe("https://x.y");
    for (const value of [null, undefined, 1, {}, [], () => "javascript:alert(1)"]) expect(safeUrl(value)).toBeNull();
  });
});

describe("parseMarkdown: the v1.38 subset", () => {
  it("reads the v1.38 J3Prose sample into the same blocks", () => {
    const tree = parseMarkdown("## Packing notes\n\nEvery carton gets **one label** and *one mark*. Read [the label guide](#j3barcodelabel) or the [1688 seller page](https://www.1688.com/).\n\n- Print at `40 × 20 mm`\n- Check the code band\n\n> Labels print 1:1; never scale them.\n\n```shell\npnpm add @j3w1/ui\n```\n\n| Size | Use |\n| --- | --- |\n| 40 × 20 | Product |\n| 100 × 70 | Carton |\n\n> [!warning] Before you print\n> Load the 40 mm roll.");
    expect(tree.map((block) => block.type)).toEqual(["heading", "paragraph", "list", "quote", "code", "table", "callout"]);
    expect(tree[0]).toEqual({ type: "heading", level: 2, children: [text("Packing notes")] });
    expect(tree[1]).toEqual({ type: "paragraph", children: [
      text("Every carton gets "), { type: "strong", children: [text("one label")] }, text(" and "),
      { type: "em", children: [text("one mark")] }, text(". Read "),
      { type: "link", href: "#j3barcodelabel", external: false, children: [text("the label guide")] }, text(" or the "),
      { type: "link", href: "https://www.1688.com/", external: true, children: [text("1688 seller page")] }, text("."),
    ] });
    expect(tree[2]).toEqual({ type: "list", ordered: false, items: [
      { checked: null, children: [text("Print at "), { type: "code", text: "40 × 20 mm", path: false }] },
      { checked: null, children: [text("Check the code band")] },
    ] });
    expect(tree[3]).toEqual({ type: "quote", children: [{ type: "paragraph", children: [text("Labels print 1:1; never scale them.")] }] });
    expect(tree[4]).toEqual({ type: "code", lang: "shell", text: "pnpm add @j3w1/ui" });
    expect(tree[5]).toEqual({ type: "table", head: [[text("Size")], [text("Use")]],
      rows: [[[text("40 × 20")], [text("Product")]], [[text("100 × 70")], [text("Carton")]]] });
    expect(tree[6]).toEqual({ type: "callout", kind: "warning", title: [text("Before you print")],
      children: [{ type: "paragraph", children: [text("Load the 40 mm roll.")] }] });
  });

  it("reads every heading level, rules, ordered and task lists, and the default code label", () => {
    const tree = parseMarkdown("# One\n###### Six\n---\n***\n1. a\n2) b\n- [ ] open\n- [x] done\n- [X] Done\n```\nraw\n```");
    expect(tree.map((block) => block.type === "heading" ? `h${block.level}` : block.type)).toEqual(["h1", "h6", "rule", "rule", "list", "list", "code"]);
    expect(tree[4]).toMatchObject({ ordered: true, items: [{ checked: null }, { checked: null }] });
    expect((tree[5] as Extract<J3MarkdownBlock, { type: "list" }>).items.map((item) => item.checked)).toEqual([false, true, true]);
    expect(tree[6]).toEqual({ type: "code", lang: "text", text: "raw" });
  });

  it("maps callout types to five kinds and never reads a prototype key", () => {
    const kinds = ["note", "info", "tip", "success", "check", "warning", "caution", "danger", "error", "bug", "fail", "INFO",
      "unknown", "constructor", "__proto__", "toString", "hasOwnProperty"].map((type) =>
      (parseMarkdown(`> [!${type}]\n> body`)[0] as Extract<J3MarkdownBlock, { type: "callout" }>).kind);
    expect(kinds).toEqual(["note", "note", "tip", "success", "success", "warning", "warning", "error", "error", "error", "error", "note",
      "note", "note", "note", "note", "note"]);
    expect((parseMarkdown("> [!tip]")[0] as Extract<J3MarkdownBlock, { type: "callout" }>).title).toEqual([text("Tip")]);
  });

  it("links a destination with balanced parentheses up to 3 deep and leaves unbalanced or deeper ones as text", () => {
    expect(links(para("[x](https://en.wikipedia.org/wiki/Code_128_(barcode)) after"))).toEqual([
      { type: "link", href: "https://en.wikipedia.org/wiki/Code_128_(barcode)", external: true, children: [text("x")] },
    ]);
    expect(links(para("[x](/a(b(c(d))))"))[0]?.href).toBe("/a(b(c(d)))");
    for (const source of ["[x](https://a.b/(c)", "[x](/a(b(c(d(e)))))", "[x](/a b)", "[x](/a\tb)", "[x]( /a)"]) {
      const nodes = para(source);
      expect(links(nodes), source).toEqual([]);
      expect(plain(nodes), source).toBe(source.replace(/\s+/g, (space) => space === "\t" ? "\t" : space));
    }
    // A label holds code and emphasis; [ in a label is text; a label ends at its first ].
    expect(para("[a `b` **c**](#d)")).toEqual([{ type: "link", href: "#d", external: false, children: [
      text("a "), { type: "code", text: "b", path: false }, text(" "), { type: "strong", children: [text("c")] }] }]);
    expect(links(para("[a [b](#c)"))[0]?.children).toEqual([text("a [b")]);
  });

  it("renders a refused link's label as plain text and drops a link whose label is empty", () => {
    for (const destination of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html;base64,PHNjcmlwdD4=", "vbscript:msgbox(1)",
      "//evil.example", "java\u0000script:alert(1)", "javascript\u0007:alert(1)"]) {
      const nodes = para(`see [the **label**](${destination}) now`);
      expect(links(nodes), destination).toEqual([]);
      expect(nodes, destination).toEqual([text("see "), text("the "), { type: "strong", children: [text("label")] }, text(" now")]);
    }
    expect(para("a [](https://x.y) b")).toEqual([text("a  b")]);
    expect(para("a [\u0001\u0002](https://x.y) b")).toEqual([text("a  b")]);
  });

  it("follows the one control rule: a control inside a destination refuses it, one at its edge is trimmed", () => {
    expect(links(para("[x](\u0000https://x.y)"))[0]?.href).toBe("https://x.y");
    expect(links(para("[x](https://x.y\u001f)"))[0]?.href).toBe("https://x.y");
    expect(links(para("[x](https://x\u0000.y)"))).toEqual([]);
    expect(links(para("[x](\u0001javascript:alert(1))"))).toEqual([]);
    // Controls never reach the text or code; tab and newline stay whitespace.
    expect(plain(para("a\u0000b\u0007c `d\u0001e` f\u007f"))).toBe("abc de f");
    expect(parseMarkdown("\u0000# Title")[0]).toEqual({ type: "heading", level: 1, children: [text("Title")] });
  });

  it("keeps raw HTML, entities and NUL placeholders as text", () => {
    const hostile = ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "<iframe src=\"javascript:alert(1)\"></iframe>",
      "<svg onload=alert(1)><use href=\"#x\"/></svg>", "<a href=\"javascript:alert(1)\" onclick=\"alert(1)\">x</a>",
      "&lt;b&gt; &#106;avascript: &amp;", "<style>*{}</style><link rel=import>"];
    for (const source of hostile) expect(plain(para(source)), source).toBe(source);
    // The input cannot forge a placeholder: its NULs are markers, removed from the text.
    expect(para("`a` \u00000\u0000 [b](#c)")).toEqual([{ type: "code", text: "a", path: false }, text(" 0 "),
      { type: "link", href: "#c", external: false, children: [text("b")] }]);
    // Entity-encoded schemes are not decoded: the destination stays a literal relative path.
    expect(links(para("[x](&#106;avascript:alert(1))"))[0]?.href).toBe("&#106;avascript:alert(1)");
    expect(links(para("[x](%6Aavascript:alert(1))"))[0]?.href).toBe("%6Aavascript:alert(1)");
  });

  it("caps quote nesting at 8 and keeps deep list indentation flat", () => {
    let depth = 0;
    let level: J3MarkdownBlock[] = parseMarkdown(">".repeat(200) + " deep");
    while (level[0]?.type === "quote") { depth += 1; level = level[0].children; }
    expect(depth).toBe(MARKDOWN_MAX_DEPTH);
    expect(level[0]).toEqual({ type: "paragraph", children: [text(">".repeat(192) + " deep")] });
    const list = parseMarkdown(Array.from({ length: 500 }, (_, index) => " ".repeat(index) + "- item").join("\n"));
    expect(list).toHaveLength(1);
    expect((list[0] as Extract<J3MarkdownBlock, { type: "list" }>).items).toHaveLength(500);
  });

  it("never throws and reads only strings and numbers", () => {
    const tricky: unknown[] = [undefined, null, 4471, 12n, true, {}, { toString() { throw new Error("no"); } },
      Symbol("x"), "", "\n\n\n", "```", "|", "| a |\n|---", "> ", ">", "[", "](", "*", "**", "_", "`", "[!x]", "- [ ]", "#"];
    for (const value of tricky) expect(() => parseMarkdown(value)).not.toThrow();
    expect(parseMarkdown(4471)).toEqual([{ type: "paragraph", children: [text("4471")] }]);
    expect(parseMarkdown({ toString: () => "# Forged" })).toEqual([]);
  });

  it("parses very long hostile input in bounded time", () => {
    const cases = {
      brackets: "[".repeat(200_000) + "](" + "a".repeat(1000),
      sharedLabel: "[".repeat(100_000) + "x](" + "a".repeat(100_000),
      parens: "[x](" + "(".repeat(200_000),
      markers: "\u0001".repeat(200_000) + "x",
      controls: "a\u0007".repeat(100_000),
      stars: "*a".repeat(100_000),
      underscores: " _a".repeat(100_000),
      backticks: "`a".repeat(100_000),
      pipes: ("| " + "a | ".repeat(1000) + "\n").repeat(100),
      dashes: "-".repeat(200_000) + "x",
      digits: " ".repeat(100_000) + "1".repeat(100_000) + "x",
      lines: "word\n".repeat(200_000),
      quotes: "> ".repeat(50_000) + "\n" + ">\n".repeat(50_000),
      links: "[a](https://x.y/(b)) ".repeat(20_000),
    };
    for (const [name, input] of Object.entries(cases)) {
      const { tree, ms } = timed(input);
      expect(Array.isArray(tree), name).toBe(true);
      expect(ms, `${name} took ${Math.round(ms)} ms`).toBeLessThan(1500);
    }
    expect(hrefs(timed(cases.links).tree)).toHaveLength(20_000);
  });
});
