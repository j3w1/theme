import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import UI, { J3Code, J3Provider, J3Status } from "../src/index";
import * as mainEntry from "../src/index";
import { J3ExampleFrame } from "../src/docs";
import { registerCodeHighlighter, registerCodeHighlighterLoader } from "../src/primitives/code-registry";

const SAMPLE_CODE = '<J3Status state="ok" label="Delivered" />';

describe("J3ExampleFrame", () => {
  it("renders collapsed by default with fallback stage text and hidden source panel", () => {
    const wrapper = mount(J3ExampleFrame, {
      props: { code: SAMPLE_CODE },
    });

    const root = wrapper.find(".j3-example-frame");
    expect(root.exists()).toBe(true);
    expect(root.attributes("data-j3-cmp")).toBe("J3ExampleFrame");
    expect(root.attributes("data-j3-selectable")).toBe("true");

    // Default slot fallback is a direct <span>Live example</span> (v1.38 docs-kit.js:35).
    const firstChild = root.element.firstElementChild;
    expect(firstChild?.tagName).toBe("SPAN");
    expect(firstChild?.textContent).toBe("Live example");

    const toggle = wrapper.find("button.j3-example-frame-toggle");
    expect(toggle.exists()).toBe(true);
    expect(toggle.text()).toBe("Show code");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(toggle.attributes("data-j3-selectable")).toBe("false");
    expect(toggle.find('[data-j3-cmp="J3Icon"]').exists()).toBe(true);

    // Playground link is omitted when playground prop is unset.
    expect(wrapper.find("a.j3-example-frame-link").exists()).toBe(false);

    // Source panel stays in the DOM hidden via display: none (v-show) and is linked via aria-controls.
    const codePanel = wrapper.find(".j3-example-frame-code");
    expect(codePanel.exists()).toBe(true);
    expect(codePanel.attributes("id")).toBeTruthy();
    expect(toggle.attributes("aria-controls")).toBe(codePanel.attributes("id"));
    expect((codePanel.element as HTMLElement).style.display).toBe("none");

    // Default source slot renders J3Code with lang="vue" and text from code prop.
    const j3Code = codePanel.find('[data-j3-cmp="J3Code"]');
    expect(j3Code.exists()).toBe(true);
    expect(j3Code.attributes("data-lang")).toBe("vue");
    expect(j3Code.text()).toContain(SAMPLE_CODE);
  });

  it("renders expanded when expanded prop is true and syncs reactively when expanded changes", async () => {
    const wrapper = mount(J3ExampleFrame, {
      props: { code: SAMPLE_CODE, expanded: true },
    });

    const toggle = wrapper.find("button.j3-example-frame-toggle");
    const codePanel = wrapper.find(".j3-example-frame-code");
    expect(toggle.text()).toBe("Hide code");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    expect((codePanel.element as HTMLElement).style.display).toBe("");

    await wrapper.setProps({ expanded: false });
    expect(toggle.text()).toBe("Show code");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect((codePanel.element as HTMLElement).style.display).toBe("none");

    await wrapper.setProps({ expanded: true });
    expect(toggle.text()).toBe("Hide code");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    expect((codePanel.element as HTMLElement).style.display).toBe("");
  });

  it("toggles source visibility, aria-expanded, button label, and emits toggle payload", async () => {
    const wrapper = mount(J3ExampleFrame, {
      props: { code: SAMPLE_CODE },
    });

    const toggle = wrapper.find("button.j3-example-frame-toggle");
    const codePanel = wrapper.find(".j3-example-frame-code");

    await toggle.trigger("click");
    expect(toggle.text()).toBe("Hide code");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    expect((codePanel.element as HTMLElement).style.display).toBe("");
    expect(wrapper.emitted("toggle")).toEqual([[true]]);

    await toggle.trigger("click");
    expect(toggle.text()).toBe("Show code");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect((codePanel.element as HTMLElement).style.display).toBe("none");
    expect(wrapper.emitted("toggle")).toEqual([[true], [false]]);
  });

  it("renders custom default slot content and custom source slot override", () => {
    const wrapper = mount(J3ExampleFrame, {
      props: { code: SAMPLE_CODE, expanded: true },
      slots: {
        default: () => h("div", { class: "custom-stage" }, [h(J3Status, { state: "ok", label: "Delivered" })]),
        source: () => h("pre", { class: "custom-source" }, "custom markup"),
      },
    });

    expect(wrapper.find(".custom-stage").exists()).toBe(true);
    expect(wrapper.text()).not.toContain("Live example");
    expect(wrapper.find(".j3-example-frame-code .custom-source").text()).toBe("custom markup");
    expect(wrapper.find('[data-j3-cmp="J3Code"]').exists()).toBe(false);
  });

  it("normalizes playground hash links and omits the link when empty or bare #", async () => {
    const wrapper = mount(J3ExampleFrame, {
      props: { playground: "playground-j3status" },
    });

    let link = wrapper.find("a.j3-example-frame-link");
    expect(link.exists()).toBe(true);
    expect(link.attributes("href")).toBe("#playground-j3status");
    expect(link.text()).toBe("Open in Playground");
    expect(link.find(".j3-example-frame-arrow").exists()).toBe(true);

    await wrapper.setProps({ playground: "#playground-j3button" });
    link = wrapper.find("a.j3-example-frame-link");
    expect(link.attributes("href")).toBe("#playground-j3button");

    await wrapper.setProps({ playground: "" });
    expect(wrapper.find("a.j3-example-frame-link").exists()).toBe(false);

    await wrapper.setProps({ playground: "#" });
    expect(wrapper.find("a.j3-example-frame-link").exists()).toBe(false);

    await wrapper.setProps({ playground: "   " });
    expect(wrapper.find("a.j3-example-frame-link").exists()).toBe(false);
  });

  it("honours selectable prop and J3Provider scope, forwards to default J3Code, and keeps toggle non-selectable", () => {
    const disabledOnDefault = mount(() =>
      h(J3Provider, null, () =>
        h(J3ExampleFrame, { code: SAMPLE_CODE, expanded: true, selectable: false }),
      ),
    );
    expect(disabledOnDefault.find(".j3-example-frame").attributes("data-j3-selectable")).toBe("false");
    expect(disabledOnDefault.find('[data-j3-cmp="J3Code"]').attributes("data-j3-selectable")).toBe("false");
    expect(disabledOnDefault.find(".j3-scroll-area").attributes("data-j3-selectable")).toBe("false");
    expect(disabledOnDefault.find("button.j3-example-frame-toggle").attributes("data-j3-selectable")).toBe("false");

    const inherited = mount(() =>
      h(J3Provider, { selectable: false }, () =>
        h(J3ExampleFrame, { code: SAMPLE_CODE }),
      ),
    );
    expect(inherited.find(".j3-example-frame").attributes("data-j3-selectable")).toBe("false");
    expect(inherited.find('[data-j3-cmp="J3Code"]').attributes("data-j3-selectable")).toBe("false");
    expect(inherited.find(".j3-scroll-area").attributes("data-j3-selectable")).toBe("false");
    expect(inherited.find("button.j3-example-frame-toggle").attributes("data-j3-selectable")).toBe("false");

    const overridden = mount(() =>
      h(J3Provider, { selectable: false }, () =>
        h(J3ExampleFrame, { code: SAMPLE_CODE, selectable: "all" }),
      ),
    );
    expect(overridden.find(".j3-example-frame").attributes("data-j3-selectable")).toBe("all");
    expect(overridden.find('[data-j3-cmp="J3Code"]').attributes("data-j3-selectable")).toBe("all");
    expect(overridden.find(".j3-scroll-area").attributes("data-j3-selectable")).toBe("all");
    expect(overridden.find("button.j3-example-frame-toggle").attributes("data-j3-selectable")).toBe("false");
  });

  it("renders deterministic SSR markup for collapsed and expanded states", async () => {
    const collapsedHtml = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3ExampleFrame, {
            code: SAMPLE_CODE,
            playground: "playground-j3status",
          }),
        ),
      ).use(UI),
    );
    expect(collapsedHtml).toContain('data-j3-cmp="J3ExampleFrame"');
    expect(collapsedHtml).toContain("Live example");
    expect(collapsedHtml).toContain('aria-expanded="false"');
    expect(collapsedHtml).toContain("Show code");
    expect(collapsedHtml).toContain('href="#playground-j3status"');
    expect(collapsedHtml).toMatch(/class="j3-example-frame-code"[^>]*style="display:\s*none;?"/);

    const expandedHtml = await renderToString(
      createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3ExampleFrame, {
            code: SAMPLE_CODE,
            playground: "#playground-j3status",
            expanded: true,
          }),
        ),
      ).use(UI),
    );
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).toContain("Hide code");
    expect(expandedHtml).not.toMatch(/class="j3-example-frame-code"[^>]*display:\s*none/);
  });

  it("accepts real href/path playground URLs, rejects unsafe schemes, and forwards J3Code tabs/fold/copy props", async () => {
    const withPath = mount(J3ExampleFrame, {
      props: {
        playground: "/theme/playground/?pick=j3button",
        expanded: true,
        tabs: [
          { label: "Script", lang: "ts", text: "const ok = true;" },
          { label: "Template", lang: "vue", text: "<J3Button>Save</J3Button>" },
        ],
        lineNumbers: true,
        copyable: true,
      },
    });
    expect(withPath.find("a.j3-example-frame-link").attributes("href")).toBe("/theme/playground/?pick=j3button");
    expect(withPath.findAll('[role="tab"]').map((t) => t.text())).toEqual(["Script", "Template"]);
    expect(withPath.find(".j3-copy-button").exists()).toBe(true);
    const noCopy = mount(J3ExampleFrame, { props: { code: SAMPLE_CODE, copyable: false, expanded: true } });
    expect(noCopy.find(".j3-copy-button").exists()).toBe(false);

    const withRelative = mount(J3ExampleFrame, {
      props: { playground: "./playground/?pick=j3code", code: SAMPLE_CODE },
    });
    expect(withRelative.find("a.j3-example-frame-link").attributes("href")).toBe("./playground/?pick=j3code");

    const withUnsafe = mount(J3ExampleFrame, {
      props: { playground: "javascript:alert(1)", code: SAMPLE_CODE },
    });
    expect(withUnsafe.find("a.j3-example-frame-link").exists()).toBe(false);

    const longSource = Array.from({ length: 24 }, (_, i) => `const line${i + 1} = ${i + 1};`).join("\n");
    const folded = mount(J3ExampleFrame, {
      props: { code: longSource, lang: "ts", expanded: true },
    });
    expect(folded.find(".j3-code--folded").exists()).toBe(true);
    await folded.find("button.j3-code-expand").trigger("click");
    expect(folded.find('button[aria-label="Full screen"]').exists()).toBe(true);
  });

  it("restores focus to toggle and closes open J3Code fullscreen dialog when externally collapsed (a3.3)", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);

    // Ordinary external collapse while focus is inside the source panel.
    const ordinary = mount(J3ExampleFrame, {
      attachTo: host,
      props: { code: '<J3Status state="ok" />', expanded: true },
    });
    const copyBtn = ordinary.find(".j3-example-frame-code button").element as HTMLButtonElement;
    copyBtn.focus();
    expect(document.activeElement).toBe(copyBtn);
    await ordinary.setProps({ expanded: false });
    await nextTick();
    expect(document.activeElement).toBe(ordinary.find("button.j3-example-frame-toggle").element);
    ordinary.unmount();

    // Fullscreen external collapse closes J3Code's <dialog>, fires close exactly once, and returns focus to own toggle (a3.3, a4.3).
    const modal = mount(J3ExampleFrame, {
      attachTo: host,
      props: { code: '<J3Status state="ok" />', expanded: true },
    });
    const dialog = modal.find("dialog").element as HTMLDialogElement;
    let closeEvents = 0;
    dialog.addEventListener("close", () => {
      closeEvents += 1;
    });
    const closeSpy = vi.fn(() => {
      dialog.removeAttribute("open");
      dialog.dispatchEvent(new Event("close"));
    });
    Object.defineProperty(dialog, "showModal", {
      configurable: true,
      value: () => {
        dialog.setAttribute("open", "");
      },
    });
    Object.defineProperty(dialog, "close", { configurable: true, value: closeSpy });

    await modal.find("button.j3-code-screen").trigger("click");
    await nextTick();
    expect(dialog.hasAttribute("open")).toBe(true);

    await modal.setProps({ expanded: false });
    await nextTick();
    await nextTick();
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(closeEvents).toBe(1);
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(modal.find("button.j3-example-frame-toggle").element);
    modal.unmount();

    // Same-tick fullscreen click + parent collapse leaves the dialog closed with one close notification and focus on own toggle (a4.1).
    const raced = mount(J3ExampleFrame, {
      attachTo: host,
      props: { code: '<J3Status state="ok" />', expanded: true },
    });
    const racedDialog = raced.find("dialog").element as HTMLDialogElement;
    let racedCloseEvents = 0;
    racedDialog.addEventListener("close", () => {
      racedCloseEvents += 1;
    });
    Object.defineProperty(racedDialog, "showModal", {
      configurable: true,
      value: () => {
        racedDialog.setAttribute("open", "");
      },
    });
    Object.defineProperty(racedDialog, "close", {
      configurable: true,
      value: () => {
        racedDialog.removeAttribute("open");
        racedDialog.dispatchEvent(new Event("close"));
      },
    });
    const screenBtn = raced.find("button.j3-code-screen");
    (screenBtn.element as HTMLButtonElement).focus();
    const clickPromise = screenBtn.trigger("click");
    const collapsePromise = raced.setProps({ expanded: false });
    await Promise.all([clickPromise, collapsePromise]);
    await nextTick();
    await nextTick();
    expect(racedDialog.hasAttribute("open")).toBe(false);
    expect(racedCloseEvents).toBe(1);
    expect(document.activeElement).toBe(raced.find("button.j3-example-frame-toggle").element);
    raced.unmount();

    // Nested J3ExampleFrame inside default slot: collapsing the outer frame focuses the outer toggle, never the nested toggle (a4.2).
    const nested = mount(J3ExampleFrame, {
      attachTo: host,
      props: { code: '<J3Status state="ok" />', expanded: true },
      slots: {
        default: () => h(J3ExampleFrame, { code: '<J3Status state="info" />' }),
      },
    });
    const outerBar = nested.element.querySelector(":scope > .j3-example-frame-bar") as HTMLElement;
    const outerToggle = outerBar.querySelector(":scope > .j3-example-frame-toggle") as HTMLButtonElement;
    const outerCodePanel = nested.element.querySelector(":scope > .j3-example-frame-code") as HTMLElement;
    const outerCopyBtn = outerCodePanel.querySelector("button") as HTMLButtonElement;
    outerCopyBtn.focus();
    expect(document.activeElement).toBe(outerCopyBtn);
    await nested.setProps({ expanded: false });
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(outerToggle);
    nested.unmount();
    host.remove();
  });

  it("exports J3ExampleFrame from @j3w1/ui/docs only and keeps it out of @j3w1/ui main entry", () => {
    expect("J3ExampleFrame" in mainEntry).toBe(false);

    const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const distIndex = path.join(pkgRoot, "dist/index.js");
    const distDocs = path.join(pkgRoot, "dist/docs.js");
    const distIndexDts = path.join(pkgRoot, "dist/index.d.ts");
    const distDocsDts = path.join(pkgRoot, "dist/docs.d.ts");

    if (existsSync(distIndex) && existsSync(distDocs)) {
      const indexJs = readFileSync(distIndex, "utf8");
      const docsJs = readFileSync(distDocs, "utf8");
      expect(indexJs).not.toMatch(/\bJ3ExampleFrame\b/);
      expect(indexJs).not.toContain("j3-example-frame");
      expect(docsJs).toMatch(/\bJ3ExampleFrame\b/);
    }
    if (existsSync(distIndexDts) && existsSync(distDocsDts)) {
      const indexDts = readFileSync(distIndexDts, "utf8");
      const docsDts = readFileSync(distDocsDts, "utf8");
      expect(indexDts).not.toMatch(/\bJ3ExampleFrame\b/);
      expect(docsDts).toMatch(/\bJ3ExampleFrame\b/);
    }
  });

  it("styles the toggle through J3Button's .j3-button-label wrapper (#430 / #471)", () => {
    const wrapper = mount(J3ExampleFrame, { props: { code: "<J3Status />", expanded: true } });
    const label = wrapper.find("button.j3-example-frame-toggle > .j3-button-label");
    expect(label.exists()).toBe(true);
    expect(label.find(":scope > [data-j3-cmp='J3Icon']").exists()).toBe(true);
    expect(label.find(":scope > .j3-example-frame-toggle-label").exists()).toBe(true);
    wrapper.unmount();

    const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const css = readFileSync(path.join(pkgRoot, "src/styles/components/j3exampleframe.css"), "utf8");
    expect(css).toContain(".j3-example-frame-toggle > .j3-button-label {");
    expect(css).toContain(".j3-example-frame-toggle > .j3-button-label > .j3-example-frame-toggle-label");
    expect(css).toContain(".j3-example-frame-toggle > .j3-button-label > [data-j3-cmp=\"J3Icon\"]:not(.j3-icon-brand)");
    expect(css).not.toContain(".j3-example-frame-toggle > .j3-example-frame-toggle-label");
    expect(css).not.toContain(".j3-example-frame-toggle > [data-j3-cmp=\"J3Icon\"]");
  });

  it("defers syntax highlighting for the collapsed source panel until expanded while keeping default-slot J3Code active", async () => {
    const calls: Array<{ code: string; lang: string | undefined }> = [];
    registerCodeHighlighter(async (code, lang) => {
      calls.push({ code, lang });
      const escaped = code.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      return {
        html: `<pre class="shiki"><code><span class="line"><span style="color:var(--j3-code-token-keyword)">${escaped}</span></span></code></pre>`,
        lang: lang ?? "text",
        fallback: false,
      };
    });

    const flush = async () => {
      for (let i = 0; i < 6; i += 1) await Promise.resolve();
      await nextTick();
    };

    // Earlier tests in this file leave expanded wrappers mounted; flush their reactive loader updates before recording.
    await flush();
    calls.length = 0;

    const sourceCode = '<J3Button variant="primary">Save</J3Button>';
    const wrapper = mount(J3ExampleFrame, {
      props: { code: sourceCode, lang: "vue" },
      slots: {
        default: () => h(J3Code, { lang: "ts", label: "live.ts", text: "const live = 1;" }),
      },
    });

    try {
      await flush();
      // Default-slot J3Code highlights immediately, while the collapsed source panel stays plain until opened.
      expect(calls).toEqual([{ code: "const live = 1;", lang: "ts" }]);
      expect(wrapper.find('.j3-example-frame-code span[style*="--j3-code-token-keyword"]').exists()).toBe(false);

      await wrapper.find("button.j3-example-frame-toggle").trigger("click");
      await flush();
      expect(calls).toEqual([
        { code: "const live = 1;", lang: "ts" },
        { code: sourceCode, lang: "vue" },
      ]);
      expect(wrapper.find('.j3-example-frame-code span[style*="--j3-code-token-keyword"]').exists()).toBe(true);

      // Collapsing and re-expanding does not re-highlight the unchanged source.
      await wrapper.find("button.j3-example-frame-toggle").trigger("click");
      await wrapper.find("button.j3-example-frame-toggle").trigger("click");
      await flush();
      expect(calls).toHaveLength(2);
    } finally {
      wrapper.unmount();
      registerCodeHighlighterLoader(null);
    }
  });
});
