import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Provider, J3Thumbnail } from "../src/index";
import { THUMBNAIL, thumbnailLabel, thumbnailView } from "../src/metadata/thumbnail";

const src = "/scans/receipt-4471.png";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("renders an image as one zoom button named from the alt text, and emits zoom with the src when pressed", async () => {
  const wrapper = mount(J3Thumbnail, { props: { src, alt: "Receipt 4471" } });
  expect(wrapper.element.tagName).toBe("BUTTON");
  expect(wrapper.attributes("type")).toBe("button");
  expect(wrapper.classes()).toEqual(["j3-thumbnail"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Thumbnail");
  expect(wrapper.attributes("aria-label")).toBe("Zoom Receipt 4471");
  expect(wrapper.attributes("disabled")).toBeUndefined();
  const img = wrapper.get("img.j3-thumbnail-image");
  expect(img.attributes("src")).toBe(src);
  expect(img.attributes("alt")).toBe("Receipt 4471");
  await wrapper.trigger("click");
  expect(wrapper.emitted("zoom")).toEqual([[src]]);
  // Without alt text the button still has a name and the image is decorative.
  await wrapper.setProps({ alt: undefined });
  expect(wrapper.attributes("aria-label")).toBe("Zoom image");
  expect(wrapper.get("img").attributes("alt")).toBe("");
  expect(thumbnailLabel("")).toBe("Zoom image");
});

it("fits the image by cover by default and by contain on request", async () => {
  const wrapper = mount(J3Thumbnail, { props: { src } });
  expect(wrapper.classes()).not.toContain("j3-thumbnail--contain");
  await wrapper.setProps({ fit: "contain" });
  expect(wrapper.classes()).toEqual(["j3-thumbnail", "j3-thumbnail--contain"]);
  await wrapper.setProps({ fit: "cover" });
  expect(wrapper.classes()).toEqual(["j3-thumbnail"]);
});

it("shows Preview unavailable for state failed and after a load error, until a new src clears the failure", async () => {
  const failed = mount(J3Thumbnail, { props: { src, state: "failed" } });
  expect(failed.element.tagName).toBe("SPAN");
  expect(failed.classes()).toEqual(["j3-thumbnail", "j3-thumbnail--fallback", "j3-thumbnail--failed"]);
  expect(failed.text()).toBe(THUMBNAIL.failed);
  expect(failed.find("button, img").exists()).toBe(false);

  const wrapper = mount(J3Thumbnail, { props: { src, alt: "Receipt" } });
  await wrapper.get("img").trigger("error");
  expect(wrapper.emitted("error")).toEqual([[]]);
  expect(wrapper.element.tagName).toBe("SPAN");
  expect(wrapper.text()).toBe("Preview unavailable");
  // The same src stays failed; a new one is tried again.
  await wrapper.setProps({ alt: "Receipt, again" });
  expect(wrapper.text()).toBe("Preview unavailable");
  await wrapper.setProps({ src: "/scans/receipt-4472.png" });
  expect(wrapper.element.tagName).toBe("BUTTON");
  expect(wrapper.get("img").attributes("src")).toBe("/scans/receipt-4472.png");
  expect(wrapper.emitted("zoom")).toBeUndefined();
});

it("shows the empty text without a src, else Name needed", async () => {
  const wrapper = mount(J3Thumbnail, { props: { empty: "No scan yet" } });
  expect(wrapper.element.tagName).toBe("SPAN");
  expect(wrapper.classes()).toEqual(["j3-thumbnail", "j3-thumbnail--fallback", "j3-thumbnail--empty"]);
  expect(wrapper.text()).toBe("No scan yet");
  expect(wrapper.attributes("aria-busy")).toBeUndefined();
  await wrapper.setProps({ empty: undefined });
  expect(wrapper.text()).toBe("Name needed");
  await wrapper.setProps({ src: "" });
  expect(wrapper.text()).toBe(THUMBNAIL.empty);
});

it("shows the busy fallback box while loading, before any failure or image", async () => {
  const wrapper = mount(J3Thumbnail, { props: { src, state: "loading" } });
  expect(wrapper.element.tagName).toBe("SPAN");
  expect(wrapper.classes()).toEqual(["j3-thumbnail", "j3-thumbnail--fallback", "j3-thumbnail--loading"]);
  expect(wrapper.attributes("aria-busy")).toBe("true");
  expect(wrapper.text()).toBe("Loading preview");
  expect(thumbnailView({ state: "loading" }, true)).toEqual({ kind: "fallback", reason: "loading", text: THUMBNAIL.loading });
  await wrapper.setProps({ state: undefined });
  expect(wrapper.element.tagName).toBe("BUTTON");
  expect(wrapper.attributes("aria-busy")).toBeUndefined();
});

it("never emits zoom while disabled, and the native button is disabled", async () => {
  const wrapper = mount(J3Thumbnail, { props: { src, disabled: true } });
  expect(wrapper.attributes("disabled")).toBeDefined();
  expect((wrapper.element as HTMLButtonElement).disabled).toBe(true);
  // A click event dispatched straight at the element still never zooms.
  wrapper.element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await wrapper.trigger("click");
  expect(wrapper.emitted("zoom")).toBeUndefined();
  await wrapper.setProps({ disabled: false });
  await wrapper.trigger("click");
  expect(wrapper.emitted("zoom")).toEqual([[src]]);
});

it("is chrome for selection: off by default, following the provider scope and its own selectable", () => {
  expect(mount(J3Thumbnail, { props: { src } }).attributes("data-j3-selectable")).toBe("false");
  expect(mount(J3Thumbnail).attributes("data-j3-selectable")).toBe("false");
  const scoped = (selectable: boolean | "all", own?: boolean | "all") => mount(J3Provider, {
    props: { selectable },
    slots: { default: () => [h(J3Thumbnail, { src, selectable: own }), h(J3Thumbnail, { empty: "None", selectable: own })] },
  }).findAll("[data-j3-cmp='J3Thumbnail']").map(item => item.attributes("data-j3-selectable"));
  expect(scoped(true)).toEqual(["true", "true"]);
  expect(scoped("all")).toEqual(["all", "all"]);
  expect(scoped(true, false)).toEqual(["false", "false"]);
  expect(scoped(false, "all")).toEqual(["all", "all"]);
  const app = mount({ render: () => h(J3Thumbnail, { src }) }, { global: { plugins: [[UI, { selectable: true }]] } });
  expect(app.get("button").attributes("data-j3-selectable")).toBe("true");
});

it("renders on the server without window and hydrates without mismatch warnings", async () => {
  const tree = () => h("p", [
    h(J3Thumbnail, { src, alt: "Receipt", fit: "contain" }),
    h(J3Thumbnail, { empty: "No scan yet" }),
    h(J3Thumbnail, { state: "loading" }),
    h(J3Thumbnail, { src, disabled: true }),
  ]);
  // The server has no window.
  vi.stubGlobal("window", undefined);
  expect(typeof window).toBe("undefined");
  const html = await renderToString(createSSRApp(tree).use(UI));
  vi.unstubAllGlobals();
  expect(typeof window).toBe("object");
  expect(html).toContain('<button type="button" class="j3-thumbnail j3-thumbnail--contain" data-j3-cmp="J3Thumbnail" data-j3-selectable="false" aria-label="Zoom Receipt">');
  expect(html).toContain(`<img class="j3-thumbnail-image" src="${src}" alt="Receipt">`);
  expect(html).toContain('<span class="j3-thumbnail j3-thumbnail--fallback j3-thumbnail--empty" data-j3-cmp="J3Thumbnail" data-j3-selectable="false">No scan yet</span>');
  expect(html).toContain('aria-busy="true">Loading preview</span>');
  expect(html).toMatch(/<button type="button" class="j3-thumbnail"[^>]* disabled/);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.filter(args => String(args[0]).includes("Hydration"))).toEqual([]);
  expect(host.querySelectorAll("button.j3-thumbnail")).toHaveLength(2);
  app.unmount();
  host.remove();
});

it("sizes the boxes in CSS from the same constants the metadata documents", () => {
  const css = readUiStyles();
  const rule = (selector: string) => css.match(new RegExp(`\\n  ${selector.replace(/[.:()-]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  const root = rule(".j3-thumbnail");
  expect(root.match(/(?:^|;)\s*width:\s*([\d.]+)px/)?.[1]).toBe(String(THUMBNAIL.width));
  expect(root.match(/aspect-ratio:\s*([^;]+);/)?.[1]).toBe(THUMBNAIL.ratio);
  const button = rule("button.j3-thumbnail");
  // D-061: v1.38's 1.384615rem * 0.8125 = 1.1249996875rem (not rounded 1.125rem).
  expect(button.match(/line-height:\s*([\d.]+)rem/)?.[1]).toBe("1.1249996875");
  const fallback = rule(".j3-thumbnail--fallback");
  expect(fallback.match(/(?:^|;)\s*width:\s*([\d.]+)px/)?.[1]).toBe(String(THUMBNAIL.emptyWidth));
  // D-061: text line-heights are written in rem as v1.38's rem * 0.8125 (1.230769rem * 0.8125).
  expect(fallback.match(/line-height:\s*([\d.]+)rem/)?.[1]).toBe("0.9999998125");
  expect(Math.round(Number(fallback.match(/line-height:\s*([\d.]+)rem/)?.[1]) * 16)).toBe(THUMBNAIL.emptyLine);
  const focus = rule("button.j3-thumbnail:focus-visible");
  expect(focus).toContain("solid var(--color-v5-focus)");
  expect(focus.match(/outline-offset:\s*(-?[\d.]+)px/)?.[1]).toBe(String(THUMBNAIL.focusOffset));
  expect(css).not.toMatch(/\.j3-thumbnail[^{]*\{[^}]*dashed/);
});
