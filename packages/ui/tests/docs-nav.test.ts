import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, { J3Provider } from "../src/index";
import { J3DocsSearch, J3PageActions, J3VersionSwitch, type J3VersionOptionObject } from "../src/docs";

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
  it("renders the Search trigger with quiet Ctrl K cap, handles Ctrl+K / Cmd+K shortcuts, and forwards #item slot", async () => {
    const wrapper = mount(J3DocsSearch, {
      attachTo: document.body,
      props: {
        title: "Search a new workspace",
        items: [{ label: "Tokens", group: "Foundations", details: "Approved roles" }],
      },
      slots: {
        item: ({ item }: { item: unknown }) => h("span", { class: "custom-item" }, `Custom:${(item as { label: string }).label}`),
      },
      global: { plugins: [UI] },
    });

    const trigger = wrapper.get("button.j3-docs-search-trigger");
    expect(trigger.attributes("aria-label")).toBe("Search Ctrl K");
    expect(trigger.get(".j3-docs-search-label").text()).toBe("Search");
    // One line in the template keeps the space between the two words; without it the text is "SearchCtrl K".
    expect(trigger.element.textContent?.trim()).toBe("Search Ctrl K");
    expect(trigger.get(".j3-docs-search-kbd").text()).toBe("Ctrl K");
    expect(wrapper.get("[data-j3-cmp='J3DocsSearch']").attributes("data-j3-selectable")).toBe("false");

    // Ctrl+K opens palette and renders custom #item slot scope.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("update:open")).toEqual([[true]]);
    expect(wrapper.get(".custom-item").text()).toBe("Custom:Tokens");

    // Cmd+K toggles closed again.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "K", metaKey: true, cancelable: true }));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);

    await trigger.trigger("click");
    expect(wrapper.emitted("update:open")).toEqual([[true], [false], [true]]);
    wrapper.unmount();
  });

  it("supports No entries state with empty-results copy and controlled v-model:open", async () => {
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
    expect(wrapper.get(".j3-command-palette-empty").text()).toContain("No matches");
    expect(wrapper.findAll('[role="option"]')).toHaveLength(0);
    wrapper.unmount();
  });

  it("falls back to Search docs for whitespace-only titles, restores focus on committed controlled close, and routes shortcuts to the active instance", async () => {
    // Whitespace-only title falls back to "Search docs" on the dialog heading and the combobox label. The trigger is named by what it shows.
    const blank = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { title: "   \t  ", items: [], open: true },
      global: { plugins: [UI] },
    });
    expect(blank.get("button.j3-docs-search-trigger").attributes("aria-label")).toBe("Search Ctrl K");
    expect(blank.get(".j3-command-palette-title").text()).toBe("Search docs");
    expect(blank.get("label.j3-command-palette-sr").text()).toBe("Search docs");
    blank.unmount();
    const titled = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { title: "Search a new workspace", items: [], open: true },
      global: { plugins: [UI] },
    });
    expect(titled.get("button.j3-docs-search-trigger").attributes("aria-label")).toBe("Search Ctrl K");
    expect(titled.get(".j3-command-palette-title").text()).toBe("Search a new workspace");
    titled.unmount();

    // Delayed / declined controlled close restores focus to trigger only when open actually commits false.
    const controlled = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { items: [{ label: "Tokens" }], open: false },
      global: { plugins: [UI] },
    });
    (document.activeElement as HTMLElement | null)?.blur?.();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    expect(controlled.emitted("update:open")).toEqual([[true]]);
    await controlled.setProps({ open: true });
    await controlled.vm.$nextTick();

    // Parent declines first close request (open stays true): focus must NOT be dropped on later real close.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    expect(controlled.emitted("update:open")).toEqual([[true], [false]]);
    await controlled.vm.$nextTick();
    // Now parent actually commits open=false: focus restores to the trigger button.
    await controlled.setProps({ open: false });
    await controlled.vm.$nextTick();
    expect(document.activeElement).toBe(controlled.get("button.j3-docs-search-trigger").element);
    controlled.unmount();

    // Multiple mounted instances: Ctrl+K closes whichever instance is currently open.
    const first = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { title: "First", items: [{ label: "A" }] },
      global: { plugins: [UI] },
    });
    const second = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { title: "Second", items: [{ label: "B" }] },
      global: { plugins: [UI] },
    });
    await second.get("button.j3-docs-search-trigger").trigger("click");
    expect(first.find(".j3-command-palette-content").exists()).toBe(false);
    expect(second.find(".j3-command-palette-content").exists()).toBe(true);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    await first.vm.$nextTick();
    await second.vm.$nextTick();
    expect(first.find(".j3-command-palette-content").exists()).toBe(false);
    expect(second.find(".j3-command-palette-content").exists()).toBe(false);
    first.unmount();
    second.unmount();
  });

  it("prioritizes the focused open instance (and falls back deterministically to the most recently opened) when two palettes are open", async () => {
    const first = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { title: "First", open: false, items: [{ label: "A" }] },
      global: { plugins: [UI] },
    });
    const second = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { title: "Second", open: false, items: [{ label: "B" }] },
      global: { plugins: [UI] },
    });

    // Open First, then Second; focus stays in Second's combobox.
    await first.setProps({ open: true });
    await first.vm.$nextTick();
    await second.setProps({ open: true });
    await second.vm.$nextTick();
    const secondInput = second.get('input[role="combobox"]').element as HTMLInputElement;
    secondInput.focus();
    expect(document.activeElement).toBe(secondInput);

    // Ctrl+K from Second's combobox must emit ONLY Second's close request.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    expect(first.emitted("update:open")).toBeUndefined();
    expect(second.emitted("update:open")).toEqual([[false]]);

    // When focus moves outside both open palettes, deterministic fallback closes the most recently opened (Second).
    secondInput.blur();
    (document.body as HTMLElement).focus();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    expect(first.emitted("update:open")).toBeUndefined();
    expect(second.emitted("update:open")).toEqual([[false], [false]]);

    // Focusing First's combobox closes First instead.
    const firstInput = first.get('input[role="combobox"]').element as HTMLInputElement;
    firstInput.focus();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    expect(first.emitted("update:open")).toEqual([[false]]);
    expect(second.emitted("update:open")).toEqual([[false], [false]]);

    first.unmount();
    second.unmount();
  });

  it("does not leak trigger focus fallback from a declined controlled Ctrl+K open request", async () => {
    const otherBtn = document.createElement("button");
    otherBtn.type = "button";
    otherBtn.textContent = "Other action";
    document.body.appendChild(otherBtn);

    const controlled = mount(J3DocsSearch, {
      attachTo: document.body,
      props: { title: "Search docs", open: false, items: [{ label: "Tokens" }] },
      global: { plugins: [UI] },
    });

    // Request Ctrl+K from body, and let the parent decline (open stays false).
    (document.activeElement as HTMLElement | null)?.blur?.();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    expect(controlled.emitted("update:open")).toEqual([[true]]);
    await controlled.vm.$nextTick();

    // Later, user focuses a separate page button and parent opens & closes the palette.
    otherBtn.focus();
    expect(document.activeElement).toBe(otherBtn);
    await controlled.setProps({ open: true });
    await controlled.vm.$nextTick();
    await controlled.setProps({ open: false });
    await controlled.vm.$nextTick();
    // Focus must return to otherBtn (actual opener), NOT jump to the Search trigger.
    expect(document.activeElement).toBe(otherBtn);

    controlled.unmount();
    otherBtn.remove();
  });

  it("preserves caller focus transfer on @select instead of overriding it with trigger fallback", async () => {
    const heading = document.createElement("h2");
    heading.tabIndex = -1;
    heading.textContent = "Tokens section";
    document.body.appendChild(heading);

    const wrapper = mount(J3DocsSearch, {
      attachTo: document.body,
      props: {
        title: "Search docs",
        items: [{ label: "Tokens", group: "Foundations" }],
        onSelect: () => {
          void nextTick(() => heading.focus());
        },
      },
      global: { plugins: [UI] },
    });

    (document.activeElement as HTMLElement | null)?.blur?.();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true }));
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    const input = wrapper.get('input[role="combobox"]');
    await input.trigger("keydown", { key: "Enter" });
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();
    expect(document.activeElement).toBe(heading);

    wrapper.unmount();
    heading.remove();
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
    expect(html).toContain('aria-label="Search Ctrl K"');
    // The dialog, which carries the title, is not rendered while it is closed.
    expect(html).not.toContain("Search a new workspace");
    expect(html).toContain("Ctrl K");
  });
});

describe("J3VersionSwitch", () => {
  it("renders fallback trigger name, exposes current-version semantics, strips unsafe hrefs at the boundary, and forwards #option slot", async () => {
    const slotOptions: J3VersionOptionObject[] = [];
    const wrapper = mount(J3VersionSwitch, {
      props: {
        options: [
          { id: "v5", label: "5.0", checked: true, href: "https://j3w1.github.io/theme/" },
          { id: "bad-scheme", label: "Bad scheme", href: "javascript:alert(1)" },
          { id: "bad-net", label: "Bad net", href: "/\\evil.example/v4" },
          { id: "bad-c0", label: "Bad c0", href: "\u0000https://example.com" },
          { id: "bad-c1", label: "Bad c1", href: "https://example.com/\u0085x" },
        ],
      },
      slots: {
        option: ({ option, disabled }: { option: J3VersionOptionObject; disabled: boolean }) => {
          slotOptions.push(option);
          return h("span", { class: "custom-opt", "data-disabled": String(disabled) }, `${option.id}:${option.href ?? "none"}`);
        },
      },
      global: { plugins: [UI] },
    });

    expect(wrapper.get("[data-j3-cmp='J3VersionSwitch']").classes()).toContain("j3-version-switch");
    const trigger = wrapper.get(".j3-popover-trigger > button.j3-button");
    expect(trigger.text()).toContain("Version");

    await trigger.trigger("click");
    const items = wrapper.findAll('[role="menuitem"]');
    expect(items).toHaveLength(5);
    // Checked item exposes current-version SR semantics independently of label text.
    expect(items[0].text()).toContain("(current version)");
    expect(items[0].attributes("href")).toBe("https://j3w1.github.io/theme/");
    // Refused hrefs are stripped before slot exposure, menu construction, and select emission.
    expect(items[1].element.tagName).toBe("BUTTON");
    expect(items[2].element.tagName).toBe("BUTTON");
    expect(items[3].element.tagName).toBe("BUTTON");
    expect(items[4].element.tagName).toBe("BUTTON");
    expect(slotOptions.find((o) => o.id === "v5")?.href).toBe("https://j3w1.github.io/theme/");
    for (const id of ["bad-scheme", "bad-net", "bad-c0", "bad-c1"]) {
      expect(slotOptions.find((o) => o.id === id)?.href, id).toBeUndefined();
    }

    await items[1].trigger("click");
    const selected = wrapper.emitted("select");
    expect(selected).toHaveLength(1);
    expect(selected?.[0]?.[0]).toMatchObject({ id: "bad-scheme", label: "Bad scheme", href: undefined });
    wrapper.unmount();
  });

  it("preserves stable option identity across reordering", async () => {
    const wrapper = mount(J3VersionSwitch, {
      attachTo: document.body,
      props: {
        label: "2.2",
        options: [
          { id: "current", label: "2.3 · current", checked: true },
          { id: "previous", label: "2.2 · archive" },
        ],
      },
      global: { plugins: [UI] },
    });

    const trigger = wrapper.get(".j3-popover-trigger > button.j3-button");
    await trigger.trigger("click");
    const before = wrapper.findAll('[role="menuitem"]');
    (before[1].element as HTMLElement).focus();
    await before[1].trigger("focus");

    await wrapper.setProps({
      options: [
        { id: "previous", label: "2.2 · archive" },
        { id: "current", label: "2.3 · current", checked: true },
      ],
    });
    await wrapper.vm.$nextTick();
    const after = wrapper.findAll('[role="menuitem"]');
    expect(after[0].attributes("tabindex")).toBe("0");
    wrapper.unmount();
  });

  it("keeps duplicate and delimiter-bearing option ids collision-free between rendered rows and select emissions", async () => {
    const wrapper = mount(J3VersionSwitch, {
      props: {
        label: "5.0",
        options: [
          { id: "v5", label: "First v5" },
          { id: "v5", label: "Second v5" },
          { id: "v5#1", label: "Hash release" },
          { id: "1:v5", label: "Colon release" },
        ],
      },
      global: { plugins: [UI] },
    });

    await wrapper.get(".j3-popover-trigger > button.j3-button").trigger("click");
    const items = wrapper.findAll('[role="menuitem"]');
    expect(items.map((el) => el.text().trim())).toEqual([
      "First v5",
      "Second v5",
      "Hash release",
      "Colon release",
    ]);

    await items[1].trigger("click");
    expect(wrapper.emitted("select")?.[0]?.[0]).toMatchObject({ id: "v5", label: "Second v5" });

    await wrapper.get(".j3-popover-trigger > button.j3-button").trigger("click");
    await wrapper.findAll('[role="menuitem"]')[2].trigger("click");
    expect(wrapper.emitted("select")?.[1]?.[0]).toMatchObject({ id: "v5#1", label: "Hash release" });

    await wrapper.get(".j3-popover-trigger > button.j3-button").trigger("click");
    await wrapper.findAll('[role="menuitem"]')[3].trigger("click");
    expect(wrapper.emitted("select")?.[2]?.[0]).toMatchObject({ id: "1:v5", label: "Colon release" });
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
  it("renders Read only and Markdown open states, emits copy and toggle, and toggles aria-pressed", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });

    const wrapper = mount(J3PageActions, {
      attachTo: document.body,
      props: { text: "# Welcome" },
      global: { plugins: [UI] },
    });

    expect(wrapper.findAll("a.j3-page-actions-link")).toHaveLength(0);
    expect(wrapper.find(".j3-page-actions-more").exists()).toBe(false);

    await wrapper.get(".j3-page-actions-copy button.j3-button").trigger("click");
    await vi.waitFor(() => expect(wrapper.emitted("copy")).toEqual([["# Welcome"]]));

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

  it("renders safe editHref and playground links consistently across wide and narrow layouts and refuses unsafe URLs, network paths, and controls", async () => {
    const safe = mount(J3PageActions, {
      props: {
        text: "# Welcome",
        editHref: "https://github.com/j3w1/theme/edit/v5/README.md",
        playground: "https://j3w1.github.io/theme/playground/",
      },
      global: { plugins: [UI] },
    });

    const editLink = safe.get("a.j3-page-actions-edit");
    expect(editLink.attributes("href")).toBe("https://github.com/j3w1/theme/edit/v5/README.md");
    expect(editLink.attributes("target")).toBe("_blank");
    expect(editLink.attributes("rel")).toBe("noopener noreferrer");
    expect(editLink.find(".j3-page-actions-link-out").exists()).toBe(true);
    expect(editLink.get(".j3-page-actions-sr").text()).toContain("opens in a new tab");

    const playLink = safe.get("a.j3-page-actions-playground");
    expect(playLink.attributes("href")).toBe("https://j3w1.github.io/theme/playground/");
    expect(playLink.attributes("target")).toBe("_blank");
    expect(playLink.attributes("rel")).toBe("noopener noreferrer");
    expect(playLink.find(".j3-page-actions-link-out").exists()).toBe(true);
    expect(playLink.get(".j3-page-actions-sr").text()).toContain("opens in a new tab");

    // Narrow menu items keep matching new-tab SR announcements.
    await safe.get("button.j3-page-actions-more-btn").trigger("click");
    const menuItems = safe.findAll('[role="menuitem"]');
    expect(menuItems).toHaveLength(2);
    expect(menuItems[0].text()).toContain("(opens in a new tab)");
    expect(menuItems[1].text()).toContain("(opens in a new tab)");
    // J3Menu says it, so the wrapper must not say it a second time (#795).
    expect(menuItems.map(item => item.text().split("(opens in a new tab)").length - 1)).toEqual([1, 1]);
    safe.unmount();

    const localPlay = mount(J3PageActions, {
      props: { text: "# Welcome", playground: "playground-j3status" },
      global: { plugins: [UI] },
    });
    expect(localPlay.get("a.j3-page-actions-playground").attributes("href")).toBe("#playground-j3status");
    expect(localPlay.get("a.j3-page-actions-playground").attributes("target")).toBeUndefined();
    localPlay.unmount();

    for (const bad of [
      "javascript:alert(1)",
      "data:text/html,hi",
      "//evil.example/edit",
      "\\\\evil.example/edit",
      "/\\evil.example/edit",
      "\\/evil.example/edit",
      "\u0000https://github.com/j3w1/theme",
      "https://github.com/j3w1/theme/\u0085edit",
    ]) {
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

  it("uses only token variables (zero literal colours, including inside SVG masks) in C6-03 stylesheets", () => {
    for (const file of ["j3docssearch.css", "j3versionswitch.css", "j3pageactions.css"]) {
      const css = readFileSync(path.join(rootDir, "src/styles/components", file), "utf8");
      expect(css, file).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      expect(css, file).not.toMatch(/\brgba?\(/i);
      expect(css, file).not.toMatch(/\bhsla?\(/i);
      expect(css, file).not.toMatch(/\bstroke\s*=\s*['"](?!none|currentColor)[^'"]+['"]/i);
      expect(css, file).not.toMatch(/\bfill\s*=\s*['"](?!none|currentColor)[^'"]+['"]/i);
    }
  });
});

it("reads the search trigger's height hook with the shipped 32 px as its fallback (#375)", () => {
  const css = readFileSync(path.join(rootDir, "src/styles/components/j3docssearch.css"), "utf8");
  expect(css).toContain("height: var(--j3-docs-search-height, 32px);");
  expect(css).toContain("padding-inline: var(--j3-docs-search-key-padding-x, 5px);");
});

it("reads the page actions' text size hook with the shipped 11 px as its fallback, the arrow a control gap from its label (#375)", () => {
  const css = readFileSync(path.join(rootDir, "src/styles/components/j3pageactions.css"), "utf8");
  expect(css).toContain("font-size: var(--j3-page-actions-font-size, var(--v5-type-font-caption));");
  expect(css.match(/\.j3-page-actions-external-label \{([^}]*)\}/)?.[1]).toContain("column-gap: var(--v5-size-control-icon-gap)");
});

it("reads the search trigger's side padding hook with the control padding as its fallback (#375)", () => {
  const css = readFileSync(path.join(rootDir, "src/styles/components/j3docssearch.css"), "utf8");
  expect(css).toContain("padding: 0 var(--j3-docs-search-padding-x, var(--v5-size-control-padding));");
});

it("draws the page actions' overflow icon as v1.38's three circles (#375)", () => {
  const source = readFileSync(path.join(rootDir, "src/components/J3PageActions.vue"), "utf8");
  expect([...source.matchAll(/<circle cx="([\d.]+)" cy="8" r="1\.1" \/>/g)].map((m) => m[1])).toEqual(["3.5", "8", "12.5"]);
  expect(source).toContain('stroke-width="1.35"');
});
