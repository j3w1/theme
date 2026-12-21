import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, { J3Provider } from "../src/index";
import { J3DocsSearch, J3PageActions, J3VersionSwitch } from "../src/docs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rect = (top: number, left: number, height = 24, width = 80) => ({ top, left, height, width, bottom: top + height, right: left + width });
let openPopovers: Set<Element>;

function stubCoarsePointer(matches: boolean) {
  const listeners = new Set<() => void>();
  const mql = {
    matches,
    media: "(pointer: coarse)",
    onchange: null,
    addEventListener: (_event: string, listener: () => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_event: string, listener: () => void) => {
      listeners.delete(listener);
    },
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
  };
  vi.stubGlobal("matchMedia", vi.fn(() => mql));
  return {
    set(next: boolean) {
      mql.matches = next;
      for (const listener of listeners) listener();
    },
  };
}

beforeEach(() => {
  openPopovers = new Set();
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return openPopovers.has(this);
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { openPopovers.add(this); },
    hidePopover(this: HTMLElement) { openPopovers.delete(this); },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 120, 160) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("J3DocsSearch", () => {
  it("renders the Search trigger with quiet Ctrl K cap and opens J3CommandPalette", async () => {
    const wrapper = mount(J3DocsSearch, {
      props: {
        title: "Search a new workspace",
        items: [{ label: "Tokens", group: "Foundations", details: "Approved roles" }],
      },
      global: { plugins: [UI] },
    });

    const trigger = wrapper.get("button.j3-docs-search-trigger");
    expect(trigger.attributes("aria-label")).toBe("Search a new workspace");
    expect(trigger.get(".j3-docs-search-label").text()).toBe("Search");
    expect(trigger.get(".j3-docs-search-kbd").text()).toBe("Ctrl K");
    expect(wrapper.get("[data-j3-cmp='J3DocsSearch']").attributes("data-j3-selectable")).toBe("false");

    await trigger.trigger("click");
    expect(wrapper.emitted("update:open")).toEqual([[true]]);
    wrapper.unmount();
  });

  it("supports No entries state and controlled v-model:open", async () => {
    const wrapper = mount(J3DocsSearch, {
      props: {
        items: [],
        title: "Search a new workspace",
        open: false,
      },
      global: { plugins: [UI] },
    });
    expect(wrapper.find(".j3-command-palette-content").exists()).toBe(false);
    await wrapper.setProps({ open: true });
    expect(wrapper.find(".j3-command-palette-content").exists()).toBe(true);
    wrapper.unmount();
  });

  it("renders deterministically under SSR", async () => {
    const app = createSSRApp({
      render: () =>
        h(J3Provider, null, () =>
          h(J3DocsSearch, {
            items: [],
            title: "Search a new workspace",
          }),
        ),
    }).use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3DocsSearch"');
    expect(html).toContain("Search a new workspace");
    expect(html).toContain("Ctrl K");
  });
});

describe("J3VersionSwitch", () => {
  it("renders the compact version chip and emits normalized release option with preserved id", async () => {
    const wrapper = mount(J3VersionSwitch, {
      props: {
        label: "2.2",
        options: [
          { id: "current", label: "2.3 · current", checked: true },
          { id: "previous", label: "2.2 · archive" },
        ],
      },
      global: { plugins: [UI] },
    });

    expect(wrapper.get("[data-j3-cmp='J3VersionSwitch']").classes()).toContain("j3-version-switch");
    const trigger = wrapper.get(".j3-popover-trigger > button.j3-button");
    expect(trigger.text()).toContain("2.2");

    await trigger.trigger("click");
    const items = wrapper.findAll('[role="menuitem"]');
    expect(items).toHaveLength(2);
    await items[1].trigger("click");

    const selected = wrapper.emitted("select");
    expect(selected).toHaveLength(1);
    expect(selected?.[0]?.[0]).toMatchObject({
      id: "previous",
      value: "previous",
      label: "2.2 · archive",
    });
    wrapper.unmount();
  });

  it("renders deterministically under SSR", async () => {
    const app = createSSRApp({
      render: () =>
        h(J3Provider, null, () =>
          h(J3VersionSwitch, {
            label: "2.2",
            options: [{ id: "current", label: "2.3 · current" }],
          }),
        ),
    }).use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3VersionSwitch"');
    expect(html).toContain("j3-version-switch");
    expect(html).toContain("2.2");
  });
});

describe("J3PageActions", () => {
  it("renders Read only and Markdown open states, toggles aria-pressed, and emits toggle", async () => {
    const wrapper = mount(J3PageActions, {
      props: { text: "# Welcome" },
      global: { plugins: [UI] },
    });

    expect(wrapper.findAll("a.j3-page-actions-link")).toHaveLength(0);
    expect(wrapper.find(".j3-page-actions-more").exists()).toBe(false);

    const toggle = wrapper.get("button.j3-page-actions-toggle");
    expect(toggle.text()).toBe("View as Markdown");
    expect(toggle.attributes("aria-pressed")).toBe("false");

    await toggle.trigger("click");
    expect(toggle.text()).toBe("View page");
    expect(toggle.attributes("aria-pressed")).toBe("true");
    expect(wrapper.emitted("toggle")).toEqual([[true]]);

    await wrapper.setProps({ markdown: true });
    expect(toggle.text()).toBe("View page");
    await wrapper.setProps({ markdown: false });
    expect(toggle.text()).toBe("View as Markdown");
    expect(toggle.attributes("aria-pressed")).toBe("false");
    wrapper.unmount();
  });

  it("renders safe editHref and playground links with external indicator and refuses unsafe URLs", () => {
    const safe = mount(J3PageActions, {
      props: {
        text: "# Welcome",
        editHref: "https://github.com/j3w1/theme/edit/v5/README.md",
        playground: "playground-j3status",
      },
      global: { plugins: [UI] },
    });

    const editLink = safe.get("a.j3-page-actions-edit");
    expect(editLink.attributes("href")).toBe("https://github.com/j3w1/theme/edit/v5/README.md");
    expect(editLink.attributes("target")).toBe("_blank");
    expect(editLink.attributes("rel")).toBe("noopener noreferrer");
    expect(editLink.find(".j3-page-actions-link-out").exists()).toBe(true);
    expect(editLink.get(".j3-page-actions-sr").text()).toContain("opens in new tab");

    const playLink = safe.get("a.j3-page-actions-playground");
    expect(playLink.attributes("href")).toBe("#playground-j3status");
    expect(safe.find(".j3-page-actions-more").exists()).toBe(true);
    safe.unmount();

    for (const bad of ["javascript:alert(1)", "data:text/html,hi", "//evil.example/edit"]) {
      const unsafe = mount(J3PageActions, {
        props: {
          text: "# Welcome",
          editHref: bad,
          playground: bad,
        },
        global: { plugins: [UI] },
      });
      expect(unsafe.find("a.j3-page-actions-edit").exists(), bad).toBe(false);
      expect(unsafe.find("a.j3-page-actions-playground").exists(), bad).toBe(false);
      expect(unsafe.find(".j3-page-actions-more").exists(), bad).toBe(false);
      unsafe.unmount();
    }
  });

  it("shortens labels on coarse pointers and reacts to pointer changes", async () => {
    const media = stubCoarsePointer(true);
    const wrapper = mount(J3PageActions, {
      props: {
        text: "# Welcome",
        playground: "playground-j3status",
      },
      global: { plugins: [UI] },
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.get(".j3-page-actions-copy button.j3-button").text()).toContain("Copy Markdown");
    expect(wrapper.get("button.j3-page-actions-toggle").text()).toBe("Read Markdown");
    expect(wrapper.get("a.j3-page-actions-playground").text()).toContain("Playground");
    expect(wrapper.get("a.j3-page-actions-playground").text()).not.toContain("Open in Playground");

    media.set(false);
    await wrapper.vm.$nextTick();
    expect(wrapper.get(".j3-page-actions-copy button.j3-button").text()).toContain("Copy page as Markdown");
    expect(wrapper.get("button.j3-page-actions-toggle").text()).toBe("View as Markdown");
    expect(wrapper.get("a.j3-page-actions-playground").text()).toContain("Open in Playground");
    wrapper.unmount();
  });

  it("renders deterministically under SSR", async () => {
    const app = createSSRApp({
      render: () =>
        h(J3Provider, null, () =>
          h(J3PageActions, {
            text: "# Welcome",
            markdown: true,
            editHref: "https://github.com/j3w1/theme/edit/v5/README.md",
            playground: "playground-j3status",
          }),
        ),
    }).use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3PageActions"');
    expect(html).toContain("View page");
    expect(html).toContain("Edit on GitHub");
    expect(html).toContain("#playground-j3status");
  });
});

describe("C6-03 @j3w1/ui/docs isolation and stylesheet contracts", () => {
  it("ships J3DocsSearch, J3VersionSwitch and J3PageActions in @j3w1/ui/docs and keeps them out of @j3w1/ui", async () => {
    const core = await import("../src/index");
    const docs = await import("../src/docs");
    for (const name of ["J3DocsSearch", "J3VersionSwitch", "J3PageActions"]) {
      expect(name in core).toBe(false);
      expect(name in core.components).toBe(false);
      expect(name in docs).toBe(true);
    }
    const indexPath = path.join(rootDir, "dist/index.js");
    const docsPath = path.join(rootDir, "dist/docs.js");
    if (existsSync(indexPath) && existsSync(docsPath)) {
      const indexJs = readFileSync(indexPath, "utf8");
      const docsJs = readFileSync(docsPath, "utf8");
      for (const name of ["J3DocsSearch", "J3VersionSwitch", "J3PageActions"]) {
        expect(indexJs).not.toContain(name);
        expect(docsJs).toContain(name);
      }
    }
  });

  it("uses only token variables (zero literal colours) in C6-03 stylesheets", () => {
    for (const file of ["j3docssearch.css", "j3versionswitch.css", "j3pageactions.css"]) {
      const css = readFileSync(path.join(rootDir, "src/styles/components", file), "utf8");
      const stripped = css.replace(/url\("data:image\/svg\+xml,[^"]+"\)/g, "");
      expect(stripped, file).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      expect(stripped, file).not.toMatch(/\brgba?\(/i);
      expect(stripped, file).not.toMatch(/\bhsla?\(/i);
    }
  });
});
