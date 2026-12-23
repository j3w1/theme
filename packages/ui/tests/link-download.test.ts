import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { J3Link } from "../src/index";

// Downloads (#543). Browsers honour download only on the page's own origin, so a relative or routed destination
// downloads and an absolute one stays an ordinary external link. link-download.spec.mjs checks the real downloads.
afterEach(() => { vi.restoreAllMocks(); });

const routed = (attrs: Record<string, unknown>, props: Record<string, unknown> = {}) => {
  const push = vi.fn();
  const wrapper = mount(J3Link, {
    props: { to: "/report", label: "Report", ...props }, attrs, attachTo: document.body,
    global: { config: { globalProperties: { $router: { resolve: () => ({ href: "/app/report" }), push } } } },
  });
  return { wrapper, push, anchor: wrapper.get("a") };
};
const click = (element: Element, init: MouseEventInit = {}) => {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
  let prevented = false;
  // Read the component's decision last, then stop jsdom from navigating.
  window.addEventListener("click", e => { prevented = e.defaultPrevented; e.preventDefault(); }, { once: true });
  element.dispatchEvent(event);
  return prevented;
};

describe("J3Link downloads", () => {
  it.each([["report.pdf", "report.pdf"], ["", ""], [true, ""]])("keeps download %j as a native link without a new tab", (download, expected) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const more of [{}, { target: "_blank" }, { target: "_self" }]) {
      const { wrapper, push, anchor } = routed({ download, ...more });
      expect(anchor.attributes("download")).toBe(expected);
      expect(anchor.attributes("href")).toBe("/app/report");
      expect(anchor.attributes("target")).toBeUndefined();
      expect(anchor.attributes("rel")).toBeUndefined();
      expect(wrapper.find(".j3-link-sr").exists()).toBe(false);
      expect(wrapper.find(".j3-link-out").exists()).toBe(false);
      expect(anchor.classes()).not.toContain("j3-link--external");
      expect(click(anchor.element)).toBe(false);
      expect(push).not.toHaveBeenCalled();
      expect(wrapper.emitted("click")).toHaveLength(1);
      wrapper.unmount();
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it("ignores external on a download, and keeps the caller's rel, name and description", () => {
    const { wrapper, anchor } = routed(
      { download: "", rel: "nofollow", "aria-label": "May report", title: "PDF, 5 MB", "aria-describedby": "size" }, { external: true });
    expect(anchor.attributes()).toMatchObject({ rel: "nofollow", "aria-label": "May report", title: "PDF, 5 MB", "aria-describedby": "size" });
    expect(anchor.attributes("target")).toBeUndefined();
    expect(anchor.text()).toBe("Report");
    wrapper.unmount();
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }])("leaves a click with %o to the browser", init => {
    const { wrapper, push, anchor } = routed({ download: "" });
    expect(anchor.element.hasAttribute("download")).toBe(true);
    expect(click(anchor.element, init)).toBe(false);
    expect(push).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it.each([null, undefined, false])("treats download %j as an ordinary routed link", download => {
    const { wrapper, push, anchor } = routed({ download });
    expect(anchor.element.hasAttribute("download")).toBe(false);
    expect(click(anchor.element)).toBe(true);
    expect(push).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it.each(["https://example.com/report.pdf", "mailto:reports@example.com"])("drops download on %s with one warning", async href => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = mount(J3Link, { props: { href, label: "Report" }, attrs: { download: "report.pdf" } });
    const anchor = wrapper.get("a");
    expect(anchor.attributes("download")).toBeUndefined();
    const web = href.startsWith("https");
    expect(anchor.attributes("target")).toBe(web ? "_blank" : undefined);
    expect(wrapper.find(".j3-link-sr").exists()).toBe(web);
    await wrapper.setProps({ label: "Report again" });
    expect(warn.mock.calls.filter(args => String(args[0]).includes("J3Link ignores download"))).toHaveLength(1);
    wrapper.unmount();
  });

  it("carries no download while disabled or refused, and brings it back", async () => {
    const { wrapper, anchor } = routed({ download: "report.pdf", target: "_blank" }, { disabled: true });
    expect(anchor.element.hasAttribute("download")).toBe(false);
    expect(anchor.element.hasAttribute("href")).toBe(false);
    expect(click(anchor.element)).toBe(true);
    await wrapper.setProps({ disabled: false });
    expect(wrapper.get("a").attributes("download")).toBe("report.pdf");
    wrapper.unmount();
    const refused = mount(J3Link, { props: { href: "javascript:alert(1)", label: "Report" }, attrs: { download: "x" } });
    expect(refused.element.tagName).toBe("SPAN");
    expect(refused.attributes("download")).toBeUndefined();
    refused.unmount();
  });

  it("renders the same download on the server", async () => {
    const html = await renderToString(createSSRApp(() => h(J3Link, { href: "/report.pdf", label: "Report", download: "", target: "_blank" })));
    expect(html).toMatch(/<a[^>]* download(=""|[ >])/);
    expect(html).not.toContain("_blank");
    expect(html).not.toContain("new tab");
  });

  it("hydrates a server-rendered download without a mismatch", async () => {
    const view = () => h(J3Link, { href: "/report.pdf", label: "Report", download: "", target: "_blank" });
    const root = document.body.appendChild(document.createElement("div"));
    root.innerHTML = await renderToString(createSSRApp(view));
    const problems = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")].map(spy => spy.mockImplementation(() => {}));
    const app = createSSRApp(view);
    app.mount(root);
    expect(root.querySelector("a")!.getAttribute("download")).toBe("");
    for (const spy of problems) expect(spy).not.toHaveBeenCalled();
    app.unmount();
    root.remove();
  });

  it("lets a click listener cancel the download", () => {
    const { wrapper, push, anchor } = routed({ download: "", onClick: (event: MouseEvent) => event.preventDefault() });
    expect(anchor.element.hasAttribute("download")).toBe(true);
    expect(click(anchor.element)).toBe(true);
    expect(push).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("follows a changed and a removed download", async () => {
    const download = ref<string | null>("may.pdf");
    const wrapper = mount(() => h(J3Link, { href: "/report.pdf", label: "Report", target: "_blank", download: download.value }));
    expect(wrapper.get("a").attributes()).toMatchObject({ download: "may.pdf" });
    download.value = "june.pdf";
    await nextTick();
    expect(wrapper.get("a").attributes("download")).toBe("june.pdf");
    expect(wrapper.find(".j3-link-sr").exists()).toBe(false);
    download.value = null;
    await nextTick();
    expect(wrapper.get("a").element.hasAttribute("download")).toBe(false);
    expect(wrapper.get("a").attributes("target")).toBe("_blank");
    expect(wrapper.find(".j3-link-sr").exists()).toBe(true);
    wrapper.unmount();
  });

  it("adds no new-tab description to a named download", () => {
    const { wrapper, anchor } = routed({ download: "", target: "_blank", "aria-label": "May report", "aria-description": "PDF, 5 MB" });
    expect(anchor.attributes("aria-describedby")).toBeUndefined();
    expect(anchor.attributes("aria-description")).toBe("PDF, 5 MB");
    wrapper.unmount();
  });
});
