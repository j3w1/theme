import { afterEach, describe, expect, it, vi } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { createSSRApp, h, KeepAlive, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3TextViewer } from "../src/index";
import { estimateLineHeight, findHits, foldLines, stepTextSize, textLines } from "../src/metadata/text-viewer";

const TEXT = "First line\nSécond LINE\n\n<b>third</b> & last";
let wrapper: VueWrapper | undefined;
const show = (props: Record<string, unknown> = {}) =>
  (wrapper = mount(J3TextViewer, { props: { title: "note.txt", text: TEXT, ...props }, attachTo: document.body }));
afterEach(() => { wrapper?.unmount(); wrapper = undefined; });

const lines = () => wrapper!.findAll(".j3-text-viewer-line");
const button = (name: string) => wrapper!.findAll("button").find(item => item.text() === name)!;
const size = () => (wrapper!.get(".j3-text-viewer-body").element as HTMLElement).style.fontSize;
const key = (name: string, init: KeyboardEventInit = {}, target = wrapper!.element) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return nextTick().then(() => event);
};

describe("J3TextViewer states", () => {
  it("shows the file name, line count and numbered, wrapped lines", () => {
    show();
    expect(wrapper!.attributes()).toMatchObject({ "aria-label": "note.txt", tabindex: "0", "data-j3-cmp": "J3TextViewer", "data-j3-selectable": "true" });
    expect(wrapper!.get(".j3-text-viewer-title").text()).toBe("note.txt");
    expect(wrapper!.get(".j3-text-viewer-count").text()).toBe("4 lines");
    expect(lines().map(line => line.get(".j3-text-viewer-text").element.textContent)).toEqual(TEXT.split("\n"));
    expect(wrapper!.findAll(".j3-text-viewer-number").map(number => number.text())).toEqual(["1", "2", "3", "4"]);
    expect(wrapper!.findAll('.j3-text-viewer-number[aria-hidden="true"]')).toHaveLength(4);
    expect(wrapper!.get(".j3-text-viewer-scroll [aria-label]").attributes("aria-label")).toBe("note.txt text");
    expect(wrapper!.get(".j3-text-viewer-body").classes()).toContain("j3-text-viewer-body--wrap");
    expect(button("?").attributes("aria-label")).toBe("Keyboard shortcuts");
  });

  it("shows loading, then the error, then the empty card, in that order of precedence", async () => {
    show({ loading: true, error: "Unable to load text file.", text: "" });
    expect(wrapper!.classes()).toContain("j3-text-viewer--loading");
    expect(wrapper!.findAll(".j3-skeleton-line")).toHaveLength(4);
    await wrapper!.setProps({ loading: false });
    expect(wrapper!.classes()).toContain("j3-text-viewer--error");
    expect(wrapper!.text()).toContain("Could not read file");
    expect(wrapper!.text()).toContain("Unable to load text file.");
    await button("Retry").trigger("click");
    expect(wrapper!.emitted("retry")).toEqual([[]]);
    await wrapper!.setProps({ error: undefined });
    expect(wrapper!.classes()).toContain("j3-text-viewer--empty");
    expect(wrapper!.text()).toContain("Empty text file");
    expect(wrapper!.text()).toContain("This file contains zero lines.");
    expect(wrapper!.attributes("tabindex")).toBeUndefined();
  });

  it("does not throw on missing or untyped props", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    show({ title: null, text: null });
    expect(wrapper!.classes()).toContain("j3-text-viewer--empty");
    wrapper!.unmount();
    show({ title: undefined, text: 42 });
    expect(wrapper!.attributes("aria-label")).toBe("Text file");
    expect(wrapper!.get(".j3-text-viewer-count").text()).toBe("1 line");
    expect(lines()[0]!.text()).toContain("42");
    warn.mockRestore();
  });

  it("follows the provider's selection and its own selectable prop", () => {
    wrapper = mount(() => h(J3Provider, { selectable: false }, () => [
      h(J3TextViewer, { text: "a", id: "scoped" }),
      h(J3TextViewer, { text: "a", id: "own", selectable: true }),
    ]));
    expect(wrapper.get("#scoped").attributes("data-j3-selectable")).toBe("false");
    expect(wrapper.get("#own").attributes("data-j3-selectable")).toBe("true");
  });
});

describe("J3TextViewer controls", () => {
  it("switches wrapping and line numbers from the buttons, and follows later prop changes", async () => {
    show();
    expect(button("Wrap").attributes("aria-pressed")).toBe("true");
    await button("Wrap").trigger("click");
    expect(button("Wrap").attributes("aria-pressed")).toBe("false");
    expect(wrapper!.get(".j3-text-viewer-body").classes()).not.toContain("j3-text-viewer-body--wrap");
    await button("Lines").trigger("click");
    expect(wrapper!.find(".j3-text-viewer-number").exists()).toBe(false);
    await button("No lines").trigger("click");
    expect(wrapper!.find(".j3-text-viewer-number").exists()).toBe(true);
    await wrapper!.setProps({ lineNumbers: false, wrap: false });
    expect(wrapper!.find(".j3-text-viewer-number").exists()).toBe(false);
    await wrapper!.setProps({ wrap: true });
    expect(button("Wrap").attributes("aria-pressed")).toBe("true");
  });

  it("changes the text size with + = and -, from 10 to 18 px", async () => {
    show();
    expect(size()).toBe("0.75rem");
    await key("+");
    await key("=");
    expect(size()).toBe("0.875rem");
    for (let i = 0; i < 12; i += 1) await key("+");
    expect(size()).toBe("1.125rem");
    for (let i = 0; i < 12; i += 1) await key("-");
    expect(size()).toBe("0.625rem");
  });

  it("wraps with W, opens full screen with F, and leaves it with F or Escape", async () => {
    show();
    expect((await key("w")).defaultPrevented).toBe(true);
    expect(button("Wrap").attributes("aria-pressed")).toBe("false");
    await key("W");
    expect(button("Wrap").attributes("aria-pressed")).toBe("true");
    await key("f");
    expect(wrapper!.classes()).toContain("j3-text-viewer--fullscreen");
    expect(button("Exit").attributes("aria-pressed")).toBe("true");
    await key("f");
    expect(wrapper!.classes()).not.toContain("j3-text-viewer--fullscreen");
    await button("Full screen").trigger("click");
    await key("Escape");
    expect(wrapper!.classes()).not.toContain("j3-text-viewer--fullscreen");
  });

  it("leaves browser shortcuts, typing and held toggle keys alone", async () => {
    show();
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      expect((await key("f", init)).defaultPrevented).toBe(false);
    }
    const input = wrapper!.get("input").element;
    expect((await key("f", {}, input)).defaultPrevented).toBe(false);
    expect((await key("?", { ctrlKey: true })).defaultPrevented).toBe(false);
    expect((await key("?", {}, input)).defaultPrevented).toBe(false);
    await key("w", { repeat: true });
    expect(button("Wrap").attributes("aria-pressed")).toBe("true");
    expect(wrapper!.classes()).not.toContain("j3-text-viewer--fullscreen");
  });

  it("leaves full screen when the text goes away", async () => {
    show();
    await key("f");
    await wrapper!.setProps({ loading: true });
    await wrapper!.setProps({ loading: false });
    expect(wrapper!.classes()).not.toContain("j3-text-viewer--fullscreen");
  });

  const sheet = () => wrapper!.get<HTMLDialogElement>("dialog.j3-shortcuts-dialog");

  it("opens the shortcuts sheet from its button and with ?, and closes it with ? and Close", async () => {
    show();
    const help = wrapper!.get<HTMLElement>("button.j3-text-viewer-help");
    expect(help.attributes()).toMatchObject({ "aria-label": "Keyboard shortcuts", "aria-haspopup": "dialog", "aria-keyshortcuts": "?" });
    expect(sheet().find(".j3-dialog-content").exists()).toBe(false);
    help.element.focus();
    await help.trigger("click");
    await vi.waitFor(() => expect(sheet().element.contains(document.activeElement)).toBe(true));
    expect(sheet().findAll(".j3-shortcuts-dialog-row").map(row => [
      row.get(".j3-shortcuts-dialog-label").text(), ...row.findAll("kbd").map(item => item.text()),
    ])).toEqual([
      ["Adjust text size", "+", "−"], ["Toggle word wrap", "W"], ["Toggle full screen", "F"], ["Show keyboard shortcuts", "?"],
    ]);
    expect((await key("?", {}, document.activeElement!)).defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(sheet().element.open).toBe(false));
    expect(document.activeElement).toBe(help.element);
    expect((await key("?", { shiftKey: true })).defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(sheet().element.open).toBe(true));
    await key("?", { repeat: true }, document.activeElement!);
    expect(sheet().element.open).toBe(true);
    await sheet().get(".j3-dialog-close").trigger("click");
    await vi.waitFor(() => expect(sheet().element.open).toBe(false));
  });

  it("keeps the viewer still behind the sheet", async () => {
    show();
    await key("?");
    await vi.waitFor(() => expect(sheet().element.open).toBe(true));
    for (const name of ["w", "f", "+", "-"]) {
      expect((await key(name, {}, document.activeElement!)).defaultPrevented).toBe(false);
    }
    expect(button("Wrap").attributes("aria-pressed")).toBe("true");
    expect(size()).toBe("0.75rem");
    expect(wrapper!.classes()).not.toContain("j3-text-viewer--fullscreen");
  });

  it("does not bring the sheet back when the text goes away and returns", async () => {
    show();
    await key("?");
    await vi.waitFor(() => expect(sheet().element.open).toBe(true));
    await wrapper!.setProps({ loading: true });
    await wrapper!.setProps({ loading: false });
    expect(sheet().find(".j3-dialog-content").exists()).toBe(false);
    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
  });

  it("copies the whole text", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator, "clipboard", "get").mockReturnValue({ writeText } as unknown as Clipboard);
    show();
    await wrapper!.get(".j3-copy-button button").trigger("click");
    expect(writeText).toHaveBeenCalledWith(TEXT);
    vi.restoreAllMocks();
  });
});

describe("J3TextViewer search", () => {
  it("counts and marks matching lines across case and accents, as text and marks only", async () => {
    show();
    await wrapper!.get("input").setValue("second");
    expect(lines().map(line => line.classes().includes("j3-text-viewer-line--hit"))).toEqual([false, true, false, false]);
    expect(wrapper!.get(".j3-search-field-count").text()).toContain("1");
    expect(wrapper!.findAll("mark").map(mark => mark.text())).toEqual(["Sécond"]);
    await wrapper!.get("input").setValue("<b>");
    expect(wrapper!.findAll("mark").map(mark => mark.text())).toEqual(["<b>"]);
    expect(wrapper!.find(".j3-text-viewer-body b").exists()).toBe(false);
    expect(lines()[3]!.get(".j3-text-viewer-text").element.textContent).toBe("<b>third</b> & last");
  });

  it("marks nothing in lines it does not count", async () => {
    show({ text: "a-b-c\nabc" });
    await wrapper!.get("input").setValue("abc");
    expect(lines()[0]!.find("mark").exists()).toBe(false);
    expect(lines()[1]!.get("mark").text()).toBe("abc");
  });
});

describe("J3TextViewer long texts", () => {
  const long = Array.from({ length: 100_000 }, (_, i) => `Line ${i + 1}`).join("\n");

  it("draws every line up to 500 and only the lines near the viewport above that", () => {
    show({ text: Array.from({ length: 500 }, (_, i) => `Line ${i + 1}`).join("\n") });
    expect(lines()).toHaveLength(500);
    expect(wrapper!.find('[role="listitem"]').exists()).toBe(false);
    wrapper!.unmount();
    show({ text: long });
    expect(wrapper!.get(".j3-text-viewer-count").text()).toBe("100,000 lines");
    expect(lines().length).toBeGreaterThan(5);
    expect(lines().length).toBeLessThan(80);
    expect(wrapper!.get(".j3-text-viewer-body").attributes("role")).toBe("list");
    expect(lines()[1]!.attributes()).toMatchObject({ role: "listitem", "aria-setsize": "100000", "aria-posinset": "2" });
  });

  it("draws the lines it scrolls to and finds matches in lines that are not drawn", async () => {
    show({ text: long });
    const view = wrapper!.get(".j3-scroll-area-viewport");
    (view.element as HTMLElement).scrollTop = 1_000_000;
    await view.trigger("scroll");
    const first = Number(lines()[0]!.attributes("aria-posinset"));
    expect(first).toBeGreaterThan(40_000);
    expect(lines()[0]!.text()).toContain(`Line ${first}`);
    await wrapper!.get("input").setValue("line 9999");
    expect(wrapper!.get(".j3-search-field-count").text()).toContain("19 results"); // 9999 to 89999 and 99990 to 99999
  });
});

describe("J3TextViewer place in a long text", () => {
  const long = (name: string) => Array.from({ length: 2000 }, (_, i) => `${name} ${i + 1}`).join("\n");
  const view = () => wrapper!.get(".j3-text-viewer-scroll > .j3-scroll-area-viewport").element as HTMLElement;
  const firstDrawn = () => Number(lines()[0]!.attributes("aria-posinset"));
  const scroll = async (to: number) => {
    view().scrollTop = to;
    view().dispatchEvent(new Event("scroll"));
    await nextTick();
  };

  it.each([
    ["loading", { loading: true }, { loading: false }],
    ["an error", { error: "Unable to load text file." }, { error: undefined }],
    ["loading another file", { loading: true }, { loading: false, text: long("Other") }],
  ])("opens at the first line again after %s", async (_, away, back) => {
    show({ text: long("Line"), wrap: false });
    await scroll(18_000);
    expect(firstDrawn()).toBeGreaterThan(500);
    await wrapper!.setProps(away);
    await wrapper!.setProps(back);
    await nextTick();
    expect(firstDrawn()).toBe(1);
    expect(view().scrollTop).toBe(0);
  });

  it("returns to the reader's place when its KeepAlive page is shown again", async () => {
    const Page = { props: ["shown"], setup: (p: { shown: boolean }) => () =>
      h("div", h(KeepAlive, null, { default: () => (p.shown ? h(J3TextViewer, { text: long("Line"), wrap: false }) : null) })) };
    wrapper = mount(Page as never, { props: { shown: true } as never, attachTo: document.body });
    await scroll(18_000);
    const [element, line] = [view(), firstDrawn()];
    await wrapper.setProps({ shown: false } as never);
    // A browser drops the scroll offset of a detached element without a scroll event.
    element.scrollTop = 0;
    await wrapper.setProps({ shown: true } as never);
    await nextTick();
    expect(view().scrollTop).toBe(18_000);
    expect(firstDrawn()).toBe(line);
  });
});

describe("J3TextViewer helpers and SSR", () => {
  it("splits lines, steps sizes, estimates heights and finds hits", () => {
    expect(textLines("a\r\nb\rc\nd\n")).toEqual(["a", "b", "c", "d", ""]);
    expect([stepTextSize(12, 1), stepTextSize(18, 1), stepTextSize(10, -1)]).toEqual([13, 18, 10]);
    expect(estimateLineHeight(0, 80, 19)).toBe(21);
    expect(estimateLineHeight(81, 80, 19)).toBe(40);
    expect(estimateLineHeight(5000, Infinity, 19)).toBe(21);
    const folded = foldLines(["Ünited Bank", "bank", "other"]);
    expect(findHits(() => folded, "  ")).toBeNull();
    expect(findHits(() => folded, "BANK united")?.count).toBe(1);
    expect(findHits(() => folded, "bank")?.count).toBe(2);
  });

  it.each([
    ["text", { text: TEXT }],
    ["long text", { text: Array.from({ length: 2000 }, (_, i) => `Line ${i}`).join("\n") }],
    ["loading", { loading: true }],
    ["empty", {}],
    ["error", { error: "Unable to load text file." }],
  ])("hydrates the %s state without warnings", async (_, props) => {
    const App = () => h(J3Provider, null, () => h(J3TextViewer, { title: "note.txt", ...props }));
    const html = await renderToString(createSSRApp(App).use(UI));
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const app = createSSRApp(App).use(UI);
    app.mount(host);
    await nextTick();
    expect(host.querySelector('[data-j3-cmp="J3TextViewer"]')).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    app.unmount();
    host.remove();
    vi.restoreAllMocks();
  });
});
