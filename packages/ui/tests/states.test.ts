import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Button, J3EmptyState, J3ErrorState, J3Provider, J3WaitState } from "../src/index";
import { stateRole, stateTone } from "../src/metadata/states";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("stateTone and stateRole map status states like v1.38 parts.js", () => {
  expect(stateTone("idle", "idle")).toBe("quiet");
  expect(stateTone(undefined, "queued")).toBe("queued");
  expect(stateTone("waiting", "queued")).toBe("attention");
  expect(stateTone("needs-you", "queued")).toBe("attention");
  expect(stateTone("warn", "queued")).toBe("warn");
  expect(stateTone("warning", "queued")).toBe("warn");
  expect(stateTone("error", "error")).toBe("danger");
  expect(stateTone("failed", "error")).toBe("danger");
  expect(stateTone("fail", "error")).toBe("danger");
  expect(stateTone("down", "error")).toBe("danger");
  expect(stateTone("ok", "idle")).toBe("ok");
  expect(stateTone("success", "idle")).toBe("ok");
  expect(stateTone("info", "idle")).toBe("info");
  expect(stateTone("working", "idle")).toBe("working");
  expect(stateTone("review", "idle")).toBe("review");
  expect(stateTone("unknown", "queued")).toBe("quiet");
  expect(stateRole("danger")).toBe("alert");
  expect(stateRole("warn")).toBe("status");
  expect(stateRole("quiet")).toBe("status");
});

it("J3EmptyState Standard renders the action card with file icon, title, message, default slot and actions slot", () => {
  const wrapper = mount(J3EmptyState, {
    props: { title: "No documents", message: "Add a document to get started." },
    slots: { actions: () => h(J3Button, { variant: "primary" }, () => "Add documents") },
  });
  expect(wrapper.attributes("role")).toBe("status");
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3EmptyState");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.classes()).toContain("j3-empty-state");
  expect(wrapper.classes()).toContain("j3-empty-state--card");
  expect(wrapper.find(".j3-empty-state-icon [data-j3-cmp='J3Icon']").exists()).toBe(true);
  expect(wrapper.find(".j3-empty-state-title").text()).toBe("No documents");
  expect(wrapper.find(".j3-empty-state-message").text()).toBe("Add a document to get started.");
  expect(wrapper.find(".j3-empty-state-actions button").text()).toBe("Add documents");

  // Default slot replaces message prop.
  const slotted = mount(J3EmptyState, {
    props: { title: "Empty", message: "Ignored" },
    slots: { default: () => "Custom slot copy" },
  });
  expect(slotted.find(".j3-empty-state-message").text()).toBe("Custom slot copy");
  expect(slotted.find(".j3-empty-state-actions").exists()).toBe(false);
});

it("J3EmptyState Compact inline renders J3Status, optional message/retry/closable and emits retry/close", async () => {
  const wrapper = mount(J3EmptyState, {
    props: { title: "No documents", message: "Nothing matched.", inline: true, retry: true, closable: true, selectable: false },
    slots: { actions: () => h("span", { class: "extra-action" }, "Reset") },
  });
  expect(wrapper.attributes("role")).toBe("status");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.classes()).toContain("j3-empty-state--inline");
  expect(wrapper.find("[data-j3-cmp='J3Status']").text()).toBe("No documents");
  expect(wrapper.find(".j3-empty-state-message").text()).toBe("Nothing matched.");
  expect(wrapper.find(".extra-action").text()).toBe("Reset");

  await wrapper.get("button.j3-empty-state-retry").trigger("click");
  await wrapper.get("button.j3-empty-state-close").trigger("click");
  expect(wrapper.emitted("retry")).toHaveLength(1);
  expect(wrapper.emitted("close")).toHaveLength(1);
});

it("J3ErrorState Block renders warning icon, fallback title, message, Retry, Dismiss and toggleable details with ARIA wiring", async () => {
  const fallback = mount(J3ErrorState);
  expect(fallback.attributes("role")).toBe("alert");
  expect(fallback.attributes("data-j3-cmp")).toBe("J3ErrorState");
  expect(fallback.attributes("data-j3-selectable")).toBe("true");
  expect(fallback.find(".j3-error-state-title").text()).toBe("Couldn’t finish");
  expect(fallback.find(".j3-error-state-actions").exists()).toBe(false);
  expect(fallback.find("pre.j3-error-state-details").exists()).toBe(false);

  const wrapper = mount(J3ErrorState, {
    props: {
      title: "Request failed",
      message: "Check the connection.",
      details: "504 Gateway Timeout",
      retry: true,
      closable: true,
    },
    slots: { actions: () => h(J3Button, { variant: "secondary" }, () => "Report") },
  });
  expect(wrapper.find(".j3-error-state-icon[data-j3-cmp='J3Icon']").exists()).toBe(true);
  expect(wrapper.find(".j3-error-state-title").text()).toBe("Request failed");
  expect(wrapper.find(".j3-error-state-message").text()).toBe("Check the connection.");

  const retryBtn = wrapper.get("button.j3-error-state-retry");
  expect(retryBtn.classes()).toContain("j3-button--primary");
  await retryBtn.trigger("click");
  expect(wrapper.emitted("retry")).toHaveLength(1);

  const closeBtn = wrapper.get("button.j3-error-state-close");
  expect(closeBtn.attributes("aria-label")).toBe("Dismiss");
  await closeBtn.trigger("click");
  expect(wrapper.emitted("close")).toHaveLength(1);

  const toggle = wrapper.get("button.j3-error-state-toggle");
  const pre = wrapper.get("pre.j3-error-state-details");
  expect(toggle.attributes("aria-expanded")).toBe("false");
  expect(toggle.attributes("aria-controls")).toBe(pre.attributes("id"));
  expect(toggle.text()).toBe("Show details");
  expect(pre.attributes("hidden")).toBeDefined();
  expect(pre.text()).toBe("504 Gateway Timeout");

  await toggle.trigger("click");
  expect(toggle.attributes("aria-expanded")).toBe("true");
  expect(toggle.text()).toBe("Hide details");
  expect(pre.attributes("hidden")).toBeUndefined();

  await toggle.trigger("click");
  expect(toggle.attributes("aria-expanded")).toBe("false");
  expect(pre.attributes("hidden")).toBeDefined();
});

it("J3ErrorState Inline renders one quiet line with warning icon, title, separator, tertiary Retry and actions slot", async () => {
  const wrapper = mount(J3ErrorState, {
    props: { title: "Could not load metrics", inline: true, retry: true },
    slots: { actions: () => h("span", { class: "inline-extra" }, "Help") },
  });
  expect(wrapper.attributes("role")).toBe("alert");
  expect(wrapper.classes()).toContain("j3-error-state--inline");
  expect(wrapper.find(".j3-error-state-icon[data-j3-cmp='J3Icon']").exists()).toBe(true);
  expect(wrapper.find(".j3-error-state-title").text()).toBe("Could not load metrics");
  expect(wrapper.find(".j3-error-state-sep").text()).toBe("·");
  expect(wrapper.find(".j3-error-state-sep").attributes("aria-hidden")).toBe("true");
  const retryBtn = wrapper.get("button.j3-error-state-quiet-retry");
  expect(retryBtn.classes()).toContain("j3-button--tertiary");
  await retryBtn.trigger("click");
  expect(wrapper.emitted("retry")).toHaveLength(1);
  expect(wrapper.find(".inline-extra").text()).toBe("Help");

  // Without retry, no separator or retry button is rendered, and fallback title still works.
  const minimal = mount(J3ErrorState, { props: { inline: true } });
  expect(minimal.find(".j3-error-state-title").text()).toBe("Couldn’t finish");
  expect(minimal.find(".j3-error-state-sep").exists()).toBe(false);
  expect(minimal.find("button").exists()).toBe(false);
});

it("J3WaitState defaults to queued status, supports waiting/message/retry/closable and its private details disclosure", async () => {
  const initial = mount(J3WaitState, {
    props: { title: "Awaiting confirmation", message: "Lin is reviewing the shipment." },
  });
  expect(initial.attributes("role")).toBe("status");
  expect(initial.attributes("data-j3-cmp")).toBe("J3WaitState");
  expect(initial.attributes("data-j3-selectable")).toBe("true");
  expect(initial.classes()).toContain("j3-wait-state--queued");
  expect(initial.find("[data-j3-cmp='J3Status']").classes()).toContain("j3-status--queued");
  expect(initial.find("[data-j3-cmp='J3Status']").text()).toBe("Awaiting confirmation");
  expect(initial.find(".j3-wait-state-message").text()).toBe("Lin is reviewing the shipment.");
  expect(initial.find(".j3-wait-state-details").exists()).toBe(false);

  const full = mount(J3WaitState, {
    props: {
      title: "Awaiting confirmation",
      message: "Lin is reviewing the shipment.",
      state: "waiting",
      details: "job_id=4471 · runner=eu-west",
      retry: true,
      closable: true,
    },
  });
  expect(full.classes()).toContain("j3-wait-state--attention");
  expect(full.find("[data-j3-cmp='J3Status']").classes()).toContain("j3-status--attention");

  const toggle = full.get("button.j3-wait-state-details-toggle");
  const body = full.get(".j3-wait-state-details-body");
  expect(toggle.attributes("aria-expanded")).toBe("false");
  expect(toggle.attributes("aria-controls")).toBe(body.attributes("id"));
  expect(body.attributes("hidden")).toBeDefined();
  expect(body.get("code").text()).toBe("job_id=4471 · runner=eu-west");

  await toggle.trigger("click");
  expect(toggle.attributes("aria-expanded")).toBe("true");
  expect(body.attributes("hidden")).toBeUndefined();
  expect(full.get(".j3-wait-state-details").classes()).toContain("j3-wait-state-details--open");

  await full.get("button.j3-wait-state-retry").trigger("click");
  await full.get("button.j3-wait-state-close").trigger("click");
  expect(full.emitted("retry")).toHaveLength(1);
  expect(full.emitted("close")).toHaveLength(1);

  // Danger state switches role to alert.
  const dangerWait = mount(J3WaitState, { props: { state: "failed", title: "Blocked" } });
  expect(dangerWait.attributes("role")).toBe("alert");
});

it("all three state components render deterministic SSR HTML and hydrate without mismatches", async () => {
  const tree = () => h(J3Provider, null, () => [
    h(J3EmptyState, { title: "No documents", message: "Add one." }),
    h(J3EmptyState, { title: "No documents", inline: true }),
    h(J3ErrorState, { title: "Request failed", message: "Timed out.", details: "504", retry: true, closable: true }),
    h(J3ErrorState, { title: "Could not load metrics", inline: true, retry: true }),
    h(J3WaitState, { title: "Awaiting confirmation", message: "Lin is reviewing.", state: "waiting", details: "step 2", retry: true, closable: true }),
  ]);
  const first = await renderToString(createSSRApp(tree).use(UI));
  const second = await renderToString(createSSRApp(tree).use(UI));
  expect(second).toBe(first);
  expect(first).toContain('role="status"');
  expect(first).toContain('role="alert"');
  expect(first).toContain('aria-expanded="false"');

  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = first;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydrat|mismatch/i.test(text))).toEqual([]);
  app.unmount();
});


it("C3 state styles use approved tokens only (no literal colours, no px font-size or line-height, no tokens under motion-reduce provider, forced-colors Highlight on private toggles)", () => {
  const css = readUiStyles();
  const start = css.indexOf("/* C3 components (C3 coordinator):");
  expect(start).toBeGreaterThan(-1);
  const end = css.indexOf("/* C5 components (C5 coordinator):", start);
  expect(end).toBeGreaterThan(start);
  const block = css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, "");
  expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  const textSizes = [...block.matchAll(/(font-size|line-height):\s*([^;]+);/g)].map(match => `${match[1]}: ${match[2]}`);
  expect(textSizes.filter(size => /\dpx/.test(size))).toEqual([]);
  for (const match of block.matchAll(/:where\(\.j3-provider\[data-j3-motion="reduce"\]\)[^{]*\{([^}]*)\}/g)) {
    expect(match[1]).not.toContain("var(--");
  }
  expect(block).toMatch(/@media\s*\(forced-colors:\s*active\)\s*\{[^}]*\.j3-wait-state\s+\.j3-wait-state-details-toggle:focus-visible[^}]*outline-color:\s*Highlight/s);
  expect(block).toMatch(/@media\s*\(forced-colors:\s*active\)\s*\{[^}]*\.j3-empty-state--inline\s+\.j3-empty-state-details-toggle:focus-visible[^}]*outline-color:\s*Highlight/s);
});

it("J3ErrorState reacts when an #actions slot is added dynamically after mount (a2.2)", async () => {
  const showActions = ref(false);
  const Host = defineComponent({
    setup() {
      return () => h(
        J3ErrorState,
        { title: "Request failed" },
        showActions.value ? { actions: () => h(J3Button, { class: "late-action" }, () => "Report") } : {},
      );
    },
  });
  const wrapper = mount(Host);
  expect(wrapper.find(".j3-error-state-actions").exists()).toBe(false);
  showActions.value = true;
  await nextTick();
  expect(wrapper.find(".j3-error-state-actions").exists()).toBe(true);
  expect(wrapper.get(".late-action").text()).toBe("Report");
});

it("J3EmptyState re-crops its 32 px icon viewBox across card -> inline -> card and inline -> card transitions (a2.3)", async () => {
  const getBBox = vi.spyOn(SVGGraphicsElement.prototype, "getBBox").mockReturnValue({ x: 4, y: 2, width: 16, height: 20 } as DOMRect);
  const pad = 0.75 * 20 / (32 - 1.5);
  const expected = [4 - pad, 2 - pad, 16 + 2 * pad, 20 + 2 * pad].join(" ");

  const cardFirst = mount(J3EmptyState, { props: { title: "No documents", inline: false } });
  await nextTick();
  expect(cardFirst.get(".j3-empty-state-icon svg").attributes("viewBox")).toBe(expected);
  const callsAfterFirstMount = getBBox.mock.calls.length;
  expect(callsAfterFirstMount).toBeGreaterThanOrEqual(1);

  await cardFirst.setProps({ inline: true });
  expect(cardFirst.find(".j3-empty-state-icon").exists()).toBe(false);
  await cardFirst.setProps({ inline: false });
  await nextTick();
  expect(cardFirst.get(".j3-empty-state-icon svg").attributes("viewBox")).toBe(expected);
  expect(getBBox.mock.calls.length).toBeGreaterThan(callsAfterFirstMount);

  const callsBeforeInlineFirst = getBBox.mock.calls.length;
  const inlineFirst = mount(J3EmptyState, { props: { title: "No documents", inline: true } });
  expect(inlineFirst.find(".j3-empty-state-icon").exists()).toBe(false);
  await inlineFirst.setProps({ inline: false });
  await nextTick();
  expect(inlineFirst.get(".j3-empty-state-icon svg").attributes("viewBox")).toBe(expected);
  expect(getBBox.mock.calls.length).toBeGreaterThan(callsBeforeInlineFirst);
});

it("J3ErrorState captures descendant errors via onErrorCaptured without leaking to app.config.errorHandler (a2.4)", async () => {
  const errorHandler = vi.fn();
  const Thrower = defineComponent({
    setup() {
      throw new Error("Slot child exploded");
    },
    render() {
      return h("span", "unreachable");
    },
  });

  const wrapper = mount(J3ErrorState, {
    props: { title: "Widget failed" },
    slots: { default: () => h(Thrower) },
    global: { config: { errorHandler } },
  });
  await nextTick();
  expect(errorHandler).not.toHaveBeenCalled();
  expect(wrapper.emitted("error")).toHaveLength(1);
  expect((wrapper.emitted("error")?.[0]?.[0] as Error).message).toBe("Slot child exploded");
  expect(wrapper.find(".j3-error-state-title").text()).toBe("Widget failed");
  expect(wrapper.find(".j3-error-state-message").text()).toBe("Slot child exploded");
  expect(wrapper.find("pre.j3-error-state-details").exists()).toBe(true);
  expect(wrapper.find("pre.j3-error-state-details").text()).toContain("Slot child exploded");
});

it("J3ErrorState boundary mode renders healthy children transparently, catches thrown errors, and recovers via Retry and reset() (a2.4)", async () => {
  const errorHandler = vi.fn();
  const fail = ref(false);
  let renders = 0;
  const Child = defineComponent({
    setup() {
      renders += 1;
      return () => {
        if (fail.value) throw new Error("Boundary tripped");
        return h("p", { class: "healthy-child" }, `Healthy #${renders}`);
      };
    },
  });

  const boundaryRef = ref<{ reset: () => void } | null>(null);
  const errors: unknown[] = [];
  const retries: number[] = [];
  const Host = defineComponent({
    setup() {
      return () => h(J3ErrorState, {
        ref: boundaryRef,
        boundary: true,
        onError: (err: unknown) => errors.push(err),
        onRetry: () => retries.push(1),
      }, {
        default: () => h(Child),
      });
    },
  });

  const wrapper = mount(Host, { global: { config: { errorHandler } } });
  expect(wrapper.find(".healthy-child").text()).toBe("Healthy #1");
  expect(wrapper.find(".j3-error-state").exists()).toBe(false);

  fail.value = true;
  await nextTick();
  expect(errorHandler).not.toHaveBeenCalled();
  expect(errors).toHaveLength(1);
  expect((errors[0] as Error).message).toBe("Boundary tripped");
  expect(wrapper.find(".healthy-child").exists()).toBe(false);
  expect(wrapper.find(".j3-error-state").exists()).toBe(true);
  expect(wrapper.find(".j3-error-state-message").text()).toBe("Boundary tripped");

  // Recover via Retry button (calls reset() and emits retry).
  fail.value = false;
  await wrapper.get("button.j3-error-state-retry").trigger("click");
  await nextTick();
  expect(retries).toHaveLength(1);
  expect(wrapper.find(".j3-error-state").exists()).toBe(false);
  expect(wrapper.find(".healthy-child").text()).toBe("Healthy #2");

  // Trip again and recover programmatically via exposed reset().
  fail.value = true;
  await nextTick();
  expect(wrapper.find(".j3-error-state").exists()).toBe(true);
  fail.value = false;
  boundaryRef.value?.reset();
  await nextTick();
  expect(wrapper.find(".j3-error-state").exists()).toBe(false);
  expect(wrapper.find(".healthy-child").text()).toBe("Healthy #3");

  // SSR renders boundary children transparently with no error chrome.
  const ssrHtml = await renderToString(createSSRApp(() => h(J3ErrorState, { boundary: true }, () => h("p", { class: "ssr-ok" }, "SSR healthy"))).use(UI));
  expect(ssrHtml).toContain("SSR healthy");
  expect(ssrHtml).not.toContain("j3-error-state");
});

it("inline J3EmptyState renders details disclosure and inline J3ErrorState falls back to message/slot and supports closable (a2.8)", async () => {
  const emptyWithDetails = mount(J3EmptyState, {
    props: { title: "No documents", inline: true, details: "filter=archived" },
  });
  const toggle = emptyWithDetails.get("button.j3-empty-state-details-toggle");
  const body = emptyWithDetails.get(".j3-empty-state-details-body");
  expect(toggle.attributes("aria-expanded")).toBe("false");
  expect(toggle.attributes("aria-controls")).toBe(body.attributes("id"));
  expect(body.attributes("hidden")).toBeDefined();
  expect(body.get("code").text()).toBe("filter=archived");
  await toggle.trigger("click");
  expect(toggle.attributes("aria-expanded")).toBe("true");
  expect(body.attributes("hidden")).toBeUndefined();

  const inlineMsg = mount(J3ErrorState, {
    props: { inline: true, message: "Specific error", closable: true },
  });
  expect(inlineMsg.find(".j3-error-state-title").text()).toBe("Specific error");
  await inlineMsg.get("button.j3-error-state-close").trigger("click");
  expect(inlineMsg.emitted("close")).toHaveLength(1);

  const inlineSlot = mount(J3ErrorState, {
    props: { inline: true },
    slots: { default: () => "Slotted inline error" },
  });
  expect(inlineSlot.find(".j3-error-state-title").text()).toBe("Slotted inline error");
});

it("J3ErrorState boundary + inline exposes captured message and stack, honours explicit empty details, and propagates SSR errors (a4.1, a4.2, a4.3)", async () => {
  const ThrowingChild = defineComponent({
    setup() {
      throw new Error("Boundary child failed");
    },
    render() {
      return h("p", "unreachable");
    },
  });

  // a4.1: boundary + inline + title still exposes captured message and stack details.
  const inlineErrors: unknown[] = [];
  const inlineBoundary = mount(J3ErrorState, {
    props: {
      boundary: true,
      inline: true,
      title: "Widget unavailable",
      onError: (err: unknown) => inlineErrors.push(err),
    },
    slots: { default: () => h(ThrowingChild) },
  });
  await nextTick();
  expect(inlineErrors).toHaveLength(1);
  expect(inlineBoundary.find("[role='alert']").exists()).toBe(true);
  expect(inlineBoundary.find(".j3-error-state-title").text()).toBe("Widget unavailable");
  expect(inlineBoundary.find(".j3-error-state-message").text()).toBe("Boundary child failed");
  expect(inlineBoundary.find("button.j3-error-state-toggle").exists()).toBe(true);
  expect(inlineBoundary.find("pre.j3-error-state-details").text()).toContain("Boundary child failed");
  expect(inlineBoundary.find("button.j3-error-state-retry").exists()).toBe(true);

  // a5.1: captured default-slot error with boundary=false and retry=false also auto-enables Retry.
  const nonBoundaryErrors: unknown[] = [];
  const nonBoundaryRetries: number[] = [];
  const nonBoundary = mount(J3ErrorState, {
    props: {
      inline: true,
      onError: (err: unknown) => nonBoundaryErrors.push(err),
      onRetry: () => nonBoundaryRetries.push(1),
    },
    slots: { default: () => h(ThrowingChild) },
  });
  await nextTick();
  expect(nonBoundaryErrors).toHaveLength(1);
  expect(nonBoundary.find(".j3-error-state-message").text()).toBe("Boundary child failed");
  expect(nonBoundary.find("button.j3-error-state-toggle").exists()).toBe(true);
  expect(nonBoundary.find("button.j3-error-state-retry").exists()).toBe(true);
  await nonBoundary.get("button.j3-error-state-retry").trigger("click");
  expect(nonBoundaryRetries).toHaveLength(1);

  // a4.3: explicit empty details="" suppresses captured stack fallback.
  const emptyDetailsBoundary = mount(J3ErrorState, {
    props: { boundary: true, details: "" },
    slots: { default: () => h(ThrowingChild) },
  });
  await nextTick();
  expect(emptyDetailsBoundary.find(".j3-error-state-message").text()).toBe("Boundary child failed");
  expect(emptyDetailsBoundary.find("button.j3-error-state-toggle").exists()).toBe(false);
  expect(emptyDetailsBoundary.find("pre.j3-error-state-details").exists()).toBe(false);

  // a4.2: SSR preserves server error propagation to app.config.errorHandler rather than suppressing without a fallback.
  const ssrCapturedByApp: unknown[] = [];
  const ssrEmitted: unknown[] = [];
  const ssrApp = createSSRApp(() => h(
    J3ErrorState,
    { boundary: true, onError: (err: unknown) => ssrEmitted.push(err) },
    () => h(ThrowingChild),
  )).use(UI);
  ssrApp.config.errorHandler = (err) => { ssrCapturedByApp.push(err); };
  await renderToString(ssrApp);
  expect(ssrEmitted).toHaveLength(0);
  expect(ssrCapturedByApp).toHaveLength(1);
  expect((ssrCapturedByApp[0] as Error).message).toBe("Boundary child failed");
});

it("inline J3EmptyState and J3WaitState forward per-instance selectable override to internal J3Status", () => {
  const empty = mount(J3EmptyState, { props: { title: "No documents", inline: true, selectable: false } });
  expect(empty.attributes("data-j3-selectable")).toBe("false");
  expect(empty.get(".j3-status").attributes("data-j3-selectable")).toBe("false");

  const wait = mount(J3WaitState, { props: { title: "Awaiting confirmation", selectable: false } });
  expect(wait.attributes("data-j3-selectable")).toBe("false");
  expect(wait.get(".j3-status").attributes("data-j3-selectable")).toBe("false");
});
