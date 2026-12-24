import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { mount, enableAutoUnmount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref, Suspense } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { J3CopyButton, J3Provider } from "../src/index";
import paths from "../src/icons/paths.json";
import { readUiStyles } from "./helpers/styles";

// Hooks run last to first: this one clears a status that outlives its test's last button (#403).
afterEach(() => { document.querySelectorAll('[role="status"]').forEach(status => { status.remove(); }); });
enableAutoUnmount(afterEach);
afterEach(() => {
  // Stubs first: one made on fake timers would put the fake back.
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function clipboard() {
  vi.useFakeTimers();
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  return writeText;
}

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

const live = () => document.querySelector('[role="status"]');

it("copies the exact text, announces each success afresh and restarts the 1200 ms hold", async () => {
  const write = clipboard();
  const wrapper = mount(J3CopyButton, { attachTo: document.body, props: { text: " a\nb " } });
  const button = wrapper.get("button");
  expect(button.attributes()).toMatchObject({ type: "button", "aria-label": "Copy" });
  expect(button.text()).toBe("");
  expect(wrapper.get("path").attributes("d")).toBe(paths.copy);
  await button.trigger("click");
  expect(write).toHaveBeenCalledWith(" a\nb ");
  expect(wrapper.emitted("copy")).toEqual([[" a\nb "]]);
  expect(wrapper.get("path").attributes("d")).toBe(paths.check);
  expect(live()?.getAttribute("aria-live")).toBe("polite");
  expect(live()?.getAttribute("aria-atomic")).toBe("true");
  await vi.advanceTimersByTimeAsync(600);
  expect(live()?.textContent).toBe("Copied");
  await button.trigger("click");
  expect(live()?.textContent).toBe("");
  await vi.advanceTimersByTimeAsync(1199);
  expect(live()?.textContent).toBe("Copied");
  expect(wrapper.get("path").attributes("d")).toBe(paths.check);
  await vi.advanceTimersByTimeAsync(1);
  expect(wrapper.get("path").attributes("d")).toBe(paths.copy);
  expect(wrapper.emitted("error")).toBeUndefined();
});

it("keeps the visible label, reports the original rejection and recovers from an unavailable clipboard", async () => {
  const error = new Error("Denied");
  clipboard().mockRejectedValueOnce(error);
  const wrapper = mount(J3CopyButton, { attachTo: document.body, props: { text: "test", showLabel: true, label: "Copy token" } });
  for (const reason of [error, undefined]) {
    if (!reason) vi.stubGlobal("navigator", {});
    await wrapper.get("button").trigger("click");
    await vi.advanceTimersByTimeAsync(16);
    const emitted = wrapper.emitted("error")?.at(-1)?.[0];
    if (reason) expect(emitted).toBe(reason);
    else expect(emitted).toBeInstanceOf(TypeError);
    expect(wrapper.get("button").text()).toBe("Copy token");
    expect(wrapper.get("path").attributes("d")).toBe(paths.close);
    expect(live()?.textContent).toBe("Copy failed");
    await vi.advanceTimersByTimeAsync(1184);
    expect(wrapper.get("path").attributes("d")).toBe(paths.copy);
  }
  expect(wrapper.emitted("copy")).toBeUndefined();
});

it("uses the visible value even when zero or empty, with one action and a selectable code line", async () => {
  const write = clipboard();
  const wrapper = mount(J3CopyButton, { attachTo: document.body, props: { text: "fallback", value: 0, label: "Copy ID" } });
  expect(wrapper.get("code").text()).toBe("0");
  expect(wrapper.findAll("button")).toHaveLength(1);
  await wrapper.get("code").trigger("click");
  expect(write).not.toHaveBeenCalled();
  await wrapper.get("button").trigger("click");
  await wrapper.setProps({ value: "" });
  await wrapper.get("button").trigger("click");
  expect(write.mock.calls).toEqual([["0"], [""]]);
});

it("honours disabled, selectable and preview states without writing to the clipboard", async () => {
  const write = clipboard();
  const wrapper = mount(J3CopyButton, { attachTo: document.body, props: { disabled: true, selectable: "all", state: "copied" } });
  expect(wrapper.get("button").attributes("disabled")).toBeDefined();
  expect(wrapper.get("button").attributes("data-j3-selectable")).toBe("all");
  expect(wrapper.get("path").attributes("d")).toBe(paths.check);
  await wrapper.get("button").trigger("click");
  await wrapper.setProps({ state: "error" });
  await vi.advanceTimersByTimeAsync(16);
  expect(wrapper.get("path").attributes("d")).toBe(paths.close);
  expect(live()?.textContent).toBe("Copy failed");
  expect(write).not.toHaveBeenCalled();
});

it("shares a status across buttons, ignores a stale completion and hands off ownership on unmount", async () => {
  const slow = deferred();
  clipboard().mockReturnValueOnce(slow.promise);
  const first = ref(true);
  const wrapper = mount(() => h(J3Provider, null, () => [
    first.value ? h(J3CopyButton, { text: "slow" }) : null,
    h(J3CopyButton, { text: "fast" }),
  ]), { attachTo: document.body });
  const [a, b] = wrapper.findAll("button");
  await a.trigger("click");
  await b.trigger("click");
  slow.reject(new Error("Late failure"));
  await vi.advanceTimersByTimeAsync(32);
  expect(wrapper.findAll("path").map(path => path.attributes("d"))).toEqual([paths.copy, paths.check]);
  expect(document.querySelectorAll('[role="status"]')).toHaveLength(1);
  first.value = false;
  await nextTick();
  expect(live()?.textContent).toBe("Copied");
  wrapper.unmount();
  // The message was filled 16 ms ago, so it stays until it has had its second (#403).
  await vi.advanceTimersByTimeAsync(900);
  expect(live()?.textContent).toBe("Copied");
  await vi.advanceTimersByTimeAsync(100);
  expect(live()).toBeNull();
});

it("keeps one region through a copy, the last button's leaving and a new button's arrival (#403)", async () => {
  clipboard();
  const shown = ref(true);
  const wrapper = mount(() => shown.value ? h(J3CopyButton, { text: "once" }) : null, { attachTo: document.body });
  const node = live();
  await wrapper.get("button").trigger("click");
  await vi.advanceTimersByTimeAsync(100);
  shown.value = false;
  await nextTick();
  expect(live()).toBe(node);
  expect(node?.textContent).toBe("Copied");
  await vi.advanceTimersByTimeAsync(500);
  shown.value = true;
  await vi.advanceTimersByTimeAsync(2000);
  expect(live()).toBe(node);
  // Nothing is being read any more, so the region goes with its last button.
  wrapper.unmount();
  expect(live()).toBeNull();
});

it("keeps the region of a mounted button when a button that never mounted is left behind (#403)", async () => {
  clipboard();
  const pending = ref(true);
  // A page that is left before its Suspense resolves: its button is set up and unmounted, never mounted.
  const Never = defineComponent({ async setup() { await new Promise(() => undefined); return () => null; } });
  const wrapper = mount(() => pending.value
    ? h(Suspense, null, { default: () => h("div", [h(J3CopyButton, { text: "left" }), h(Never)]), fallback: () => "Loading" })
    : h(J3CopyButton, { text: "here" }), { attachTo: document.body });
  expect(wrapper.text()).toBe("Loading");
  pending.value = false;
  await nextTick();
  for (let copy = 0; copy < 2; copy++) {
    await wrapper.get("button").trigger("click");
    await vi.advanceTimersByTimeAsync(1500);
    expect(live()?.textContent).toBe("Copied");
  }
});

it("starts the reading time with the text, not with the copy (#403)", async () => {
  clipboard();
  // A page in the background: the frame waits.
  let frame: FrameRequestCallback | undefined;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frame = callback; return 1; });
  const wrapper = mount(J3CopyButton, { attachTo: document.body, props: { text: "once" } });
  await wrapper.get("button").trigger("click");
  wrapper.unmount();
  await vi.advanceTimersByTimeAsync(5000);
  expect(live()?.textContent).toBe("");
  frame!(0);
  expect(live()?.textContent).toBe("Copied");
  await vi.advanceTimersByTimeAsync(1000);
  expect(live()).toBeNull();
});

it("announces a copy whose handler removes the app's last button, then clears up (#403)", async () => {
  clipboard();
  const shown = ref(true);
  mount(() => shown.value ? h(J3CopyButton, { text: "once", onCopy: () => { shown.value = false; } }) : null, { attachTo: document.body });
  document.querySelector("button")!.click();
  await vi.advanceTimersByTimeAsync(0);
  expect(document.querySelector("button")).toBeNull();
  expect(live()?.textContent).toBe("");
  await vi.advanceTimersByTimeAsync(16);
  expect(live()?.textContent).toBe("Copied");
  expect(document.querySelectorAll('[role="status"]')).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1000);
  expect(live()).toBeNull();
});

it("does not announce or emit a result after unmount", async () => {
  const slow = deferred();
  clipboard().mockReturnValueOnce(slow.promise);
  const copied = vi.fn();
  const wrapper = mount(J3CopyButton, { attachTo: document.body, props: { onCopy: copied } });
  await wrapper.get("button").trigger("click");
  wrapper.unmount();
  slow.resolve();
  await vi.advanceTimersByTimeAsync(32);
  expect(copied).not.toHaveBeenCalled();
  expect(live()).toBeNull();
});

it("hydrates the server's icon, labelled button and value without a mismatch", async () => {
  const component = () => h("section", [
    h(J3CopyButton, { text: "one" }), h(J3CopyButton, { text: "two", showLabel: true }), h(J3CopyButton, { value: 0 }),
  ]);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(component));
  const buttons = [...host.querySelectorAll("button")];
  expect(buttons).toHaveLength(3);
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  const app = createSSRApp(component);
  app.mount(host);
  await nextTick();
  buttons.forEach((button, i) => expect(host.querySelectorAll("button")[i]).toBe(button));
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  app.unmount();
  host.remove();
});

it("uses rem text metrics for the button and the optional value", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/[^{}]*\.j3-copy-button[^{}]*\{([^}]*)\}/g)];
  const text = rules.flatMap(([, body]) => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const rule of text) expect(rule).not.toMatch(/\dpx/);
});

it("pins the copy control, value and button roles to the v1.38 rem products (D-061)", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const css = readUiStyles();
  const tokens = readFileSync(path.resolve(here, "../../../exports/tokens.css"), "utf8");
  const leading = "calc(1.384615rem * 0.8125)";
  expect(css.match(/\.j3-copy-button > \.j3-button \{([^}]*)\}/)?.[1]).toContain(`line-height: ${leading};`);
  expect(css.match(/\.j3-copy-button--field code \{([^}]*)\}/)?.[1]).toContain(
    `font: var(--font-weight-regular) calc(0.923077rem * 0.8125) / ${leading} var(--v5-type-mono);`,
  );
  expect(css.match(/\n  \.j3-button \{([^}]*)\}/)?.[1]).toContain("font-size: var(--v5-type-font-ui);");
  expect(css.match(/\.j3-copy-button\.j3-copy-button--icon > button \{([^}]*)\}/)?.[1]).toContain("font-size: var(--v5-type-font-panel);");
  // The generated roles store the exact products as evaluated rem dimensions.
  expect(tokens).toContain(`--v5-type-font-ui: ${0.884615 * 0.8125}rem;`);
  expect(tokens).toContain(`--v5-type-font-panel: ${1 * 0.8125}rem;`);
});
