import { mount, type VueWrapper } from "@vue/test-utils";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createSSRApp, h, nextTick, provide, reactive } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, { J3ImageViewer, J3Lightbox, J3Provider, type J3ImageViewerItem } from "../src/index";

const svg = (name: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><title>${name}</title></svg>`)}`;
const ITEMS: J3ImageViewerItem[] = [
  { title: "Carton lot HL-14", src: svg("one"), alt: "Carton outline", meta: { Format: "JPG", Pages: 1 } },
  { title: "Receipt R12", src: svg("two"), alt: "Bank slip" },
  { title: "Cover page", src: svg("three"), meta: { Format: "PNG" } },
];

const loaded: string[] = [];
let wrapper: VueWrapper | undefined;
beforeEach(() => {
  loaded.length = 0;
  vi.stubGlobal("Image", class { set src(value: string) { loaded.push(value); } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  wrapper?.unmount();
  wrapper = undefined;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const viewer = (props: Record<string, unknown> = {}) => {
  wrapper = mount(J3ImageViewer, { attachTo: document.body, props: { items: ITEMS, ...props }, global: { plugins: [UI], stubs: { transition: true } } });
  return wrapper;
};
const lightbox = (props: Record<string, unknown> = {}, slots = {}) => {
  wrapper = mount({ setup() { provide("j3-specimen", true); return () => h(J3Lightbox, { open: true, src: svg("one"), alt: "Parcel outline", ...props }, slots); } }, {
    attachTo: document.body, global: { plugins: [UI], stubs: { transition: true } },
  });
  return wrapper;
};
const zoomText = (w: VueWrapper) => w.get(".j3-image-viewer-zoom").text();
const tool = (w: VueWrapper, name: string) => w.findAll(".j3-image-viewer-tools button").find((b) => b.text() === name || b.attributes("aria-label") === name)!;
const key = (w: VueWrapper, name: string, init = {}) => w.get(".j3-image-viewer").trigger("keydown", { key: name, ...init });
/** happy-dom lays nothing out, so the picture and its frame get a size. */
const size = (el: Element, width: number, height: number, natural?: number) => {
  for (const [name, value] of Object.entries({ offsetWidth: width, clientWidth: width, offsetHeight: height, clientHeight: height, ...(natural ? { naturalWidth: natural } : {}) })) {
    Object.defineProperty(el, name, { configurable: true, get: () => value });
  }
};

describe("Image viewer review corrections", () => {
  it.each(["viewer", "lightbox"])("keeps the %s's picture when the one already left fails late", async (kind) => {
    const w = kind === "viewer" ? viewer() : lightbox({ src: ITEMS[0]!.src });
    const image = kind === "viewer" ? ".j3-image-viewer-image" : ".j3-lightbox-image";
    const late = w.get(image).element;
    if (kind === "viewer") await key(w, "ArrowRight");
    else {
      w.unmount();
      const props = reactive({ open: true, src: ITEMS[0]!.src });
      wrapper = mount({ setup() { provide("j3-specimen", true); return () => h(J3Lightbox, { ...props }); } }, { attachTo: document.body, global: { plugins: [UI], stubs: { transition: true } } });
      const left = wrapper.get(image).element;
      props.src = ITEMS[1]!.src;
      await nextTick();
      left.dispatchEvent(new Event("error"));
      await nextTick();
      expect(wrapper.get(image).attributes("src")).toBe(ITEMS[1]!.src);
      await wrapper.get(image).trigger("error");
      expect(wrapper.find(image).exists()).toBe(false);
      return;
    }
    late.dispatchEvent(new Event("error"));
    await nextTick();
    expect(w.get(image).attributes("src")).toBe(ITEMS[1]!.src);
    await w.get(image).trigger("error");
    expect(w.find(image).exists()).toBe(false);
  });

  it("hands focus to the stage when a key turns off the focused button", async () => {
    const w = viewer({ modelValue: 1 });
    const stage = w.get(".j3-image-viewer-stage").element;
    const next = w.get<HTMLElement>('[aria-label="Next image"]');
    next.element.focus();
    await next.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(document.activeElement).toBe(stage);
    await w.setProps({ modelValue: 0 });
    const info = tool(w, "Info");
    (info.element as HTMLElement).focus();
    await info.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(document.activeElement).toBe(stage);
  });

  it("hands focus to the lightbox view when a key turns off the focused step", async () => {
    const props = reactive({ open: true, src: ITEMS[1]!.src, index: 1, total: 3, onNext: () => { props.index += 1; } });
    wrapper = mount({ setup() { provide("j3-specimen", true); return () => h(J3Lightbox, { ...props }); } }, { attachTo: document.body, global: { plugins: [UI], stubs: { transition: true } } });
    const next = wrapper.get<HTMLElement>('[aria-label="Next image"]');
    next.element.focus();
    await next.trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(props.index).toBe(2);
    expect(document.activeElement).toBe(wrapper.get(".j3-lightbox-view").element);
  });

  it("hands focus on when the focused step disappears, and leaves focus outside alone", async () => {
    const outside = document.body.appendChild(document.createElement("button"));
    const w = viewer({ modelValue: 1 });
    w.get<HTMLElement>('[aria-label="Next image"]').element.focus();
    await w.setProps({ items: [ITEMS[1]!], modelValue: 0 });
    await nextTick();
    expect(w.find('[aria-label="Next image"]').exists()).toBe(false);
    expect(document.activeElement).toBe(w.get(".j3-image-viewer-stage").element);
    await w.setProps({ items: ITEMS });
    w.get<HTMLElement>('[aria-label="Next image"]').element.focus();
    const moved = w.setProps({ items: [ITEMS[1]!] });
    void nextTick(() => outside.focus());
    await moved;
    await nextTick();
    expect(document.activeElement, "focus the app moved itself").toBe(outside);
    await w.setProps({ items: ITEMS });
    outside.focus();
    await w.setProps({ items: [ITEMS[1]!] });
    await nextTick();
    expect(document.activeElement).toBe(outside);
    w.unmount();

    const props = reactive({ open: true, src: ITEMS[0]!.src, index: 1, total: 3 });
    wrapper = mount({ setup() { provide("j3-specimen", true); return () => h(J3Lightbox, { ...props }); } }, { attachTo: document.body, global: { plugins: [UI], stubs: { transition: true } } });
    wrapper.get<HTMLElement>('[aria-label="Next image"]').element.focus();
    props.total = 0;
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(wrapper.get(".j3-lightbox-view").element);
  });
});

describe("J3ImageViewer states", () => {
  it("shows the gallery at fit with its toolbar, stage and thumbnails", () => {
    const w = viewer();
    const root = w.get("[data-j3-cmp='J3ImageViewer']");
    expect(root.element.tagName).toBe("SECTION");
    expect(root.attributes()).toMatchObject({ tabindex: "0", "aria-label": "Carton lot HL-14", "data-j3-selectable": "true" });
    expect(w.get(".j3-image-viewer-title").text()).toBe("Carton lot HL-14");
    expect(w.get(".j3-image-viewer-count").text()).toBe("1 / 3");
    expect(zoomText(w)).toBe("100%");
    expect(w.findAll(".j3-image-viewer-tools button").map((b) => b.attributes("aria-label") ?? b.text())).toEqual([
      "Zoom out", "Zoom in", "1:1", "Fit", "Rotate 90 degrees", "Info", "Keyboard shortcuts", "Full screen",
    ]);
    expect(w.findAll("button.j3-icon-button").map((b) => b.attributes("aria-label"))).toEqual([
      "Zoom out", "Zoom in", "Rotate 90 degrees", "Previous image", "Next image",
    ]);
    expect(tool(w, "Fit").attributes("aria-pressed")).toBe("true");
    expect(tool(w, "1:1").attributes("aria-pressed")).toBe("false");
    expect(w.get(".j3-image-viewer-stage").attributes()).toMatchObject({ role: "group", tabindex: "0", "aria-label": "Image canvas" });
    expect(w.get(".j3-image-viewer-image").attributes("alt")).toBe("Carton outline");
    expect(w.get(".j3-image-viewer-nav--previous").attributes("disabled")).toBeDefined();
    expect(w.get(".j3-image-viewer-nav--next").attributes("disabled")).toBeUndefined();
    expect(w.findAll(".j3-image-viewer-thumb").map((b) => [b.attributes("aria-label"), b.attributes("aria-pressed")])).toEqual([
      ["Show Carton lot HL-14", "true"], ["Show Receipt R12", "false"], ["Show Cover page", "false"],
    ]);
    expect(w.find(".j3-image-viewer-map").exists()).toBe(false);
    expect(w.find(".j3-image-viewer-info").exists()).toBe(false);
  });

  it("replaces the viewer while loading, on error and without images", async () => {
    const w = viewer({ loading: true });
    expect(w.findAll(".j3-skeleton-line")).toHaveLength(2);
    expect(w.find(".j3-image-viewer-stage").exists()).toBe(false);
    await w.setProps({ loading: false, error: "Image failed to decode." });
    expect(w.get(".j3-error-state-title").text()).toBe("Image failed to load");
    expect(w.get(".j3-error-state-message").text()).toBe("Image failed to decode.");
    await w.get(".j3-error-state-retry").trigger("click");
    expect(w.emitted("retry")).toEqual([[]]);
    await w.setProps({ error: undefined, items: [] });
    expect(w.get(".j3-empty-state--card .j3-empty-state-title").text()).toBe("No images");
    expect(w.get(".j3-empty-state-message").text()).toBe("Attach an image to inspect it here.");
    expect(w.get("[data-j3-cmp='J3ImageViewer']").classes()).toContain("j3-image-viewer--state");
    await w.setProps({ items: ITEMS });
    expect(w.find(".j3-image-viewer-stage").exists()).toBe(true);
  });

  it("hides the strip and the arrows for one image", () => {
    const w = viewer({ items: ITEMS.slice(0, 1) });
    expect(w.find(".j3-image-viewer-strip").exists()).toBe(false);
    expect(w.find(".j3-image-viewer-nav").exists()).toBe(false);
  });

  it("copes with missing, untyped and out-of-range values", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const w = viewer({ items: undefined, modelValue: undefined });
    expect(w.text()).toContain("No images");
    for (const items of [null, "x", {}]) {
      await w.setProps({ items: items as never });
      expect(w.text()).toContain("No images");
    }
    await w.setProps({ items: [null, { meta: null }, { src: 4 }] as never, modelValue: 99 });
    expect(w.get(".j3-image-viewer-count").text()).toBe("3 / 3");
    expect(w.get(".j3-image-viewer-title").text()).toBe("Image");
    expect(w.get("[data-j3-cmp='J3ImageViewer']").attributes("aria-label")).toBe("Image viewer");
    expect(w.get(".j3-image-viewer-missing").text()).toBe("Preview unavailable");
    expect(w.get(".j3-image-viewer-thumb").attributes("aria-label")).toBe("Show image 1");
    await w.setProps({ modelValue: Number.NaN });
    expect(w.get(".j3-image-viewer-count").text()).toBe("1 / 3");
    await w.setProps({ modelValue: 1.9 });
    expect(w.get(".j3-image-viewer-count").text()).toBe("2 / 3");
    expect(warn).toHaveBeenCalled();
  });

  it("refuses unsafe addresses and replaces an image that fails to load", async () => {
    for (const src of ["javascript:alert(1)", "data:text/html,<b>x</b>", "//host/a.png", "java\nscript:alert(1)"]) {
      const w = viewer({ items: [{ title: "Bad", src }, ITEMS[0]] });
      expect(w.find(".j3-image-viewer-image").exists()).toBe(false);
      expect(w.findAll(".j3-image-viewer-thumb-image")).toHaveLength(1);
      expect(w.html()).not.toContain("alert(1)");
      w.unmount();
    }
    const w = viewer();
    await w.get(".j3-image-viewer-image").trigger("error");
    expect(w.get(".j3-image-viewer-stage").text()).toBe("Preview unavailable");
    await tool(w, "Zoom in").trigger("click");
    await key(w, "ArrowRight");
    expect(w.get(".j3-image-viewer-image").attributes("src")).toBe(ITEMS[1]!.src);
  });
});

describe("J3ImageViewer moving between images", () => {
  it("emits the index from the arrows, the thumbnails and the keys, and stops at both ends", async () => {
    const w = viewer();
    await w.get(".j3-image-viewer-nav--next").trigger("click");
    await w.findAll(".j3-image-viewer-thumb")[2]!.trigger("click");
    await key(w, "ArrowRight");
    await key(w, "ArrowLeft");
    expect(w.emitted("update:modelValue")).toEqual([[1], [2], [1]]);
    await key(w, "ArrowLeft");
    await key(w, "ArrowLeft");
    expect(w.emitted("update:modelValue")).toEqual([[1], [2], [1], [0]]);
  });

  it("follows modelValue and does not echo it", async () => {
    const w = viewer({ modelValue: 0 });
    await w.setProps({ modelValue: 2 });
    expect(w.get(".j3-image-viewer-count").text()).toBe("3 / 3");
    expect(w.emitted("update:modelValue")).toBeUndefined();
  });

  it("keeps a valid image when the list shrinks in place", async () => {
    const state = reactive({ items: [...ITEMS] });
    wrapper = mount({ render: () => h(J3ImageViewer, { items: state.items, modelValue: 2 }) }, { global: { plugins: [UI], stubs: { transition: true } } });
    state.items.pop();
    await nextTick();
    await nextTick();
    expect(wrapper.get(".j3-image-viewer-count").text()).toBe("2 / 2");
  });

  it("hands focus to the stage only when the pressed arrow turns off", async () => {
    const w = viewer();
    const next = w.get<HTMLButtonElement>(".j3-image-viewer-nav--next");
    next.element.focus();
    await next.trigger("click");
    expect(document.activeElement).toBe(next.element);
    await next.trigger("click");
    expect(document.activeElement).toBe(w.get(".j3-image-viewer-stage").element);
  });

  it("opens every image at fit and unturned", async () => {
    const w = viewer();
    await key(w, "+");
    await key(w, "r");
    expect(w.get(".j3-image-viewer-image").attributes("style")).toContain("scale(1.5) rotate(90deg)");
    await key(w, "ArrowRight");
    expect(zoomText(w)).toBe("100%");
    expect(w.get(".j3-image-viewer-image").attributes("style")).toContain("scale(1) rotate(0deg)");
  });

  it("loads the neighbours ahead, and only safe ones", async () => {
    const w = viewer({ items: [ITEMS[0], ITEMS[1], { title: "Bad", src: "javascript:alert(1)" }] });
    expect(loaded).toEqual([ITEMS[1]!.src]);
    loaded.length = 0;
    await key(w, "ArrowRight");
    expect(loaded).toEqual([ITEMS[0]!.src]);
  });
});

describe("J3ImageViewer tools and keys", () => {
  it("zooms, fits and turns from the toolbar and the keyboard", async () => {
    const w = viewer();
    await tool(w, "Zoom in").trigger("click");
    expect(zoomText(w)).toBe("150%");
    expect(tool(w, "Fit").attributes("aria-pressed")).toBe("false");
    expect(w.get(".j3-image-viewer-stage").classes()).toContain("j3-image-viewer-stage--zoomed");
    await key(w, "=");
    expect(zoomText(w)).toBe("200%");
    await key(w, "-");
    await tool(w, "Zoom out").trigger("click");
    expect(zoomText(w)).toBe("100%");
    await key(w, "+");
    await key(w, "0");
    expect(zoomText(w)).toBe("100%");
    await tool(w, "Rotate 90 degrees").trigger("click");
    for (let turn = 0; turn < 3; turn += 1) await key(w, "R");
    expect(w.get(".j3-image-viewer-image").attributes("style")).toContain("rotate(0deg)");
  });

  it("1:1 shows the image at its own size and back at fit", async () => {
    const w = viewer();
    size(w.get(".j3-image-viewer-stage").element, 400, 300);
    size(w.get(".j3-image-viewer-image").element, 400, 262, 640);
    await tool(w, "1:1").trigger("click");
    expect(zoomText(w)).toBe("160%");
    expect(tool(w, "1:1").attributes("aria-pressed")).toBe("true");
    await key(w, "1");
    expect(zoomText(w)).toBe("100%");
    await w.get(".j3-image-viewer-stage").trigger("dblclick");
    expect(zoomText(w)).toBe("160%");
  });

  it("frames the visible part in the minimap, turned with the image", async () => {
    const w = viewer();
    size(w.get(".j3-image-viewer-stage").element, 400, 300);
    size(w.get(".j3-image-viewer-image").element, 376, 248);
    await key(w, "+");
    await key(w, "+");
    const map = w.get(".j3-image-viewer-map");
    expect(map.attributes("aria-hidden")).toBe("true");
    // 376 x 248 covers the 94 x 62 map at a quarter: the stage shows 200 x 150 of it, in the middle.
    expect(map.get("img").attributes("style")).toContain("width: 94px; height: 62px");
    expect(map.get("i").attributes("style")).toBe("left: 22px; top: 12.25px; width: 50px; height: 37.5px;");
    await key(w, "r");
    await nextTick();
    expect(map.get("img").attributes("style")).toContain("rotate(90deg)");
    await key(w, "0");
    expect(w.find(".j3-image-viewer-map").exists()).toBe(false);
  });

  it("shows the details only for an image that has them", async () => {
    const w = viewer();
    await key(w, "i");
    expect(tool(w, "Info").attributes("aria-pressed")).toBe("true");
    expect(w.get("aside").attributes("aria-label")).toBe("Image details");
    expect(w.findAll("dt").map((d) => d.text())).toEqual(["Format", "Pages"]);
    expect(w.findAll("dd").map((d) => d.text())).toEqual(["JPG", "1"]);
    await key(w, "ArrowRight");
    expect(w.find("aside").exists()).toBe(false);
    expect(tool(w, "Info").attributes("disabled")).toBeDefined();
    await key(w, "i");
    await key(w, "ArrowRight");
    expect(w.find("aside").exists()).toBe(true);
    await tool(w, "Info").trigger("click");
    expect(w.find("aside").exists()).toBe(false);
  });

  it("turns full screen on and off, and returns focus", async () => {
    const w = viewer();
    const stage = w.get<HTMLElement>(".j3-image-viewer-stage").element;
    const root = w.get<HTMLElement>(".j3-image-viewer").element;
    stage.focus();
    await key(w, "f");
    expect(root.classList).toContain("j3-image-viewer--fullscreen");
    expect(tool(w, "Exit").attributes("aria-pressed")).toBe("true");
    expect(document.activeElement).toBe(root);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await nextTick();
    expect(root.classList).not.toContain("j3-image-viewer--fullscreen");
    expect(document.activeElement).toBe(stage);
    await tool(w, "Full screen").trigger("click");
    await w.setProps({ loading: true });
    await w.setProps({ loading: false });
    expect(w.get(".j3-image-viewer").classes()).not.toContain("j3-image-viewer--fullscreen");
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("leaves browser shortcuts, composition and handled keys alone, and claims the keys it uses", () => {
    const w = viewer();
    const root = w.get(".j3-image-viewer").element;
    const press = (name: string, init = {}) => {
      const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
      root.dispatchEvent(event);
      return event.defaultPrevented;
    };
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { isComposing: true }]) expect(press("r", init)).toBe(false);
    expect(press("?", { ctrlKey: true })).toBe(false);
    for (const name of ["Tab", "Enter", "a", "ArrowUp"]) expect(press(name)).toBe(false);
    for (const name of ["ArrowLeft", "ArrowRight", "+", "=", "-", "0", "1", "r", "i", "f", "?"]) expect(press(name)).toBe(true);
  });

  const sheet = (w: VueWrapper) => w.get<HTMLDialogElement>("dialog.j3-shortcuts-dialog");
  const inSheet = async (w: VueWrapper) => vi.waitFor(() => expect(sheet(w).element.contains(document.activeElement)).toBe(true));
  /** A key pressed where focus is, as the browser sends it. */
  const pressed = async (name: string, init = {}) => {
    const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
    document.activeElement!.dispatchEvent(event);
    await nextTick();
    return event.defaultPrevented;
  };

  it("opens the shortcuts sheet from its button and with ?, and closes it with ? and Close", async () => {
    const w = viewer();
    const help = tool(w, "Keyboard shortcuts");
    expect(help.text()).toBe("?");
    expect(help.attributes()).toMatchObject({ "aria-haspopup": "dialog", "aria-keyshortcuts": "?" });
    expect(sheet(w).find(".j3-dialog-content").exists()).toBe(false);
    (help.element as HTMLElement).focus();
    await help.trigger("click");
    await inSheet(w);
    expect(sheet(w).findAll(".j3-shortcuts-dialog-row").map((row) => [
      row.get(".j3-shortcuts-dialog-label").text(), ...row.findAll("kbd").map((item) => item.text()),
    ])).toEqual([
      ["Previous / next image (or swipe)", "←", "→"], ["Zoom in, zoom out, fit", "+", "−", "0"], ["Toggle fit and actual size", "1"],
      ["Rotate 90°", "R"], ["Toggle image info panel", "I"], ["Full screen (focus-trapped)", "F"], ["Show keyboard shortcuts", "?"],
    ]);
    expect(await pressed("?")).toBe(true);
    await vi.waitFor(() => expect(sheet(w).element.open).toBe(false));
    expect(document.activeElement).toBe(help.element);
    await pressed("?", { shiftKey: true });
    await inSheet(w);
    await pressed("?", { repeat: true });
    expect(sheet(w).element.open).toBe(true);
    await sheet(w).get(".j3-dialog-close").trigger("click");
    await vi.waitFor(() => expect(sheet(w).element.open).toBe(false));
  });

  it("keeps the viewer still behind the sheet", async () => {
    const w = viewer({ modelValue: 1 });
    await key(w, "?");
    await inSheet(w);
    for (const name of ["ArrowLeft", "ArrowRight", "+", "=", "-", "0", "1", "r", "i", "f"]) expect(await pressed(name), name).toBe(false);
    expect(w.emitted("update:modelValue")).toBeUndefined();
    expect(zoomText(w)).toBe("100%");
    expect(w.get(".j3-image-viewer-image").attributes("style")).toContain("rotate(0deg)");
    expect(w.get(".j3-image-viewer").classes()).not.toContain("j3-image-viewer--fullscreen");
  });

  it("does not bring the sheet back when the images go away and return", async () => {
    const w = viewer();
    await key(w, "?");
    await inSheet(w);
    await w.setProps({ loading: true });
    await w.setProps({ loading: false });
    expect(sheet(w).find(".j3-dialog-content").exists()).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
  });
});

describe("J3Lightbox", () => {
  const caption = (w: VueWrapper) => w.get(".j3-lightbox-caption").text().replace(/\s+/g, " ");
  const box = (w: VueWrapper) => w.getComponent(J3Lightbox);

  it("shows the fit view with steps, caption and hints", () => {
    const w = lightbox({ title: "Parcel preview", index: 0, total: 3 });
    expect(w.get("[data-j3-cmp='J3Lightbox']").classes()).toEqual(expect.arrayContaining(["j3-dialog", "j3-lightbox"]));
    expect(w.get("h3").text()).toBe("Parcel preview");
    expect(w.get(".j3-lightbox-image").attributes("alt")).toBe("Parcel outline");
    expect(caption(w)).toBe("Parcel outline · 1 / 3 · Fit");
    expect(w.findAll(".j3-lightbox-step.j3-icon-button").map((b) => b.attributes("aria-label"))).toEqual(["Previous image", "Next image"]);
    expect(w.get(".j3-lightbox-step--previous").attributes("disabled")).toBeDefined();
    expect(w.get(".j3-lightbox-step--next").attributes("disabled")).toBeUndefined();
    expect(w.findAll("small").map((s) => s.text())).toEqual(["Esc closes · ← / → switch · double-click zooms", "Double-tap zooms · ‹ › switch"]);
  });

  it("shows the zoomed view at 200 % and reports zoom changes", async () => {
    const w = lightbox({ zoomed: true });
    expect(caption(w)).toBe("Parcel outline · 200%");
    expect(w.get(".j3-lightbox-image").attributes("style")).toContain("scale(2)");
    expect(w.get(".j3-lightbox-stage").classes()).toContain("j3-lightbox-stage--zoomed");
    await w.get(".j3-lightbox-stage").trigger("dblclick");
    expect(caption(w)).toBe("Parcel outline · Fit");
    expect(box(w).emitted("update:zoomed")).toEqual([[false]]);
    await w.get(".j3-lightbox-view").trigger("keydown", { key: "+" });
    expect(caption(w)).toBe("Parcel outline · 150%");
    await w.get(".j3-lightbox-view").trigger("keydown", { key: "-" });
    await w.get(".j3-lightbox-view").trigger("keydown", { key: "-" });
    expect(caption(w)).toBe("Parcel outline · Fit");
  });

  it("asks for the neighbours from the buttons and the arrow keys, within the set", async () => {
    const w = lightbox({ index: 1, total: 3 });
    const view = w.get(".j3-lightbox-view");
    await view.trigger("keydown", { key: "ArrowLeft" });
    await view.trigger("keydown", { key: "ArrowRight" });
    await view.trigger("keydown", { key: "ArrowRight", ctrlKey: true });
    await w.get(".j3-lightbox-step--next").trigger("click");
    expect(box(w).emitted("previous")).toHaveLength(1);
    expect(box(w).emitted("next")).toHaveLength(2);
    expect(document.activeElement).toBe(view.element);
    w.unmount();
    const end = lightbox({ index: 2, total: 3 });
    await end.get(".j3-lightbox-view").trigger("keydown", { key: "ArrowRight" });
    expect(box(end).emitted("next")).toBeUndefined();
  });

  it("falls back for missing and unsafe values", () => {
    const w = lightbox({ src: "javascript:alert(1)", alt: undefined, total: Number.NaN, index: -4 });
    expect(w.get("h3").text()).toBe("Image preview");
    expect(caption(w)).toBe("Image · Fit");
    expect(w.get(".j3-lightbox-missing").text()).toBe("Preview unavailable");
    expect(w.find(".j3-lightbox-step").exists()).toBe(false);
    expect(w.html()).not.toContain("alert(1)");
    expect(w.findAll("small").map((s) => s.text())).toEqual(["Esc closes · double-click zooms", "Double-tap zooms"]);
  });

  it("names only what works for persistent dialogs and a caller's own content", async () => {
    const w = lightbox({ persistent: true, total: 2 }, { default: () => h("input", { class: "own" }) });
    expect(w.find(".j3-lightbox-image").exists()).toBe(false);
    expect(caption(w)).toBe("Parcel outline · 1 / 2");
    expect(w.findAll("small").map((s) => s.text())).toEqual(["← / → switch", "‹ › switch"]);
    await w.get(".own").trigger("keydown", { key: "ArrowRight" });
    expect(box(w).emitted("next")).toBeUndefined();
    await w.get(".j3-lightbox-view").trigger("keydown", { key: "ArrowRight" });
    expect(box(w).emitted("next")).toHaveLength(1);
  });

  it("loads preload ahead only while open, and starts each image and opening afresh", async () => {
    wrapper = mount(J3Lightbox, { attachTo: document.body, props: { src: svg("one"), preload: [svg("two"), "javascript:alert(1)"] }, global: { plugins: [UI], stubs: { transition: true } } });
    expect(loaded).toEqual([]);
    await wrapper.setProps({ open: true });
    expect(loaded).toEqual([svg("two")]);
    await nextTick();
    expect(document.activeElement?.classList).toContain("j3-lightbox-view");
    await wrapper.get(".j3-lightbox-view").trigger("keydown", { key: "+" });
    expect(caption(wrapper)).toContain("150%");
    await wrapper.setProps({ src: svg("two") });
    expect(caption(wrapper)).toContain("Fit");
    await wrapper.get(".j3-dialog-close").trigger("click");
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });
});

describe("image viewers on the server and in CSS", () => {
  it("renders both without a DOM and without warnings", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    const html = await renderToString(createSSRApp({
      setup() {
        provide("j3-specimen", true);
        return () => h(J3Provider, null, () => [h(J3ImageViewer, { items: ITEMS }), h(J3Lightbox, { open: true, src: svg("one"), alt: "Parcel", zoomed: true })]);
      },
    }).use(UI));
    expect(html).toContain("1 / 3");
    expect(html).toContain("200%");
    expect(loaded).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each(["j3imageviewer", "j3lightbox"])("uses only token colours in %s.css", (name) => {
    const css = readFileSync(path.resolve(__dirname, `../src/styles/components/${name}.css`), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i);
  });
});
