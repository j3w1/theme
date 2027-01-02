import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, expect, it, vi } from "vitest";
import UI, {
  J3LoadingIndicator,
  J3Progress,
  J3Provider,
  J3RouteProgress,
  J3Skeleton,
  type J3ProgressItem,
} from "../src/index";


afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("J3Skeleton renders default 3 lines with v1.38 widths, role=status, aria-label and selectable", () => {
  const wrapper = mount(J3Skeleton);
  expect(wrapper.attributes("role")).toBe("status");
  expect(wrapper.attributes("aria-label")).toBe("Loading");
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Skeleton");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.classes()).toEqual(["j3-skeleton"]);
  expect(wrapper.find("i.j3-skeleton-avatar").exists()).toBe(false);
  const lines = wrapper.findAll(".j3-skeleton-line");
  expect(lines).toHaveLength(3);
  expect(lines.map(el => el.attributes("style"))).toEqual([
    "width: 86%;",
    "width: 100%;",
    "width: 67%;",
  ]);
});

it("J3Skeleton cycles line widths [86, 100, 67, 73]%, handles avatar, custom label, 0 lines and selectable", () => {
  const wrapper = mount(J3Skeleton, {
    props: { lines: 5, avatar: true, label: "Loading profile", selectable: false },
  });
  expect(wrapper.classes()).toContain("j3-skeleton--avatar");
  expect(wrapper.attributes("aria-label")).toBe("Loading profile");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  const avatar = wrapper.find("i.j3-skeleton-avatar");
  expect(avatar.exists()).toBe(true);
  expect(avatar.attributes("aria-hidden")).toBe("true");
  expect(wrapper.findAll(".j3-skeleton-line").map(el => el.attributes("style"))).toEqual([
    "width: 86%;",
    "width: 100%;",
    "width: 67%;",
    "width: 73%;",
    "width: 86%;",
  ]);

  const zero = mount(J3Skeleton, { props: { lines: 0, label: "" } });
  expect(zero.findAll(".j3-skeleton-line")).toHaveLength(0);
  expect(zero.attributes("aria-label")).toBe("Loading");
});

it("J3LoadingIndicator renders role=status, spinning ring, default label, empty icon-only label and sizes", () => {
  const def = mount(J3LoadingIndicator);
  expect(def.element.tagName).toBe("SPAN");
  expect(def.attributes("role")).toBe("status");
  expect(def.attributes("data-j3-cmp")).toBe("J3LoadingIndicator");
  expect(def.attributes("data-j3-selectable")).toBe("true");
  expect(def.classes()).toEqual(["j3-loading-indicator"]);
  expect(def.text()).toBe("Loading");
  const ring = def.find("i.j3-loading-indicator-ring");
  expect(ring.exists()).toBe(true);
  expect(ring.attributes("aria-hidden")).toBe("true");

  const custom = mount(J3LoadingIndicator, { props: { label: "Checking status", size: "sm", selectable: false } });
  expect(custom.classes()).toEqual(["j3-loading-indicator", "j3-loading-indicator--sm"]);
  expect(custom.text()).toBe("Checking status");
  expect(custom.attributes("data-j3-selectable")).toBe("false");

  const large = mount(J3LoadingIndicator, { props: { label: "Syncing", size: "lg" } });
  expect(large.classes()).toEqual(["j3-loading-indicator", "j3-loading-indicator--lg"]);

  const iconOnly = mount(J3LoadingIndicator, { props: { label: "" } });
  expect(iconOnly.find("i.j3-loading-indicator-ring").exists()).toBe(true);
  expect(iconOnly.text()).toBe("");
});

it("J3Progress renders a determinate bar and formats units in the provider locale", () => {
  const wrapper = mount(J3Progress, { props: { label: "Packing release", value: 68 } });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Progress");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  const bar = wrapper.get('[role="progressbar"]');
  expect(bar.classes()).toContain("j3-progress-track--determinate");
  expect(bar.attributes("aria-label")).toBe("Packing release");
  expect(bar.attributes("aria-valuemin")).toBe("0");
  expect(bar.attributes("aria-valuemax")).toBe("100");
  expect(bar.attributes("aria-valuenow")).toBe("68");
  expect(bar.attributes("aria-valuetext")).toBeUndefined();
  expect(bar.get(".j3-progress-fill").attributes("style")).toBe("width: 68%;");
  expect(wrapper.get(".j3-progress-readout").text()).toBe("68%");

  const bytes = mount(J3Provider, {
    props: { locale: "en-US" },
    slots: { default: () => h(J3Progress, { value: 1200, max: 2000, unit: "MB" }) },
  });
  expect(bytes.get(".j3-progress-readout").text()).toBe("1,200 MB");
  expect(bytes.get(".j3-progress-fill").attributes("style")).toBe("width: 60%;");
});

it("J3Progress renders indeterminate bar with loadingText and caption layout", () => {
  const indet = mount(J3Progress, { props: { label: "Working" } });
  const bar = indet.get('[role="progressbar"]');
  expect(bar.classes()).not.toContain("j3-progress-track--determinate");
  expect(bar.attributes("aria-valuenow")).toBeUndefined();
  expect(bar.attributes("aria-valuetext")).toBe("Loading");
  expect(bar.get(".j3-progress-fill").attributes("style")).toBeUndefined();
  expect(indet.get(".j3-progress-readout").text()).toBe("Loading");

  const captioned = mount(J3Progress, {
    props: { caption: "Packing tarball", loadingText: "Preparing", selectable: "all" },
  });
  expect(captioned.classes()).toContain("j3-progress--caption");
  expect(captioned.attributes("data-j3-selectable")).toBe("all");
  expect(captioned.get(".j3-progress-head > span").text()).toBe("Packing tarball");
  const headReadout = captioned.get(".j3-progress-head > small");
  expect(headReadout.text()).toBe("Preparing");
  expect(headReadout.attributes("aria-hidden")).toBe("true");
  const capBar = captioned.get('[role="progressbar"]');
  expect(capBar.attributes("aria-label")).toBe("Packing tarball");
  expect(capBar.attributes("aria-valuetext")).toBe("Preparing");
});

it("J3Progress renders items breakdown, emits retry on failed item, and supports #item slot", async () => {
  const items: J3ProgressItem[] = [
    { id: "a", label: "index.js", state: "sent" },
    { id: "b", label: "styles.css", state: "sending" },
    { id: "c", label: "tokens.css", state: "failed" },
    { id: "d", label: "manifest.json", state: "marked" },
  ];
  const wrapper = mount(J3Progress, { props: { label: "uploaded", items } });
  const bar = wrapper.get('[role="progressbar"]');
  expect(bar.attributes("aria-valuemax")).toBe("4");
  expect(bar.attributes("aria-valuenow")).toBe("2");
  expect(bar.get(".j3-progress-fill").attributes("style")).toBe("width: 50%;");
  expect(wrapper.get(".j3-progress-readout").text()).toBe("2/4 uploaded");

  const rows = wrapper.findAll(".j3-progress-item");
  expect(rows).toHaveLength(4);
  expect(wrapper.findAll(".j3-progress-item-actions button")).toHaveLength(1);
  await wrapper.get(".j3-progress-item-actions button").trigger("click");
  expect(wrapper.emitted("retry")).toEqual([[items[2]]]);

  const slotted = mount(J3Progress, {
    props: { items },
    slots: {
      item: ({ item, index }: { item: J3ProgressItem; index: number }) =>
        h("div", { class: "custom-row" }, `${index}:${item.label}`),
    },
  });
  expect(slotted.findAll(".custom-row").map(el => el.text())).toEqual([
    "0:index.js",
    "1:styles.css",
    "2:tokens.css",
    "3:manifest.json",
  ]);
});

it("J3RouteProgress starts idle, trickles on loading, finishes with Loaded + fade, and handles error", async () => {
  vi.useFakeTimers();
  const main = document.body.appendChild(document.createElement("main"));
  main.dataset.page = "demo";

  const wrapper = mount(J3RouteProgress, { props: { label: "Opening route" }, attachTo: document.body });
  const bar = wrapper.get('[role="progressbar"]');
  expect(wrapper.attributes("role")).toBeUndefined();
  expect(wrapper.attributes("aria-hidden")).toBeUndefined();
  expect(bar.attributes("aria-label")).toBe("Opening route");
  expect(bar.attributes("aria-hidden")).toBe("true");
  expect(bar.attributes("aria-valuenow")).toBeUndefined();
  expect(wrapper.attributes("data-state")).toBe("idle");
  expect(wrapper.classes()).toEqual(["j3-route-progress"]);
  expect(main.getAttribute("aria-busy")).toBeNull();

  await wrapper.setProps({ loading: true });
  expect(wrapper.attributes("data-state")).toBe("loading");
  expect(bar.attributes("aria-hidden")).toBeUndefined();
  expect(bar.attributes("aria-valuenow")).toBe("14");
  expect(wrapper.classes()).toContain("j3-route-progress--visible");
  expect(main.getAttribute("aria-busy")).toBe("true");

  await vi.advanceTimersByTimeAsync(180 * 3);
  const trickled = Number(bar.attributes("aria-valuenow"));
  expect(trickled).toBeGreaterThan(14);
  expect(trickled).toBeLessThanOrEqual(90);

  await wrapper.setProps({ loading: false });
  expect(wrapper.attributes("data-state")).toBe("finishing");
  expect(bar.attributes("aria-valuenow")).toBe("100");
  expect(wrapper.get(".j3-route-progress-sr").text()).toBe("Loaded");
  expect(main.getAttribute("aria-busy")).toBeNull();

  await vi.advanceTimersByTimeAsync(80);
  expect(wrapper.attributes("data-state")).toBe("fading");
  expect(wrapper.classes()).toContain("j3-route-progress--fading");

  await vi.advanceTimersByTimeAsync(200);
  expect(wrapper.attributes("data-state")).toBe("idle");
  expect(bar.attributes("aria-hidden")).toBe("true");

  await wrapper.setProps({ state: "error" });
  expect(wrapper.attributes("data-state")).toBe("error");
  expect(wrapper.classes()).toContain("j3-route-progress--error");
  expect(bar.attributes("aria-valuenow")).toBe("100");
  expect(wrapper.get(".j3-route-progress-sr").text()).toBe("Navigation failed");
  await vi.advanceTimersByTimeAsync(320);
  expect(wrapper.attributes("data-state")).toBe("fading");
  expect(wrapper.classes()).toContain("j3-route-progress--error");
  await vi.advanceTimersByTimeAsync(200);
  expect(wrapper.attributes("data-state")).toBe("idle");
  expect(wrapper.classes()).not.toContain("j3-route-progress--error");
  wrapper.unmount();
});

it("J3RouteProgress supports inline, explicit progress, reduced motion, reset and unmount cleanup", async () => {
  vi.useFakeTimers();
  const main = document.body.appendChild(document.createElement("main"));
  main.dataset.page = "demo";

  const inline = mount(J3RouteProgress, { props: { inline: true, loading: true, progress: 54 }, attachTo: document.body });
  expect(inline.classes()).toContain("j3-route-progress--inline");
  expect(inline.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("54");
  expect(main.getAttribute("aria-busy")).toBeNull();
  inline.unmount();

  const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
  const reduced = mount(J3Provider, {
    props: { motion: "reduce" },
    slots: { default: () => h(J3RouteProgress, { loading: true }) },
    attachTo: document.body,
  });
  await nextTick();
  const bar = reduced.get('.j3-route-progress [role="progressbar"]');
  expect(bar.attributes("aria-valuenow")).toBe("48");
  expect(setIntervalSpy).not.toHaveBeenCalled();
  expect(main.getAttribute("aria-busy")).toBe("true");
  reduced.unmount();
  expect(main.getAttribute("aria-busy")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);

  const active = mount(J3RouteProgress, { props: { state: "loading" }, attachTo: document.body });
  expect(main.getAttribute("aria-busy")).toBe("true");
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  await active.setProps({ state: "idle" });
  expect(active.attributes("data-state")).toBe("idle");
  expect(main.getAttribute("aria-busy")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);

  await active.setProps({ state: "loading" });
  expect(main.getAttribute("aria-busy")).toBe("true");
  active.unmount();
  expect(main.getAttribute("aria-busy")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
});

it("all four components render on SSR with zero server timers and hydrate without mismatch", async () => {
  vi.useFakeTimers();
  const setIntervalSpy = vi.spyOn(globalThis, "setInterval");
  const clearIntervalSpy = vi.spyOn(globalThis, "clearInterval");
  const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
  const tree = () =>
    h(J3Provider, null, () => [
      h(J3Skeleton, { lines: 3, avatar: true, label: "Loading rows" }),
      h(J3LoadingIndicator, { label: "Checking status", size: "md" }),
      h(J3Progress, { caption: "Packing", value: 68 }),
      h(J3Progress, { label: "Working" }),
      h(J3RouteProgress, { inline: true, loading: true, label: "Opening route" }),
    ]);

  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(setIntervalSpy).not.toHaveBeenCalled();
  // Exclude Vitest/Vue internal timeouts; J3RouteProgress timers are 0, 80, 200 or 320 ms.
  expect(setTimeoutSpy.mock.calls.filter(([, ms]) => Number(ms) < 1000)).toEqual([]);
  expect(html).toContain('data-j3-cmp="J3Skeleton"');
  expect(html).toContain('data-j3-cmp="J3LoadingIndicator"');
  expect(html).toContain('data-j3-cmp="J3Progress"');
  expect(html).toContain('data-j3-cmp="J3RouteProgress"');
  expect(html).toContain('aria-valuenow="14"');

  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const timersBeforeMount = vi.getTimerCount();
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(
    [...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydrat|mismatch/i.test(text)),
  ).toEqual([]);
  expect(setIntervalSpy).toHaveBeenCalledTimes(1);
  app.unmount();
  expect(clearIntervalSpy).toHaveBeenCalledWith(setIntervalSpy.mock.results[0]!.value);
  expect(vi.getTimerCount()).toBe(timersBeforeMount);
});

it("C3 progress/skeleton CSS uses approved v5 tokens, zero literal colours, and D-061 rem text sizes", () => {
  const css = readUiStyles();
  const start = css.indexOf("/* C3 components (C3 coordinator):");
  expect(start).toBeGreaterThan(-1);
  const end = css.indexOf("/* C5 components (C5 coordinator):", start);
  expect(end).toBeGreaterThan(start);
  const block = css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, "");
  expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
  const textProps = [...block.matchAll(/(font-size|line-height):\s*([^;]+);/g)].map(m => `${m[1]}: ${m[2]}`);
  expect(textProps.filter(entry => /\dpx/.test(entry))).toEqual([]);
  expect(block).toContain("var(--color-v5-skeleton)");
  expect(block).toContain("var(--color-v5-track)");
  expect(block).toContain("var(--color-v5-accent)");
  expect(block).toContain("var(--color-v5-danger)");
  expect(block).toContain("j3-skeleton-sweep 2s linear infinite");
  expect(block).not.toContain("line-height: 1rem");
});

it("J3RouteProgress preserves pre-existing aria-busy, releases old main on switch, ref-counts shared main, and prefers containing main (a2.1)", async () => {
  vi.useFakeTimers();

  // (a) Pre-existing aria-busy="true" on main is preserved after finish and unmount.
  const mainPre = document.body.appendChild(document.createElement("main"));
  mainPre.dataset.page = "pre";
  mainPre.setAttribute("aria-busy", "true");
  const pre = mount(J3RouteProgress, { props: { loading: true }, attachTo: document.body });
  expect(mainPre.getAttribute("aria-busy")).toBe("true");
  await pre.setProps({ loading: false });
  expect(mainPre.getAttribute("aria-busy")).toBe("true");
  pre.unmount();
  expect(mainPre.getAttribute("aria-busy")).toBe("true");
  mainPre.remove();

  // (b) Switching the first matching main while toggling inline releases the OLD main without stripping the new main's busy state.
  const oldMain = document.body.appendChild(document.createElement("main"));
  oldMain.dataset.page = "old";
  const switcher = mount(J3RouteProgress, { props: { loading: true }, attachTo: document.body });
  expect(oldMain.getAttribute("aria-busy")).toBe("true");
  const newMain = document.createElement("main");
  newMain.dataset.page = "new";
  newMain.setAttribute("aria-busy", "true");
  document.body.prepend(newMain);
  await switcher.setProps({ inline: true });
  expect(oldMain.getAttribute("aria-busy")).toBeNull();
  expect(newMain.getAttribute("aria-busy")).toBe("true");
  switcher.unmount();
  oldMain.remove();
  newMain.remove();

  // (c) Two concurrent J3RouteProgress instances sharing one main keep aria-busy="true" until both finish/unmount.
  const shared = document.body.appendChild(document.createElement("main"));
  shared.dataset.page = "shared";
  const first = mount(J3RouteProgress, { props: { loading: true }, attachTo: document.body });
  const second = mount(J3RouteProgress, { props: { loading: true }, attachTo: document.body });
  expect(shared.getAttribute("aria-busy")).toBe("true");
  first.unmount();
  expect(shared.getAttribute("aria-busy")).toBe("true");
  second.unmount();
  expect(shared.getAttribute("aria-busy")).toBeNull();
  shared.remove();

  // (d) Containing <main> is preferred over an earlier unrelated main[data-page].
  const earlier = document.body.appendChild(document.createElement("main"));
  earlier.dataset.page = "unrelated";
  const containing = document.body.appendChild(document.createElement("main"));
  const nested = mount(J3RouteProgress, { props: { loading: true }, attachTo: containing });
  expect(containing.getAttribute("aria-busy")).toBe("true");
  expect(earlier.getAttribute("aria-busy")).toBeNull();
  nested.unmount();
  expect(containing.getAttribute("aria-busy")).toBeNull();
  expect(earlier.getAttribute("aria-busy")).toBeNull();
});

it("J3RouteProgress routes explicit progress and state removal through unified lifecycle and main busy (a2.2)", async () => {
  vi.useFakeTimers();
  const main = document.body.appendChild(document.createElement("main"));
  main.dataset.page = "lifecycle";

  const wrapper = mount(J3RouteProgress, { attachTo: document.body });
  expect(wrapper.attributes("data-state")).toBe("idle");
  expect(main.getAttribute("aria-busy")).toBeNull();

  // absent -> progress=50 enters loading and acquires main busy
  await wrapper.setProps({ progress: 50 });
  expect(wrapper.attributes("data-state")).toBe("loading");
  expect(wrapper.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("50");
  expect(main.getAttribute("aria-busy")).toBe("true");

  // progress=50 -> 0 resets to idle and releases main busy
  await wrapper.setProps({ progress: 0 });
  expect(wrapper.attributes("data-state")).toBe("idle");
  expect(main.getAttribute("aria-busy")).toBeNull();

  // progress=50 -> undefined resets to idle and releases main busy
  await wrapper.setProps({ progress: 50 });
  expect(wrapper.attributes("data-state")).toBe("loading");
  expect(main.getAttribute("aria-busy")).toBe("true");
  await wrapper.setProps({ progress: undefined });
  expect(wrapper.attributes("data-state")).toBe("idle");
  expect(main.getAttribute("aria-busy")).toBeNull();

  // state="loading" -> undefined resets to idle and releases main busy
  await wrapper.setProps({ state: "loading" });
  expect(wrapper.attributes("data-state")).toBe("loading");
  expect(main.getAttribute("aria-busy")).toBe("true");
  await wrapper.setProps({ state: undefined });
  expect(wrapper.attributes("data-state")).toBe("idle");
  expect(main.getAttribute("aria-busy")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
  wrapper.unmount();
});

it("J3RouteProgress reacts to provider motion and OS matchMedia reduced-motion changes mid-route (a2.3)", async () => {
  vi.useFakeTimers();

  // 1. Toggling J3Provider motion from "auto" to "reduce" mid-route stops trickle and pins 48%.
  const providerWrapper = mount(J3Provider, {
    props: { motion: "auto" },
    slots: { default: () => h(J3RouteProgress, { loading: true, inline: true }) },
    attachTo: document.body,
  });
  await nextTick();
  const providerBar = () => providerWrapper.get('[role="progressbar"]');
  await vi.advanceTimersByTimeAsync(180);
  expect(Number(providerBar().attributes("aria-valuenow"))).toBeGreaterThan(14);
  expect(vi.getTimerCount()).toBeGreaterThan(0);

  await providerWrapper.setProps({ motion: "reduce" });
  await nextTick();
  expect(providerBar().attributes("aria-valuenow")).toBe("48");
  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(180 * 5);
  expect(providerBar().attributes("aria-valuenow")).toBe("48");
  providerWrapper.unmount();

  // 2. Firing a matchMedia("prefers-reduced-motion: reduce") change event mid-route stops trickle and pins 48%.
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  let matches = false;
  const mql = {
    media: "(prefers-reduced-motion: reduce)",
    get matches() { return matches; },
    addEventListener: vi.fn((type: string, cb: (event: MediaQueryListEvent) => void) => {
      if (type === "change") listeners.add(cb);
    }),
    removeEventListener: vi.fn((type: string, cb: (event: MediaQueryListEvent) => void) => {
      if (type === "change") listeners.delete(cb);
    }),
  } as unknown as MediaQueryList;
  const origMatchMedia = window.matchMedia;
  window.matchMedia = vi.fn(() => mql);
  try {
    const osWrapper = mount(J3RouteProgress, { props: { loading: true, inline: true }, attachTo: document.body });
    const osBar = () => osWrapper.get('[role="progressbar"]');
    await vi.advanceTimersByTimeAsync(180);
    expect(Number(osBar().attributes("aria-valuenow"))).toBeGreaterThan(14);
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    matches = true;
    for (const cb of listeners) cb({ matches: true } as MediaQueryListEvent);
    await nextTick();
    expect(osBar().attributes("aria-valuenow")).toBe("48");
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(180 * 5);
    expect(osBar().attributes("aria-valuenow")).toBe("48");

    // Turning reduced motion off mid-route resumes trickling from 48%.
    matches = false;
    for (const cb of listeners) cb({ matches: false } as MediaQueryListEvent);
    await nextTick();
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(180);
    expect(Number(osBar().attributes("aria-valuenow"))).toBeGreaterThan(48);

    osWrapper.unmount();
    expect(mql.removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));
  } finally {
    window.matchMedia = origMatchMedia;
  }
});

it("J3RouteProgress keeps live region outside role=progressbar and aria-hidden in every phase (a2.4)", async () => {
  vi.useFakeTimers();
  const wrapper = mount(J3RouteProgress, { props: { inline: true }, attachTo: document.body });

  const assertLiveRegionExposed = () => {
    const rootEl = wrapper.element as HTMLElement;
    const barEl = rootEl.querySelector(".j3-route-progress-bar") as HTMLElement | null;
    const srEl = rootEl.querySelector(".j3-route-progress-sr") as HTMLElement | null;
    expect(rootEl.getAttribute("role")).toBeNull();
    expect(rootEl.getAttribute("aria-hidden")).toBeNull();
    expect(barEl?.getAttribute("role")).toBe("progressbar");
    expect(srEl).not.toBeNull();
    expect(srEl!.getAttribute("role")).toBe("status");
    expect(srEl!.getAttribute("aria-live")).toBe("polite");
    expect(srEl!.getAttribute("aria-atomic")).toBe("true");
    expect(srEl!.closest('[role="progressbar"]')).toBeNull();
    expect(srEl!.closest('[aria-hidden="true"]')).toBeNull();
  };

  // idle
  expect(wrapper.attributes("data-state")).toBe("idle");
  assertLiveRegionExposed();

  // loading
  await wrapper.setProps({ loading: true });
  expect(wrapper.attributes("data-state")).toBe("loading");
  assertLiveRegionExposed();

  // finishing
  await wrapper.setProps({ loading: false });
  expect(wrapper.attributes("data-state")).toBe("finishing");
  expect(wrapper.get(".j3-route-progress-sr").text()).toBe("Loaded");
  assertLiveRegionExposed();

  // fading
  await vi.advanceTimersByTimeAsync(80);
  expect(wrapper.attributes("data-state")).toBe("fading");
  assertLiveRegionExposed();

  // back to idle
  await vi.advanceTimersByTimeAsync(200);
  expect(wrapper.attributes("data-state")).toBe("idle");
  assertLiveRegionExposed();

  // error and error fading
  await wrapper.setProps({ state: "error" });
  expect(wrapper.attributes("data-state")).toBe("error");
  expect(wrapper.get(".j3-route-progress-sr").text()).toBe("Navigation failed");
  assertLiveRegionExposed();
  await vi.advanceTimersByTimeAsync(320);
  expect(wrapper.attributes("data-state")).toBe("fading");
  assertLiveRegionExposed();
  wrapper.unmount();
});

it("J3RouteProgress trickle reaches exact 90% and stops firing interval ticks (a2.5)", async () => {
  vi.useFakeTimers();
  const wrapper = mount(J3RouteProgress, { props: { loading: true, inline: true }, attachTo: document.body });
  expect(vi.getTimerCount()).toBe(1);
  await vi.advanceTimersByTimeAsync(180 * 35);
  expect(wrapper.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("90");
  expect(wrapper.get(".j3-route-progress-fill").attributes("style")).toBe("transform: scaleX(0.9);");
  expect(vi.getTimerCount()).toBe(0);
  wrapper.unmount();
});

it("J3Progress normalizes value and max once across width, readout, ARIA and SSR (a2.6)", async () => {
  const over = mount(J3Progress, { props: { value: 150, max: 100 } });
  expect(over.get('[role="progressbar"]').attributes("aria-valuemax")).toBe("100");
  expect(over.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("100");
  expect(over.get(".j3-progress-readout").text()).toBe("100%");
  expect(over.get(".j3-progress-fill").attributes("style")).toBe("width: 100%;");

  const under = mount(J3Progress, { props: { value: -10, max: 100 } });
  expect(under.get('[role="progressbar"]').attributes("aria-valuemax")).toBe("100");
  expect(under.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("0");
  expect(under.get(".j3-progress-readout").text()).toBe("0%");
  expect(under.get(".j3-progress-fill").attributes("style")).toBe("width: 0%;");

  const negMax = mount(J3Progress, { props: { value: 40, max: -5 } });
  expect(negMax.get('[role="progressbar"]').attributes("aria-valuemax")).toBe("100");
  expect(negMax.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("40");
  expect(negMax.get(".j3-progress-fill").attributes("style")).toBe("width: 40%;");

  const infMax = mount(J3Progress, { props: { value: 40, max: Number.POSITIVE_INFINITY } });
  expect(infMax.get('[role="progressbar"]').attributes("aria-valuemax")).toBe("100");
  expect(infMax.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("40");
  expect(infMax.get(".j3-progress-fill").attributes("style")).toBe("width: 40%;");

  const nanVal = mount(J3Progress, { props: { value: Number.NaN, max: 100 } });
  expect(nanVal.get('[role="progressbar"]').classes()).not.toContain("j3-progress-track--determinate");
  expect(nanVal.get('[role="progressbar"]').attributes("aria-valuenow")).toBeUndefined();
  expect(nanVal.get('[role="progressbar"]').attributes("aria-valuemax")).toBe("100");
  expect(nanVal.get('[role="progressbar"]').attributes("aria-valuetext")).toBe("Loading");
  expect(nanVal.get(".j3-progress-readout").text()).toBe("Loading");

  const ssrOver = await renderToString(createSSRApp(() => h(J3Progress, { value: 150, max: 100 })).use(UI));
  expect(ssrOver).toContain('aria-valuenow="100"');
  expect(ssrOver).toContain('aria-valuemax="100"');
  expect(ssrOver).not.toContain('aria-valuenow="150"');

  const ssrNegMax = await renderToString(createSSRApp(() => h(J3Progress, { value: 40, max: -5 })).use(UI));
  expect(ssrNegMax).toContain('aria-valuemax="100"');
  expect(ssrNegMax).not.toContain('aria-valuemax="-5"');

  const ssrNan = await renderToString(createSSRApp(() => h(J3Progress, { value: Number.NaN, max: 100 })).use(UI));
  expect(ssrNan).not.toContain("NaN");
  expect(ssrNan).toContain('aria-valuetext="Loading"');
});

it("J3Progress treats explicit empty items=[] as determinate 0/0 breakdown on client and SSR (a2.7)", async () => {
  const empty = mount(J3Progress, { props: { items: [], label: "uploaded" } });
  const bar = empty.get('[role="progressbar"]');
  expect(bar.classes()).toContain("j3-progress-track--determinate");
  expect(bar.attributes("aria-valuemin")).toBe("0");
  expect(bar.attributes("aria-valuemax")).toBe("0");
  expect(bar.attributes("aria-valuenow")).toBe("0");
  expect(bar.attributes("aria-valuetext")).toBeUndefined();
  expect(bar.get(".j3-progress-fill").attributes("style")).toBe("width: 0%;");
  expect(empty.get(".j3-progress-readout").text()).toBe("0/0 uploaded");

  const emptyDefault = mount(J3Progress, { props: { items: [] } });
  expect(emptyDefault.get(".j3-progress-readout").text()).toBe("0/0 sent");

  const ssrEmpty = await renderToString(createSSRApp(() => h(J3Progress, { items: [], label: "uploaded" })).use(UI));
  expect(ssrEmpty).toContain('aria-valuemin="0"');
  expect(ssrEmpty).toContain('aria-valuemax="0"');
  expect(ssrEmpty).toContain('aria-valuenow="0"');
  expect(ssrEmpty).not.toContain('aria-valuetext="Loading"');
  expect(ssrEmpty).toContain("0/0 uploaded");
});

it("J3RouteProgress preserves host-owned aria-busy=false and later host writes on main (a4.1)", async () => {
  const main = document.body.appendChild(document.createElement("main"));
  main.dataset.page = "host-owned";
  main.setAttribute("aria-busy", "false");

  const route = mount(J3RouteProgress, { props: { loading: true }, attachTo: document.body });
  await nextTick();
  // Host already owned aria-busy="false": J3RouteProgress must not overwrite it.
  expect(main.getAttribute("aria-busy")).toBe("false");
  await route.setProps({ loading: false });
  await nextTick();
  expect(main.getAttribute("aria-busy")).toBe("false");
  route.unmount();
  expect(main.getAttribute("aria-busy")).toBe("false");
  main.remove();

  // When main had no aria-busy, J3RouteProgress acquires it, but respects a later host write.
  const main2 = document.body.appendChild(document.createElement("main"));
  main2.dataset.page = "host-later";
  const route2 = mount(J3RouteProgress, { props: { loading: true }, attachTo: document.body });
  await nextTick();
  expect(main2.getAttribute("aria-busy")).toBe("true");
  main2.setAttribute("aria-busy", "false");
  await route2.setProps({ loading: false });
  await nextTick();
  expect(main2.getAttribute("aria-busy")).toBe("false");
  route2.unmount();
  expect(main2.getAttribute("aria-busy")).toBe("false");
  main2.remove();
});

it("J3RouteProgress lets loading=false and state=idle complete/cancel even with retained positive progress (a4.2)", async () => {
  vi.useFakeTimers();
  const main = document.body.appendChild(document.createElement("main"));
  main.dataset.page = "stale-progress";

  const w1 = mount(J3RouteProgress, { props: { loading: true, progress: 50 }, attachTo: document.body });
  await nextTick();
  expect(w1.attributes("data-state")).toBe("loading");
  expect(main.getAttribute("aria-busy")).toBe("true");

  await w1.setProps({ loading: false });
  await nextTick();
  expect(w1.attributes("data-state")).toBe("finishing");
  expect(main.getAttribute("aria-busy")).toBeNull();
  expect(w1.get(".j3-route-progress-sr").text()).toBe("Loaded");
  vi.advanceTimersByTime(300);
  await nextTick();
  expect(w1.attributes("data-state")).toBe("idle");
  w1.unmount();

  const w2 = mount(J3RouteProgress, { props: { state: "loading", progress: 50 }, attachTo: document.body });
  await nextTick();
  expect(w2.attributes("data-state")).toBe("loading");
  await w2.setProps({ state: "idle" });
  await nextTick();
  expect(w2.attributes("data-state")).toBe("idle");
  expect(main.getAttribute("aria-busy")).toBeNull();
  w2.unmount();
  main.remove();
});

it("J3Progress normalizes default % readout for non-100 max and avoids huge-value overflow (a4.3)", async () => {
  const over200 = mount(J3Progress, { props: { value: 250, max: 200 } });
  const bar = over200.get('[role="progressbar"]');
  expect(bar.attributes("aria-valuemax")).toBe("200");
  expect(bar.attributes("aria-valuenow")).toBe("200");
  expect(bar.get(".j3-progress-fill").attributes("style")).toBe("width: 100%;");
  expect(over200.get(".j3-progress-readout").text()).toBe("100%");

  const quarter = mount(J3Progress, { props: { value: 50, max: 200 } });
  expect(quarter.get('[role="progressbar"]').attributes("aria-valuenow")).toBe("50");
  expect(quarter.get(".j3-progress-readout").text()).toBe("25%");
  expect(quarter.get(".j3-progress-fill").attributes("style")).toBe("width: 25%;");

  // Custom units keep the clamped raw value.
  const custom = mount(J3Progress, { props: { value: 250, max: 200, unit: "files" } });
  expect(custom.get(".j3-progress-readout").text()).toBe("200 files");

  // Very large finite values must not overflow value * 100 before dividing by max.
  const huge = mount(J3Progress, { props: { value: Number.MAX_VALUE / 2, max: Number.MAX_VALUE } });
  expect(huge.get(".j3-progress-fill").attributes("style")).toBe("width: 50%;");
  expect(huge.get(".j3-progress-readout").text()).toBe("50%");

  // Advisory a5.3: whitespace-padded "%" unit normalizes identically to "%".
  const paddedUnit = mount(J3Progress, { props: { value: 50, max: 200, unit: " % " } });
  expect(paddedUnit.get(".j3-progress-fill").attributes("style")).toBe("width: 25%;");
  expect(paddedUnit.get(".j3-progress-readout").text()).toBe("25%");
});

it("J3RouteProgress yields aria-busy ownership when host writes false then true mid-route (a5.1)", async () => {
  const main = document.body.appendChild(document.createElement("main"));
  main.dataset.page = "host-takeover";

  const route = mount(J3RouteProgress, { props: { loading: true }, attachTo: document.body });
  await nextTick();
  expect(main.getAttribute("aria-busy")).toBe("true");

  // Host takes over aria-busy: writes false then true for its own work before route completes.
  main.setAttribute("aria-busy", "false");
  main.setAttribute("aria-busy", "true");
  await route.setProps({ loading: false });
  await nextTick();
  expect(main.getAttribute("aria-busy")).toBe("true");

  route.unmount();
  expect(main.getAttribute("aria-busy")).toBe("true");
  main.remove();
});

it("J3RouteProgress preserves finishing phase, fade timer and Loaded status across inline or progress cleanup (a5.2)", async () => {
  vi.useFakeTimers();
  const main = document.body.appendChild(document.createElement("main"));
  main.dataset.page = "finishing-followup";

  // Clearing progress to undefined after loading=false must not abort finishing/fade/Loaded.
  const w1 = mount(J3RouteProgress, { props: { loading: true, progress: 50 }, attachTo: document.body });
  await nextTick();
  await w1.setProps({ loading: false });
  await nextTick();
  expect(w1.attributes("data-state")).toBe("finishing");
  expect(w1.get(".j3-route-progress-sr").text()).toBe("Loaded");

  await w1.setProps({ progress: undefined });
  await nextTick();
  expect(w1.attributes("data-state")).toBe("finishing");
  expect(w1.get(".j3-route-progress-sr").text()).toBe("Loaded");

  await w1.setProps({ inline: true });
  await nextTick();
  expect(w1.attributes("data-state")).toBe("finishing");
  expect(w1.get(".j3-route-progress-sr").text()).toBe("Loaded");

  vi.advanceTimersByTime(80);
  await nextTick();
  expect(w1.attributes("data-state")).toBe("fading");
  vi.advanceTimersByTime(200);
  await nextTick();
  expect(w1.attributes("data-state")).toBe("idle");
  w1.unmount();

  // Setting progress=0 during finishing must also preserve finishing/fade/Loaded.
  const w2 = mount(J3RouteProgress, { props: { loading: true, progress: 50 }, attachTo: document.body });
  await nextTick();
  await w2.setProps({ loading: false });
  await nextTick();
  await w2.setProps({ progress: 0 });
  await nextTick();
  expect(w2.attributes("data-state")).toBe("finishing");
  expect(w2.get(".j3-route-progress-sr").text()).toBe("Loaded");
  w2.unmount();
  main.remove();
});

it("J3Skeleton with loading and latch shows placeholder only on first load and keeps content visible during refreshes (#1208)", async () => {
  const loading = ref(true);
  const wrapper = mount(defineComponent(() => () =>
    h(J3Skeleton, { loading: loading.value, latch: true, lines: 2 }, {
      default: ({ refreshing }: { refreshing: boolean }) =>
        h("div", { class: "loaded-body", "data-refreshing": String(refreshing) }, "Loaded rows"),
    }),
  ));
  expect(wrapper.find(".j3-skeleton").exists()).toBe(true);
  expect(wrapper.find(".loaded-body").exists()).toBe(false);

  // First load completes: renders slot and engages latch.
  loading.value = false;
  await nextTick();
  expect(wrapper.find(".j3-skeleton").exists()).toBe(false);
  expect(wrapper.get(".loaded-body").attributes("data-refreshing")).toBe("false");

  // Background refresh: skeleton never flashes again; slot stays mounted with refreshing=true.
  loading.value = true;
  await nextTick();
  expect(wrapper.find(".j3-skeleton").exists()).toBe(false);
  expect(wrapper.get(".loaded-body").attributes("data-refreshing")).toBe("true");
  wrapper.unmount();
});
