import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, KeepAlive, nextTick, ref, useTemplateRef, withDirectives, type VNodeChild } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, {
  J3ConfirmDialog, J3Popover, J3Provider, J3ShortcutsDialog, J3Toast, J3Tooltip,
  useBreakpoint, useClipboard, useConfirm, useHotkeys, useLoadingLatch, useOrderHold, useScrollArea, useToast, useTokens, vJ3Tooltip,
  type J3Hotkey, type J3TooltipValue,
} from "../src/index";
import { TOOLTIP_DELAY } from "../src/metadata/tooltip";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

/** Mounts a component that calls the helper and draws what it needs. */
function use<T>(helper: () => T, draw: (value: T) => VNodeChild = () => null) {
  let value!: T;
  const wrapper = mount(defineComponent(() => {
    value = helper();
    return () => h("div", [draw(value)]);
  }), { attachTo: document.body, global: { plugins: [UI] } });
  return { value, wrapper };
}
const press = (key: string, init: KeyboardEventInit = {}, target: Element = document.body) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, composed: true, ...init });
  target.dispatchEvent(event);
  return event;
};

it("useToast draws each state with J3Toast and removes a toast on dismiss, duration and its own close", async () => {
  vi.useFakeTimers();
  const retry = vi.fn();
  const { value: toast, wrapper } = use(useToast, ({ items }) => items.value.map((item) => h(J3Toast, { key: item.id, ...item.props })));
  const closeBusy = toast.busy("Uploading", { progress: 68 });
  toast.ok("Saved.");
  toast.error("Timed out.", { onRetry: retry, duration: 1000 });
  await nextTick();
  expect(wrapper.findAllComponents(J3Toast).map((item) => [item.props("state"), item.props("title"), item.props("closable")]))
    .toEqual([["busy", "Uploading", false], ["ok", "Saved.", true], ["error", "Timed out.", true]]);
  await wrapper.get(".j3-toast-retry").trigger("click");
  expect(retry).toHaveBeenCalledOnce();
  expect(toast.items.value).toHaveLength(3);
  await wrapper.get(".j3-toast-close").trigger("click");
  expect(toast.items.value.map((item) => item.props.title)).toEqual(["Uploading", "Timed out."]);
  closeBusy();
  expect(toast.items.value.map((item) => item.props.title)).toEqual(["Timed out."]);
  vi.advanceTimersByTime(1000);
  expect(toast.items.value).toEqual([]);
});

it("useConfirm resolves true on confirm and false on cancel, close, a newer question and unmount", async () => {
  const { value: { confirm }, wrapper } = use(useConfirm, ({ dialog }) => h(J3ConfirmDialog, dialog.value));
  const dialog = wrapper.getComponent(J3ConfirmDialog);
  const button = (text: string) => dialog.findAll("button").find((item) => item.text() === text)!;

  let answer = confirm({ title: "Delete the draft?", confirm: "Delete draft", danger: true });
  await flushPromises();
  expect(dialog.props()).toMatchObject({ open: true, title: "Delete the draft?", danger: true });
  await button("Delete draft").trigger("click");
  expect(await answer).toBe(true);
  expect(dialog.props("open")).toBe(false);

  answer = confirm({ title: "Leave?" });
  await flushPromises();
  expect(dialog.props("danger")).toBe(false);
  await button("Cancel").trigger("click");
  expect(await answer).toBe(false);

  answer = confirm({ title: "Leave?" });
  await flushPromises();
  dialog.vm.$emit("update:open", false);
  expect(await answer).toBe(false);

  const first = confirm({ title: "First?" });
  await flushPromises();
  // Two more in one tick: only the newest is shown.
  const second = confirm({ title: "Second?" });
  const third = confirm({ title: "Third?" });
  expect(await first).toBe(false);
  expect(await second).toBe(false);
  await flushPromises();
  expect(dialog.props()).toMatchObject({ open: true, title: "Third?" });
  wrapper.unmount();
  expect(await third).toBe(false);
  expect(await confirm({ title: "Too late?" })).toBe(false);
});

it("useClipboard copies, holds the result, announces it and clears it after the hold", async () => {
  vi.useFakeTimers();
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const { value: { copy, state } } = use(useClipboard);
  expect(await copy("sha256:1f")).toBe(true);
  expect(writeText).toHaveBeenCalledWith("sha256:1f");
  expect(state.value).toBe("copied");
  await vi.advanceTimersByTimeAsync(100);
  expect(document.querySelector("[role=status]")?.textContent).toBe("Copied");
  await vi.advanceTimersByTimeAsync(1200);
  expect(state.value).toBeUndefined();
});

it("useClipboard reports a failure, also without a clipboard, and selects the fallback text", async () => {
  vi.stubGlobal("navigator", {});
  const { value: { copy, state }, wrapper } = use(
    () => useClipboard({ fallback: () => document.querySelector<HTMLInputElement>("#digest") }),
    () => h("input", { id: "digest", value: "sha256:1f" }),
  );
  const select = vi.spyOn(wrapper.get("input").element as HTMLInputElement, "select");
  expect(await copy("sha256:1f")).toBe(false);
  expect(state.value).toBe("error");
  expect(select).toHaveBeenCalledOnce();
});

it("useClipboard shows only the latest copy's result", async () => {
  let finish!: () => void;
  const writeText = vi.fn().mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; })).mockRejectedValueOnce(new Error("denied"));
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const { value: { copy, state } } = use(useClipboard);
  const slow = copy("one");
  expect(await copy("two")).toBe(false);
  finish();
  expect(await slow).toBe(true);
  expect(state.value).toBe("error");
  // A scroll while the clipboard is busy does not hide the result.
  writeText.mockResolvedValueOnce(undefined);
  const scrolled = copy("three");
  window.dispatchEvent(new Event("scroll"));
  await scrolled;
  expect(state.value).toBe("copied");
});

it("useHotkeys matches keys exactly, spends them, and leaves plain keys to a field being typed in", () => {
  const run = vi.fn();
  const hotkey = (keys: string): J3Hotkey => ({ keys, label: keys, run: () => run(keys) });
  const { wrapper } = use(() => useHotkeys(["Ctrl+K", "Shift+Enter", "/", "Ctrl++", "g"].map(hotkey)), () => h("input"));
  const field = wrapper.get("input").element;
  expect(press("k", { ctrlKey: true }).defaultPrevented).toBe(true);
  press("Enter", { shiftKey: true });
  press("/", { shiftKey: true });
  press("+", { ctrlKey: true, shiftKey: true });
  press("K", { ctrlKey: true }, field);
  expect(run.mock.calls.flat()).toEqual(["Ctrl+K", "Shift+Enter", "/", "Ctrl++", "Ctrl+K"]);
  run.mockClear();
  expect(press("k").defaultPrevented).toBe(false);
  press("k", { ctrlKey: true, altKey: true });
  press("Enter");
  press("G", { shiftKey: true });
  press("/", {}, field);
  press("g", { isComposing: true });
  const spent = new KeyboardEvent("keydown", { key: "g", bubbles: true, cancelable: true });
  spent.preventDefault();
  document.body.dispatchEvent(spent);
  expect(run).not.toHaveBeenCalled();
  // The letter on the key counts where the layout types another alphabet; Enter still presses a focused button.
  press("л", { ctrlKey: true, code: "KeyK" });
  expect(run.mock.calls.flat()).toEqual(["Ctrl+K"]);
  run.mockClear();
  // A held key is spent, so the browser's own action stays away, but runs once.
  expect(press("k", { ctrlKey: true, repeat: true }).defaultPrevented).toBe(true);
  expect(run).not.toHaveBeenCalled();
});

it("useHotkeys leaves Enter to a focused button, arrows to a radio, Escape to an open popover, and pauses in a closed dialog", async () => {
  const run = vi.fn();
  const Editor = defineComponent(() => {
    useHotkeys([{ keys: "Ctrl+S", label: "Save", run: () => run("dialog") }]);
    return () => h("dialog", [h("input")]);
  });
  const { wrapper } = use(
    () => useHotkeys(["Enter", "Escape", "Control+S", "Down"].map((keys) => ({ keys, label: keys, run: () => run(keys) }))),
    () => [h("button", "Go"), h("input", { type: "radio" }), h(J3Popover, { label: "Filter" }, () => "Body"), h(Editor)],
  );
  expect(press("Enter", {}, wrapper.get("button").element).defaultPrevented).toBe(false);
  expect(press("ArrowDown", {}, wrapper.get("input[type=radio]").element).defaultPrevented).toBe(false);
  press("s", { ctrlKey: true });
  await wrapper.get(".j3-popover-trigger button").trigger("click");
  await flushPromises();
  press("Escape");
  await flushPromises();
  expect(run.mock.calls.flat()).toEqual(["Control+S"]);
  expect(wrapper.get(".j3-popover-trigger button").attributes("aria-expanded")).toBe("false");
  press("Escape");
  expect(run).toHaveBeenLastCalledWith("Escape");
});

it("useHotkeys lists every registered shortcut and opens the list on ?", async () => {
  const run = vi.fn();
  const shown = ref(true);
  const Inner = defineComponent(() => {
    useHotkeys([{ keys: "Ctrl+S", label: "Save line", run: () => run("inner") }]);
    return () => h("p");
  });
  const { value: { open }, wrapper } = use(
    () => useHotkeys([{ keys: "Ctrl+S", label: "Save page", run: () => run("outer") }]),
    ({ items, open }) => [shown.value ? h(Inner) : null, h(J3ShortcutsDialog, { items: items.value, open: open.value })],
  );
  const dialog = wrapper.getComponent(J3ShortcutsDialog);
  await nextTick();
  expect(dialog.props("items")).toEqual([{ label: "Save page", keys: ["Ctrl", "S"] }, { label: "Save line", keys: ["Ctrl", "S"] }]);
  press("s", { ctrlKey: true });
  shown.value = false;
  await nextTick();
  press("s", { ctrlKey: true });
  expect(run.mock.calls.flat()).toEqual(["inner", "outer"]);
  expect(dialog.props("items")).toHaveLength(1);
  expect(press("?", { shiftKey: true }).defaultPrevented).toBe(true);
  expect(open.value).toBe(true);
  wrapper.unmount();
  expect(press("?", { shiftKey: true }).defaultPrevented).toBe(false);
  expect(open.value).toBe(false);
});

it("useHotkeys pauses while its component is kept alive out of sight", async () => {
  const run = vi.fn();
  const shown = ref(true);
  const Pane = defineComponent(() => {
    useHotkeys([{ keys: "Ctrl+S", label: "Save", run }]);
    return () => h("p");
  });
  mount(defineComponent(() => () => h(KeepAlive, null, () => (shown.value ? h(Pane) : null))), { attachTo: document.body });
  press("s", { ctrlKey: true });
  shown.value = false;
  await nextTick();
  press("s", { ctrlKey: true });
  expect(run).toHaveBeenCalledTimes(1);
  shown.value = true;
  await nextTick();
  press("s", { ctrlKey: true });
  expect(run).toHaveBeenCalledTimes(2);
});

it("useScrollArea follows an element's position, returns to the top and stops when it goes", async () => {
  const shown = ref(true);
  const { value: area, wrapper } = use(
    () => useScrollArea(useTemplateRef<HTMLElement>("log")),
    () => (shown.value ? h("pre", { ref: "log" }, [h("code", "Log")]) : null),
  );
  const el = wrapper.get("pre").element as HTMLElement;
  const remove = vi.spyOn(el, "removeEventListener");
  Object.defineProperties(el, { clientHeight: { value: 100, configurable: true }, scrollHeight: { value: 400, configurable: true } });
  area.measure();
  expect([area.size.value, area.total.value, area.offset.value]).toEqual([100, 400, 0]);
  expect([area.atStart.value, area.atEnd.value]).toEqual([true, false]);
  el.scrollTop = 300;
  el.dispatchEvent(new Event("scroll"));
  expect([area.offset.value, area.atStart.value, area.atEnd.value]).toEqual([300, false, true]);
  const scrollTo = vi.spyOn(el, "scrollTo");
  area.toTop();
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  shown.value = false;
  await nextTick();
  expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
});

it("useBreakpoint follows the media query only while mounted", () => {
  const listeners = new Set<() => void>();
  const media = {
    matches: true,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  const matchMedia = vi.fn(() => media);
  vi.stubGlobal("matchMedia", matchMedia);
  const { value: narrow, wrapper } = use(() => useBreakpoint("(max-width: 600px)"));
  expect(matchMedia).toHaveBeenCalledWith("(max-width: 600px)");
  expect(narrow.value).toBe(true);
  media.matches = false;
  for (const listener of listeners) listener();
  expect(narrow.value).toBe(false);
  wrapper.unmount();
  expect(listeners.size).toBe(0);
});

it("useTokens reads a token by name from the page or an element", () => {
  document.documentElement.style.setProperty("--v5-size-probe", " 24px ");
  const { value: { token }, wrapper } = use(useTokens);
  (wrapper.element as HTMLElement).style.setProperty("--v5-size-probe", "28px");
  expect(token("v5.size.probe")).toBe("24px");
  expect(token("v5.size.probe", wrapper.element)).toBe("28px");
  expect(token("v5.size.missing")).toBe("");
  document.documentElement.style.removeProperty("--v5-size-probe");
});

// v-j3-tooltip: Happy DOM has no popover API or layout, as in tooltip.test.ts.
let open: Set<Element>;
beforeEach(() => {
  open = new Set();
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    return selector === ":popover-open" ? open.has(this) : Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { open.add(this); },
    hidePopover(this: HTMLElement) { open.delete(this); },
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const top = this.getAttribute("role") === "tooltip" ? 0 : 200;
    return { top, bottom: top + 24, left: 300, right: 380, width: 80, height: 24, x: 300, y: top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

it("v-j3-tooltip shows J3Tooltip's hint on the element itself, follows its value and leaves nothing behind", async () => {
  vi.useFakeTimers();
  const hint = ref<J3TooltipValue>("Reload keeps the layout");
  const shown = ref(true);
  const wrapper = mount(defineComponent(() => () => h(J3Provider, null, () => h("div", { class: "row" }, [
    shown.value ? withDirectives(h("button", { type: "button" }, "Reload"), [[vJ3Tooltip, hint.value]]) : null,
    withDirectives(h("button", { type: "button" }, "Save"), [[vJ3Tooltip, { text: "Save", shortcut: "S" }]]),
  ]))), { attachTo: document.body, global: { plugins: [UI] } });
  await nextTick();
  const row = wrapper.get(".row").element;
  const [reload, save] = wrapper.findAll("button");
  const tips = [...document.querySelectorAll("[role=tooltip]")];
  // The hints sit at the provider's end, so the row's own children and sibling selectors stay as they were.
  expect([...row.children].map((el) => el.tagName)).toEqual(["BUTTON", "BUTTON"]);
  expect(tips.map((tip) => tip.closest("div")!.parentElement?.className)).toEqual(["j3-provider", "j3-provider"]);
  expect(tips[0]!.closest("div")!.style.position).toBe("fixed");
  expect(new Set(tips.map((tip) => tip.id)).size).toBe(2);
  expect(tips[1]!.querySelector("kbd")?.textContent).toBe("S");

  await reload!.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect([...open]).toEqual([tips[0]]);
  expect(reload!.attributes("aria-describedby")).toBe(tips[0]!.id);
  hint.value = { text: "Reloaded" };
  await nextTick();
  await nextTick();
  expect(tips[0]!.textContent).toBe("Reloaded");
  await reload!.trigger("pointerleave");
  expect(open.size).toBe(0);
  expect(reload!.attributes("aria-describedby")).toBeUndefined();

  await save!.trigger("focusin");
  expect([...open]).toEqual([tips[1]]);
  await save!.trigger("focusout");
  shown.value = false;
  await nextTick();
  expect([...document.querySelectorAll("[role=tooltip]")]).toEqual([tips[1]]);
});

it("v-j3-tooltip shows one hint, the outer one, when a component's root already has its own", async () => {
  const Save = defineComponent(() => () => withDirectives(h("button", { type: "button" }, "Save"), [[vJ3Tooltip, "Inner"]]));
  const shown = ref(true);
  mount(defineComponent(() => () => h("div", [shown.value ? withDirectives(h(Save), [[vJ3Tooltip, "Outer"]]) : null])), { attachTo: document.body });
  await nextTick();
  await nextTick();
  expect([...document.querySelectorAll("[role=tooltip]")].map((tip) => tip.textContent)).toEqual(["Outer"]);
  shown.value = false;
  await nextTick();
  expect(document.querySelector("[role=tooltip]")).toBeNull();
});

it("v-j3-tooltip is registered by the plugin and draws nothing on the server", async () => {
  const app = createSSRApp(() => withDirectives(h("button", "Reload"), [[vJ3Tooltip, "Hint"]])).use(UI);
  expect(app.directive("j3-tooltip")).toBe(vJ3Tooltip);
  expect(await renderToString(app)).toBe("<button>Reload</button>");
  // The component form keeps its own wrapper and id.
  expect(mount(J3Tooltip, { props: { text: "Hint" } }).classes()).toEqual(["j3-tooltip"]);
});

it("useOrderHold freezes row order while held, refreshes content in place, appends new rows at the end, and flushes once idle", async () => {
  vi.useFakeTimers();
  const rows = ref([
    { id: "a", label: "Alpha", count: 1 },
    { id: "b", label: "Beta", count: 2 },
    { id: "c", label: "Gamma", count: 3 },
  ]);
  const external = ref(false);
  const { value: hold } = use(() => useOrderHold(rows, { held: external, releaseDelay: 100 }));

  expect(hold.items.value.map((r) => r.id)).toEqual(["a", "b", "c"]);
  expect(hold.held.value).toBe(false);
  expect(hold.pending.value).toBe(false);

  // Hold externally, then reorder + update count in place + add a new row.
  external.value = true;
  rows.value = [
    { id: "c", label: "Gamma", count: 9 },
    { id: "a", label: "Alpha", count: 4 },
    { id: "d", label: "Delta", count: 1 },
    { id: "b", label: "Beta", count: 2 },
  ];
  expect(hold.held.value).toBe(true);
  expect(hold.pending.value).toBe(true);
  expect(hold.items.value.map((r) => r.id)).toEqual(["a", "b", "c", "d"]);
  expect(hold.items.value.find((r) => r.id === "a")?.count).toBe(4);
  expect(hold.items.value.find((r) => r.id === "c")?.count).toBe(9);

  // Release waits releaseDelay before flushing.
  external.value = false;
  expect(hold.held.value).toBe(true);
  expect(hold.items.value.map((r) => r.id)).toEqual(["a", "b", "c", "d"]);
  vi.advanceTimersByTime(100);
  expect(hold.held.value).toBe(false);
  expect(hold.pending.value).toBe(false);
  expect(hold.items.value.map((r) => r.id)).toEqual(["c", "a", "d", "b"]);

  // touch() holds temporarily during scroll and flush() releases immediately.
  hold.touch(250);
  rows.value = [
    { id: "b", label: "Beta", count: 5 },
    { id: "c", label: "Gamma", count: 9 },
  ];
  expect(hold.items.value.map((r) => r.id)).toEqual(["c", "b"]);
  hold.flush();
  expect(hold.items.value.map((r) => r.id)).toEqual(["b", "c"]);

  // Manual hold() token is idempotent and stays held until released.
  const release = hold.hold();
  rows.value = [
    { id: "c", label: "Gamma", count: 10 },
    { id: "b", label: "Beta", count: 6 },
  ];
  expect(hold.items.value.map((r) => r.id)).toEqual(["b", "c"]);
  release();
  release();
  vi.advanceTimersByTime(100);
  expect(hold.items.value.map((r) => r.id)).toEqual(["c", "b"]);
});

it("useLoadingLatch shows skeletons only on first load, latches on background refreshes, and defers spinners by 200 ms", () => {
  vi.useFakeTimers();
  const loading = ref(true);
  const { value: state } = use(() => useLoadingLatch(loading));

  // First load: skeleton shows immediately, spinner waits 200 ms.
  expect(state.showSkeleton.value).toBe(true);
  expect(state.refreshing.value).toBe(false);
  expect(state.latched.value).toBe(false);
  expect(state.showSpinner.value).toBe(false);

  vi.advanceTimersByTime(199);
  expect(state.showSpinner.value).toBe(false);
  vi.advanceTimersByTime(1);
  expect(state.showSpinner.value).toBe(true);

  // First load finishes: latch engages.
  loading.value = false;
  expect(state.showSkeleton.value).toBe(false);
  expect(state.refreshing.value).toBe(false);
  expect(state.latched.value).toBe(true);
  expect(state.showSpinner.value).toBe(false);

  // Short background refresh (< 200 ms): never flashes skeleton or spinner.
  loading.value = true;
  expect(state.showSkeleton.value).toBe(false);
  expect(state.refreshing.value).toBe(true);
  vi.advanceTimersByTime(120);
  expect(state.showSpinner.value).toBe(false);
  loading.value = false;
  vi.advanceTimersByTime(200);
  expect(state.showSpinner.value).toBe(false);

  // reset() allows a fresh first-load skeleton.
  loading.value = true;
  state.reset();
  expect(state.showSkeleton.value).toBe(true);
});
