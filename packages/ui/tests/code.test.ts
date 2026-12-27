// @vitest-environment node
import { describe, expect, it } from "vitest";
import { highlightCode, isShikiAvailable } from "../src/code";
import { getCodeHighlighterLoader } from "../src/primitives/code-registry";
import { parseShikiHtmlLines } from "../src/primitives/code-highlight";

describe("@j3w1/ui/code optional Shiki subpath", () => {
  it("auto-registers highlightCode with code-registry and emits role-mapped CSS variables without hex literals", async () => {
    const loader = getCodeHighlighterLoader();
    expect(loader).not.toBeNull();
    expect(await loader!()).toBe(highlightCode);

    const source = 'const count: number = 18;\n// comment\nfunction run(x: string) { return "ok"; }';
    const result = await highlightCode(source, "ts");
    expect(result.usedShiki).toBe(true);
    expect(result.fallback).toBe(false);
    expect(result.html).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(result.html).toContain("--j3-code-token-keyword");
    expect(result.html).toContain("--j3-code-token-constant");
    expect(result.html).toContain("--j3-code-token-type");
    expect(result.html).toContain("--j3-code-token-comment");
    expect(result.html).toContain("--j3-code-token-string");
    expect(result.html).toContain("--j3-code-token-bracket");
    expect(result.html).toContain("--j3-code-token-operator");

    const parsed = parseShikiHtmlLines(result.html, source.split("\n"));
    expect(parsed).not.toBeNull();
    expect(parsed!).toHaveLength(3);
    expect(parsed![1].some((t) => t.italic && t.color === "var(--j3-code-token-comment)")).toBe(true);
  });

  it("maps quote delimiters, const bindings, parameters, primitives and functions to approved star262 roles (A71)", async () => {
    const jsonRes = await highlightCode('{ "order": "R22", "boxes": [4, 8] }', "json");
    expect(jsonRes.html).toContain('color:var(--j3-code-token-property)"> "order"</span>');
    expect(jsonRes.html).toContain('color:var(--j3-code-token-string)"> "R22"</span>');
    expect(jsonRes.html).not.toContain("--j3-code-token-punctuation");

    const tsRes = await highlightCode(
      "const count = ref(18)\nfunction collect(boxes: number) { count.value -= boxes }",
      "ts",
    );
    expect(tsRes.html).toContain('color:var(--j3-code-foreground)"> count </span>');
    expect(tsRes.html).toContain('color:var(--j3-code-token-function)"> ref</span>');
    expect(tsRes.html).toContain('color:var(--j3-code-token-function)"> collect</span>');
    expect(tsRes.html).toContain('color:var(--j3-code-foreground)">boxes</span>');
    expect(tsRes.html).toContain('color:var(--j3-code-token-type)"> number</span>');
    expect(tsRes.html).toContain('color:var(--j3-code-token-property)">value</span>');

    const vueRes = await highlightCode('<J3Status state="ok" label="Delivered" />', "vue");
    expect(vueRes.html).toContain('color:var(--j3-code-token-string)">"ok"</span>');
    expect(vueRes.html).toContain('color:var(--j3-code-token-string)">"Delivered"</span>');
    expect(vueRes.html).not.toContain("--j3-code-token-punctuation");
  });

  // [language, source, exactly what is bracket red, without spaces]: not the brackets in strings, comments and prose, nor generics.
  it.each([
    ["json", "{ \"a(\": [1, { \"b\": 2 }] }", "{[{}]}"],
    ["html", "<p title=\"(a)\"><b>x (y)</b></p>", "<><></></>"],
    ["ts", "const { a, b: [c] } = f<T>(x[0]); // (z)\nconst s = `(n) ${a}`;", "{[]}([]){}"],
    ["ts", "const s = `${f(\"(x)\", `${b}`)}`;", "{({})}"],
    ["tsx", "const v = <A b={c}>(d) {e}</A>;", "<{}>{}</>"],
    ["vue", "<template>\n  <p>(a) {{ t(items[0]) }}</p>\n</template>", "<><>{{([])}}</></>"],
    ["css", "a[href] { color: rgb(1 2 3); }\n@media (min-width: 1px) { b { margin: calc(1px + 2px); } }", "[]{()}(){{()}}"],
    ["scss", "a[b] { c: map-get($d, e); &:hover { f: g; } }", "[]{(){}}"],
    ["less", ".a { .b(); c: fade(@d, 1%); }", "{()()}"],
    ["go", "func f(a []int) map[string]int { return g(a[0]) } // (x)", "([])[]{([])}"],
    ["rust", "fn f(a: [u8; 2]) -> Vec<u8> { g(a[0]) }", "([]){([])}"],
    ["c", "int f(int a[2]) { if (a[0]) { return g(a[1]); } return 0; }", "([]){([]){([])}}"],
    ["cpp", "std::vector<int> f(int a) { return g(a[0]); }", "(){([])}"],
    ["csharp", "class A { int F(int[] a) { return G(a[0]); } }", "{([]){([])}}"],
    ["sql", "SELECT '(x)' FROM t WHERE (a = 1) AND b IN (2, 3);", "()()"],
    ["java", "class A { int f(int[] a) { int[] b = { 1 }; return g(a[0]); } }", "{([]){[]{}([])}}"],
    ["kotlin", "fun f(a: List<Int>): Int { return g(a[0]) }", "(){([])}"],
    ["scala", "def f(a: List[Int]): Int = { g(a(0)) }", "([]){(())}"],
    ["dart", "int f(List<int> a) { return g(a[0]); }", "(){([])}"],
    ["r", "f <- function(a) { g(a[1]) }", "(){([])}"],
    ["php", "class A { function f($a) { switch ($a) { case 1: return [$a[0]]; } } }", "{(){(){[[]]}}}"],
    ["python", "def f(a, b=[1]):\n    return {\"k(\": (a[0], g(b))}  # (x)\nclass A(B):\n    h = lambda x: (x)", "([]){([]())}()()"],
    ["bash", "f() { echo ${HOME} $(date) \"(x)\"; }\nif [[ -n $1 ]]; then a=(1 2); fi", "(){{}()}[[]]()"],
    ["graphql", "query A($b: [Int!]) { c(d: $b) { e } }", "([]){(){}}"],
    ["yaml", "- a: [1, { b: 2 }]", "[{}]"],
    ["toml", "[[a.b]]\nc = [1, { d = 2 }]", "[[]][{}]"],
    ["ini", "[a]\nb = c", "[]"],
    ["markdown", "# A (b)\n\ntext (c) and `d()`", ""],
  ])("colours the brackets in %s and nothing else as a bracket (code.punctuation)", async (lang, source, expected) => {
    const lines = source.split("\n");
    const tokens = parseShikiHtmlLines((await highlightCode(source, lang)).html, lines)!.flat();
    const text = (items: typeof tokens) => items.map((token) => token.text).join("").replace(/\s/g, "");
    expect(text(tokens)).toBe(source.replace(/\s/g, ""));
    expect(text(tokens.filter((token) => token.color === "var(--j3-code-token-bracket)"))).toBe(expected);
  });

  // Highlight each snippet once and check every character of each named token.
  it.each<[string, string, Record<string, string>]>([
    ["ts", "queue.start(jobs);", { queue: "foreground", start: "token-function" }],
    ["ts", "type Queue = { jobs: number };", { jobs: "token-property" }],
    ["ts", "const double = (n: number) => n * 2;", { "=>": "token-operator" }],
    ["ts", "const s = `${count} left`;", { count: "foreground", left: "token-string" }],
    ["twig", "{{ path('home') }}", { path: "token-function" }],
    ["less", ".batch-count { color: red; }", { "batch-count": "token-type" }],
    ["python", "batches(jobs, 4)", { batches: "token-function", jobs: "foreground" }],
    ["css", ".batch-count { color: var(--heading); }", { "batch-count": "token-type", "--heading": "token-property" }],
    ["css", "#total { color: var(--heading); }", { total: "token-type" }],
    ["css", "a[href] { color: red; }", { href: "token-property" }],
    ["markdown", "## Queue", { "##": "token-type" }],
    ["markdown", "Two **big** jobs", { "**": "token-property" }],
    ["markdown", "- first job", { "-": "token-keyword" }],
  ])("in %s, colours `%s` by token role (code.syntax-roles, A388)", async (lang, source, roles) => {
    const [line] = parseShikiHtmlLines((await highlightCode(source, lang)).html, [source])!;
    const colours = line.flatMap(({ text, color }) => Array.from(text, () => color));
    for (const [word, role] of Object.entries(roles)) {
      const start = source.indexOf(word);
      expect([...new Set(colours.slice(start, start + word.length))], word).toEqual([`var(--j3-code-${role})`]);
    }
  });

  const cssRoles = async (source: string) => {
    const { html } = await highlightCode(source, "css");
    const lines = parseShikiHtmlLines(html, source.split("\n"))!;
    expect(lines.map((line) => line.map(({ text }) => text).join(""))).toEqual(source.split("\n"));
    return lines.map((line) => line.flatMap(({ text, color }) => Array.from(text, (char) => ({ char, color }))));
  };

  it.each([
    ["one line", "color: red;"],
    ["several lines", 'font-family: "Hack Nerd Font",\n  monospace;\nline-height: 1.5;'],
    ["var()", "color: var(--heading);"],
    ["a comment first", "/* Label */\ncolor: red;"],
  ])("colours CSS declarations without a rule as inside one: %s (A422)", async (_, source) => {
    const bare = await cssRoles(source);
    const inRule = (await cssRoles(`a{\n${source}\n}`)).slice(1, -1);
    expect(bare).toEqual(inRule);
    const line = bare.find((chars) => /^[a-z]/.test(chars[0]?.char ?? ""))!;
    expect(line[0].color).toBe("var(--j3-code-token-property)");
  });

  it.each([
    ["a rule", ".batch-count { color: red; }", false],
    ["@import", '@import "a.css";', false],
    ["a selector alone", "a::before", false],
    ["a declaration", "color: red;", true],
  ])("starts the CSS grammar inside a rule only for bare declarations: %s (A422)", async (_, source, inside) => {
    let context: string | undefined;
    await highlightCode(source, "css", {
      loadShiki: async () => ({
        createHighlighter: async () => ({
          codeToHtml: (code, options) => {
            context = options.grammarContextCode;
            return `<pre>${code}</pre>`;
          },
        }),
      }),
    });
    expect(context).toBe(inside ? "a{" : undefined);
  });

  it.each([
    ["a tag inside a tag", '<J3Provider :selectable="false">\n  <J3Text text="Ready" />\n</J3Provider>'],
    ["a slot", "<Suspense>\n  <AsyncPanel />\n  <template #fallback><J3Skeleton /></template>\n</Suspense>"],
  ])("colours a part of a Vue template as inside one: %s", async (_, source) => {
    const roles = async (code: string) =>
      parseShikiHtmlLines((await highlightCode(code, "vue")).html, code.split("\n"))!
        .map((line) => line.flatMap(({ text, color }) => Array.from(text, (char) => ({ char, color }))));
    const part = await roles(source);
    expect(part).toEqual((await roles(`<template>\n${source}\n</template>`)).slice(1, -1));
    expect(part[1].find(({ char }) => /[A-Z]/.test(char))!.color).toBe("var(--j3-code-token-tag)");
  });

  // Shiki registers these grammars for a host the Vue grammar does not have; `grammarsOf` adds the right one (A496).
  it.each([
    ["a whole file", (part: string) => `<script setup>\nconst orders = []\n</script>\n\n<template>\n${part}\n</template>`],
    ["a part of a template", (part: string) => part],
  ])("colours the code between braces and in v-for in %s", async (_, wrap) => {
    const source = wrap(`<ul>\n  <li v-for="order in orders">{{ order.count === 1 ? 'one' : 'more' }}</li>\n</ul>`);
    const direct = (await highlightCode(source, "vue")).html;
    const loaded = (await highlightCode(source, "vue", { loadShiki: async () => (await import("shiki")) as never })).html;
    expect(loaded).toBe(direct);
    const line = parseShikiHtmlLines(direct, source.split("\n"))!.find((parts) => parts.some(({ text }) => text.includes("v-for")))!;
    const chars = line.flatMap(({ text, color }) => Array.from(text, () => color));
    const text = line.map((part) => part.text).join("");
    const colorOf = (word: string) => chars[text.indexOf(word)];
    expect(colorOf("v-for")).toBe("var(--j3-code-token-keyword)");
    expect(colorOf("in orders")).toBe("var(--j3-code-token-operator)");
    expect(colorOf("count")).toBe("var(--j3-code-token-property)");
    expect(colorOf("===")).toBe("var(--j3-code-token-operator)");
    expect(colorOf("1 ?")).toBe("var(--j3-code-token-constant)");
    expect(colorOf("'more'")).toBe("var(--j3-code-token-string)");
    expect(colorOf("{{")).toBe("var(--j3-code-token-bracket)");
  });

  it.each([
    ["a whole file", '<script setup>\nconst a = 1\n</script>\n\n<template>\n  <p>{{ a }}</p>\n</template>', undefined],
    ["a template block", "<template>\n  <p>Ready</p>\n</template>", undefined],
    ["a part of a template", "<p>Ready</p>", "<template>\n"],
    ["a slot at the start of a line", "<template #header>\n  <b>Ready</b>\n</template>\n<p>{{ total }}</p>", "<template>\n"],
    ["a slot with v-slot", "<template v-slot:header>Ready</template>", "<template>\n"],
    ["a template block with a language", '<template lang="html">\n  <p>Ready</p>\n</template>', undefined],
  ])("starts the Vue grammar inside a template only for a part of one: %s", async (_, source, expected) => {
    let context: string | undefined;
    await highlightCode(source, "vue", {
      loadShiki: async () => ({
        createHighlighter: async () => ({
          codeToHtml: (code, options) => {
            context = options.grammarContextCode;
            return `<pre>${code}</pre>`;
          },
        }),
      }),
    });
    expect(context).toBe(expected);
  });

  it("highlights supported languages with Shiki when installed", async () => {
    expect(await isShikiAvailable()).toBe(true);
    const result = await highlightCode("const count: number = 1;", "ts");
    expect(result.usedShiki).toBe(true);
    expect(result.fallback).toBe(false);
    expect(result.lang).toBe("ts");
    expect(result.html).toContain("<pre");
    expect(result.html).toContain("count");
  });

  it("falls back to plain escaped HTML for text and unknown languages", async () => {
    const textResult = await highlightCode("<script>alert(1)</script>", "text");
    expect(textResult.usedShiki).toBe(false);
    expect(textResult.fallback).toBe(true);
    expect(textResult.lang).toBe("text");
    expect(textResult.html).toContain("&lt;script&gt;");

    const unknownResult = await highlightCode("hello", "not-a-real-lang-xyz");
    expect(unknownResult.usedShiki).toBe(false);
    expect(unknownResult.fallback).toBe(true);
    expect(unknownResult.lang).toBe("not-a-real-lang-xyz");

    // Python triple-quoted docstrings keep both """ delimiters and body in the comment role (a5.7).
    const pyDoc = await highlightCode('def f():\n    """Explain f."""\n    return "ok"\n', "python");
    expect(pyDoc.usedShiki).toBe(true);
    const pySpans = [...pyDoc.html.matchAll(/<span style="([^"]*)">([\s\S]*?)<\/span>/g)].map((m) => ({
      style: m[1],
      text: m[2],
    }));
    const docstringSpans = pySpans.filter((s) => s.text.includes('"""') || s.text.includes("Explain f."));
    expect(docstringSpans.length).toBeGreaterThanOrEqual(1);
    expect(docstringSpans.map((s) => s.text).join("")).toContain('"""Explain f."""');
    for (const s of docstringSpans) {
      expect(s.style).toContain("var(--j3-code-token-comment)");
      expect(s.style).toMatch(/font-style:\s*italic/);
      expect(s.style).not.toContain("var(--j3-code-token-string)");
    }
    const returnStr = pySpans.find((s) => s.text.includes("ok"));
    expect(returnStr?.style).toContain("var(--j3-code-token-string)");
  });

  it("falls back cleanly when Shiki peer dependency is absent", async () => {
    expect(await isShikiAvailable({ loadShiki: async () => null })).toBe(false);
    const result = await highlightCode("const x = 1;", "ts", { loadShiki: async () => null });
    expect(result.usedShiki).toBe(false);
    expect(result.fallback).toBe(true);
    expect(result.html).toContain("const x = 1;");
  });
});
