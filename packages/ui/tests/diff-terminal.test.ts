import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3DiffView,
  J3Provider,
  J3Terminal,
  type J3DiffLine,
  type J3TerminalLine,
  type J3TerminalTone,
} from "../src/index";
import { registerCodeHighlighter } from "../src/primitives/code-registry";
import { setDiffHighlighter } from "../src/primitives/diff";

afterEach(() => {
  setDiffHighlighter(null);
});

const flushAsync = async () => {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

describe("J3DiffView", () => {
  it("renders unified context, add, remove and change lines with gutter numbers, markers and word marks", () => {
    const lines: J3DiffLine[] = [
      { kind: "context", line: 12, text: "--tab-height: 24px;" },
      { kind: "remove", line: 13, text: "--scrollbar-thumb: 6px;", mark: "6px" },
      { kind: "add", line: 13, text: "--scrollbar-thumb: 4px;", mark: "4px" },
      { kind: "change", text: "run(workers)" },
      { label: "fallback label text" },
    ];
    const wrapper = mount(J3DiffView, {
      props: { lines, label: "Token diff" },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3DiffView");
    expect(wrapper.classes()).toContain("j3-diff-view");
    expect(wrapper.classes()).toContain("j3-patch");
    expect(wrapper.find(".j3-scroll-area-viewport").attributes("aria-label")).toBe("Token diff");

    const rows = wrapper.findAll(".j3-diff-line");
    expect(rows).toHaveLength(5);

    expect(rows[0].classes()).toContain("j3-diff-line--context");
    expect(rows[0].find(".j3-diff-num").text()).toBe("12");
    expect(rows[0].find(".j3-diff-marker").text()).toBe("");
    expect(rows[0].find(".j3-diff-text").text()).toBe("--tab-height: 24px;");

    expect(rows[1].classes()).toContain("j3-diff-line--remove");
    expect(rows[1].find(".j3-diff-num").text()).toBe("13");
    expect(rows[1].find(".j3-diff-marker").text()).toBe("−");
    expect(rows[1].find("mark.j3-diff-word").text()).toBe("6px");
    expect(rows[1].find("mark.j3-diff-word").classes()).toContain("j3-diff-word--remove");

    expect(rows[2].classes()).toContain("j3-diff-line--add");
    expect(rows[2].find(".j3-diff-num").text()).toBe("13");
    expect(rows[2].find(".j3-diff-marker").text()).toBe("+");
    expect(rows[2].find("mark.j3-diff-word").text()).toBe("4px");
    expect(rows[2].find("mark.j3-diff-word").classes()).toContain("j3-diff-word--add");

    expect(rows[3].classes()).toContain("j3-diff-line--change");
    expect(rows[3].find(".j3-diff-num").text()).toBe("4");
    expect(rows[3].find(".j3-diff-marker").text()).toBe("~");
    expect(rows[3].find(".j3-diff-text").text()).toBe("run(workers)");

    expect(rows[4].classes()).toContain("j3-diff-line--context");
    expect(rows[4].find(".j3-diff-num").text()).toBe("5");
    expect(rows[4].find(".j3-diff-text").text()).toBe("fallback label text");
  });

  it("renders side-by-side Before and After sections in split mode", () => {
    const lines: J3DiffLine[] = [
      { kind: "context", line: 12, text: "--tab-height: 24px;" },
      { kind: "remove", line: 13, text: "--scrollbar-thumb: 6px;", mark: "6px" },
      { kind: "add", line: 13, text: "--scrollbar-thumb: 4px;", mark: "4px" },
    ];
    const wrapper = mount(J3DiffView, {
      props: { lines, split: true },
    });

    expect(wrapper.classes()).toContain("j3-diff-view");
    expect(wrapper.classes()).toContain("j3-diff-view--split");
    const sections = wrapper.findAll("section.j3-diff-side");
    expect(sections).toHaveLength(2);
    expect(sections[0].find("strong").text()).toBe("Before");
    expect(sections[1].find("strong").text()).toBe("After");

    expect(sections[0].find(".j3-scroll-area-viewport").attributes("aria-label")).toBe("Before");
    expect(sections[1].find(".j3-scroll-area-viewport").attributes("aria-label")).toBe("After");

    const beforeRows = sections[0].findAll(".j3-diff-line");
    expect(beforeRows).toHaveLength(2);
    expect(beforeRows[0].classes()).toContain("j3-diff-line--context");
    expect(beforeRows[1].classes()).toContain("j3-diff-line--remove");
    expect(beforeRows[1].find("mark.j3-diff-word").text()).toBe("6px");

    const afterRows = sections[1].findAll(".j3-diff-line");
    expect(afterRows).toHaveLength(2);
    expect(afterRows[0].classes()).toContain("j3-diff-line--context");
    expect(afterRows[1].classes()).toContain("j3-diff-line--add");
    expect(afterRows[1].find("mark.j3-diff-word").text()).toBe("4px");
  });

  it("supports the custom #line slot in unified and split modes", () => {
    const lines: J3DiffLine[] = [
      { kind: "remove", line: 1, text: "old" },
      { kind: "add", line: 1, text: "new" },
    ];
    const unified = mount(J3DiffView, {
      props: { lines },
      slots: {
        line: ({ line }: { line: J3DiffLine }) => h("span", { class: "custom-slot" }, `custom:${line.text}`),
      },
    });
    expect(unified.findAll(".custom-slot").map((n) => n.text())).toEqual(["custom:old", "custom:new"]);

    const split = mount(J3DiffView, {
      props: { lines, split: true },
      slots: {
        line: ({ line }: { line: J3DiffLine }) => h("span", { class: "custom-slot" }, `split:${line.text}`),
      },
    });
    expect(split.findAll(".custom-slot").map((n) => n.text())).toEqual(["split:old", "split:new"]);
  });

  it("highlights lazily through @j3w1/ui/code while preserving word marks, skips plain languages, and falls back when unavailable", async () => {
    const calls: Array<{ code: string; lang?: string }> = [];
    setDiffHighlighter(async () => async (code, lang) => {
      calls.push({ code, lang });
      return {
        lang: lang ?? "text",
        fallback: false,
        html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">const</span><span style="color:var(--j3-code-token-constant)"> count</span><span style="color:var(--j3-code-token-keyword)"> =</span><span style="color:var(--j3-code-token-constant)"> 42</span><span style="color:var(--j3-code-foreground)">;</span></span></code></pre>',
      };
    });
    const wrapper = mount(J3DiffView, {
      props: {
        language: "js",
        lines: [
          { kind: "add", line: 1, text: "const count = 42;", mark: "42" },
        ],
      },
    });
    // Immediate synchronous render is plain text with the word mark intact.
    expect(wrapper.find(".j3-diff-text").text()).toBe("const count = 42;");
    expect(wrapper.find("mark.j3-diff-word").text()).toBe("42");

    await vi.waitFor(() => {
      expect(wrapper.findAll(".j3-diff-text span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(calls).toEqual([{ code: "const count = 42;", lang: "js" }]);
    const styled = wrapper.findAll(".j3-diff-text span[style]");
    expect(styled.some((node) => (node.attributes("style") ?? "").includes("--j3-code-token-keyword"))).toBe(true);
    expect(wrapper.find("mark.j3-diff-word").text()).toBe("42");
    expect(wrapper.findAll("mark.j3-diff-word span[style]")).toHaveLength(0);
    expect(wrapper.find(".j3-diff-text").text()).toBe("const count = 42;");
    wrapper.unmount();

    // Plain language never invokes the loader.
    const plainLoader = vi.fn(async () => null);
    setDiffHighlighter(plainLoader);
    mount(J3DiffView, {
      props: {
        language: "text",
        lines: [{ kind: "context", line: 1, text: "plain text" }],
      },
    });
    await flushAsync();
    expect(plainLoader).not.toHaveBeenCalled();

    // Unavailable highlighter falls back cleanly to plain text with mark preserved.
    setDiffHighlighter(async () => null);
    const fallback = mount(J3DiffView, {
      props: {
        language: "js",
        lines: [{ kind: "remove", line: 1, text: "const count = 1;", mark: "1" }],
      },
    });
    await flushAsync();
    expect(fallback.findAll(".j3-diff-text span[style]")).toHaveLength(0);
    expect(fallback.find("mark.j3-diff-word").text()).toBe("1");
    expect(fallback.find(".j3-diff-text").text()).toBe("const count = 1;");

    // Late registration through code-registry.ts reactively highlights already-mounted J3DiffView instances.
    registerCodeHighlighter(async (_code, lang) => ({
      lang: lang ?? "text",
      fallback: false,
      html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">const</span><span style="color:var(--j3-code-foreground)"> count = </span><span style="color:var(--j3-code-token-constant)">1</span><span style="color:var(--j3-code-foreground)">;</span></span></code></pre>',
    }));
    await vi.waitFor(() => {
      expect(fallback.findAll(".j3-diff-text span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(fallback.find("mark.j3-diff-word").text()).toBe("1");
    expect(fallback.findAll("mark.j3-diff-word span[style]")).toHaveLength(0);
    fallback.unmount();
  });

  it.each([false, true])("draws comments in italic, also inside a word mark (split: %s)", async (split) => {
    setDiffHighlighter(async () => async (_code, lang) => ({
      lang: lang ?? "text",
      fallback: false,
      html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-foreground)">run(); </span><span style="color:var(--j3-code-token-comment);font-style:italic">// old name</span></span></code></pre>',
    }));
    const wrapper = mount(J3DiffView, {
      props: { language: "ts", split, lines: [{ kind: "remove", line: 1, text: "run(); // old name", mark: "name" }] },
    });
    await vi.waitFor(() => expect(wrapper.findAll(".j3-diff-text span[style]")).toHaveLength(2), { timeout: 2000 });
    const [code, comment] = wrapper.findAll<HTMLElement>(".j3-diff-text span[style]");
    expect(code.element.style.fontStyle).toBe("");
    expect(comment.element.style.fontStyle).toBe("italic");
    expect(wrapper.get("mark.j3-diff-word i").text()).toBe("name");
    expect(wrapper.get(".j3-diff-text").text()).toBe("run(); // old name");
    wrapper.unmount();
  });

  it("clears stale syntax tokens immediately while a replacement highlight is pending and keeps heading contrast inside word marks", async () => {
    let resolveReplacement: ((result: { lang: string; fallback: boolean; html: string }) => void) | null = null;
    let callCount = 0;
    setDiffHighlighter(async () => async (_code, lang) => {
      callCount += 1;
      if (callCount === 1) {
        return {
          lang: lang ?? "js",
          fallback: false,
          html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-token-comment)">// keep old note</span></span></code></pre>',
        };
      }
      return new Promise((resolve) => {
        resolveReplacement = resolve;
      });
    });

    const wrapper = mount(J3DiffView, {
      props: {
        language: "js",
        lines: [{ kind: "remove", line: 1, text: "// keep old note", mark: "old" }],
      },
    });

    await vi.waitFor(() => {
      expect(wrapper.findAll(".j3-diff-text span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    // Muted comment tokens keep syntax colour outside <mark>, never inside <mark> (heading contrast on D-067/D-068).
    expect(wrapper.findAll(".j3-diff-text span[style]").some((n) => (n.attributes("style") ?? "").includes("--j3-code-token-comment"))).toBe(true);
    expect(wrapper.find("mark.j3-diff-word").text()).toBe("old");
    expect(wrapper.findAll("mark.j3-diff-word span[style]")).toHaveLength(0);
    expect(wrapper.find(".j3-diff-text").text()).toBe("// keep old note");

    // Replacing lines while the second highlight request is still pending clears stale tokens immediately.
    await wrapper.setProps({
      lines: [{ kind: "add", line: 1, text: "return nextValue;", mark: "nextValue" }],
    });
    expect(wrapper.find(".j3-diff-text").text()).toBe("return nextValue;");
    expect(wrapper.find("mark.j3-diff-word").text()).toBe("nextValue");
    expect(wrapper.findAll(".j3-diff-text span[style]")).toHaveLength(0);

    // Resolving the replacement highlight applies the new tokens and still keeps <mark> free of inline overrides.
    await vi.waitFor(() => {
      expect(resolveReplacement).not.toBeNull();
    }, { timeout: 2000 });
    resolveReplacement!({
      lang: "js",
      fallback: false,
      html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">return</span><span style="color:var(--j3-code-foreground)"> </span><span style="color:var(--j3-code-token-variable)">nextValue</span><span style="color:var(--j3-code-foreground)">;</span></span></code></pre>',
    });
    await vi.waitFor(() => {
      expect(wrapper.findAll(".j3-diff-text span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(wrapper.find(".j3-diff-text").text()).toBe("return nextValue;");
    expect(wrapper.find("mark.j3-diff-word").text()).toBe("nextValue");
    expect(wrapper.findAll("mark.j3-diff-word span[style]")).toHaveLength(0);
    expect(wrapper.findAll(".j3-diff-text span[style]").some((n) => (n.attributes("style") ?? "").includes("--j3-code-token-keyword"))).toBe(true);
    wrapper.unmount();
  });

  it("renders SSR HTML deterministically with plain text and default label", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3DiffView, {
            language: "js",
            lines: [
              { kind: "remove", line: 1, text: "workers = 2", mark: "2" },
              { kind: "add", line: 1, text: "workers = 4", mark: "4" },
            ],
          }),
        ),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3DiffView"');
    expect(html).toContain('aria-label="Difference"');
    expect(html).toContain("j3-diff-word--remove");
    expect(html).toContain("j3-diff-word--add");
    expect(html).toContain("workers = ");
    expect(html).toContain(">2<");
    expect(html).toContain(">4<");
  });
});

describe("J3Terminal", () => {
  it("renders strings, prompt lines, every ANSI/session tone, progress bars, blank lines, level columns and cursor", () => {
    const allTones: J3TerminalTone[] = [
      "user", "path", "branch", "dim", "skip", "sigil", "cmd", "hi",
      "add", "ok", "del", "fail", "err", "warn", "error",
      "key", "str", "num", "bool", "link",
      "bold", "italic", "underline", "inverse", "select", "strikethrough",
    ];
    const lines: J3TerminalLine[] = [
      "$ pnpm test",
      { prompt: { user: "dev@host", path: "~/app", branch: "v5" }, cmd: "git status -sb" },
      { parts: allTones.map((tone) => [tone, tone] as const) },
      { progress: 75, label: "Packing", detail: "1.4 s" },
      { blank: true },
      { level: "ok", text: "24 jobs queued" },
      { level: "warning", text: "One retry pending" },
      { level: "error", label: "Missing metadata" },
    ];
    const wrapper = mount(J3Terminal, {
      props: { lines, label: "Build output", height: 320, cursor: true },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Terminal");
    expect(wrapper.classes()).toContain("j3-terminal");
    expect(wrapper.attributes("style")).toContain("max-height: 320px");
    expect(wrapper.find(".j3-scroll-area-viewport").attributes("aria-label")).toBe("Build output");

    const rows = wrapper.findAll(".j3-terminal-line");
    // 8 lines + 1 trailing cursor prompt line
    expect(rows).toHaveLength(9);

    expect(rows[0].text()).toBe("$ pnpm test");

    expect(rows[1].find(".j3-terminal-t-user").text()).toBe("dev@host");
    expect(rows[1].find(".j3-terminal-t-path").text()).toBe("~/app");
    expect(rows[1].find(".j3-terminal-t-branch").text()).toBe("(v5)");
    expect(rows[1].find(".j3-terminal-t-sigil").text()).toBe("$");
    expect(rows[1].find(".j3-terminal-t-cmd").text()).toBe("git status -sb");

    for (const tone of allTones) {
      const span = rows[2].find(`.j3-terminal-t-${tone}`);
      expect(span.exists(), `tone ${tone}`).toBe(true);
      expect(span.text()).toBe(tone);
    }

    expect(rows[3].find(".j3-terminal-bar > i").attributes("style")).toContain("width: 75%");
    expect(rows[3].text()).toContain("Packing");
    expect(rows[3].text()).toContain("75%");
    expect(rows[3].text()).toContain("1.4 s");

    expect(rows[4].classes()).toContain("j3-terminal-line--blank");
    expect(rows[4].element.textContent).toBe("\u00a0");

    expect(rows[5].find(".j3-terminal-level").classes()).toContain("j3-terminal-level--ok");
    expect(rows[5].find(".j3-terminal-level").text()).toBe("ok");
    expect(rows[5].text()).toContain("24 jobs queued");

    expect(rows[6].find(".j3-terminal-level").classes()).toContain("j3-terminal-level--warning");
    expect(rows[7].find(".j3-terminal-level").classes()).toContain("j3-terminal-level--error");
    expect(rows[7].text()).toContain("Missing metadata");

    const cursorLine = rows[8];
    expect(cursorLine.find(".j3-terminal-cursor").attributes("aria-hidden")).toBe("true");
  });

  it("wraps with an accessible 3 px bottom indeterminate progressbar when running is set", () => {
    const wrapper = mount(J3Terminal, {
      props: {
        lines: [{ text: "Running checks…" }],
        running: "Running checks",
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Terminal");
    expect(wrapper.classes()).toContain("j3-terminal--wrap");
    expect(wrapper.classes()).toContain("j3-terminal--running");
    const bar = wrapper.find('.j3-terminal-run[role="progressbar"]');
    expect(bar.exists()).toBe(true);
    expect(bar.attributes("aria-label")).toBe("Running checks");
    expect(wrapper.find(".j3-terminal").attributes("style")).toContain("max-height: 240px");
  });

  it("supports the #line slot with line and index scope", () => {
    const wrapper = mount(J3Terminal, {
      props: { lines: ["alpha", { text: "beta" }] },
      slots: {
        line: ({ line, index }: { line: J3TerminalLine; index: number }) =>
          h("span", { class: "term-custom" }, `${index}:${typeof line === "string" ? line : line.text}`),
      },
    });
    expect(wrapper.findAll(".term-custom").map((n) => n.text())).toEqual(["0:alpha", "1:beta"]);
  });

  it("renders SSR HTML cleanly for both idle and running terminals", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3Terminal, { lines: [{ parts: [["✓ exit 0 · 1.2 s", "ok"]] }] }),
          h(J3Terminal, { lines: [{ text: "Running checks…" }], running: "Running checks" }),
        ]),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3Terminal"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-label="Running checks"');
    expect(html).toContain("j3-terminal-t-ok");
    expect(html).toContain("✓ exit 0 · 1.2 s");
  });
});
