import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3RemoteFrame, components, type J3RemoteFrameProps } from "../src/index";
import { readUiStyles } from "./helpers/styles";

const SCREEN = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="270" height="585"/>');

const render = (props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) =>
  mount(J3RemoteFrame, { props: props as J3RemoteFrameProps, slots, global: { plugins: [UI] } });
const buttons = (wrapper: ReturnType<typeof render>) =>
  wrapper.findAll("button").map((button) => button.attributes("aria-label") ?? button.text());

describe("J3RemoteFrame inventory states", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is registered and exported from the main entry", () => {
    expect(J3RemoteFrame).toBeDefined();
    expect(components.J3RemoteFrame).toBe(J3RemoteFrame);
  });

  it("connected: status, label, quality, latency, picture and the session controls", () => {
    const wrapper = render({ device: "phone", state: "connected", label: "Pixel 8", src: SCREEN, quality: "good", latency: 42, resolution: "1080 × 2400" });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3RemoteFrame");
    expect(wrapper.attributes("role")).toBe("group");
    expect(wrapper.attributes("aria-label")).toBe("Pixel 8");
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-remote-frame--phone", "j3-remote-frame--connected"]));
    expect(wrapper.find('[data-j3-cmp="J3Status"]').text()).toBe("Connected");
    expect(wrapper.find(".j3-remote-frame-label").text()).toBe("Pixel 8");
    const quality = wrapper.find(".j3-remote-frame-quality");
    expect(quality.attributes("aria-label")).toBe("Quality Good");
    expect(quality.text()).toBe("Good");
    expect(quality.findAll(".j3-remote-frame-signal--on")).toHaveLength(4);
    expect(wrapper.find(".j3-remote-frame-lag").text()).toBe("42 ms");
    expect(wrapper.find(".j3-remote-frame-resolution").text()).toBe("1080 × 2400");
    expect(wrapper.find("img").attributes()).toMatchObject({ src: SCREEN, alt: "Pixel 8" });
    expect(wrapper.find(".j3-remote-frame-notch").exists()).toBe(true);
    expect(wrapper.find(".j3-remote-frame-overlay").exists()).toBe(false);
    expect(buttons(wrapper)).toEqual(["Send keys", "Rotate", "Full screen", "Pause"]);
    expect(wrapper.findAll("button.j3-icon-button").map((button) => button.attributes("aria-label"))).toEqual(["Send keys", "Rotate", "Full screen"]);
  });

  it("connecting: only the wait indicator with the step, over an empty screen", () => {
    const wrapper = render({ device: "phone", state: "connecting", label: "Store tablet", step: "Waiting for the device", src: SCREEN, quality: "good", latency: 42 });
    expect(wrapper.find('[data-j3-cmp="J3Status"]').text()).toBe("Connecting");
    const wait = wrapper.find('.j3-remote-frame-overlay > [data-j3-cmp="J3LoadingIndicator"]');
    expect(wait.attributes("role")).toBe("status");
    expect(wait.text()).toBe("Waiting for the device");
    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.find(".j3-remote-frame-quality").exists()).toBe(false);
    expect(buttons(wrapper)).toEqual([]);
    expect(render({ state: "connecting" }).find(".j3-remote-frame-overlay").text()).toBe("Opening the session");
  });

  it.each([
    ["lost", { reason: "No frames for 12 s" }, "Connection lost", "No frames for 12 s", "Reconnect", "reconnect", "alert"],
    ["lost", {}, "Connection lost", "Check the network.", "Reconnect", "reconnect", "alert"],
    ["paused", { reason: "ignored" }, "Paused", "Remote input is off.", "Resume", "reconnect", undefined],
    ["disconnected", {}, "Disconnected", "Ready to connect.", "Connect", "connect", undefined],
    ["disconnected", { reason: "Signed out" }, "Disconnected", "Signed out", "Connect", "connect", undefined],
  ])("%s: heading, reason and its one action (%o)", async (state, extra, heading, hint, action, event, role) => {
    const wrapper = render({ device: "phone", label: "Cayma phone", src: SCREEN, latency: 120, quality: "fair", ...extra, state });
    expect(wrapper.find('[data-j3-cmp="J3Status"]').text()).toBe(heading);
    const overlay = wrapper.find(".j3-remote-frame-overlay");
    expect(overlay.attributes("role")).toBe(role);
    expect(overlay.find(".j3-remote-frame-heading").text()).toBe(heading);
    expect(overlay.find(".j3-remote-frame-hint").text()).toBe(hint);
    expect(buttons(wrapper)).toEqual([action]);
    expect(wrapper.find("img").exists()).toBe(state !== "disconnected");
    expect(wrapper.find(".j3-remote-frame-quality").exists()).toBe(state === "paused");
    expect(wrapper.find(".j3-remote-frame-lag").exists()).toBe(false);
    await overlay.find("button").trigger("click");
    expect(wrapper.emitted(event)).toEqual([[]]);
  });
});

describe("J3RemoteFrame behaviour", () => {
  afterEach(() => vi.restoreAllMocks());

  it("emits each toolbar command and shows Rotate on a phone only", async () => {
    const wrapper = render({ device: "phone", state: "connected" });
    for (const button of wrapper.findAll("button")) await button.trigger("click");
    for (const event of ["keyboard", "rotate", "fullscreen", "pause"]) expect(wrapper.emitted(event), event).toEqual([[]]);
    expect(wrapper.emitted("connect")).toBeUndefined();
    expect(buttons(render({ device: "desktop", state: "connected" }))).toEqual(["Send keys", "Full screen", "Pause"]);
  });

  it("passes key and pointer events from the slotted screen to the caller", async () => {
    const onKeydown = vi.fn();
    const onPointerdown = vi.fn();
    const wrapper = render({ state: "connected", onKeydown, onPointerdown }, { default: () => h("canvas", { tabindex: 0 }) });
    await wrapper.find("canvas").trigger("keydown", { key: "a" });
    await wrapper.find("canvas").trigger("pointerdown");
    expect(onKeydown).toHaveBeenCalledTimes(1);
    expect(onPointerdown).toHaveBeenCalledTimes(1);
  });

  it("makes a slotted screen inert whenever input is off", async () => {
    const wrapper = render({ state: "connected", src: SCREEN }, { default: () => h("button", "Remote button") });
    expect(wrapper.find("img").exists()).toBe(false);
    const safe = () => wrapper.find(".j3-remote-frame-safe");
    expect(safe().attributes()).not.toHaveProperty("inert");
    await wrapper.setProps({ state: "paused" });
    expect(safe().attributes()).toHaveProperty("inert");
    await wrapper.setProps({ state: "lost" });
    expect(safe().attributes()).toHaveProperty("inert");
    await wrapper.setProps({ state: "disconnected" });
    expect(safe().exists()).toBe(false);
  });

  it("hands focus to the new state's action when the focused control goes away, and leaves focus outside alone", async () => {
    const outside = document.body.appendChild(document.createElement("button"));
    const wrapper = mount(J3RemoteFrame, { props: { state: "connected", label: "Pixel 8" } as J3RemoteFrameProps, attachTo: document.body, global: { plugins: [UI] } });
    const press = (name: string) => wrapper.findAll("button").find((button) => button.text() === name)!.element;
    press("Pause").focus();
    for (const [state, action] of [["paused", "Resume"], ["lost", "Reconnect"], ["disconnected", "Connect"]] as const) {
      await wrapper.setProps({ state });
      await nextTick();
      expect(document.activeElement, state).toBe(press(action));
    }
    const moved = wrapper.setProps({ state: "lost" });
    void nextTick(() => outside.focus());
    await moved;
    await nextTick();
    expect(document.activeElement, "focus the app moved itself").toBe(outside);
    await wrapper.setProps({ state: "paused" });
    await nextTick();
    expect(document.activeElement).toBe(outside);
    wrapper.unmount();
    outside.remove();
  });

  it.each([["lost", "Reconnect"], ["disconnected", "Connect"], ["connected", "Send keys"]] as const)("picks focus up again when connecting ends in %s", async (state, action) => {
    const wrapper = mount(J3RemoteFrame, { props: { state: "lost", label: "Pixel 8" } as J3RemoteFrameProps, attachTo: document.body, global: { plugins: [UI] } });
    const named = (name: string) => wrapper.findAll("button").find((button) => (button.attributes("aria-label") ?? button.text()) === name)!.element;
    named("Reconnect").focus();
    await wrapper.setProps({ state: "connecting" });
    await nextTick();
    expect(document.activeElement).toBe(document.body);
    await wrapper.setProps({ state });
    await nextTick();
    expect(document.activeElement).toBe(named(action));
    wrapper.unmount();
  });

  it("moves focus from Resume to the first toolbar button", async () => {
    const wrapper = mount(J3RemoteFrame, { props: { state: "paused", label: "Pixel 8" } as J3RemoteFrameProps, attachTo: document.body, global: { plugins: [UI] } });
    wrapper.find("button").element.focus();
    await wrapper.setProps({ state: "connected" });
    await nextTick();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Send keys");
    wrapper.unmount();
  });

  it("does not take focus when connecting ends after the user went elsewhere, even if they left that control again", async () => {
    const outside = document.body.appendChild(document.createElement("button"));
    const wrapper = mount(J3RemoteFrame, { props: { state: "lost", label: "Pixel 8" } as J3RemoteFrameProps, attachTo: document.body, global: { plugins: [UI] } });
    for (const leave of [false, true]) {
      wrapper.find("button").element.focus();
      await wrapper.setProps({ state: "connecting" });
      await nextTick();
      outside.focus();
      if (leave) outside.blur();
      await wrapper.setProps({ state: "lost" });
      await nextTick();
      expect(document.activeElement).toBe(leave ? document.body : outside);
    }
    wrapper.unmount();
    outside.remove();
  });

  it("does not take focus it never had when connecting ends", async () => {
    const wrapper = mount(J3RemoteFrame, { props: { state: "connecting", label: "Pixel 8" } as J3RemoteFrameProps, attachTo: document.body, global: { plugins: [UI] } });
    await wrapper.setProps({ state: "connected" });
    await nextTick();
    expect(document.activeElement).toBe(document.body);
    wrapper.unmount();
  });

  it.each(["open", "closed"] as const)("hands focus over inside an %s shadow root and never takes back focus the app moved out of it (a1.1)", async (mode) => {
    const outside = document.body.appendChild(document.createElement("button"));
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode });
    const target = shadow.appendChild(document.createElement("div"));
    const wrapper = mount(J3RemoteFrame, { props: { state: "connected", label: "Pixel 8" } as J3RemoteFrameProps, attachTo: target, global: { plugins: [UI] } });
    const press = (name: string) => wrapper.findAll("button").find((button) => button.text() === name)!.element;
    press("Pause").focus();
    await wrapper.setProps({ state: "paused" });
    await nextTick();
    expect(shadow.activeElement).toBe(press("Resume"));
    const moved = wrapper.setProps({ state: "lost" });
    void nextTick(() => outside.focus());
    await moved;
    await nextTick();
    expect(document.activeElement).toBe(outside);
    wrapper.unmount();
    host.remove();
    outside.remove();
  });

  it("replaces the toolbar through the actions slot in every state", () => {
    const actions = () => h("button", "Record");
    expect(buttons(render({ state: "connected" }, { actions }))).toEqual(["Record"]);
    expect(buttons(render({ state: "disconnected" }, { actions }))).toEqual(["Record", "Connect"]);
  });

  it("refuses unsafe picture URLs and shows the label instead", () => {
    for (const src of ["javascript:alert(1)", "data:text/html,<b>x</b>", "vbscript:x", "file:///etc/passwd", "//evil.example/x.png", "java\nscript:alert(1)", ""]) {
      const wrapper = render({ state: "connected", label: "Pixel 8", src });
      expect(wrapper.find("img").exists(), src).toBe(false);
      expect(wrapper.find(".j3-remote-frame-empty").text(), src).toBe("Pixel 8");
    }
    for (const src of [SCREEN, "https://example.invalid/a.png", "/a.png", "blob:https://example.invalid/1"]) {
      expect(render({ state: "connected", src }).find("img").attributes(), src).toMatchObject({ src, alt: "Remote screen" });
    }
  });

  it("grades latency at 80 and 200 ms", () => {
    const grade = (latency: number) => render({ state: "connected", latency }).find(".j3-remote-frame-lag").classes()[1];
    expect([0, 79, 80, 199, 200].map(grade)).toEqual([
      "j3-remote-frame-lag--ok", "j3-remote-frame-lag--ok", "j3-remote-frame-lag--warn", "j3-remote-frame-lag--warn", "j3-remote-frame-lag--danger",
    ]);
  });

  it("draws up to two status-line parts while connected or paused", () => {
    const texts = (props: Record<string, unknown>) => render(props).findAll(".j3-remote-frame-status > span").map((part) => part.text());
    expect(texts({ state: "connected", status: ["16:18", "Fold 7 · MQ 5G 87 %", "extra"] })).toEqual(["16:18", "Fold 7 · MQ 5G 87 %"]);
    expect(texts({ state: "paused", status: "16:18" })).toEqual(["16:18"]);
    expect(texts({ state: "lost", status: ["16:18"] })).toEqual([]);
    expect(texts({ state: "connected", status: [] })).toEqual([]);
  });

  it("does not throw on missing or untyped props", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const empty = render();
    expect(empty.classes()).toEqual(expect.arrayContaining(["j3-remote-frame--none", "j3-remote-frame--disconnected"]));
    expect(empty.attributes()).not.toHaveProperty("role");
    for (const state of ["failed", "constructor", 7, null, {}]) {
      const wrapper = render({ state, device: "watch", quality: "toString", latency: "fast", status: [null, 5], src: 3, label: 9, reason: 4 });
      expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-remote-frame--none", "j3-remote-frame--disconnected"]));
    }
    const live = render({ state: "connected", quality: "toString", latency: Number.NaN, status: [null, 5], src: {} });
    expect(live.find(".j3-remote-frame-quality").exists()).toBe(false);
    expect(live.find(".j3-remote-frame-lag").exists()).toBe(false);
    expect(live.find(".j3-remote-frame-status").text()).toBe("5");
  });

  it("follows the provider's selection and lets its own prop win", () => {
    const inside = (props: Record<string, unknown>) =>
      mount(J3Provider, { props: { selectable: false }, slots: { default: () => h(J3RemoteFrame, props) }, global: { plugins: [UI] } });
    const roots = (wrapper: ReturnType<typeof inside>) =>
      ["J3RemoteFrame", "J3Status"].map((name) => wrapper.find(`[data-j3-cmp="${name}"]`).attributes("data-j3-selectable"));
    expect(roots(inside({}))).toEqual(["false", "false"]);
    expect(roots(inside({ selectable: "all" }))).toEqual(["all", "all"]);
  });

  it("renders every state on the server without window", async () => {
    for (const state of ["connected", "connecting", "lost", "paused", "disconnected"] as const) {
      const html = await renderToString(createSSRApp(() => h(J3RemoteFrame, { state, label: "Pixel 8", src: SCREEN, status: ["10:42", "5G"] })).use(UI));
      expect(html).toContain(`j3-remote-frame--${state}`);
      expect(html).toContain('aria-label="Pixel 8"');
    }
  });

  it("uses the D-077 bezel and D-078 scrim roles and one overlay rule for every state", () => {
    const css = readUiStyles();
    expect(css).toMatch(/\.j3-remote-frame--phone \.j3-remote-frame-device \{[^}]*--_j3-remote-edge: var\(--color-v5-device-bezel\)/);
    expect(css).toMatch(/\.j3-remote-frame-device \{[^}]*border: 0 solid var\(--_j3-remote-edge\)/);
    expect(css).toMatch(/\.j3-remote-frame-overlay \{[^}]*background-color: var\(--color-v5-remote-scrim\)/);
    expect(css).not.toMatch(/\.j3-remote-frame--disconnected/);
  });
});
