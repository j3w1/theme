import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3Code,
  J3CopyButton,
  J3Provider,
  J3ScrollArea,
  type J3CodeTab,
} from "../src/index";
import { registerCodeHighlighter, registerCodeHighlighterLoader } from "../src/primitives/code-registry";
import { parseShikiHtmlLines } from "../src/primitives/code-highlight";

const flushAsync = async () => {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
};

const originalClipboard = navigator.clipboard;

function mockClipboard(impl: (value: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn(impl) },
  });
}

afterEach(() => {
  registerCodeHighlighterLoader(null);
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: originalClipboard,
  });
});

describe("J3Code block mode", () => {
  it("renders rest state with header strip, language prefix, label, default slot, line numbers and highlighted lines", () => {
    const wrapper = mount(J3Code, {
      props: {
        lang: "ts",
        language: "TypeScript",
        label: "dispatch.ts",
        text: "const a = 1;\nconst b = 2;\nconst c = 3;",
        lineNumbers: true,
        highlights: [2],
      },
      slots: {
        default: () => h("span", { class: "slot-extra" }, "v5"),
      },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Code");
    expect(wrapper.attributes("data-lang")).toBe("ts");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.classes()).toContain("j3-code");
    expect(wrapper.find(".j3-code-label").text()).toBe("TypeScript · dispatch.ts");
    expect(wrapper.find(".slot-extra").text()).toBe("v5");

    const lines = wrapper.findAll(".j3-code-line");
    expect(lines).toHaveLength(3);
    expect(lines[0].attributes("data-number")).toBe("1");
    expect(lines[1].attributes("data-number")).toBe("2");
    expect(lines[1].classes()).toContain("j3-code-line--highlighted");
    expect(lines[0].classes()).not.toContain("j3-code-line--highlighted");
    expect(lines[2].attributes("data-number")).toBe("3");

    // Not folded (<= 20 lines): fullscreen button present, fold controls absent.
    expect(wrapper.find(".j3-code-fold-controls").exists()).toBe(false);
    expect(wrapper.find(".j3-code-expand").exists()).toBe(false);
    expect(wrapper.find(".j3-code-screen").exists()).toBe(true);
    expect(wrapper.find(".j3-copy-button").exists()).toBe(true);
    wrapper.unmount();
  });

  it("writes the line count of a long block with a comma", () => {
    const wrapper = mount(J3Code, { props: { label: "log.txt", lang: "text", text: Array(1200).fill("ok").join("\n") } });
    expect(wrapper.find(".j3-code-fold").text()).toBe("Show all 1,200 lines");
    wrapper.unmount();
  });

  it("folds blocks over 20 lines and expands/collapses via header and footer toggles", async () => {
    const text = Array.from({ length: 25 }, (_, i) => `const line${i + 1} = ${i + 1};`).join("\n");
    const wrapper = mount(J3Code, {
      props: { label: "routes.ts", lang: "ts", text, lineNumbers: true },
    });

    expect(wrapper.classes()).toContain("j3-code--folded");
    expect(wrapper.find(".j3-code-fold").text()).toBe("Show all 25 lines");
    expect(wrapper.find(".j3-code-expand").attributes("aria-expanded")).toBe("false");
    // Collapsed expand icon uses v1.38's exact chevron path.
    expect(wrapper.find(".j3-code-expand path").attributes("d")).toBe("M4.5 6.2L8 9.8l3.5-3.6");
    // Fullscreen toggle is hidden while folded.
    expect(wrapper.find(".j3-code-screen").exists()).toBe(false);

    await wrapper.find(".j3-code-fold").trigger("click");
    expect(wrapper.classes()).not.toContain("j3-code--folded");
    expect(wrapper.find(".j3-code-fold").text()).toBe("Show less");
    expect(wrapper.find(".j3-code-expand").attributes("aria-expanded")).toBe("true");
    expect(wrapper.find(".j3-code-screen").exists()).toBe(true);

    // Header collapse toggle folds back.
    await wrapper.find(".j3-code-expand").trigger("click");
    expect(wrapper.classes()).toContain("j3-code--folded");
    expect(wrapper.find(".j3-code-fold").text()).toBe("Show all 25 lines");
    wrapper.unmount();
  });

  it("switches tabs via click and roving tabindex keyboard navigation (ArrowLeft/ArrowRight/Home/End)", async () => {
    const tabs: J3CodeTab[] = [
      { label: "Script", lang: "ts", text: "const x = 1;", highlights: [1] },
      { label: "Template", lang: "vue", text: "<section>Hi</section>" },
      { label: "Style", lang: "css", text: ".box { display: flex; }" },
    ];
    const wrapper = mount(J3Code, {
      props: { label: "Pickup.vue", language: "Vue", tabs },
      attachTo: document.body,
    });

    const buttons = wrapper.findAll('[role="tab"]');
    expect(buttons).toHaveLength(3);
    expect(buttons[0].attributes("aria-selected")).toBe("true");
    expect(buttons[0].attributes("tabindex")).toBe("0");
    expect(buttons[1].attributes("tabindex")).toBe("-1");
    expect(wrapper.attributes("data-lang")).toBe("ts");
    expect(wrapper.find("pre").attributes("role")).toBe("tabpanel");
    expect(wrapper.find(".j3-code-line").classes()).toContain("j3-code-line--highlighted");

    const tablist = wrapper.find('[role="tablist"]');
    await tablist.trigger("keydown", { key: "ArrowRight" });
    expect(buttons[1].attributes("aria-selected")).toBe("true");
    expect(buttons[1].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(buttons[1].element);
    expect(wrapper.attributes("data-lang")).toBe("vue");
    expect(wrapper.find("pre").text()).toContain("<section>Hi</section>");

    await tablist.trigger("keydown", { key: "End" });
    expect(buttons[2].attributes("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(buttons[2].element);
    expect(wrapper.attributes("data-lang")).toBe("css");

    await tablist.trigger("keydown", { key: "Home" });
    expect(buttons[0].attributes("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(buttons[0].element);

    await tablist.trigger("keydown", { key: "ArrowLeft" });
    expect(buttons[2].attributes("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(buttons[2].element);
    wrapper.unmount();
  });

  it("toggles wrap state and opens/closes native fullscreen dialog with focus restore", async () => {
    const wrapper = mount(J3Code, {
      props: { label: "config.ts", text: "export const ok = true;" },
      attachTo: document.body,
    });

    const wrapBtn = wrapper.find(".j3-code-wrap");
    expect(wrapBtn.attributes("aria-pressed")).toBe("false");
    expect(wrapper.classes()).not.toContain("j3-code--wrapped");

    await wrapBtn.trigger("click");
    expect(wrapBtn.attributes("aria-pressed")).toBe("true");
    expect(wrapper.classes()).toContain("j3-code--wrapped");

    // Open fullscreen dialog.
    const showModalSpy = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    const closeSpy = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });
    const proto = HTMLDialogElement.prototype as HTMLDialogElement;
    const prevShowModal = proto.showModal;
    const prevClose = proto.close;
    proto.showModal = showModalSpy;
    proto.close = closeSpy;
    try {
      await wrapper.find(".j3-code-screen").trigger("click");
      await flushAsync();
      const dialog = wrapper.find("dialog.j3-code--wide");
      expect(dialog.exists()).toBe(true);
      expect(dialog.attributes("open")).toBe("");
      expect(dialog.attributes("aria-label")).toBe("config.ts");
      expect(showModalSpy).toHaveBeenCalledTimes(1);
      expect(dialog.find(".j3-code-screen").attributes("aria-expanded")).toBe("true");
      expect(dialog.find(".j3-code-screen").attributes("aria-label")).toBe("Exit full screen");
      expect(document.activeElement).toBe(dialog.find(".j3-code-screen").element);

      // Cancel event closes dialog and restores focus to .j3-code-screen.
      await dialog.trigger("cancel");
      await flushAsync();
      expect(closeSpy).toHaveBeenCalledTimes(1);
      expect(dialog.attributes("open")).toBeUndefined();
      expect(wrapper.classes()).not.toContain("j3-code--wide");
      expect(document.activeElement).toBe(wrapper.find(".j3-code-screen").element);
    } finally {
      proto.showModal = prevShowModal;
      proto.close = prevClose;
      wrapper.unmount();
    }
  });

  it("forwards copy and error events from J3CopyButton and omits copy button when copyable=false", async () => {
    mockClipboard(async () => {});
    const okWrapper = mount(J3Code, {
      props: { label: "snippet.ts", text: "const copied = 1;" },
      attachTo: document.body,
    });
    await okWrapper.find(".j3-copy-button button").trigger("click");
    await flushAsync();
    expect(okWrapper.emitted("copy")).toEqual([["const copied = 1;"]]);
    expect(okWrapper.find(".j3-copy-button").classes()).toContain("j3-copy-button--copied");
    okWrapper.unmount();

    const err = new Error("denied");
    mockClipboard(async () => { throw err; });
    const failWrapper = mount(J3Code, {
      props: { label: "snippet.ts", text: "const copied = 2;" },
      attachTo: document.body,
    });
    await failWrapper.find(".j3-copy-button button").trigger("click");
    await flushAsync();
    expect(failWrapper.emitted("error")).toEqual([[err]]);
    expect(failWrapper.find(".j3-copy-button").classes()).toContain("j3-copy-button--error");
    failWrapper.unmount();

    const noCopy = mount(J3Code, {
      props: { label: "readonly.txt", text: "hello", copyable: false },
    });
    expect(noCopy.find(".j3-copy-button").exists()).toBe(false);
    noCopy.unmount();
  });

  it("highlights lazily through code-registry, skips plain languages, and prevents stale token flashes", async () => {
    let resolveSecond: ((res: { lang: string; fallback: boolean; html: string }) => void) | null = null;
    let calls = 0;
    registerCodeHighlighter(async (_code, lang) => {
      calls += 1;
      if (calls === 1) {
        return {
          lang: lang ?? "ts",
          fallback: false,
          html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">const</span><span style="color:var(--j3-code-foreground)"> first = </span><span style="color:var(--j3-code-token-constant)">1</span><span style="color:var(--j3-code-foreground)">;</span></span></code></pre>',
        };
      }
      return new Promise((resolve) => {
        resolveSecond = resolve;
      });
    });

    const wrapper = mount(J3Code, {
      props: {
        label: "race.ts",
        tabs: [
          { label: "One", lang: "ts", text: "const first = 1;" },
          { label: "Two", lang: "ts", text: "return second;" },
        ],
      },
    });

    // Synchronous initial render is plain text immediately.
    expect(wrapper.find(".j3-code-line").text()).toBe("const first = 1;");

    await vi.waitFor(() => {
      expect(wrapper.findAll(".j3-code-line span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(wrapper.findAll(".j3-code-line span[style]").some((n) => (n.attributes("style") ?? "").includes("--j3-code-token-keyword"))).toBe(true);

    // Switching tabs clears stale tokens immediately while second highlight is pending.
    await wrapper.findAll('[role="tab"]')[1].trigger("click");
    expect(wrapper.find(".j3-code-line").text()).toBe("return second;");
    expect(wrapper.findAll(".j3-code-line span[style]")).toHaveLength(0);

    await vi.waitFor(() => {
      expect(resolveSecond).not.toBeNull();
    }, { timeout: 2000 });
    resolveSecond!({
      lang: "ts",
      fallback: false,
      html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">return</span><span style="color:var(--j3-code-foreground)"> second;</span></span></code></pre>',
    });

    await vi.waitFor(() => {
      expect(wrapper.findAll(".j3-code-line span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(wrapper.find(".j3-code-line").text()).toBe("return second;");
    wrapper.unmount();

    // Plain language never calls highlighter.
    const spy = vi.fn(async () => ({ lang: "text", fallback: true, html: "" }));
    registerCodeHighlighter(spy);
    const plain = mount(J3Code, {
      props: { label: "note.txt", lang: "text", text: "plain output" },
    });
    await flushAsync();
    expect(spy).not.toHaveBeenCalled();
    expect(plain.findAll(".j3-code-line span[style]")).toHaveLength(0);
    plain.unmount();
  });
});

describe("J3Code inline mode", () => {
  it("inserts <wbr> breaks after / . _ - and copies on click/Enter/Space with top-layer popup and live region", async () => {
    mockClipboard(async () => {});
    const wrapper = mount(J3Code, {
      props: { inline: true, text: "packages/ui/src/code_chip-1.ts" },
      attachTo: document.body,
    });

    expect(wrapper.element.tagName).toBe("CODE");
    expect(wrapper.classes()).toContain("j3-code");
    expect(wrapper.classes()).toContain("j3-code--inline");
    expect(wrapper.attributes("role")).toBe("button");
    expect(wrapper.attributes("tabindex")).toBe("0");
    expect(wrapper.attributes("data-path")).toBe("true");
    expect(wrapper.findAll("wbr").length).toBeGreaterThanOrEqual(5);
    expect(wrapper.text()).toBe("packages/ui/src/code_chip-1.ts");

    await wrapper.trigger("click");
    await flushAsync();
    expect(wrapper.emitted("copy")).toEqual([["packages/ui/src/code_chip-1.ts"]]);

    const popup = document.body.querySelector(".j3-code--copy-result");
    expect(popup).not.toBeNull();
    expect(popup?.textContent).toContain("Copied");
    expect(popup?.getAttribute("data-result")).toBe("success");

    // Scrolling hides the popup immediately.
    window.dispatchEvent(new Event("scroll"));
    await flushAsync();
    expect(document.body.querySelector(".j3-code--copy-result")).toBeNull();

    // Keyboard Enter also copies and clears pointer-focus marker.
    await wrapper.trigger("pointerdown", { clientX: 10, clientY: 10 });
    expect(wrapper.attributes("data-pointer-focus")).toBe("");
    await wrapper.trigger("keydown", { key: "Enter" });
    await flushAsync();
    expect(wrapper.attributes("data-pointer-focus")).toBeUndefined();
    expect(wrapper.emitted("copy")).toHaveLength(2);

    // Keyboard Space copies.
    await wrapper.trigger("keydown", { key: " " });
    await flushAsync();
    expect(wrapper.emitted("copy")).toHaveLength(3);
    wrapper.unmount();
  });

  it("shows Copy failed popup on error, respects reduced motion, and does not copy on drag-select", async () => {
    const err = new Error("blocked");
    mockClipboard(async () => { throw err; });
    const wrapper = mount(
      {
        render: () =>
          h(J3Provider, { motion: "reduce" }, () =>
            h(J3Code, { inline: true, text: "collect(1)" }),
          ),
      },
      { attachTo: document.body },
    );

    const chip = wrapper.find("code.j3-code--inline");

    // Drag > 4px does NOT trigger copy.
    await chip.trigger("pointerdown", { clientX: 10, clientY: 10 });
    await chip.trigger("click", { detail: 1, clientX: 30, clientY: 10 });
    await flushAsync();
    expect(document.body.querySelector(".j3-code--copy-result")).toBeNull();

    // Single click triggers copy failure popup with reduced-motion flag.
    await chip.trigger("pointerdown", { clientX: 10, clientY: 10 });
    await chip.trigger("click", { detail: 1, clientX: 11, clientY: 10 });
    await flushAsync();
    const popup = document.body.querySelector(".j3-code--copy-result");
    expect(popup).not.toBeNull();
    expect(popup?.textContent).toContain("Copy failed");
    expect(popup?.getAttribute("data-result")).toBe("error");
    expect(popup?.getAttribute("data-reduced")).toBe("true");
    wrapper.unmount();
  });

  it("never copies inside a/button or when paired with an adjacent J3CopyButton", async () => {
    const write = vi.fn(async () => {});
    mockClipboard(write);

    const inLink = mount(
      {
        render: () => h("a", { href: "#x" }, [h(J3Code, { inline: true, text: "count" })]),
      },
      { attachTo: document.body },
    );
    await flushAsync();
    const linkChip = inLink.find("code.j3-code--inline");
    expect(linkChip.attributes("role")).toBeUndefined();
    expect(linkChip.attributes("tabindex")).toBeUndefined();
    await linkChip.trigger("click");
    await flushAsync();
    expect(write).not.toHaveBeenCalled();
    inLink.unmount();

    const paired = mount(
      {
        render: () =>
          h("div", [
            h(J3Code, { inline: true, text: "token-name" }),
            h(J3CopyButton, { text: "token-name", label: "Copy token" }),
          ]),
      },
      { attachTo: document.body },
    );
    await flushAsync();
    const pairedChip = paired.find("code.j3-code--inline");
    expect(pairedChip.attributes("role")).toBeUndefined();
    expect(pairedChip.attributes("tabindex")).toBeUndefined();
    await pairedChip.trigger("click");
    await flushAsync();
    expect(write).not.toHaveBeenCalled();
    paired.unmount();
  });

  it("renders SSR HTML deterministically for block and inline J3Code", async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () => [
          h(J3Code, {
            lang: "ts",
            language: "TypeScript",
            label: "ssr.ts",
            text: "const ssr = true;",
            lineNumbers: true,
          }),
          h(J3Code, { inline: true, text: "packages/ui/src/index.ts" }),
        ]),
      ).use(UI),
    );
    expect(html).toContain('data-j3-cmp="J3Code"');
    expect(html).toContain("<span>TypeScript · </span>ssr.ts");
    expect(html).toContain("const ssr = true;");
    expect(html).toContain("j3-code--inline");
    expect(html).toContain("<wbr>");
  });

  it("auto-dismisses the inline copy popup after 1.2s hold + fades and keeps only one popup at a time", async () => {
    vi.useFakeTimers();
    mockClipboard(async () => {});
    const wrapper = mount(
      {
        render: () =>
          h("div", [
            h(J3Code, { inline: true, text: "first-token" }),
            h(J3Code, { inline: true, text: "second-token" }),
          ]),
      },
      { attachTo: document.body },
    );

    const chips = wrapper.findAll("code.j3-code--inline");
    await chips[0].trigger("click");
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(document.body.querySelectorAll(".j3-code--copy-result")).toHaveLength(1);

    // Clicking a second chip replaces the first popup (never two popups at once).
    await chips[1].trigger("click");
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(document.body.querySelectorAll(".j3-code--copy-result")).toHaveLength(1);

    // After 1200ms hold + 2 * 100ms motion-fast = 1400ms, the popup dismisses.
    vi.advanceTimersByTime(1450);
    await Promise.resolve();
    expect(document.body.querySelectorAll(".j3-code--copy-result")).toHaveLength(0);
    wrapper.unmount();
  });

  it("wires lazy code-registry registration to mounted J3Code and keeps Shiki 100% out of dist/index.js", async () => {
    const wrapper = mount(J3Code, {
      props: {
        lang: "ts",
        label: "shiki.ts",
        text: "const count: number = 18;",
      },
    });
    // Without a registered highlighter, renders plain text immediately.
    expect(wrapper.findAll(".j3-code-line span[style]")).toHaveLength(0);
    expect(wrapper.find(".j3-code-line").text()).toBe("const count: number = 18;");

    // Late registration through code-registry reactively highlights already-mounted J3Code.
    registerCodeHighlighter(async (_code, lang) => ({
      lang: lang ?? "ts",
      fallback: false,
      html: '<pre class="shiki j3w1-css-vars"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">const</span><span style="color:var(--j3-code-foreground)"> count</span><span style="color:var(--j3-code-token-operator)">:</span><span style="color:var(--j3-code-token-type)"> number</span><span style="color:var(--j3-code-token-operator)"> =</span><span style="color:var(--j3-code-token-constant)"> 18</span><span style="color:var(--j3-code-token-operator)">;</span></span></code></pre>',
    }));

    await vi.waitFor(() => {
      expect(wrapper.findAll(".j3-code-line span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    const styles = wrapper.findAll(".j3-code-line span[style]").map((n) => n.attributes("style") ?? "");
    expect(styles.some((s) => s.includes("--j3-code-token-keyword"))).toBe(true);
    expect(styles.some((s) => s.includes("--j3-code-token-constant"))).toBe(true);
    expect(wrapper.find(".j3-code-line").text()).toBe("const count: number = 18;");
    wrapper.unmount();

    const distIndex = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist/index.js");
    if (existsSync(distIndex)) {
      const bundle = readFileSync(distIndex, "utf8");
      expect(bundle).not.toMatch(/shiki/i);
      expect(bundle).toContain("J3Code");
    }
  });

  it("handles shrinking tabs, fullscreen unmount/folded-exit fallback, inline toggle dismissal, and out-of-range entities", async () => {
    // 1. Malformed numeric HTML entities in Shiki output never throw RangeError.
    const parsed = parseShikiHtmlLines(
      '<pre><code><span class="line"><span>&#x110000; &#9999999; &#65;</span></span></code></pre>',
      ["&#x110000; &#9999999; A"],
    );
    expect(parsed).not.toBeNull();
    expect(parsed?.[0]?.[0]?.text).toBe("&#x110000; &#9999999; A");

    // 2. Tab removal focus recovery: end shrink, middle removal, final removal, and short-panel tabindex.
    const tabsWrapper = mount(J3Code, {
      props: {
        label: "tabs.ts",
        tabs: [
          { label: "One", lang: "ts", text: "const a = 1;" },
          { label: "Two", lang: "ts", text: "const b = 2;" },
          { label: "Three", lang: "ts", text: "const c = 3;" },
        ],
      },
      attachTo: document.body,
    });
    const tab3 = tabsWrapper.findAll('[role="tab"]')[2];
    (tab3.element as HTMLElement).focus();
    await tab3.trigger("click");
    expect(tabsWrapper.find(".j3-code-line").text()).toBe("const c = 3;");

    // Verify ARIA tab-to-panel linkage and focusable short tabpanel.
    const prePanel = tabsWrapper.find("pre");
    expect(prePanel.attributes("role")).toBe("tabpanel");
    expect(prePanel.attributes("id")).toBeTruthy();
    expect(prePanel.attributes("tabindex")).toBe("0");
    expect(tab3.attributes("aria-controls")).toBe(prePanel.attributes("id"));
    expect(prePanel.attributes("aria-labelledby")).toBe(tab3.attributes("id"));

    // End removal: [One, Two, Three] -> [One, Two] clamps to Two (not One) and keeps focus on Two.
    await tabsWrapper.setProps({
      tabs: [
        { label: "One", lang: "ts", text: "const a = 1;" },
        { label: "Two", lang: "ts", text: "const b = 2;" },
      ],
    });
    await flushAsync();
    let survivingTabs = tabsWrapper.findAll('[role="tab"]');
    expect(survivingTabs).toHaveLength(2);
    expect(survivingTabs[0].attributes("aria-selected")).toBe("false");
    expect(survivingTabs[1].attributes("aria-selected")).toBe("true");
    expect(tabsWrapper.find(".j3-code-line").text()).toBe("const b = 2;");
    expect(document.activeElement).toBe(survivingTabs[1].element);
    expect(prePanel.attributes("aria-labelledby")).toBe(survivingTabs[1].attributes("id"));

    // Middle removal: [One, Two, Three] with Two selected & focused -> [One, Three] focuses Three.
    await tabsWrapper.setProps({
      tabs: [
        { label: "One", lang: "ts", text: "const a = 1;" },
        { label: "Two", lang: "ts", text: "const b = 2;" },
        { label: "Three", lang: "ts", text: "const c = 3;" },
      ],
    });
    await flushAsync();
    const midTab = tabsWrapper.findAll('[role="tab"]')[1];
    (midTab.element as HTMLElement).focus();
    await midTab.trigger("click");
    await tabsWrapper.setProps({
      tabs: [
        { label: "One", lang: "ts", text: "const a = 1;" },
        { label: "Three", lang: "ts", text: "const c = 3;" },
      ],
    });
    await flushAsync();
    survivingTabs = tabsWrapper.findAll('[role="tab"]');
    expect(survivingTabs[1].text()).toBe("Three");
    expect(survivingTabs[1].attributes("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(survivingTabs[1].element);

    // Leading removal: [One, Two, Three] with Two selected & focused -> [Two, Three] keeps Two selected at index 0 & focused.
    await tabsWrapper.setProps({
      tabs: [
        { label: "One", lang: "ts", text: "const a = 1;" },
        { label: "Two", lang: "ts", text: "const b = 2;" },
        { label: "Three", lang: "ts", text: "const c = 3;" },
      ],
    });
    await flushAsync();
    const leadMidTab = tabsWrapper.findAll('[role="tab"]')[1];
    (leadMidTab.element as HTMLElement).focus();
    await leadMidTab.trigger("click");
    await tabsWrapper.setProps({
      tabs: [
        { label: "Two", lang: "ts", text: "const b = 2;" },
        { label: "Three", lang: "ts", text: "const c = 3;" },
      ],
    });
    await flushAsync();
    survivingTabs = tabsWrapper.findAll('[role="tab"]');
    expect(survivingTabs[0].text()).toBe("Two");
    expect(survivingTabs[0].attributes("aria-selected")).toBe("true");
    expect(survivingTabs[0].attributes("tabindex")).toBe("0");
    expect(tabsWrapper.find(".j3-code-line").text()).toBe("const b = 2;");
    expect(document.activeElement).toBe(survivingTabs[0].element);

    // Final tab removal: removing all tabs hands focus to the wrap button instead of dropping to body.
    await tabsWrapper.setProps({ tabs: [] });
    await flushAsync();
    expect(tabsWrapper.findAll('[role="tab"]')).toHaveLength(0);
    expect(document.activeElement).toBe(tabsWrapper.find(".j3-code-wrap").element);
    tabsWrapper.unmount();

    // 3. Unmounting, inline switch, native close, and stateful slot + scroll preservation across fullscreen.
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    const closeDialog = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });
    const proto = HTMLDialogElement.prototype;
    const origShow = proto.showModal;
    const origClose = proto.close;
    proto.showModal = showModal;
    proto.close = closeDialog;
    try {
      const fullWrapper = mount(J3Code, {
        props: { label: "wide.ts", lang: "ts", text: "const wide = true;" },
        attachTo: document.body,
      });
      await fullWrapper.find(".j3-code-screen").trigger("click");
      await flushAsync();
      expect(showModal).toHaveBeenCalledTimes(1);
      fullWrapper.unmount();
      expect(closeDialog).toHaveBeenCalledTimes(1);

      // Switching to inline while fullscreen closes & clears full so returning to block renders a visible closed state.
      const toggleFullWrapper = mount(J3Code, {
        props: { label: "switch.ts", lang: "ts", text: "const x = 1;" },
        attachTo: document.body,
      });
      await toggleFullWrapper.find(".j3-code-screen").trigger("click");
      await flushAsync();
      expect(toggleFullWrapper.find("dialog.j3-code--wide").attributes("open")).toBe("");
      await toggleFullWrapper.setProps({ inline: true });
      await flushAsync();
      expect(toggleFullWrapper.element.tagName).toBe("CODE");
      await toggleFullWrapper.setProps({ inline: false });
      await flushAsync();
      expect(toggleFullWrapper.element.tagName).toBe("DIV");
      expect(toggleFullWrapper.find("dialog.j3-code--wide").attributes("open")).toBeUndefined();
      expect(toggleFullWrapper.find(".j3-code-bar").exists()).toBe(true);
      toggleFullWrapper.unmount();

      // Stateful header-slot (including its own J3ScrollArea + <input>) and code viewport scroll survive fullscreen entry and native dialog close even when display:none zeroes DOM scrollTop before close fires.
      const statefulWrapper = mount(J3Code, {
        props: { label: "native.ts", lang: "ts", text: "const y = 2;" },
        slots: {
          default: () => [
            h(J3ScrollArea, { label: "Header rail", horizontal: true }, () => h("span", "header-rail")),
            h("input", { class: "slot-filter", type: "text" }),
          ],
        },
        attachTo: document.body,
      });
      const slotInputBefore = statefulWrapper.find<HTMLInputElement>(".slot-filter").element;
      slotInputBefore.value = "unsaved-draft";
      const viewports = statefulWrapper.findAll<HTMLElement>(".j3-scroll-area-viewport");
      expect(viewports.length).toBeGreaterThanOrEqual(2);
      const headerViewport = viewports[0].element;
      const codeViewportEl = viewports[viewports.length - 1].element;
      headerViewport.scrollTop = 99;
      codeViewportEl.scrollTop = 42;
      codeViewportEl.scrollLeft = 17;
      codeViewportEl.dispatchEvent(new Event("scroll"));

      await statefulWrapper.find(".j3-code-screen").trigger("click");
      await flushAsync();
      const dialogNode = statefulWrapper.find("dialog.j3-code--wide");
      expect(dialogNode.attributes("open")).toBe("");
      expect(dialogNode.find<HTMLInputElement>(".slot-filter").element).toBe(slotInputBefore);
      expect(slotInputBefore.value).toBe("unsaved-draft");
      expect(codeViewportEl.scrollTop).toBe(42);
      expect(codeViewportEl.scrollLeft).toBe(17);

      // Update scroll while open in fullscreen, then simulate real browser native close (open removed -> display:none zeroes scrollTop/Left BEFORE close event fires).
      codeViewportEl.scrollTop = 64;
      codeViewportEl.scrollLeft = 23;
      codeViewportEl.dispatchEvent(new Event("scroll"));

      // First verify a stale close event while dialog.open is still true (same-tick close->reopen) is ignored.
      dialogNode.element.dispatchEvent(new Event("close"));
      await flushAsync();
      expect(dialogNode.attributes("open")).toBe("");
      expect(dialogNode.find<HTMLInputElement>(".slot-filter").element).toBe(slotInputBefore);

      dialogNode.element.removeAttribute("open");
      codeViewportEl.scrollTop = 0;
      codeViewportEl.scrollLeft = 0;
      dialogNode.element.dispatchEvent(new Event("close"));
      await flushAsync();
      expect(statefulWrapper.find<HTMLInputElement>(".slot-filter").element).toBe(slotInputBefore);
      expect(slotInputBefore.value).toBe("unsaved-draft");
      expect(codeViewportEl.scrollTop).toBe(64);
      expect(codeViewportEl.scrollLeft).toBe(23);
      expect(document.activeElement).toBe(statefulWrapper.find(".j3-code-screen").element);
      statefulWrapper.unmount();

      // 4. Exiting fullscreen when long code was folded focuses a visible fallback control.
      const longText = Array.from({ length: 24 }, (_, i) => `const line${i + 1} = ${i + 1};`).join("\n");
      const foldWrapper = mount(J3Code, {
        props: { label: "long.ts", lang: "ts", text: longText },
        attachTo: document.body,
      });
      await foldWrapper.find(".j3-code-expand").trigger("click");
      await foldWrapper.find(".j3-code-screen").trigger("click");
      await flushAsync();
      await foldWrapper.find(".j3-code-screen").trigger("click");
      await flushAsync();
      expect(document.activeElement).toBe(foldWrapper.find(".j3-code-screen").element);
      foldWrapper.unmount();
    } finally {
      proto.showModal = origShow;
      proto.close = origClose;
    }

    // 5. Switching inline from true to false dismisses an active inline copy popup.
    mockClipboard(async () => {});
    const modeWrapper = mount(J3Code, {
      props: { inline: true, text: "npm test" },
      attachTo: document.body,
    });
    await modeWrapper.trigger("click");
    await flushAsync();
    expect(document.body.querySelector(".j3-code--copy-result")).not.toBeNull();
    await modeWrapper.setProps({ inline: false, label: "cmd.sh" });
    await flushAsync();
    expect(document.body.querySelector(".j3-code--copy-result")).toBeNull();
    modeWrapper.unmount();

    // 6. Inline mode highlights props.text even when tabs remain set on the component.
    registerCodeHighlighter(async (code) => ({
      lang: "ts",
      fallback: false,
      html: `<pre class="shiki"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">${code}</span></span></code></pre>`,
    }));
    const inlineTabsWrapper = mount(J3Code, {
      props: {
        inline: true,
        lang: "ts",
        text: "const inlineVal = 1;",
        tabs: [{ label: "Tab", lang: "ts", text: "const tabVal = 2;" }],
      },
    });
    await vi.waitFor(() => {
      expect(inlineTabsWrapper.findAll("span[style]").length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(inlineTabsWrapper.text()).toBe("const inlineVal = 1;");
    inlineTabsWrapper.unmount();

    // 7. Nested J3CopyButton toggled inside a sibling wrapper keeps inline interactivity in sync.
    const showNestedCopy = (await import("vue")).ref(false);
    const nestedWrapper = mount(
      {
        components: { J3Code, J3CopyButton },
        setup: () => ({ showNestedCopy }),
        template: `<div><J3Code inline text="token-123" /><span class="wrap"><J3CopyButton v-if="showNestedCopy" text="token-123" /></span></div>`,
      },
      { attachTo: document.body },
    );
    await flushAsync();
    expect(nestedWrapper.find("code.j3-code--inline").attributes("role")).toBe("button");
    showNestedCopy.value = true;
    await flushAsync();
    expect(nestedWrapper.find("code.j3-code--inline").attributes("role")).toBeUndefined();
    showNestedCopy.value = false;
    await flushAsync();
    expect(nestedWrapper.find("code.j3-code--inline").attributes("role")).toBe("button");
    nestedWrapper.unmount();

    // 8. Aborting popup during pending clipboard write still emits @copy once writeText settles.
    let resolveWrite: (() => void) | null = null;
    mockClipboard(() => new Promise<void>((resolve) => { resolveWrite = resolve; }));
    const pendingWrapper = mount(J3Code, {
      props: { inline: true, text: "pending-copy" },
      attachTo: document.body,
    });
    const clickPromise = pendingWrapper.trigger("click");
    await Promise.resolve();
    window.dispatchEvent(new Event("scroll"));
    resolveWrite!();
    await clickPromise;
    await flushAsync();
    expect(pendingWrapper.emitted("copy")).toEqual([["pending-copy"]]);
    expect(document.body.querySelector(".j3-code--copy-result")).toBeNull();
    pendingWrapper.unmount();

    // 9. Fallthrough attributes absent at mount stay reactive when added later on block and inline J3Code (a5.1, a6.1).
    const vue = await import("vue");
    const dynBlockExtra = vue.ref<Record<string, string>>({});
    const dynBlockWrapper = mount(
      {
        components: { J3Code },
        setup: () => ({ dynBlockExtra }),
        template: `<J3Code label="block.ts" lang="ts" text="const a = 1;" v-bind="dynBlockExtra" />`,
      },
      { attachTo: document.body },
    );
    expect(dynBlockWrapper.find(".j3-code").attributes("aria-describedby")).toBeUndefined();
    dynBlockExtra.value = { "aria-describedby": "block-hint" };
    await flushAsync();
    expect(dynBlockWrapper.find(".j3-code").attributes("aria-describedby")).toBe("block-hint");
    dynBlockWrapper.unmount();

    const dynInlineExtra = vue.ref<Record<string, string>>({});
    const dynInlineWrapper = mount(
      {
        components: { J3Code },
        setup: () => ({ dynInlineExtra }),
        template: `<J3Code inline text="chip-val" v-bind="dynInlineExtra" />`,
      },
      { attachTo: document.body },
    );
    expect(dynInlineWrapper.find("code.j3-code--inline").attributes("id")).toBeUndefined();
    dynInlineExtra.value = { id: "late-chip-id" };
    await flushAsync();
    expect(dynInlineWrapper.find("code.j3-code--inline").attributes("id")).toBe("late-chip-id");
    dynInlineWrapper.unmount();

    // 10. Reordering tabs restores focus if DOM patching dropped it, without overriding deliberate parent focus transfers (a5.2, a6.2).
    const reorderTabs = vue.ref([
      { label: "A", lang: "ts", text: "const a = 1;" },
      { label: "B", lang: "ts", text: "const b = 2;" },
      { label: "C", lang: "ts", text: "const c = 3;" },
    ]);
    let moveFocusToSibling = false;
    const reorderWrapper = mount(
      {
        components: { J3Code },
        setup() {
          const sibling = vue.ref<HTMLButtonElement | null>(null);
          vue.onUpdated(() => {
            if (moveFocusToSibling) sibling.value?.focus();
          });
          return { reorderTabs, sibling };
        },
        template: `<div><J3Code label="Reorder.vue" :tabs="reorderTabs" /><button ref="sibling" type="button" class="sibling-btn">Next</button></div>`,
      },
      { attachTo: document.body },
    );
    const tabB = reorderWrapper.findAll<HTMLButtonElement>(".j3-code-tab")[1];
    await tabB.trigger("click");
    tabB.element.focus();
    expect(document.activeElement).toBe(tabB.element);
    // Simulate a real browser dropping focus to document.body when Vue moves the focused tab via insertBefore.
    const tablistEl = reorderWrapper.find<HTMLElement>(".j3-code-tabs").element;
    const origInsertBefore = tablistEl.insertBefore.bind(tablistEl);
    tablistEl.insertBefore = function <T extends Node>(node: T, child: Node | null): T {
      const moved = origInsertBefore(node, child);
      if ((document.activeElement as Node | null) === node) (node as unknown as HTMLElement).blur();
      return moved;
    };
    reorderTabs.value = [reorderTabs.value[1], reorderTabs.value[0], reorderTabs.value[2]];
    await flushAsync();
    const reorderedActive = reorderWrapper.find<HTMLButtonElement>('.j3-code-tab[aria-selected="true"]');
    expect(reorderedActive.text()).toBe("B");
    expect(document.activeElement).toBe(reorderedActive.element);

    // When a parent onUpdated hook deliberately moves focus to an adjacent control during reorder, J3Code must not steal it back.
    moveFocusToSibling = true;
    reorderTabs.value = [reorderTabs.value[1], reorderTabs.value[0], reorderTabs.value[2]];
    await flushAsync();
    const siblingBtn = reorderWrapper.find<HTMLButtonElement>(".sibling-btn").element;
    expect(document.activeElement).toBe(siblingBtn);
    reorderWrapper.unmount();

    // 11. Native dialog.close() restores the live scroll offset even when no scroll event fired after the last change (a5.3).
    const origShowA5 = proto.showModal;
    const origCloseA5 = proto.close;
    try {
      proto.showModal = function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      };
      proto.close = function (this: HTMLDialogElement) {
        const vp = this.querySelector<HTMLElement>(".j3-code-scroll > .j3-scroll-area-viewport");
        this.removeAttribute("open");
        if (vp) {
          vp.scrollTop = 0;
          vp.scrollLeft = 0;
        }
        this.dispatchEvent(new Event("close"));
      };
      const raceWrapper = mount(J3Code, {
        props: { label: "race.ts", lang: "ts", text: "const wide = '" + "x".repeat(120) + "';" },
        attachTo: document.body,
      });
      await raceWrapper.find(".j3-code-screen").trigger("click");
      await flushAsync();
      const dlg = raceWrapper.find<HTMLDialogElement>("dialog.j3-code--wide").element;
      const vp = dlg.querySelector<HTMLElement>(".j3-code-scroll > .j3-scroll-area-viewport")!;
      vp.scrollLeft = 12;
      vp.dispatchEvent(new Event("scroll"));
      // Scroll to 40 and close natively BEFORE any new scroll event is dispatched.
      vp.scrollLeft = 40;
      dlg.close();
      await flushAsync();
      expect(vp.scrollLeft).toBe(40);
      raceWrapper.unmount();
    } finally {
      proto.showModal = origShowA5;
      proto.close = origCloseA5;
    }

    // 12. Removing an inner shadow host from an outer ShadowRoot dismisses an active inline copy popup (a5.6).
    mockClipboard(async () => {});
    const outerHost = document.createElement("div");
    document.body.appendChild(outerHost);
    const outerShadow = outerHost.attachShadow({ mode: "open" });
    const innerHost = document.createElement("div");
    outerShadow.appendChild(innerHost);
    const innerShadow = innerHost.attachShadow({ mode: "open" });
    const mountPoint = document.createElement("div");
    innerShadow.appendChild(mountPoint);
    const shadowWrapper = mount(J3Code, {
      props: { inline: true, text: "nested-shadow-chip" },
      attachTo: mountPoint,
    });
    await shadowWrapper.find("code.j3-code--inline").trigger("click");
    await flushAsync();
    expect(innerShadow.querySelector(".j3-code--copy-result")).not.toBeNull();
    innerHost.remove();
    await flushAsync();
    expect(innerShadow.querySelector(".j3-code--copy-result")).toBeNull();
    shadowWrapper.unmount();
    outerHost.remove();
  });
});
