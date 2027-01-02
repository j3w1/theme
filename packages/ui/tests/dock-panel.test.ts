import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import UI, { J3DockPanel, J3Provider } from "../src/index";

enableAutoUnmount(afterEach);

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("J3DockPanel", () => {
  it("exports J3DockPanel and registers it globally via the UI plugin", () => {
    const wrapper = mount(
      { template: '<J3Provider><J3DockPanel open title="Inspector" mode="docked">Body</J3DockPanel></J3Provider>' },
      { global: { plugins: [UI] } },
    );
    expect(wrapper.find('[data-j3-cmp="J3DockPanel"]').exists()).toBe(true);
  });

  it("renders as complementary in docked mode, clamps width, and emits update:open on Close", async () => {
    const wrapper = mount(J3DockPanel, {
      props: { open: true, title: "Inspector", side: "right", mode: "docked", width: 700 },
      slots: { default: "<p>Panel body</p>", footer: "<button type='button'>Save</button>" },
    });

    const aside = wrapper.find("aside");
    expect(aside.attributes("role")).toBe("complementary");
    expect(aside.attributes("aria-modal")).toBeUndefined();
    expect(aside.attributes("aria-label")).toBe("Inspector");
    expect(aside.attributes("data-j3-mode")).toBe("docked");
    expect(aside.attributes("data-j3-side")).toBe("right");
    expect((aside.element as HTMLElement).style.inlineSize).toBe("540px");
    expect(wrapper.find(".j3-dock-panel-foot").exists()).toBe(true);

    await wrapper.find(".j3-dock-panel-close").trigger("click");
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("switches to content-fill (600-1023 px right) and fullscreen (< 600 px) with dialog role and Back button", async () => {
    const setWidth = async (width: number) => {
      Object.defineProperty(window, "innerWidth", { value: width, configurable: true, writable: true });
      window.dispatchEvent(new Event("resize"));
      await nextTick();
    };

    Object.defineProperty(window, "innerWidth", { value: 1440, configurable: true, writable: true });
    const wrapper = mount(J3DockPanel, {
      props: { open: true, title: "Details", side: "right", railOffset: 60 },
      slots: { default: "<p>Content</p>" },
    });
    await nextTick();
    expect(wrapper.find("aside").attributes("data-j3-mode")).toBe("docked");
    expect(wrapper.find("aside").attributes("role")).toBe("complementary");

    await setWidth(768);
    expect(wrapper.find("aside").attributes("data-j3-mode")).toBe("content-fill");
    expect(wrapper.find("aside").attributes("role")).toBe("dialog");
    expect(wrapper.find("aside").attributes("aria-modal")).toBe("true");
    expect((wrapper.find("aside").element as HTMLElement).style.getPropertyValue("--j3-dock-panel-rail-offset")).toBe("60px");
    expect(wrapper.find(".j3-dock-panel-back").text()).toContain("Back");

    await setWidth(412);
    expect(wrapper.find("aside").attributes("data-j3-mode")).toBe("fullscreen");
    expect(wrapper.find("aside").attributes("role")).toBe("dialog");
    expect(wrapper.find("aside").attributes("aria-modal")).toBe("true");
  });

  it("moves focus to the panel on open, closes on Escape (unless persistent), and returns focus to opener", async () => {
    const opener = document.createElement("button");
    opener.textContent = "Open panel";
    document.body.appendChild(opener);
    opener.focus();

    const wrapper = mount(J3DockPanel, {
      attachTo: document.body,
      props: { open: false, title: "Details", mode: "docked" },
      slots: { default: "<p>Details</p>" },
    });

    await wrapper.setProps({ open: true });
    await nextTick();
    const aside = wrapper.find("aside").element as HTMLElement;
    expect(document.activeElement).toBe(aside);

    await wrapper.setProps({ persistent: true });
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    expect(wrapper.emitted("update:open")).toBeUndefined();

    await wrapper.setProps({ persistent: false });
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    expect(wrapper.emitted("update:open")).toEqual([[false]]);

    await wrapper.setProps({ open: false });
    await nextTick();
    expect(document.activeElement).toBe(opener);
  });

  it("traps Tab and Shift+Tab inside overlay dialog modes and exposes standalone selectable CSS rules (a4.2, a4.5, a4.6)", async () => {
    const outside = document.createElement("button");
    outside.textContent = "Outside";
    document.body.appendChild(outside);

    const wrapper = mount(J3DockPanel, {
      attachTo: document.body,
      props: { open: true, title: "Overlay", mode: "fullscreen" },
      slots: {
        default: '<button id="inner-action" type="button">Action</button>',
        footer: '<button id="footer-action" type="button">Done</button>',
      },
      global: { plugins: [UI] },
    });
    await nextTick();

    const aside = wrapper.find("aside");
    expect(aside.attributes("data-j3-selectable")).toBe("true");
    const backBtn = wrapper.find(".j3-dock-panel-back").element as HTMLElement;
    const footerBtn = wrapper.find("#footer-action").element as HTMLElement;

    footerBtn.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", cancelable: true }));
    expect(document.activeElement).toBe(backBtn);

    backBtn.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, cancelable: true }));
    expect(document.activeElement).toBe(footerBtn);

    const css = readFileSync(path.resolve(__dirname, "../src/styles/components/j3dockpanel.css"), "utf8");
    expect(css).toContain("env(safe-area-inset-top)");
    expect(css).toContain("env(safe-area-inset-bottom)");
    expect(css).not.toContain("inline-size: 100vw");

    const baseCss = readFileSync(path.resolve(__dirname, "../src/styles/base.css"), "utf8");
    expect(baseCss).toContain(".j3-dock-panel");
  });

  it("declares its own monospace font and box-sizing rules for standalone rendering (#1205)", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/styles/components/j3dockpanel.css"), "utf8");
    expect(css).toContain("font-family: var(--v5-type-mono);");
    expect(css).toContain(".j3-dock-panel *");
  });

  it("renders cleanly on the server (SSR)", async () => {
    const app = createSSRApp({
      render: () => h(J3Provider, null, () => h(J3DockPanel, { open: true, title: "Inspector", mode: "docked" }, () => "Body")),
    }).use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3DockPanel"');
    expect(html).toContain('role="complementary"');
    expect(html).toContain("Inspector");
  });
});
