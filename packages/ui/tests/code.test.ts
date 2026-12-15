// @vitest-environment node
import { describe, expect, it } from "vitest";
import { highlightCode, isShikiAvailable } from "../src/code";

describe("@j3w1/ui/code optional Shiki subpath", () => {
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
  });

  it("falls back cleanly when Shiki peer dependency is absent", async () => {
    expect(await isShikiAvailable({ loadShiki: async () => null })).toBe(false);
    const result = await highlightCode("const x = 1;", "ts", { loadShiki: async () => null });
    expect(result.usedShiki).toBe(false);
    expect(result.fallback).toBe(true);
    expect(result.html).toContain("const x = 1;");
  });
});
