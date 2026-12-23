import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3DocumentViewer, J3Provider, J3ScrollArea, type J3DocumentViewerPage, type J3DocumentViewerProps } from "../src/index";
import { readPdfPages, type J3PdfjsLike } from "../src/documents";
import { documentPages, documentPdf } from "../src/primitives/document-pages";

const PAGES: J3DocumentViewerPage[] = [
  {
    page: 1, label: "Settlement cover", header: "BRAMBLEQUAY FREIGHT LTD", ref: "CASE HL-2026-14 · REV 2",
    blocks: [{ title: "Parties & accounts", lines: ["Sender: North Pier Trading LLC", "Beneficiary: Bramblequay Freight Ltd"] }],
    footer: "Page 1 of 3",
  },
  {
    page: 2, label: "Wire MT103 fields", header: "ALDERSTONE SAMPLE BANK", ref: "MT103-8821",
    blocks: [{ title: "SWIFT field extract", lines: [":59: Beneficiary: BRAMBLEQUAY FREIGHT LTD"] }],
    footer: "Page 2 of 3",
  },
  {
    page: 3, label: "Container manifest", header: "NORTH PIER LOGISTICS", ref: "MANIFEST HL-14",
    blocks: [{ title: "Carton lot summary", lines: ["Lot A: Ceramic display ware"] }],
    footer: "Page 3 of 3",
  },
];
const EARLIER = [{ ...PAGES[0]!, ref: "CASE HL-2026-14 · REV 1" }];

const mounted: VueWrapper[] = [];
const viewer = (props: Record<string, unknown> = {}) => {
  const wrapper = mount(J3DocumentViewer, {
    props: { title: "W12.pdf", pages: PAGES, ...props }, global: { plugins: [UI] }, attachTo: document.body,
  });
  mounted.push(wrapper);
  return wrapper;
};
const button = (wrapper: VueWrapper, name: string) => wrapper.get(`.j3-doc-viewer-${name}`);
const press = async (wrapper: VueWrapper, key: string, init: Record<string, unknown> = {}) => {
  await wrapper.trigger("keydown", { key, ...init });
};
const count = (wrapper: VueWrapper) => wrapper.get(".j3-doc-viewer-count").text();
const zoom = (wrapper: VueWrapper) => wrapper.get(".j3-doc-viewer-zoom").text();
const sheet = (wrapper: VueWrapper) => wrapper.get("[data-j3-viewer-media]");

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  vi.restoreAllMocks();
});

describe("J3DocumentViewer states", () => {
  it("draws the bar, thumbnails and the current page as text", () => {
    const wrapper = viewer();
    expect(wrapper.attributes()).toMatchObject({ "data-j3-cmp": "J3DocumentViewer", "aria-label": "W12.pdf", tabindex: "-1" });
    expect(count(wrapper)).toBe("Page 1 of 3");
    expect(wrapper.findAll(".j3-doc-viewer-thumb").map((thumb) => thumb.text())).toEqual([
      "1Settlement cover", "2Wire MT103 fields", "3Container manifest",
    ]);
    expect(wrapper.get(".j3-doc-viewer-thumb").attributes()).toMatchObject({ "aria-pressed": "true", "aria-current": "page" });
    expect(sheet(wrapper).get("h4").text()).toBe("Parties & accounts");
    expect(sheet(wrapper).findAll("p")).toHaveLength(2);
    expect(button(wrapper, "fit").attributes("aria-pressed")).toBe("true");
    expect(wrapper.find(".j3-doc-viewer-compare").exists()).toBe(false);
    expect(wrapper.find(".j3-doc-viewer-copy-link").exists()).toBe(false);
  });

  it("shows a loading skeleton, an error with Retry, and the action card when there are no pages", async () => {
    const loading = viewer({ loading: true });
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(2);
    expect(loading.find(".j3-doc-viewer-bar").exists()).toBe(false);

    const failed = viewer({ error: "PDF file stream interrupted." });
    expect(failed.get("[role=alert]").text()).toContain("Could not open documentPDF file stream interrupted.");
    await failed.get(".j3-error-state-retry").trigger("click");
    expect(failed.emitted("retry")).toHaveLength(1);

    const empty = viewer({ pages: undefined });
    expect(empty.get(".j3-empty-state--card").text()).toContain("No pages to show");
  });

  it("does not throw on missing or untyped values", () => {
    const wrapper = viewer({
      title: undefined, initialPage: Number.NaN, initialZoom: "wide", comparePages: 4,
      pages: [null, "page", { page: {}, header: 12, blocks: "none" }, { blocks: [null, { title: null, lines: ["a", null, 3] }] }],
    });
    expect(count(wrapper)).toBe("Page 1 of 2");
    expect(zoom(wrapper)).toBe("100%");
    expect(sheet(wrapper).get("strong").text()).toBe("12");
    expect(wrapper.attributes("aria-label")).toBe("Document");
    for (const pages of [{}, 7, "text", null]) expect(viewer({ pages }).find(".j3-empty-state").exists()).toBe(true);
  });
});

describe("J3DocumentViewer keys and controls", () => {
  it("turns pages with the arrow and page keys, stops at the ends and resets zoom and rotation", async () => {
    const wrapper = viewer();
    await press(wrapper, "+");
    await press(wrapper, "r");
    expect(sheet(wrapper).attributes("style")).toContain("scale(1.25) rotate(90deg)");
    await press(wrapper, "ArrowRight");
    expect(count(wrapper)).toBe("Page 2 of 3");
    expect(sheet(wrapper).attributes("style")).toContain("scale(1) rotate(0deg)");
    await press(wrapper, "PageDown");
    await press(wrapper, "PageDown");
    expect(count(wrapper)).toBe("Page 3 of 3");
    expect(button(wrapper, "next").attributes("disabled")).toBeDefined();
    await press(wrapper, "ArrowLeft");
    await press(wrapper, "PageUp");
    await press(wrapper, "PageUp");
    expect(count(wrapper)).toBe("Page 1 of 3");
    expect(wrapper.emitted("page-change")).toEqual([[2], [3], [2], [1]]);
    expect(wrapper.emitted("zoom-change")).toEqual([[125], [100]]);
  });

  it("keeps focus in the viewer when a page button turns disabled", async () => {
    const wrapper = viewer({ initialPage: 2 });
    (button(wrapper, "next").element as HTMLElement).focus();
    await button(wrapper, "next").trigger("click");
    expect(button(wrapper, "next").attributes("disabled")).toBeDefined();
    expect(document.activeElement).toBe(wrapper.element);
  });

  it("zooms in steps within 25 to 800 %, resets with 0 and toggles with 1", async () => {
    const wrapper = viewer({ initialZoom: 780 });
    await press(wrapper, "=");
    expect(zoom(wrapper)).toBe("800%");
    await press(wrapper, "0");
    expect(zoom(wrapper)).toBe("100%");
    for (let i = 0; i < 5; i += 1) await press(wrapper, "-");
    expect(zoom(wrapper)).toBe("25%");
    expect(button(wrapper, "fit").attributes("aria-pressed")).toBe("false");
    await button(wrapper, "fit").trigger("click");
    await press(wrapper, "1");
    expect(zoom(wrapper)).toBe("200%");
    await button(wrapper, "actual").trigger("click");
    expect(zoom(wrapper)).toBe("100%");
  });

  it("leaves browser shortcuts and typing alone", async () => {
    const wrapper = viewer({ comparePages: EARLIER });
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
      for (const key of ["c", "+", "f", "ArrowRight"]) await press(wrapper, key, init);
    }
    await button(wrapper, "find").trigger("click");
    await wrapper.get("input").trigger("keydown", { key: "r" });
    await wrapper.get("input").trigger("keydown", { key: "ArrowRight" });
    expect([count(wrapper), zoom(wrapper)]).toEqual(["Page 1 of 3", "100%"]);
    expect(sheet(wrapper).attributes("style")).toContain("rotate(0deg)");
    expect(wrapper.classes()).not.toContain("j3-doc-viewer--full");
    expect(button(wrapper, "compare").attributes("aria-pressed")).toBe("false");
  });

  it("covers the page with F, leaves with Escape and gives focus back", async () => {
    const wrapper = viewer();
    const opener = button(wrapper, "screen").element as HTMLElement;
    opener.focus();
    await button(wrapper, "screen").trigger("click");
    expect(wrapper.classes()).toContain("j3-doc-viewer--full");
    expect(button(wrapper, "screen").text()).toBe("Exit");
    expect(document.activeElement).toBe(wrapper.element);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(wrapper.classes()).not.toContain("j3-doc-viewer--full");
    expect(document.activeElement).toBe(opener);
    await press(wrapper, "F");
    expect(wrapper.classes()).toContain("j3-doc-viewer--full");
    await wrapper.setProps({ loading: true });
    expect(wrapper.classes()).not.toContain("j3-doc-viewer--full");
  });

  const shortcuts = (wrapper: VueWrapper) => wrapper.get<HTMLDialogElement>("dialog.j3-shortcuts-dialog");
  const rows = (wrapper: VueWrapper) => shortcuts(wrapper).findAll(".j3-shortcuts-dialog-row").map((row) => [
    row.get(".j3-shortcuts-dialog-label").text(), ...row.findAll("kbd").map((item) => item.text()),
  ]);
  const openSheet = async (wrapper: VueWrapper) => {
    await press(wrapper, "?", { shiftKey: true });
    await vi.waitFor(() => expect(shortcuts(wrapper).element.open).toBe(true));
  };

  it("opens the shortcuts sheet from its button and with ?, and closes it with ? and Close", async () => {
    const wrapper = viewer({ comparePages: EARLIER });
    const help = button(wrapper, "help");
    expect(help.attributes()).toMatchObject({ "aria-label": "Keyboard shortcuts", "aria-haspopup": "dialog", "aria-keyshortcuts": "?" });
    expect(shortcuts(wrapper).find(".j3-dialog-content").exists()).toBe(false);
    (help.element as HTMLElement).focus();
    await help.trigger("click");
    await vi.waitFor(() => expect(shortcuts(wrapper).element.contains(document.activeElement)).toBe(true));
    expect(rows(wrapper)).toEqual([
      ["Previous / next page", "←", "→"], ["Zoom in, zoom out, reset to 100%", "+", "−", "0"], ["Rotate 90° clockwise", "R"],
      ["Toggle side-by-side version compare", "C"], ["Toggle full screen (focus-trapped)", "F"],
      ["Show or hide keyboard shortcuts", "?"], ["Close full screen or shortcuts", "Esc"],
    ]);
    await shortcuts(wrapper).trigger("keydown", { key: "?" });
    await vi.waitFor(() => expect(shortcuts(wrapper).element.open).toBe(false));
    expect(document.activeElement).toBe(help.element);
    await openSheet(wrapper);
    await shortcuts(wrapper).trigger("keydown", { key: "?", repeat: true });
    expect(shortcuts(wrapper).element.open).toBe(true);
    await shortcuts(wrapper).get(".j3-dialog-close").trigger("click");
    await vi.waitFor(() => expect(shortcuts(wrapper).element.open).toBe(false));
  });

  it("ignores ? with a modifier or in the search field, and lists C only with an earlier version", async () => {
    const wrapper = viewer();
    await press(wrapper, "?", { ctrlKey: true });
    await button(wrapper, "find").trigger("click");
    await wrapper.get("input").trigger("keydown", { key: "?" });
    expect(shortcuts(wrapper).element.open).toBe(false);
    await openSheet(wrapper);
    expect(rows(wrapper).map((row) => row[1])).toEqual(["←", "+", "R", "F", "?", "Esc"]);
  });

  it("keeps the document still behind the sheet", async () => {
    const wrapper = viewer({ comparePages: EARLIER });
    await openSheet(wrapper);
    for (const key of ["+", "-", "1", "r", "f", "c", "ArrowRight", "PageDown"]) await shortcuts(wrapper).trigger("keydown", { key });
    expect([count(wrapper), zoom(wrapper)]).toEqual(["Page 1 of 3", "100%"]);
    expect(sheet(wrapper).attributes("style")).toContain("rotate(0deg)");
    expect(wrapper.classes()).not.toContain("j3-doc-viewer--full");
    expect(button(wrapper, "compare").attributes("aria-pressed")).toBe("false");
  });

  it("does not bring the sheet back when the document goes away and returns", async () => {
    const wrapper = viewer();
    await openSheet(wrapper);
    await wrapper.setProps({ loading: true });
    expect(wrapper.find("dialog").exists()).toBe(false);
    await wrapper.setProps({ loading: false });
    expect(shortcuts(wrapper).element.open).toBe(false);
    expect(shortcuts(wrapper).find(".j3-dialog-content").exists()).toBe(false);
    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
  });

  it("finds text by page, steps through the matches and marks them", async () => {
    const wrapper = viewer({ initialPage: 3 });
    await button(wrapper, "find").trigger("click");
    const status = () => wrapper.get(".j3-doc-viewer-search > small").text();
    expect(status()).toBe("Type to highlight");
    expect(wrapper.get(".j3-doc-viewer-match-next").attributes("disabled")).toBeDefined();
    await wrapper.get("input").setValue("bramblequay");
    expect([count(wrapper), status()]).toEqual(["Page 1 of 3", "Page match 1 of 2"]);
    expect(sheet(wrapper).get("mark").text()).toBe("BRAMBLEQUAY");
    await wrapper.get(".j3-doc-viewer-match-next").trigger("click");
    expect([count(wrapper), status()]).toEqual(["Page 2 of 3", "Page match 2 of 2"]);
    await wrapper.get(".j3-doc-viewer-match-next").trigger("click");
    await wrapper.get(".j3-doc-viewer-match-prev").trigger("click");
    expect([count(wrapper), status()]).toEqual(["Page 2 of 3", "Page match 2 of 2"]);
    await wrapper.get("input").setValue("zebra 42");
    expect(status()).toBe("No matches");
  });

  it("compares with the earlier version and says when it has no such page", async () => {
    const wrapper = viewer({ comparePages: EARLIER });
    await press(wrapper, "c");
    expect(button(wrapper, "compare").attributes("aria-pressed")).toBe("true");
    const panes = () => wrapper.findAll(".j3-doc-viewer-view").map((pane) => pane.text());
    expect(panes()[0]).toContain("Current version");
    expect(panes()[1]).toContain("Earlier versionBRAMBLEQUAY FREIGHT LTDCASE HL-2026-14 · REV 1");
    await press(wrapper, "ArrowRight");
    expect(panes()[1]).toContain("No page 2");
    await wrapper.setProps({ comparePages: [] });
    expect(panes()).toHaveLength(1);
  });

  it("scrolls both compared pages together without an echo", async () => {
    const wrapper = viewer({ comparePages: EARLIER });
    await press(wrapper, "c");
    const [main, earlier] = wrapper.findAll(".j3-doc-viewer-view > .j3-scroll-area-viewport").map((view) => view.element as HTMLElement);
    // The earlier page is shorter and stops at 40.
    let top = 0;
    Object.defineProperty(earlier!, "scrollTop", { get: () => top, set: (to: number) => { top = Math.min(40, to); }, configurable: true });
    main!.scrollTop = 90;
    main!.dispatchEvent(new Event("scroll"));
    expect(top).toBe(40);
    earlier!.dispatchEvent(new Event("scroll"));
    expect(main!.scrollTop).toBe(90);
    top = 10;
    earlier!.dispatchEvent(new Event("scroll"));
    expect(main!.scrollTop).toBe(10);
  });
});

describe("J3DocumentViewer place, link and file", () => {
  it("remembers page and zoom in the history entry, not in sessionStorage", async () => {
    const stored = vi.spyOn(Storage.prototype, "setItem");
    const first = viewer({ docId: "doc-w12" });
    await press(first, "ArrowRight");
    await press(first, "+");
    first.unmount();
    mounted.length = 0;
    const again = viewer({ docId: "doc-w12" });
    await nextTick();
    expect([count(again), zoom(again)]).toEqual(["Page 2 of 3", "125%"]);
    const other = viewer({ docId: "doc-w15" });
    await nextTick();
    expect(count(other)).toBe("Page 1 of 3");
    expect(stored).not.toHaveBeenCalled();
  });

  it("keeps a remembered page until the pages arrive", async () => {
    const first = viewer({ docId: "doc-late" });
    await press(first, "PageDown");
    await press(first, "PageDown");
    first.unmount();
    mounted.length = 0;
    const late = viewer({ docId: "doc-late", pages: [], loading: true });
    await nextTick();
    await late.setProps({ pages: PAGES, loading: false });
    expect(count(late)).toBe("Page 3 of 3");
  });

  it("opens the page and zoom of a link to its document only", async () => {
    window.history.replaceState(null, "", "/files?doc=doc-w12&page=3&zoom=150");
    const linked = viewer({ docId: "doc-w12" });
    await nextTick();
    expect([count(linked), zoom(linked)]).toEqual(["Page 3 of 3", "150%"]);
    expect(linked.emitted("page-change")).toEqual([[3]]);
    const unlinked = viewer({ docId: "doc-w15" });
    await nextTick();
    expect([count(unlinked), zoom(unlinked)]).toEqual(["Page 1 of 3", "100%"]);
    window.history.replaceState(null, "", "/files?doc=doc-w16&page=99&zoom=-5");
    const wild = viewer({ docId: "doc-w16" });
    await nextTick();
    expect([count(wild), zoom(wild)]).toEqual(["Page 3 of 3", "100%"]);
  });

  it("starts a new document on its own place and keeps two viewers of one document apart", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const wrapper = viewer({ docId: "doc-a" });
    await press(wrapper, "PageDown");
    await wrapper.setProps({ docId: "doc-b" });
    await nextTick();
    expect(count(wrapper)).toBe("Page 1 of 3");
    const area = mount(J3ScrollArea, { props: { scrollKey: "doc-b" }, global: { plugins: [UI] } });
    mounted.push(area);
    await flushPromises();
    expect(warn).not.toHaveBeenCalled();
    const twin = viewer({ docId: "doc-b" });
    await flushPromises();
    await press(wrapper, "PageDown");
    expect([count(wrapper), count(twin)]).toEqual(["Page 2 of 3", "Page 1 of 3"]);
    expect(warn.mock.calls.flat().join(" ")).toContain('J3DocumentViewer: docId "doc-b" is already used');
  });

  it("copies the page's text and a link to the place shown", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    window.history.replaceState(null, "", "/files?view=all#top");
    const wrapper = viewer({ docId: "doc-w12", initialPage: 2 });
    await nextTick();
    await button(wrapper, "copy-text").get("button").trigger("click");
    await button(wrapper, "copy-link").get("button").trigger("click");
    vi.unstubAllGlobals();
    const [text, link] = writeText.mock.calls.map((call) => (call as unknown as string[])[0]!);
    expect(text).toBe("ALDERSTONE SAMPLE BANK\nMT103-8821\nSWIFT field extract\n:59: Beneficiary: BRAMBLEQUAY FREIGHT LTD");
    expect(new URL(link!).search + new URL(link!).hash).toBe("?view=all&doc=doc-w12&page=2&zoom=100#top");
  });

  it("downloads a PDF that pdf.js reads back, every line of it", async () => {
    let blob: Blob | undefined;
    vi.spyOn(URL, "createObjectURL").mockImplementation((value) => { blob = value as Blob; return "blob:test"; });
    let name = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { name = this.download; });
    const lines = Array.from({ length: 120 }, (_, index) => `Line ${index + 1} (café – “ok” \\ 100 €)`);
    const wrapper = viewer({ docId: "doc-w12", pages: [{ header: "Long", blocks: [{ lines: [...lines, "付款 " + "word ".repeat(40)] }] }, PAGES[1]] });
    await button(wrapper, "download").trigger("click");
    expect(name).toBe("doc-w12.pdf");
    expect(blob?.type).toBe("application/pdf");
    const read = await readPdfPages(documentPdf("W12.pdf", documentPages(wrapper.props("pages"))), { loadPdfjs: legacy });
    const text = read.flatMap((page) => [page.header, ...page.blocks!.flatMap((block) => block.lines!)]);
    expect(read).toHaveLength(4);
    for (const line of lines) expect(text).toContain(line);
    expect(text.join(" ").match(/word/g)).toHaveLength(40);
    expect(text.join(" ")).toContain("?? word");
    expect(read[3]!.label).toBe("ALDERSTONE SAMPLE BANK");
  });
});

const legacy = async () => (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as J3PdfjsLike;

describe("documentPdf", () => {
  it("still saves the pages when the title is null", () => {
    const file = new TextDecoder("latin1").decode(documentPdf(null as unknown as string, documentPages(PAGES)));
    expect(file).toContain("(BRAMBLEQUAY FREIGHT LTD) Tj");
    expect(file).not.toContain("(null)");
  });
});

describe("@j3w1/ui/documents", () => {
  it("refuses unsafe URLs before loading pdf.js", async () => {
    const loadPdfjs = vi.fn(legacy);
    for (const url of ["javascript:alert(1)", "data:application/pdf;base64,AA", "//host/a.pdf", "file:///etc/passwd", ""]) {
      await expect(readPdfPages(url, { loadPdfjs })).rejects.toThrow(TypeError);
    }
    expect(loadPdfjs).not.toHaveBeenCalled();
  });

  it("leaves the caller's bytes alone, sets the worker and always closes the file", async () => {
    const destroy = vi.fn(async () => undefined);
    const pdfjs: J3PdfjsLike = {
      GlobalWorkerOptions: { workerSrc: "" },
      getDocument: (input) => {
        structuredClone((input as { data: Uint8Array }).data.buffer, { transfer: [(input as { data: Uint8Array }).data.buffer as ArrayBuffer] });
        return { promise: Promise.reject(new Error("broken")), destroy };
      },
    };
    const bytes = new Uint8Array([1, 2, 3]);
    await expect(readPdfPages(bytes, { workerSrc: "/pdf.worker.mjs", loadPdfjs: async () => pdfjs })).rejects.toThrow("broken");
    expect([...bytes]).toEqual([1, 2, 3]);
    expect(pdfjs.GlobalWorkerOptions.workerSrc).toBe("/pdf.worker.mjs");
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});

describe("J3DocumentViewer server rendering and selection", () => {
  const App = (props: Record<string, unknown>) => ({
    render: () => h(J3Provider, null, () => h(J3DocumentViewer, { title: "W12.pdf", pages: PAGES, comparePages: EARLIER, docId: "doc-ssr", ...props })),
  });

  it.each([["ready", {}], ["loading", { loading: true }], ["error", { error: "Interrupted." }], ["empty", { pages: [] }]])(
    "renders %s on the server and hydrates without a warning", async (_, props) => {
      const app = App(props);
      const host = document.body.appendChild(document.createElement("div"));
      host.innerHTML = await renderToString(createSSRApp(app).use(UI));
      expect(host.querySelector(".j3-doc-viewer")).not.toBeNull();
      const warn = vi.spyOn(console, "warn");
      const error = vi.spyOn(console, "error");
      const client = createSSRApp(app).use(UI);
      client.mount(host);
      await nextTick();
      expect([...warn.mock.calls, ...error.mock.calls]).toEqual([]);
      client.unmount();
      host.remove();
    },
  );

  it("follows the provider's selection and lets the prop override it, in every part", async () => {
    const off = mount(J3Provider, {
      props: { selectable: false }, slots: { default: () => h(J3DocumentViewer, { pages: PAGES }) }, global: { plugins: [UI] },
    });
    expect(off.get(".j3-doc-viewer").attributes("data-j3-selectable")).toBe("false");
    const wrapper = viewer({ docId: "doc-w12", comparePages: EARLIER, selectable: "all" });
    await press(wrapper, "c");
    await button(wrapper, "find").trigger("click");
    const steps: Partial<J3DocumentViewerProps>[] = [
      { selectable: "all" }, { selectable: false }, { error: "Interrupted." }, { error: "", loading: true }, { loading: false, pages: [] },
    ];
    for (const props of steps) {
      await wrapper.setProps(props);
      const parts = wrapper.findAll("[data-j3-selectable]");
      expect(parts.length).toBeGreaterThan(0);
      for (const part of parts) expect(part.attributes("data-j3-selectable"), part.html()).toBe(String(wrapper.props("selectable")));
    }
  });
});
