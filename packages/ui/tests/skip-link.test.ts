import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, withModifiers } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Provider, J3SkipLink } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

/** A page with the skip link first and the given target after it. */
function page(target: string, props: Record<string, unknown> = {}) {
  document.body.innerHTML = `<div id="app"></div>${target}`;
  return mount(J3SkipLink, { props, attachTo: "#app" });
}

/** Flush the macrotask queue (and advance Date.now past Vue's invoker.attached guard). */
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 2));

describe("J3SkipLink", () => {
  it("renders one link to #main named Skip to content by default, as chrome that is not selectable", () => {
    const wrapper = mount(J3SkipLink);
    const link = wrapper.get("a");
    expect(link.attributes()).toEqual({ class: "j3-skip-link", href: "#main", "data-j3-cmp": "J3SkipLink", "data-j3-selectable": "false" });
    expect(link.text()).toBe("Skip to content");
    expect(wrapper.element).toBe(link.element);
  });

  it("takes its destination and text from href and label, and selection from selectable or the provider", () => {
    const own = mount(J3SkipLink, { props: { href: "#results", label: "Skip to results", selectable: true } });
    expect(own.get("a").attributes()).toMatchObject({ href: "#results", "data-j3-selectable": "true" });
    expect(own.text()).toBe("Skip to results");
    const provided = mount(J3Provider, { props: { selectable: "all" }, slots: { default: () => h(J3SkipLink) } });
    expect(provided.get(".j3-skip-link").attributes("data-j3-selectable")).toBe("all");
    // An empty href or label falls back to the defaults, as v1.38's p.href||'#main' does.
    const empty = mount(J3SkipLink, { props: { href: "", label: "" } });
    expect(empty.get("a").attributes("href")).toBe("#main");
    expect(empty.text()).toBe("Skip to content");
  });

  it("renders the text without a link when the link rule refuses the destination", () => {
    for (const href of ["javascript:alert(1)", " JavaScript:void(0)", "data:text/html,x", "//evil.test/x", "vbscript:x"]) {
      const wrapper = mount(J3SkipLink, { props: { href } });
      expect(wrapper.find("a").exists(), href).toBe(false);
      expect(wrapper.element.tagName).toBe("SPAN");
      expect(wrapper.classes()).toEqual(["j3-skip-link", "j3-skip-link--plain"]);
      expect(wrapper.text()).toBe("Skip to content");
    }
  });

  it("opens an external destination in a new tab without an opener", () => {
    const wrapper = mount(J3SkipLink, { props: { href: "https://example.com/main" } });
    expect(wrapper.get("a").attributes()).toMatchObject({
      href: "https://example.com/main", target: "_blank", rel: "noopener noreferrer", class: "j3-skip-link j3-skip-link--external",
    });
  });

  it("moves focus to a target that takes no focus, with tabindex -1 only until it loses focus", async () => {
    const wrapper = page('<main id="main"><h1>Workboard</h1></main><button id="after">After</button>');
    const main = document.getElementById("main")!;
    await wrapper.get("a").trigger("click");
    await nextTask();
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute("tabindex")).toBe("-1");
    document.getElementById("after")!.focus();
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapper.unmount();
  });

  it("focuses a focusable target as it is, and leaves its own tabindex alone", async () => {
    const wrapper = page('<section id="results" tabindex="0">Results</section>', { href: "#results" });
    const results = document.getElementById("results")!;
    await wrapper.get("a").trigger("click");
    await nextTask();
    expect(document.activeElement).toBe(results);
    expect(results.getAttribute("tabindex")).toBe("0");
    results.blur();
    expect(results.getAttribute("tabindex")).toBe("0");
    const field = page('<input id="search" />', { href: "#search" });
    await field.get("a").trigger("click");
    await nextTask();
    expect(document.activeElement).toBe(document.getElementById("search"));
    expect(document.getElementById("search")!.hasAttribute("tabindex")).toBe(false);
  });

  it("finds a target whose id needs escaping in the fragment", async () => {
    const wrapper = page('<main id="main content">Main</main>', { href: "#main%20content" });
    await wrapper.get("a").trigger("click");
    await nextTask();
    expect(document.activeElement).toBe(document.getElementById("main content"));
  });

  it("honours a consumer's @click.prevent and leaves focus alone when navigation is cancelled", async () => {
    document.body.innerHTML = '<button id="before">Before</button><div id="app"></div><main id="main">Main</main>';
    const btn = document.getElementById("before") as HTMLButtonElement;
    const main = document.getElementById("main")!;
    const handler = vi.fn();
    const wrapper = mount(J3SkipLink, {
      attrs: { onClick: withModifiers(handler, ["prevent"]) },
      attachTo: "#app",
    });
    btn.focus();
    await wrapper.get("a").trigger("click");
    await nextTask();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(btn);
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapper.unmount();

    // Also when bound through a parent render function (the shape @click.prevent compiles to) and when not prevented.
    const parentPrevent = vi.fn();
    const wrapped = mount({ render: () => h(J3SkipLink, { onClick: withModifiers(parentPrevent, ["prevent"]) }) }, { attachTo: "#app" });
    btn.focus();
    await wrapped.get("a").trigger("click");
    await nextTask();
    expect(parentPrevent).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(btn);
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapped.unmount();

    const allowed = vi.fn();
    const unprevented = mount(J3SkipLink, { attrs: { onClick: allowed }, attachTo: "#app" });
    btn.focus();
    await unprevented.get("a").trigger("click");
    await nextTask();
    expect(allowed).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(main);
    unprevented.unmount();
  });

  it("leaves focus unchanged when an ancestor cancels the bubbling click with @click.prevent", async () => {
    document.body.innerHTML = '<div id="app"></div><main id="main">Main</main>';
    const main = document.getElementById("main")!;
    const events: MouseEvent[] = [];
    const ancestorPrevent = vi.fn((event: MouseEvent) => events.push(event));
    const wrapper = mount({
      components: { J3SkipLink },
      template: '<section @click.prevent="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection: ancestorPrevent },
    }, { attachTo: "#app" });
    await nextTask();
    const anchor = wrapper.get("a").element as HTMLAnchorElement;
    anchor.focus();
    expect(document.activeElement).toBe(anchor);
    await wrapper.get("a").trigger("click");
    await nextTask();
    expect(ancestorPrevent).toHaveBeenCalledTimes(1);
    expect(events[0]!.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(anchor);
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapper.unmount();

    // Also when an ancestor stops propagation AND cancels navigation (@click.stop.prevent).
    const stopPreventEvents: MouseEvent[] = [];
    const ancestorStopPrevent = vi.fn((event: MouseEvent) => stopPreventEvents.push(event));
    const stoppedPrevented = mount({
      components: { J3SkipLink },
      template: '<section @click.stop.prevent="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection: ancestorStopPrevent },
    }, { attachTo: "#app" });
    await nextTask();
    const stoppedAnchor = stoppedPrevented.get("a").element as HTMLAnchorElement;
    stoppedAnchor.focus();
    await stoppedPrevented.get("a").trigger("click");
    await nextTask();
    expect(ancestorStopPrevent).toHaveBeenCalledTimes(1);
    expect(stopPreventEvents[0]!.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(stoppedAnchor);
    expect(main.hasAttribute("tabindex")).toBe(false);
    stoppedPrevented.unmount();

    // Stopping propagation without preventDefault still moves focus to the target.
    const stopOnlyEvents: MouseEvent[] = [];
    const ancestorStopOnly = vi.fn((event: MouseEvent) => stopOnlyEvents.push(event));
    const stoppedOnly = mount({
      components: { J3SkipLink },
      template: '<section @click.stop="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection: ancestorStopOnly },
    }, { attachTo: "#app" });
    await nextTask();
    const stopOnlyAnchor = stoppedOnly.get("a").element as HTMLAnchorElement;
    stopOnlyAnchor.focus();
    await stoppedOnly.get("a").trigger("click");
    await nextTask();
    expect(ancestorStopOnly).toHaveBeenCalledTimes(1);
    expect(stopOnlyEvents[0]!.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(main);
    stoppedOnly.unmount();
  });

  it("settles focus only after click dispatch completes, honouring a bubbling-installed Window delegate as well as ancestor @click.prevent", async () => {
    document.body.innerHTML = '<div id="app"></div><main id="main">Main</main>';
    const main = document.getElementById("main")!;

    // Case 1: a Vue ancestor installs a one-shot Window click delegate during bubbling that cancels the event.
    // Because J3SkipLink does not decide focus during dispatch (no Window listener), the later delegate cancels it.
    let delegateSeen = 0;
    let focusDuringDelegate: Element | null = null;
    let tabindexDuringDelegate: string | null = null;
    const delegatedEvents: MouseEvent[] = [];
    const delegated = mount({
      components: { J3SkipLink },
      template: '<section @click="onSection"><J3SkipLink href="#main" /></section>',
      methods: {
        onSection(seen: MouseEvent) {
          delegatedEvents.push(seen);
          window.addEventListener("click", (event: Event) => {
            if (event !== seen) return;
            delegateSeen += 1;
            focusDuringDelegate = document.activeElement;
            tabindexDuringDelegate = main.getAttribute("tabindex");
            event.preventDefault();
          }, { once: true });
        },
      },
    }, { attachTo: "#app" });
    await nextTask();
    const delegatedAnchor = delegated.get("a").element as HTMLAnchorElement;
    delegatedAnchor.focus();
    const delegatedClick = new MouseEvent("click", { bubbles: true, cancelable: true, composed: true });
    delegatedAnchor.dispatchEvent(delegatedClick);
    await nextTask();
    expect(delegateSeen).toBe(1);
    expect(delegatedEvents).toEqual([delegatedClick]);
    expect(delegatedClick.defaultPrevented).toBe(true);
    expect(focusDuringDelegate).toBe(delegatedAnchor);
    expect(tabindexDuringDelegate).toBeNull();
    expect(document.activeElement).toBe(delegatedAnchor);
    expect(main.hasAttribute("tabindex")).toBe(false);
    delegated.unmount();

    // Case 2: a normal ancestor @click.prevent cancels the click and leaves focus on the anchor.
    const preventEvents: MouseEvent[] = [];
    const prevented = mount({
      components: { J3SkipLink },
      template: '<section @click.prevent="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection(event: MouseEvent) { preventEvents.push(event); } },
    }, { attachTo: "#app" });
    await nextTask();
    const preventedAnchor = prevented.get("a").element as HTMLAnchorElement;
    preventedAnchor.focus();
    const preventedClick = new MouseEvent("click", { bubbles: true, cancelable: true, composed: true });
    preventedAnchor.dispatchEvent(preventedClick);
    await nextTask();
    expect(preventEvents).toEqual([preventedClick]);
    expect(preventedClick.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(preventedAnchor);
    expect(main.hasAttribute("tabindex")).toBe(false);
    prevented.unmount();

    // Case 3: uncancelled control still focuses #main and applies temporary tabindex -1 once dispatch completes.
    const allowedEvents: MouseEvent[] = [];
    const allowed = mount({
      components: { J3SkipLink },
      template: '<section @click="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection(event: MouseEvent) { allowedEvents.push(event); } },
    }, { attachTo: "#app" });
    await nextTask();
    const allowedAnchor = allowed.get("a").element as HTMLAnchorElement;
    allowedAnchor.focus();
    const allowedClick = new MouseEvent("click", { bubbles: true, cancelable: true, composed: true });
    allowedAnchor.dispatchEvent(allowedClick);
    // Before the post-dispatch task runs, focus has not moved yet.
    expect(document.activeElement).toBe(allowedAnchor);
    await nextTask();
    expect(allowedEvents).toEqual([allowedClick]);
    expect(allowedClick.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute("tabindex")).toBe("-1");
    allowed.unmount();
  });

  it("defers focus past native microtask checkpoints between listeners so an ancestor @click.prevent still cancels it", async () => {
    document.body.innerHTML = '<div id="app"></div><main id="main">Main</main>';
    const main = document.getElementById("main")!;
    const captured = new Map<EventTarget, EventListenerOrEventListenerObject[]>();
    const track = (target: EventTarget, type: string, listener: EventListenerOrEventListenerObject | null) => {
      if (type !== "click" || !listener) return;
      const list = captured.get(target) ?? [];
      if (!list.includes(listener)) list.push(listener);
      captured.set(target, list);
    };
    const untrack = (target: EventTarget, type: string, listener: EventListenerOrEventListenerObject | null) => {
      if (type !== "click" || !listener) return;
      const list = captured.get(target);
      if (!list) return;
      const idx = list.indexOf(listener);
      if (idx >= 0) list.splice(idx, 1);
    };
    const spyOnTarget = (obj: { addEventListener: EventTarget["addEventListener"]; removeEventListener: EventTarget["removeEventListener"] }) => {
      const origAdd = obj.addEventListener;
      const origRemove = obj.removeEventListener;
      const add = vi.spyOn(obj, "addEventListener").mockImplementation(function (
        this: EventTarget,
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | AddEventListenerOptions,
      ) {
        track(this, type, listener);
        return origAdd.call(this, type, listener, options);
      });
      const remove = vi.spyOn(obj, "removeEventListener").mockImplementation(function (
        this: EventTarget,
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | EventListenerOptions,
      ) {
        untrack(this, type, listener);
        return origRemove.call(this, type, listener, options);
      });
      return () => { add.mockRestore(); remove.mockRestore(); };
    };
    const restoreProto = spyOnTarget(Object.getPrototypeOf(Node.prototype));
    const restoreWindow = spyOnTarget(window);

    const createClick = (target: EventTarget) => {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, composed: true });
      Object.defineProperty(event, "target", { value: target });
      return event;
    };
    const invoke = (target: EventTarget, event: MouseEvent) => {
      for (const listener of [...(captured.get(target) ?? [])]) {
        Object.defineProperty(event, "currentTarget", { value: target, configurable: true });
        if (typeof listener === "function") listener.call(target, event);
        else listener.handleEvent(event);
      }
    };
    const microtaskCheckpoint = async () => {
      await new Promise<void>((resolve) => queueMicrotask(resolve));
      await Promise.resolve();
    };

    // Replay HTML native click order: anchor listener -> microtask checkpoint -> ancestor @click.prevent -> window bubble.
    const ancestorPrevent = vi.fn();
    const wrapper = mount({
      components: { J3SkipLink },
      template: '<section @click.prevent="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection: ancestorPrevent },
    }, { attachTo: "#app" });
    await nextTask();
    const section = wrapper.get("section").element;
    const anchor = wrapper.get("a").element as HTMLAnchorElement;
    anchor.focus();
    const cancelledEvent = createClick(anchor);
    invoke(anchor, cancelledEvent);
    await microtaskCheckpoint();
    invoke(section, cancelledEvent);
    await microtaskCheckpoint();
    invoke(window, cancelledEvent);
    await nextTask();
    expect(ancestorPrevent).toHaveBeenCalledTimes(1);
    expect(cancelledEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(anchor);
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapper.unmount();

    // Also when the ancestor stops propagation and cancels (@click.stop.prevent), so window bubble never fires.
    const ancestorStopPrevent = vi.fn();
    const stoppedWrapper = mount({
      components: { J3SkipLink },
      template: '<section @click.stop.prevent="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection: ancestorStopPrevent },
    }, { attachTo: "#app" });
    await nextTask();
    const stoppedSection = stoppedWrapper.get("section").element;
    const stoppedAnchor = stoppedWrapper.get("a").element as HTMLAnchorElement;
    stoppedAnchor.focus();
    const stoppedEvent = createClick(stoppedAnchor);
    invoke(stoppedAnchor, stoppedEvent);
    await microtaskCheckpoint();
    invoke(stoppedSection, stoppedEvent);
    await nextTask();
    expect(ancestorStopPrevent).toHaveBeenCalledTimes(1);
    expect(stoppedEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(stoppedAnchor);
    expect(main.hasAttribute("tabindex")).toBe(false);
    stoppedWrapper.unmount();

    // Without preventDefault, the same native order still focuses #main once dispatch completes.
    const ancestorAllow = vi.fn();
    const allowedWrapper = mount({
      components: { J3SkipLink },
      template: '<section @click="onSection"><J3SkipLink href="#main" /></section>',
      methods: { onSection: ancestorAllow },
    }, { attachTo: "#app" });
    await nextTask();
    const allowedSection = allowedWrapper.get("section").element;
    const allowedAnchor = allowedWrapper.get("a").element as HTMLAnchorElement;
    allowedAnchor.focus();
    const allowedEvent = createClick(allowedAnchor);
    invoke(allowedAnchor, allowedEvent);
    await microtaskCheckpoint();
    expect(document.activeElement).toBe(allowedAnchor);
    invoke(allowedSection, allowedEvent);
    await microtaskCheckpoint();
    invoke(window, allowedEvent);
    await nextTask();
    expect(ancestorAllow).toHaveBeenCalledTimes(1);
    expect(allowedEvent.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(main);
    allowedWrapper.unmount();

    restoreWindow();
    restoreProto();
  });

  it("draws the shared external-link arrow and accessible suffix on external hrefs only (client and SSR)", async () => {
    const internal = mount(J3SkipLink, { props: { href: "#main" } });
    expect(internal.find(".j3-skip-link-out").exists()).toBe(false);
    expect(internal.find(".j3-skip-link-sr-only").exists()).toBe(false);

    const external = mount(J3SkipLink, { props: { href: "https://example.com/docs", label: "Skip to docs" } });
    const anchor = external.get("a");
    expect(anchor.attributes()).toMatchObject({
      href: "https://example.com/docs",
      target: "_blank",
      rel: "noopener noreferrer",
      class: "j3-skip-link j3-skip-link--external",
    });
    const arrow = anchor.get("svg.j3-skip-link-out");
    expect(arrow.attributes()).toMatchObject({
      "aria-hidden": "true",
      focusable: "false",
      viewBox: "0 -2.5714 17.1429 17.1429",
      width: "1em",
      height: "1em",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.6",
      "stroke-linejoin": "round",
    });
    expect(arrow.get("path").attributes("d")).toBe("M1 11L11 1M2 1h9v9");
    expect(anchor.get("span.j3-skip-link-sr-only").element.textContent).toBe(" (opens in a new tab)");
    expect(anchor.text()).toBe("Skip to docs (opens in a new tab)");

    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let html: string;
    try {
      html = await renderToString(createSSRApp(() => h(J3SkipLink, { href: "https://example.com/docs", label: "Skip to docs" })).use(UI));
    } finally {
      vi.unstubAllGlobals();
    }
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('class="j3-skip-link-out"');
    expect(html).toContain('<span class="j3-skip-link-sr-only"> (opens in a new tab)</span>');
    expect(html.match(/<!--.*?-->/g)).toBeNull();
  });

  it("marks both the anchor and fallback span root with data-j3-cmp=J3SkipLink (client and SSR)", async () => {
    const anchor = mount(J3SkipLink);
    expect(anchor.element.tagName).toBe("A");
    expect(anchor.attributes("data-j3-cmp")).toBe("J3SkipLink");

    const fallback = mount(J3SkipLink, { props: { href: "javascript:void(0)" } });
    expect(fallback.element.tagName).toBe("SPAN");
    expect(fallback.attributes("data-j3-cmp")).toBe("J3SkipLink");

    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let anchorHtml: string;
    let fallbackHtml: string;
    try {
      anchorHtml = await renderToString(createSSRApp(() => h(J3SkipLink)).use(UI));
      fallbackHtml = await renderToString(createSSRApp(() => h(J3SkipLink, { href: "javascript:x" })).use(UI));
    } finally {
      vi.unstubAllGlobals();
    }
    expect(anchorHtml).toContain('data-j3-cmp="J3SkipLink"');
    expect(fallbackHtml).toContain('data-j3-cmp="J3SkipLink"');
  });

  it("keeps focus where it is on a modified click, a click with no target, and a link to another page", async () => {
    const before = document.body.appendChild(document.createElement("button"));
    const check = async (props: Record<string, unknown>, init: MouseEventInit = {}) => {
      const wrapper = page('<main id="main">Main</main>', props);
      document.body.appendChild(before);
      before.focus();
      wrapper.get("a").element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
      await nextTask();
      expect(document.activeElement).toBe(before);
      expect(document.getElementById("main")!.hasAttribute("tabindex")).toBe(false);
      wrapper.unmount();
    };
    await check({}, { ctrlKey: true });
    await check({}, { metaKey: true });
    await check({}, { shiftKey: true });
    await check({ href: "#missing" });
    await check({ href: "/docs#main" });
  });

  it("renders on the server without a window or document, exactly the anchor, and hydrates without a mismatch", async () => {
    const tree = () => h(J3SkipLink, { href: "#main", label: "Skip to content" });
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let html: string;
    try {
      html = await renderToString(createSSRApp(tree).use(UI));
      expect(html).toBe('<a class="j3-skip-link" href="#main" data-j3-cmp="J3SkipLink" data-j3-selectable="false">Skip to content</a>');
      expect(await renderToString(createSSRApp(() => h(J3SkipLink, { href: "javascript:x" })).use(UI)))
        .toBe('<span class="j3-skip-link j3-skip-link--plain" data-j3-cmp="J3SkipLink" data-j3-selectable="false">Skip to content</span>');
    } finally {
      vi.unstubAllGlobals();
    }
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    document.body.insertAdjacentHTML("beforeend", '<main id="main">Main</main>');
    const anchor = host.firstElementChild;
    createSSRApp(tree).use(UI).mount(host);
    expect(host.firstElementChild).toBe(anchor);
    expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
    // Hydrated, the link moves focus.
    (anchor as HTMLAnchorElement).click();
    await nextTask();
    expect(document.activeElement).toBe(document.getElementById("main"));
  });
});
