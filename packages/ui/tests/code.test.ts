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

  it.each([
    ["json", '{ "a": [1, { "b": 2 }] }'],
    ["html", "<p><b>x</b></p>"],
    ["ts", "const { a, b: [c] } = f(x[0]);\nconst s = `n ${a} m`;\nfunction g({ d }: T) { return [d]; }"],
    ["tsx", "const v = <A b={c}>{d}</A>;"],
    ["vue", "<template>\n  <p>{{ total }}</p>\n</template>"],
    ["css", "a[href] { color: rgb(1 2 3); }\n@media (min-width: 1px) { b { margin: calc(1px + 2px); } }"],
    ["go", "package main\n\nfunc f(a []int) map[string]int { return g(a[0]) }"],
    ["rust", "fn f(a: [u8; 2]) -> u8 { g(a[0]) }"],
    ["c", "int f(int a[2]) { if (a[0]) { return g(a[1]); } return 0; }"],
    ["csharp", "class A { int F(int[] a) { return G(a[0]); } }"],
    ["sql", "SELECT id FROM t WHERE (a = 1) AND b IN (2, 3);"],
    ["java", "class A { int f(int[] a) { int[] b = { 1 }; return g(a[0]); } }"],
    ["python", 'def f(a, b=[1]):\n    return {"k": (a[0], g(b))}\nclass A(B):\n    h = lambda x: (x)'],
    ["bash", "f() { echo ${HOME} $(date); }\nif [[ -n $1 ]]; then a=(1 2); fi"],
    ["yaml", "a: [1, { b: 2 }]"],
    ["kotlin", "fun f(a: List<Int>): Int { return g(a[0]) }"],
    ["php", "class A { function f($a) { return [$a[0]]; } }"],
  ])("colours every bracket in %s as a bracket, and nothing else (code.punctuation)", async (lang, source) => {
    const lines = source.split("\n");
    const tokens = parseShikiHtmlLines((await highlightCode(source, lang)).html, lines)!.flat();
    expect(tokens.map((token) => token.text).join("").replace(/\s/g, "")).toBe(source.replace(/\s/g, ""));
    const red = (token: { color?: string }) => token.color === "var(--j3-code-token-bracket)";
    expect(tokens.filter((token) => /[()[\]{}]/.test(token.text) && !red(token)).map((token) => token.text)).toEqual([]);
    // Tag brackets and the $ that opens an expression belong to their bracket.
    expect(tokens.filter((token) => red(token) && !/^[\s()[\]{}<>/$]*$/.test(token.text)).map((token) => token.text)).toEqual([]);
    expect(tokens.some(red)).toBe(true);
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
