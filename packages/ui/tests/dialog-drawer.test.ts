import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, createSSRApp, defineComponent, h, KeepAlive, nextTick, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import UI, {
  J3Button,
  J3Dialog,
  J3Drawer,
  J3Popover,
  J3Provider,
  J3Text,
} from "../src/index";
import { bindModalViewport, modalFocusables } from "../src/primitives/modal";
import { buildA87DialogButtonEntries } from "./helpers/a87-dialog-button-guard.mjs";

// Red-first behavioural suite for C2-16 (J3Drawer built on J3Dialog):
// Covers every required behaviour on v5 base before implementation:
// 1. Focus trap (Tab / Shift+Tab cycling) + focus return to the opener on close.
// 2. Escape closes unless persistent; backdrop press closes unless persistent; inside click or drag-from-inside-to-backdrop never closes.
// 3. role="dialog", aria-modal="true", labelled by title (aria-labelledby -> h3).
// 4. Scroll lock on open with no horizontal layout shift, restored on close/unmount, reference-counted for stacked modals.
// 5. Submitting (busy) state: busy action keeps its width (aria-busy on J3Button), dialog does not close while busy (via busy prop OR busy action inside).
// 6. Both drawer sides (right default, left with start modifier), full height classes/attributes, default title "Details", footer & header-actions slots.
// 7. Phone bottom sheet behaviour & swipe-to-dismiss on drawer header (right drawer bottom sheet at <=600px, left drawer stays side panel).
// 8. SSR safety (renderToString closed/open/specimen without window/document errors) and client hydration parity.

function installDialogPolyfill(el: HTMLElement): void {
  const dlg = el as HTMLDialogElement & {
    showModal?: () => void;
    close?: () => void;
  };
  if (typeof dlg.showModal !== "function") {
    dlg.showModal = () => {
      dlg.setAttribute("open", "");
      Object.defineProperty(dlg, "open", { value: true, configurable: true, writable: true });
    };
  }
  if (typeof dlg.close !== "function") {
    dlg.close = () => {
      dlg.removeAttribute("open");
      Object.defineProperty(dlg, "open", { value: false, configurable: true, writable: true });
    };
  }
}

enableAutoUnmount(afterEach);

afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.style.overflow = "";
  document.documentElement.style.overscrollBehavior = "";
  document.body.style.overflow = "";
  document.body.style.overscrollBehavior = "";
  document.body.style.paddingRight = "";
  vi.restoreAllMocks();
});

describe("J3Dialog and J3Drawer (C2-16)", () => {
  it("exports J3Dialog and J3Drawer and registers them globally", () => {
    expect(J3Dialog).toBeDefined();
    expect(J3Drawer).toBeDefined();
    const wrapper = mount(
      defineComponent({
        template: `
          <J3Provider>
            <J3Dialog :open="false" title="Confirm" />
            <J3Drawer :open="false" title="Filters" />
          </J3Provider>
        `,
      }),
      { global: { plugins: [UI] } },
    );
    expect(wrapper.find('[data-j3-cmp="J3Dialog"]').exists()).toBe(true);
    expect(wrapper.find('[data-j3-cmp="J3Drawer"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("exposes role=\"dialog\", aria-modal=\"true\", and aria-labelledby pointing to the title heading", async () => {
    const open = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  open: open.value,
                  title: "Publish release 5.0.0?",
                  "onUpdate:open": (v: boolean) => { open.value = v; },
                },
                {
                  default: () => "Creates a release tarball.",
                  footer: () => [
                    h(J3Button, null, () => "Cancel"),
                    h(J3Button, { variant: "primary" }, () => "Publish"),
                  ],
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    await nextTick();

    const dialog = wrapper.find('[data-j3-cmp="J3Dialog"]');
    expect(dialog.element.tagName).toBe("DIALOG");
    expect(dialog.attributes("role")).toBe("dialog");
    expect(dialog.attributes("aria-modal")).toBe("true");
    const titleId = dialog.attributes("aria-labelledby");
    expect(titleId).toBeTruthy();
    const heading = dialog.find("h3");
    expect(heading.attributes("id")).toBe(titleId);
    expect(heading.text()).toBe("Publish release 5.0.0?");
    // Close button must be a real J3Button icon-only button, never a restyled raw button.
    const closeBtn = dialog.find("header > button.j3-button.j3-button--tertiary.j3-button--icon-only");
    expect(closeBtn.exists()).toBe(true);
    expect(closeBtn.attributes("aria-label")).toBe("Close dialog");
    wrapper.unmount();
  });

  it("traps Tab and Shift+Tab inside the dialog and returns focus to the opener on close", async () => {
    const open = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(J3Button, { id: "opener", onClick: () => { open.value = true; } }, () => "Open dialog"),
              h(
                J3Dialog,
                {
                  open: open.value,
                  title: "Save draft?",
                  "onUpdate:open": (v: boolean) => { open.value = v; },
                },
                {
                  default: () => "Review the draft before saving.",
                  footer: () => [
                    h(J3Button, { id: "cancel-btn", onClick: () => { open.value = false; } }, () => "Cancel"),
                    h(J3Button, { id: "save-btn", variant: "primary" }, () => "Save"),
                  ],
                },
              ),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );

    const dialogEl = wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLElement;
    installDialogPolyfill(dialogEl);

    const opener = wrapper.find("#opener").element as HTMLButtonElement;
    opener.focus();
    expect(document.activeElement).toBe(opener);

    open.value = true;
    await nextTick();
    await nextTick();

    const closeBtn = dialogEl.querySelector('header button[aria-label="Close dialog"]') as HTMLButtonElement;
    const cancelBtn = dialogEl.querySelector("#cancel-btn") as HTMLButtonElement;
    const saveBtn = dialogEl.querySelector("#save-btn") as HTMLButtonElement;

    // Initial focus moves inside the dialog.
    expect(dialogEl.contains(document.activeElement)).toBe(true);

    // Tab from the last control wraps to the first (close button).
    saveBtn.focus();
    const tabForward = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabForward);
    expect(tabForward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from the first control wraps to the last (save button).
    closeBtn.focus();
    const tabBackward = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabBackward);
    expect(tabBackward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(saveBtn);

    // Closing returns focus to the opener.
    open.value = false;
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(opener);
    expect(cancelBtn).toBeTruthy();
    wrapper.unmount();
  });

  it("closes on Escape and backdrop press unless persistent, and ignores presses inside content or dragged from content to backdrop", async () => {
    const open = ref(true);
    const persistent = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  open: open.value,
                  persistent: persistent.value,
                  title: "Release check",
                  "onUpdate:open": (v: boolean) => { open.value = v; },
                },
                { default: () => h("p", { id: "body-copy" }, "Ready to ship.") },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const dialogEl = wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLElement;
    installDialogPolyfill(dialogEl);
    await nextTick();

    // Clicking inside content must not close.
    const bodyCopy = dialogEl.querySelector("#body-copy") as HTMLElement;
    bodyCopy.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    bodyCopy.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(open.value).toBe(true);

    // Pointerdown inside content followed by click landing on dialog backdrop must not close.
    bodyCopy.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    dialogEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(open.value).toBe(true);

    // Direct backdrop press closes when not persistent.
    dialogEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    dialogEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(open.value).toBe(false);

    // Reopen and test Escape closes when not persistent.
    open.value = true;
    await nextTick();
    await nextTick();
    dialogEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(open.value).toBe(false);

    // Reopen with persistent=true: neither Escape, cancel event, nor backdrop press closes.
    persistent.value = true;
    open.value = true;
    await nextTick();
    await nextTick();

    dialogEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(open.value).toBe(true);

    const cancelEvt = new Event("cancel", { cancelable: true });
    dialogEl.dispatchEvent(cancelEvt);
    await nextTick();
    expect(cancelEvt.defaultPrevented).toBe(true);
    expect(open.value).toBe(true);

    dialogEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    dialogEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(open.value).toBe(true);

    wrapper.unmount();
  });

  it("locks scroll on open without horizontal layout shift and restores on close and unmount", async () => {
    // Simulate a 15 px classic scrollbar gutter (innerWidth - clientWidth = 15).
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1015);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);

    const openA = ref(false);
    const openB = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(J3Dialog, { open: openA.value, title: "First", "onUpdate:open": (v: boolean) => { openA.value = v; } }, () => "A"),
              h(J3Dialog, { open: openB.value, title: "Second", "onUpdate:open": (v: boolean) => { openB.value = v; } }, () => "B"),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    for (const el of wrapper.findAll('[data-j3-cmp="J3Dialog"]')) installDialogPolyfill(el.element as HTMLElement);

    openA.value = true;
    await nextTick();
    await nextTick();
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");
    expect(document.body.style.paddingRight).toBe("15px");

    // Opening a second stacked modal keeps the single scroll lock and does not double-pad.
    openB.value = true;
    await nextTick();
    await nextTick();
    expect(document.body.style.paddingRight).toBe("15px");

    // Closing the second keeps the lock while the first is still open.
    openB.value = false;
    await nextTick();
    await nextTick();
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.paddingRight).toBe("15px");

    // Closing the first restores overflow and padding.
    openA.value = false;
    await nextTick();
    await nextTick();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.overflow).toBe("");
    expect(document.body.style.paddingRight).toBe("");

    // Reopen and unmount directly: cleanup still releases scroll lock.
    openA.value = true;
    await nextTick();
    await nextTick();
    expect(document.documentElement.style.overflow).toBe("hidden");
    wrapper.unmount();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.paddingRight).toBe("");
  });

  it("blocks Escape, backdrop press, and Close while Submitting (busy prop or busy action in footer)", async () => {
    const open = ref(true);
    const busyProp = ref(false);
    const actionLoading = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  open: open.value,
                  busy: busyProp.value,
                  title: "Publishing release",
                  "onUpdate:open": (v: boolean) => { open.value = v; },
                },
                {
                  default: () => "Uploading j3w1-ui-5.0.0.tgz.",
                  footer: () => [
                    h(J3Button, { disabled: actionLoading.value }, () => "Cancel"),
                    h(J3Button, { variant: "primary", loading: actionLoading.value }, () => "Publish"),
                  ],
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const dialogEl = wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLElement;
    installDialogPolyfill(dialogEl);
    await nextTick();
    await nextTick();

    // Busy J3Button exposes aria-busy="true" and keeps its label text in DOM (width preserved).
    const publishBtn = dialogEl.querySelector("footer button.j3-button--primary") as HTMLButtonElement;
    expect(publishBtn.getAttribute("aria-busy")).toBe("true");
    expect(publishBtn.textContent).toContain("Publish");
    expect(publishBtn.querySelector("svg.j3-button-arc")).toBeTruthy();

    // While footer action is busy, Escape, backdrop press, and Close button must NOT close.
    dialogEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    dialogEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    dialogEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    (dialogEl.querySelector('header button[aria-label="Close dialog"]') as HTMLButtonElement).click();
    await nextTick();
    expect(open.value).toBe(true);

    // Turning off footer loading but setting busy prop directly still blocks dismissal.
    actionLoading.value = false;
    busyProp.value = true;
    await nextTick();
    dialogEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    (dialogEl.querySelector('header button[aria-label="Close dialog"]') as HTMLButtonElement).click();
    await nextTick();
    expect(open.value).toBe(true);

    // Clearing busy allows normal close again.
    busyProp.value = false;
    await nextTick();
    (dialogEl.querySelector('header button[aria-label="Close dialog"]') as HTMLButtonElement).click();
    await nextTick();
    expect(open.value).toBe(false);
    wrapper.unmount();
  });

  it("renders J3Drawer on right (default) and left sides with full-height drawer classes, default title, and footer slot", async () => {
    const openRight = ref(true);
    const openLeft = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(
                J3Drawer,
                { open: openRight.value, "onUpdate:open": (v: boolean) => { openRight.value = v; } },
                {
                  default: () => h(J3Text, { kind: "small", text: "320 px" }),
                  footer: () => [
                    h(J3Button, { variant: "tertiary" }, () => "Reset"),
                    h(J3Button, { variant: "primary" }, () => "Apply"),
                  ],
                },
              ),
              h(
                J3Drawer,
                { open: openLeft.value, side: "left", title: "Browse docs", "onUpdate:open": (v: boolean) => { openLeft.value = v; } },
                { default: () => "Navigation links" },
              ),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();

    const drawers = wrapper.findAll('[data-j3-cmp="J3Drawer"]');
    expect(drawers).toHaveLength(2);
    const [rightDrawer, leftDrawer] = drawers;

    expect(rightDrawer!.classes()).toContain("j3-dialog");
    expect(rightDrawer!.classes()).toContain("j3-drawer");
    expect(rightDrawer!.classes()).not.toContain("j3-drawer--start");
    expect(rightDrawer!.attributes("data-j3-side")).toBe("right");
    expect(rightDrawer!.find("h3").text()).toBe("Details");
    expect(rightDrawer!.find("footer").exists()).toBe(true);
    expect(rightDrawer!.attributes("role")).toBe("dialog");
    expect(rightDrawer!.attributes("aria-modal")).toBe("true");

    expect(leftDrawer!.classes()).toContain("j3-dialog");
    expect(leftDrawer!.classes()).toContain("j3-drawer");
    expect(leftDrawer!.classes()).toContain("j3-drawer--start");
    expect(leftDrawer!.attributes("data-j3-side")).toBe("left");
    expect(leftDrawer!.find("h3").text()).toBe("Browse docs");
    expect(leftDrawer!.find("footer").exists()).toBe(false);

    wrapper.unmount();
  });

  it("supports phone bottom sheet swipe-to-dismiss on right drawer header when <= 600px", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("max-width: 600px") || query.includes("max-width:600px"),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));

    const open = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Drawer,
                { open: open.value, title: "Filters", "onUpdate:open": (v: boolean) => { open.value = v; } },
                { default: () => "Sheet body" },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const drawerEl = wrapper.find('[data-j3-cmp="J3Drawer"]').element as HTMLElement;
    installDialogPolyfill(drawerEl);
    vi.spyOn(drawerEl, "offsetHeight", "get").mockReturnValue(240);
    await nextTick();
    await nextTick();

    const header = drawerEl.querySelector("header") as HTMLElement;
    header.setPointerCapture = vi.fn();
    header.hasPointerCapture = vi.fn(() => true);
    header.releasePointerCapture = vi.fn();

    // Drag down by 110 px (> min(100, 240 * 0.35) = 84 px) commits dismissal.
    header.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200, clientY: 500, bubbles: true }));
    header.dispatchEvent(new PointerEvent("pointermove", { button: 0, pointerId: 1, clientX: 200, clientY: 610, bubbles: true }));
    expect(drawerEl.style.translate).toBe("0 110px");
    header.dispatchEvent(new PointerEvent("pointerup", { button: 0, pointerId: 1, clientX: 200, clientY: 610, bubbles: true }));
    await nextTick();
    expect(open.value).toBe(false);
    expect(drawerEl.style.translate).toBe("");
    wrapper.unmount();
  });

  it("renders safely under SSR for both J3Dialog and J3Drawer across every state (standard, submitting, right, left, specimen)", async () => {
    const app = createSSRApp(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(J3Dialog, { open: false, title: "Closed dialog" }, () => "Hidden"),
              h(
                J3Dialog,
                { open: true, title: "Open dialog", width: "md" },
                {
                  default: () => "Body text",
                  footer: () => [h(J3Button, null, () => "Cancel"), h(J3Button, { variant: "primary" }, () => "Save")],
                },
              ),
              h(
                J3Dialog,
                { open: true, busy: true, title: "Publishing release" },
                {
                  default: () => "Uploading j3w1-ui-5.0.0.tgz.",
                  footer: () => [
                    h(J3Button, { disabled: true }, () => "Cancel"),
                    h(J3Button, { variant: "primary", loading: true }, () => "Publish"),
                  ],
                },
              ),
              h(J3Drawer, { open: true, side: "right", title: "Filters" }, () => "Right drawer / phone bottom sheet"),
              h(J3Drawer, { open: true, side: "left", title: "Browse docs" }, () => "Sidebar nav"),
            ]);
        },
      }),
    );
    app.use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3Dialog"');
    expect(html).toContain('data-j3-cmp="J3Drawer"');
    expect(html).toContain('data-j3-side="right"');
    expect(html).toContain('data-j3-side="left"');
    expect(html).toContain("Open dialog");
    expect(html).toContain("Publishing release");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Filters");
    expect(html).toContain("Browse docs");
    expect(html).not.toContain("Hidden");

    // Specimen mode renders inline <section> without aria-modal for all inventory states.
    const specimenApp = createSSRApp(
      defineComponent({
        setup() {
          provide("j3-specimen", true);
          return () =>
            h(J3Provider, null, () => [
              h(J3Dialog, { open: true, title: "Save draft?" }, () => "Review."),
              h(
                J3Dialog,
                { open: true, busy: true, title: "Publishing release" },
                {
                  default: () => "Uploading.",
                  footer: () => [h(J3Button, { variant: "primary", loading: true }, () => "Publish")],
                },
              ),
              h(J3Drawer, { open: true, side: "right", title: "Right" }, () => "320 px"),
              h(J3Drawer, { open: true, side: "left", title: "Left" }, () => "320 px"),
            ]);
        },
      }),
    );
    specimenApp.use(UI);
    const specimenHtml = await renderToString(specimenApp);
    expect(specimenHtml).toContain("<section");
    expect(specimenHtml).toContain("j3-dialog--inline");
    expect(specimenHtml).toContain("j3-drawer--start");
    expect(specimenHtml).not.toContain('aria-modal="true"');
  });

  it("draws nothing for a closed J3Dialog or J3Drawer in specimen mode, and the frame once it opens", async () => {
    const open = ref(false);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const app = createApp({
      setup() {
        provide("j3-specimen", true);
        return () =>
          h(J3Provider, null, () => [
            h(J3Dialog, { open: open.value, title: "Save draft?" }, () => "Review."),
            h(J3Drawer, { open: open.value, title: "Filters" }, () => "320 px"),
          ]);
      },
    }).use(UI);
    app.mount(host);
    expect(host.querySelectorAll(".j3-dialog")).toHaveLength(0);
    open.value = true;
    await nextTick();
    expect(host.querySelectorAll("section.j3-dialog--inline")).toHaveLength(2);
    open.value = false;
    await nextTick();
    expect(host.querySelectorAll(".j3-dialog")).toHaveLength(0);
    app.unmount();
    host.remove();
  });

  it("fails the A87.1 (#450) temporary parity entries as stale once J3Button exposes a dialog tone hook", () => {
    const sampleEntries = [{ id: "a87-1-sample", removalTrigger: 450 }];
    // The shipped J3Button now has the tone hooks and the #450 entries are deleted, so the builder refuses any new one.
    expect(() => buildA87DialogButtonEntries(sampleEntries)).toThrow(/Stale A87\.1 entry \(#450\)/);

    const baselineMeta = `export const buttonMetadata = {
      props: {
        variant: { required: false, type: "string" },
        disabled: { required: false, type: "boolean" },
      },
      slots: {},
    };`;
    const metaWithToneProp = `export const buttonMetadata = {
      props: {
        variant: { required: false, type: "string" },
        tone: { required: false, type: '"default" | "dialog-close" | "dialog-footer"' },
      },
      slots: {},
    };`;
    const baselineCss = `.j3-button { color: var(--color-v5-text); }`;
    const cssWithToneHook = `.j3-button { color: var(--j3-button-color, var(--color-v5-text)); }`;

    expect(
      buildA87DialogButtonEntries(sampleEntries, {
        buttonMetadataSource: baselineMeta,
        buttonCssSource: baselineCss,
      }),
    ).toEqual(sampleEntries);

    expect(() =>
      buildA87DialogButtonEntries(sampleEntries, {
        buttonMetadataSource: metaWithToneProp,
        buttonCssSource: baselineCss,
      }),
    ).toThrow(/Stale A87\.1 entry \(#450\)/);

    expect(() =>
      buildA87DialogButtonEntries(sampleEntries, {
        buttonMetadataSource: baselineMeta,
        buttonCssSource: cssWithToneHook,
      }),
    ).toThrow(/Stale A87\.1 entry \(#450\)/);
  });

  // Review a3 finding 1: topmost popup (J3Popover) gets first refusal on Escape, persistent dialogs keep their behaviour.
  it("gives an open J3Popover inside J3Dialog first refusal on Escape, returns focus to trigger, then closes dialog on next Escape (finding 1)", async () => {
    const rect = (top: number, left: number, height = 24, width = 80) => ({
      top, left, height, width, bottom: top + height, right: left + width, x: left, y: top, toJSON() {},
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return (this.classList.contains("j3-popover-panel") ? rect(0, 0, 90, 160) : rect(200, 300)) as DOMRect;
    });
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);

    const dialogOpen = ref(true);
    const popoverOpen = ref(false);
    const persistent = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  open: dialogOpen.value,
                  persistent: persistent.value,
                  title: "Filter settings",
                  "onUpdate:open": (v: boolean) => { dialogOpen.value = v; },
                },
                {
                  default: () =>
                    h(
                      J3Popover,
                      {
                        open: popoverOpen.value,
                        label: "Status filter",
                        "onUpdate:open": (v: boolean) => { popoverOpen.value = v; },
                      },
                      {
                        default: () => h(J3Button, { id: "pop-action" }, () => "Apply filter"),
                      },
                    ),
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const dialogEl = wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLElement;
    installDialogPolyfill(dialogEl);
    await nextTick();
    await nextTick();

    // Open popover inside the dialog.
    const popTrigger = dialogEl.querySelector(".j3-popover-trigger button") as HTMLButtonElement;
    expect(popTrigger).toBeTruthy();
    popTrigger.click();
    await nextTick();
    await nextTick();
    expect(popoverOpen.value).toBe(true);
    expect(dialogOpen.value).toBe(true);

    // Pressing Escape on the popover trigger button closes only the popover; dialog stays open.
    popTrigger.focus();
    popTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    await nextTick();
    expect(popoverOpen.value).toBe(false);
    expect(dialogOpen.value).toBe(true);

    // Reopen popover, focus inside popover panel, Escape closes only popover and returns focus to trigger.
    popTrigger.click();
    await nextTick();
    await nextTick();
    const popAction = dialogEl.querySelector("#pop-action") as HTMLButtonElement;
    popAction.focus();
    popAction.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    await nextTick();
    expect(popoverOpen.value).toBe(false);
    expect(dialogOpen.value).toBe(true);
    expect(document.activeElement).toBe(popTrigger);

    // Next Escape closes the non-persistent dialog.
    popTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(dialogOpen.value).toBe(false);

    // Persistent dialog: first Escape still closes the popover; second Escape leaves the persistent dialog open.
    persistent.value = true;
    dialogOpen.value = true;
    await nextTick();
    await nextTick();
    const popTrigger2 = dialogEl.querySelector(".j3-popover-trigger button") as HTMLButtonElement;
    popTrigger2.click();
    await nextTick();
    await nextTick();
    expect(popoverOpen.value).toBe(true);
    popTrigger2.focus();
    popTrigger2.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    await nextTick();
    expect(popoverOpen.value).toBe(false);
    expect(dialogOpen.value).toBe(true);

    popTrigger2.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(dialogOpen.value).toBe(true);
    wrapper.unmount();
  });

  // Review a3 finding 2: focus trap uses actual sequential tab stops (contenteditable, summary, audio[controls], tabindex>=0) in both directions.
  it("wraps focus across actual sequential tab stops including contenteditable, summary, audio[controls], and tabindex>=0 in both directions (finding 2)", async () => {
    const open = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  open: open.value,
                  title: "Rich editor",
                  "onUpdate:open": (v: boolean) => { open.value = v; },
                },
                {
                  default: () => [
                    h(J3Button, { id: "body-btn" }, () => "Format"),
                    h("details", [h("summary", { id: "body-summary" }, "Advanced"), h("p", "Hidden details")]),
                    h("audio", { id: "body-audio", controls: true }),
                    h("div", { id: "body-editor", contenteditable: "true" }, "Editable notes"),
                  ],
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const dialogEl = wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLElement;
    installDialogPolyfill(dialogEl);
    await nextTick();
    await nextTick();

    const closeBtn = dialogEl.querySelector('header button[aria-label="Close dialog"]') as HTMLButtonElement;
    const bodyBtn = dialogEl.querySelector("#body-btn") as HTMLButtonElement;
    const summaryEl = dialogEl.querySelector("#body-summary") as HTMLElement;
    const audioEl = dialogEl.querySelector("#body-audio") as HTMLElement;
    const editorEl = dialogEl.querySelector("#body-editor") as HTMLElement;

    // Tab on J3Button must NOT be prevented when contenteditable / summary / audio[controls] follow it.
    bodyBtn.focus();
    const tabFromBtn = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabFromBtn);
    expect(tabFromBtn.defaultPrevented).toBe(false);

    // Tab on summary and audio[controls] also must NOT wrap early.
    summaryEl.focus();
    const tabFromSummary = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabFromSummary);
    expect(tabFromSummary.defaultPrevented).toBe(false);

    audioEl.focus();
    const tabFromAudio = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabFromAudio);
    expect(tabFromAudio.defaultPrevented).toBe(false);

    // Tab on the actual last sequential stop (contenteditable editor) wraps forward to Close.
    editorEl.focus();
    const tabFromLast = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabFromLast);
    expect(tabFromLast.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab on the first stop (Close) wraps backward to the actual last sequential stop (contenteditable editor).
    closeBtn.focus();
    const shiftTabFromFirst = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(shiftTabFromFirst);
    expect(shiftTabFromFirst.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(editorEl);

    // Shift+Tab on contenteditable must NOT be prevented (lets native focus move back to audio/summary/button).
    const shiftTabFromLast = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(shiftTabFromLast);
    expect(shiftTabFromLast.defaultPrevented).toBe(false);
    wrapper.unmount();
  });

  // Review a3 finding 3: native dialog closure (<form method="dialog"> and native close) syncs model & releases scroll lock without duplicate prop-driven emits.
  it("syncs update:open and releases scroll lock on <form method=\"dialog\"> submit and native close without double-emitting on prop-driven close (finding 3)", async () => {
    const open = ref(true);
    const updates: boolean[] = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  open: open.value,
                  title: "Apply filter",
                  "onUpdate:open": (v: boolean) => {
                    updates.push(v);
                    open.value = v;
                  },
                },
                {
                  default: () =>
                    h("form", { id: "dialog-form", method: "dialog" }, [
                      h(J3Button, { id: "form-apply", type: "submit", variant: "primary" }, () => "Apply"),
                    ]),
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const dialogEl = wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLDialogElement;
    // Ensure native close() dispatches a real non-bubbling close event like Chromium does.
    dialogEl.showModal = () => {
      dialogEl.setAttribute("open", "");
      Object.defineProperty(dialogEl, "open", { value: true, configurable: true, writable: true });
    };
    dialogEl.close = () => {
      const wasOpen = dialogEl.open || dialogEl.hasAttribute("open");
      dialogEl.removeAttribute("open");
      Object.defineProperty(dialogEl, "open", { value: false, configurable: true, writable: true });
      if (wasOpen) dialogEl.dispatchEvent(new Event("close"));
    };
    await nextTick();
    await nextTick();
    expect(document.documentElement.style.overflow).toBe("hidden");

    // Simulate browser <form method="dialog"> submission: clicking submit closes the native dialog and fires close.
    const form = dialogEl.querySelector("#dialog-form") as HTMLFormElement;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      dialogEl.close();
    });
    (dialogEl.querySelector("#form-apply") as HTMLButtonElement).click();
    await nextTick();
    await nextTick();
    expect(dialogEl.open).toBe(false);
    expect(open.value).toBe(false);
    expect(updates).toEqual([false]);
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.overflow).toBe("");

    // Re-open, then close via prop: must NOT emit a duplicate update:open(false).
    updates.length = 0;
    open.value = true;
    await nextTick();
    await nextTick();
    expect(document.documentElement.style.overflow).toBe("hidden");

    open.value = false;
    await nextTick();
    await nextTick();
    expect(updates).toEqual([]);
    expect(document.documentElement.style.overflow).toBe("");
    wrapper.unmount();
  });

  // Review a3 finding 4: KeepAlive deactivation releases scroll lock; reactivation resumes open dialog and re-locks scroll.
  it("releases scroll lock on KeepAlive deactivation and re-opens + re-locks on reactivation when open stays true (finding 4)", async () => {
    const activeTab = ref<"drawer" | "other">("drawer");
    const drawerOpen = ref(true);
    const DrawerPage = defineComponent({
      name: "DrawerPage",
      setup() {
        return () =>
          h(
            J3Drawer,
            {
              open: drawerOpen.value,
              title: "Inspector",
              "onUpdate:open": (v: boolean) => { drawerOpen.value = v; },
            },
            { default: () => "Drawer details" },
          );
      },
    });
    const OtherPage = defineComponent({
      name: "OtherPage",
      setup() {
        return () => h("div", { id: "other-page" }, "Other page");
      },
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(KeepAlive, null, {
                default: () => (activeTab.value === "drawer" ? h(DrawerPage) : h(OtherPage)),
              }),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    await nextTick();
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");

    // Deactivate DrawerPage via KeepAlive swap: scroll lock must be released, model remains true.
    activeTab.value = "other";
    await nextTick();
    await nextTick();
    expect(wrapper.find("#other-page").exists()).toBe(true);
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.body.style.overflow).toBe("");
    expect(drawerOpen.value).toBe(true);

    // Reactivate DrawerPage while open is still true: dialog re-opens and scroll re-locks.
    activeTab.value = "drawer";
    await nextTick();
    await nextTick();
    await nextTick();
    const drawerEl = wrapper.find('[data-j3-cmp="J3Drawer"]').element as HTMLDialogElement;
    expect(drawerEl.hasAttribute("open") || drawerEl.open).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");
    wrapper.unmount();
  });

  // Review a3 finding 5: slot close callback routes through busy guard on both J3Dialog and J3Drawer.
  it("guards the footer and header-actions slot close callbacks while busy=true on both J3Dialog and J3Drawer (finding 5)", async () => {
    const dialogOpen = ref(true);
    const dialogBusy = ref(true);
    const drawerOpen = ref(true);
    const drawerBusy = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(
                J3Dialog,
                {
                  id: "busy-slot-dialog",
                  open: dialogOpen.value,
                  busy: dialogBusy.value,
                  title: "Saving",
                  "onUpdate:open": (v: boolean) => { dialogOpen.value = v; },
                },
                {
                  "header-actions": ({ close }: { close: () => void }) =>
                    h(J3Button, { id: "dlg-head-close", onClick: close }, () => "Dismiss"),
                  footer: ({ close }: { close: () => void }) =>
                    h(J3Button, { id: "dlg-slot-cancel", onClick: close }, () => "Cancel"),
                },
              ),
              h(
                J3Drawer,
                {
                  id: "busy-slot-drawer",
                  open: drawerOpen.value,
                  busy: drawerBusy.value,
                  title: "Saving drawer",
                  "onUpdate:open": (v: boolean) => { drawerOpen.value = v; },
                },
                {
                  footer: ({ close }: { close: () => void }) =>
                    h(J3Button, { id: "drw-slot-cancel", onClick: close }, () => "Cancel"),
                },
              ),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    await nextTick();

    // While busy=true, slot close callbacks must do nothing.
    (wrapper.find("#dlg-slot-cancel").element as HTMLButtonElement).click();
    (wrapper.find("#dlg-head-close").element as HTMLButtonElement).click();
    (wrapper.find("#drw-slot-cancel").element as HTMLButtonElement).click();
    await nextTick();
    expect(dialogOpen.value).toBe(true);
    expect(drawerOpen.value).toBe(true);

    // Clearing busy lets the slot close callback close normally.
    dialogBusy.value = false;
    drawerBusy.value = false;
    await nextTick();
    (wrapper.find("#dlg-slot-cancel").element as HTMLButtonElement).click();
    (wrapper.find("#drw-slot-cancel").element as HTMLButtonElement).click();
    await nextTick();
    expect(dialogOpen.value).toBe(false);
    expect(drawerOpen.value).toBe(false);
    wrapper.unmount();
  });

  // Review a3 finding 6: accessible name when title is omitted (label / aria-label / aria-labelledby, never empty heading, dev warning).
  it("names titleless J3Dialog via label or aria-label, never points aria-labelledby at an empty heading, and warns in dev when unnamed (finding 6)", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    // 1. Omitted title with label prop -> aria-label, no aria-labelledby, no empty h3, no warning.
    const wLabel = mount(
      defineComponent({
        setup() {
          return () => h(J3Provider, null, () => h(J3Dialog, { open: true, label: "Quick actions" }, () => "Body"));
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    const dlgLabel = wLabel.find('[data-j3-cmp="J3Dialog"]');
    expect(dlgLabel.attributes("aria-label")).toBe("Quick actions");
    expect(dlgLabel.attributes("aria-labelledby")).toBeUndefined();
    expect(dlgLabel.find("h3").exists()).toBe(false);
    expect(warnSpy).not.toHaveBeenCalled();
    wLabel.unmount();

    // 2. Omitted title with fallthrough aria-label -> aria-label preserved, no aria-labelledby, no warning.
    const wAttr = mount(
      defineComponent({
        setup() {
          return () => h(J3Provider, null, () => h(J3Dialog, { open: true, "aria-label": "Export choices" }, () => "Body"));
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    const dlgAttr = wAttr.find('[data-j3-cmp="J3Dialog"]');
    expect(dlgAttr.attributes("aria-label")).toBe("Export choices");
    expect(dlgAttr.attributes("aria-labelledby")).toBeUndefined();
    expect(dlgAttr.find("h3").exists()).toBe(false);
    expect(warnSpy).not.toHaveBeenCalled();
    wAttr.unmount();

    // 3. Omitted title with no label / aria-label / aria-labelledby -> no aria-labelledby to empty h3, nonempty "Dialog" fallback, + dev warning.
    const wUnnamed = mount(
      defineComponent({
        setup() {
          return () => h(J3Provider, null, () => h(J3Dialog, { open: true }, () => "Body"));
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    const dlgUnnamed = wUnnamed.find('[data-j3-cmp="J3Dialog"]');
    expect(dlgUnnamed.attributes("aria-labelledby")).toBeUndefined();
    expect(dlgUnnamed.attributes("aria-label")).toBe("Dialog");
    expect(dlgUnnamed.find("h3").exists()).toBe(false);
    expect(warnSpy.mock.calls.some((args) => String(args[0]).includes("J3Dialog:"))).toBe(true);
    wUnnamed.unmount();
  });

  // Review a3 finding 7 + a5 finding 3: busy=true exposes aria-busy="true" on dialog content and keeps the polite status inside the modal boundary but outside the busy subtree.
  it("exposes aria-busy=\"true\" on content and keeps polite status inside modal boundary outside busy subtree when busy=true (finding 7 / a5.3)", async () => {
    const busy = ref(true);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(J3Dialog, { id: "a11y-busy-dialog", open: true, busy: busy.value, title: "Syncing" }, () => "Please wait."),
              h(J3Drawer, { id: "a11y-busy-drawer", open: true, busy: busy.value, title: "Syncing drawer" }, () => "Please wait."),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();

    for (const sel of ["#a11y-busy-dialog", "#a11y-busy-drawer"]) {
      const el = wrapper.find(sel);
      const content = el.find(".j3-dialog-content");
      expect(el.attributes("aria-busy")).toBeUndefined();
      expect(content.attributes("aria-busy")).toBe("true");
      const status = el.find('[role="status"]');
      expect(status.exists()).toBe(true);
      expect(el.element.contains(status.element)).toBe(true);
      expect(status.element.closest('[aria-busy="true"]')).toBeNull();
      expect(status.attributes("aria-live")).toBe("polite");
      expect(status.text().trim().length).toBeGreaterThan(0);
    }

    busy.value = false;
    await nextTick();
    for (const sel of ["#a11y-busy-dialog", "#a11y-busy-drawer"]) {
      const el = wrapper.find(sel);
      expect(el.attributes("aria-busy")).toBeUndefined();
      expect(el.find(".j3-dialog-content").attributes("aria-busy")).toBeUndefined();
      expect(el.find('[role="status"]').text().trim()).toBe("");
    }
    wrapper.unmount();
  });

  // Review a3 finding 8 & advisories 11/12: title wraps without ellipsis clipping, start drawer uses --color-v5-line, sheet anchors to visual viewport bottom.
  it("wraps dialog titles without nowrap/ellipsis clipping, styles live start drawer with --color-v5-line, and tracks visual viewport bottom (finding 8, advisories 11-12)", () => {
    const dialogCss = readFileSync(path.resolve(__dirname, "../src/styles/components/j3dialog.css"), "utf8");
    const titleBlock = dialogCss.match(/\.j3-dialog\s+\.j3-dialog-title\s*\{([^}]+)\}/)?.[1] ?? "";
    expect(titleBlock).not.toMatch(/white-space:\s*nowrap/);
    expect(titleBlock).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(titleBlock).not.toMatch(/overflow:\s*hidden/);
    expect(titleBlock).toMatch(/overflow-wrap:\s*anywhere/);

    const drawerCss = readFileSync(path.resolve(__dirname, "../src/styles/components/j3drawer.css"), "utf8");
    expect(drawerCss).toMatch(/\.j3-drawer\.j3-drawer--start:not\(\.j3-dialog--inline\)\s*\{[^}]*var\(--color-v5-line\)/s);
    expect(drawerCss).toMatch(/--_j3-view-bottom/);

    // bindModalViewport sets --_j3-view-bottom when visualViewport shrinks (e.g. on-screen keyboard).
    const prevVV = window.visualViewport;
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(915);
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: { height: 550, offsetTop: 0, scale: 1, addEventListener: () => {}, removeEventListener: () => {} },
    });
    const host = document.createElement("dialog");
    const stop = bindModalViewport(host);
    expect(host.style.getPropertyValue("--_j3-view-height")).toBe("550px");
    expect(host.style.getPropertyValue("--_j3-view-bottom")).toBe("365px");
    stop();
    Object.defineProperty(window, "visualViewport", { configurable: true, value: prevVV });
  });

  // Review a3 finding 9: parity descriptions measure closeGlyph & busyArc rects and record per-capture measured maxChannelDelta on A67/A77/A32.5 pins.
  it("measures closeGlyph and busyArc parts and records per-capture measured maxChannelDelta on A67/A77/A32.5 pins (finding 9)", async () => {
    const j3dialogParity = (await import("./parity/j3dialog.mjs" as string)).default;
    const j3drawerParity = (await import("./parity/j3drawer.mjs" as string)).default;
    expect(j3dialogParity.parts).toHaveProperty("closeGlyph");
    expect(j3dialogParity.parts).toHaveProperty("busyArc");
    expect(j3drawerParity.parts).toHaveProperty("closeGlyph");

    const checkPerCaptureDeltaPins = (entries: Array<Record<string, unknown>>) => {
      const aaPins = entries.filter(
        (e) =>
          typeof e.id === "string" &&
          /^(a67-a77-|a32-5-)/.test(e.id) &&
          typeof e.pixels === "object" &&
          e.pixels !== null,
      );
      expect(aaPins.length).toBeGreaterThan(0);
      for (const entry of aaPins) {
        const profiles = Object.keys(entry.pixels as Record<string, unknown>);
        expect(profiles).toHaveLength(1);
        const pin = (entry.pixels as Record<string, Record<string, unknown>>)[profiles[0]!]!;
        expect(pin.v138Sha256).toMatch(/^[0-9a-f]{64}$/);
        expect(pin.kitSha256).toMatch(/^[0-9a-f]{64}$/);
        // Exact per-capture measured maxChannelDelta recorded (never a class-wide "<=" bound).
        expect(String(entry.ruling)).not.toMatch(/maxChannelDelta\s*<=/);
        expect(String(entry.ruling)).toMatch(/maxChannelDelta\s+\d+/);
      }
    };
    checkPerCaptureDeltaPins(j3dialogParity.allow as Array<Record<string, unknown>>);
    checkPerCaptureDeltaPins(j3drawerParity.allow as Array<Record<string, unknown>>);
  });

  // Review a5 finding 2 (A102): an open J3Dialog always has a nonempty accessible name, even when mounted as <J3Dialog open> or with blank title/label.
  it("always exposes a nonempty accessible name on an open J3Dialog including bare <J3Dialog open> and whitespace title/label (a5 finding 2)", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(J3Dialog, { id: "bare-open-dialog", open: true }, () => "Bare open dialog"),
              h(J3Dialog, { id: "blank-open-dialog", open: true, title: "   ", label: "  " }, () => "Blank props dialog"),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    await nextTick();

    for (const sel of ["#bare-open-dialog", "#blank-open-dialog"]) {
      const dlg = wrapper.find(sel);
      const label = dlg.attributes("aria-label")?.trim() ?? "";
      const labelledBy = dlg.attributes("aria-labelledby")?.trim() ?? "";
      expect(Boolean(label || labelledBy)).toBe(true);
      expect(label).toBe("Dialog");
      expect(labelledBy).toBe("");
      expect(dlg.find("h3").exists()).toBe(false);
    }
    expect(warnSpy.mock.calls.some((args) => String(args[0]).includes("J3Dialog:"))).toBe(true);
    wrapper.unmount();
  });

  // Review a5 finding 3 (A102): toggling busy false->true on J3Drawer/J3Dialog with no loading button announces in a polite live region inside the modal boundary and outside the aria-busy subtree.
  it("announces busy transition false->true inside the modal boundary and outside the aria-busy subtree on J3Drawer and J3Dialog (a5 finding 3)", async () => {
    const busy = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(J3Drawer, { id: "a5-busy-drawer", open: true, busy: busy.value, title: "Export" }, () => "Preparing archive."),
              h(J3Dialog, { id: "a5-busy-dialog", open: true, busy: busy.value, title: "Export" }, () => "Preparing archive."),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    await nextTick();

    for (const sel of ["#a5-busy-drawer", "#a5-busy-dialog"]) {
      const dlgEl = wrapper.find(sel).element as HTMLElement;
      const statusEl = dlgEl.querySelector('[role="status"]') as HTMLElement | null;
      expect(statusEl).toBeTruthy();
      expect(dlgEl.contains(statusEl)).toBe(true);
      expect(statusEl!.textContent?.trim()).toBe("");
      expect(dlgEl.getAttribute("aria-busy")).toBeNull();
    }

    // Transition busy false -> true: live region updates to "Working" while strictly outside any aria-busy="true" ancestor.
    busy.value = true;
    await nextTick();
    await nextTick();
    for (const sel of ["#a5-busy-drawer", "#a5-busy-dialog"]) {
      const dlgEl = wrapper.find(sel).element as HTMLElement;
      const contentEl = dlgEl.querySelector(".j3-dialog-content") as HTMLElement;
      const statusEl = dlgEl.querySelector('[role="status"]') as HTMLElement;
      expect(dlgEl.getAttribute("aria-busy")).toBeNull();
      expect(contentEl.getAttribute("aria-busy")).toBe("true");
      expect(dlgEl.contains(statusEl)).toBe(true);
      expect(contentEl.contains(statusEl)).toBe(false);
      expect(statusEl.closest('[aria-busy="true"]')).toBeNull();
      expect(statusEl.getAttribute("aria-live")).toBe("polite");
      expect(statusEl.textContent?.trim()).toBe("Working");
    }

    busy.value = false;
    await nextTick();
    for (const sel of ["#a5-busy-drawer", "#a5-busy-dialog"]) {
      const dlgEl = wrapper.find(sel).element as HTMLElement;
      const contentEl = dlgEl.querySelector(".j3-dialog-content") as HTMLElement;
      const statusEl = dlgEl.querySelector('[role="status"]') as HTMLElement;
      expect(contentEl.getAttribute("aria-busy")).toBeNull();
      expect(statusEl.textContent?.trim()).toBe("");
    }
    wrapper.unmount();
  });

  // Review a5 finding 4 (A102): guard <form method="dialog"> and formmethod="dialog" submit while busy before default action, keep idle native close sync and parent-driven completion working.
  it("guards <form method=\"dialog\"> and formmethod=\"dialog\" submit while busy before default action, preserving idle sync and parent-driven completion (a5 finding 4)", async () => {
    const open = ref(true);
    const busy = ref(true);
    const updates: boolean[] = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  id: "a5-busy-form-dialog",
                  open: open.value,
                  busy: busy.value,
                  title: "Apply changes",
                  "onUpdate:open": (v: boolean) => {
                    updates.push(v);
                    open.value = v;
                  },
                },
                {
                  default: () => [
                    h("form", { id: "a5-dialog-form", method: "dialog" }, [
                      h(J3Button, { id: "a5-dialog-submit", type: "submit", variant: "primary" }, () => "Apply"),
                    ]),
                    h("form", { id: "a5-post-form", method: "post" }, [
                      h(J3Button, { id: "a5-formmethod-submit", type: "submit", formmethod: "dialog" }, () => "Dismiss via formmethod"),
                    ]),
                  ],
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const dialogEl = wrapper.find("#a5-busy-form-dialog").element as HTMLDialogElement;
    dialogEl.showModal = () => {
      dialogEl.setAttribute("open", "");
      Object.defineProperty(dialogEl, "open", { value: true, configurable: true, writable: true });
    };
    dialogEl.close = () => {
      const wasOpen = dialogEl.open || dialogEl.hasAttribute("open");
      dialogEl.removeAttribute("open");
      Object.defineProperty(dialogEl, "open", { value: false, configurable: true, writable: true });
      if (wasOpen) dialogEl.dispatchEvent(new Event("close"));
    };
    // Simulate HTML spec default action for dialog-method form submission: runs AFTER dispatch ONLY if !defaultPrevented.
    const defaultSubmitAction = (ev: Event) => {
      if (ev.defaultPrevented) return;
      const submitter = (ev as SubmitEvent).submitter as HTMLElement | null | undefined;
      const effectiveMethod = (
        submitter?.getAttribute?.("formmethod") ??
        (ev.target as HTMLFormElement | null)?.getAttribute?.("method") ??
        ""
      ).trim().toLowerCase();
      if (effectiveMethod === "dialog") {
        dialogEl.close();
      }
    };
    document.addEventListener("submit", defaultSubmitAction);
    try {
      await nextTick();
      await nextTick();
      expect(dialogEl.open).toBe(true);
      expect(document.documentElement.style.overflow).toBe("hidden");

      // 1. Busy + <form method="dialog"> submit click -> prevented before default action; dialog, model, and scroll lock stay intact.
      const form1 = dialogEl.querySelector("#a5-dialog-form") as HTMLFormElement;
      const btn1 = dialogEl.querySelector("#a5-dialog-submit") as HTMLButtonElement;
      const ev1 = new Event("submit", { bubbles: true, cancelable: true });
      Object.defineProperty(ev1, "submitter", { value: btn1 });
      form1.dispatchEvent(ev1);
      await nextTick();
      expect(ev1.defaultPrevented).toBe(true);
      expect(dialogEl.open).toBe(true);
      expect(open.value).toBe(true);
      expect(updates).toEqual([]);
      expect(document.documentElement.style.overflow).toBe("hidden");

      // 2. Busy + <form method="post"> with formmethod="dialog" submitter -> also prevented before default action.
      const form2 = dialogEl.querySelector("#a5-post-form") as HTMLFormElement;
      const btn2 = dialogEl.querySelector("#a5-formmethod-submit") as HTMLButtonElement;
      const ev2 = new Event("submit", { bubbles: true, cancelable: true });
      Object.defineProperty(ev2, "submitter", { value: btn2 });
      form2.dispatchEvent(ev2);
      await nextTick();
      expect(ev2.defaultPrevented).toBe(true);
      expect(dialogEl.open).toBe(true);
      expect(open.value).toBe(true);
      expect(document.documentElement.style.overflow).toBe("hidden");

      // 3. Parent-driven completion while busy=true still closes cleanly and releases scroll lock.
      open.value = false;
      await nextTick();
      await nextTick();
      expect(dialogEl.open).toBe(false);
      expect(document.documentElement.style.overflow).toBe("");

      // 4. Re-open when idle (busy=false): <form method="dialog"> submit is NOT prevented and syncs update:open(false) + releases scroll lock.
      busy.value = false;
      open.value = true;
      await nextTick();
      await nextTick();
      expect(dialogEl.open).toBe(true);
      expect(document.documentElement.style.overflow).toBe("hidden");

      const form1Idle = dialogEl.querySelector("#a5-dialog-form") as HTMLFormElement;
      const btn1Idle = dialogEl.querySelector("#a5-dialog-submit") as HTMLButtonElement;
      const evIdle = new Event("submit", { bubbles: true, cancelable: true });
      Object.defineProperty(evIdle, "submitter", { value: btn1Idle });
      form1Idle.dispatchEvent(evIdle);
      await nextTick();
      await nextTick();
      expect(evIdle.defaultPrevented).toBe(false);
      expect(dialogEl.open).toBe(false);
      expect(open.value).toBe(false);
      expect(updates).toEqual([false]);
      expect(document.documentElement.style.overflow).toBe("");
    } finally {
      document.removeEventListener("submit", defaultSubmitAction);
      wrapper.unmount();
    }
  });

  // Review a5 finding 5 (A102): scroll lock saves and restores complete declaration values and !important priorities.
  it("saves and restores inline CSS values and !important priorities across J3Dialog open/close over html { overflow: clip !important } (a5 finding 5)", async () => {
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1015);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);

    const styleEl = document.createElement("style");
    styleEl.textContent = "html { overflow: clip !important; }";
    document.head.appendChild(styleEl);

    document.documentElement.style.setProperty("overflow", "auto", "important");
    document.documentElement.style.setProperty("overscroll-behavior", "contain", "important");
    document.body.style.setProperty("overflow", "scroll", "important");
    document.body.style.setProperty("overscroll-behavior", "contain", "important");
    document.body.style.setProperty("padding-right", "10px", "important");

    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("auto");
    expect(document.documentElement.style.getPropertyPriority("overflow")).toBe("important");
    expect(getComputedStyle(document.documentElement).overflow).toBe("auto");

    const open = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                { open: open.value, title: "Priority test", "onUpdate:open": (v: boolean) => { open.value = v; } },
                () => "Body",
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    try {
      installDialogPolyfill(wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLElement);

      open.value = true;
      await nextTick();
      await nextTick();
      expect(document.documentElement.style.getPropertyValue("overflow")).toBe("hidden");
      expect(getComputedStyle(document.documentElement).overflow).toBe("hidden");

      open.value = false;
      await nextTick();
      await nextTick();
      expect(document.documentElement.style.getPropertyValue("overflow")).toBe("auto");
      expect(document.documentElement.style.getPropertyPriority("overflow")).toBe("important");
      expect(getComputedStyle(document.documentElement).overflow).toBe("auto");
      expect(document.documentElement.style.getPropertyValue("overscroll-behavior")).toBe("contain");
      expect(document.documentElement.style.getPropertyPriority("overscroll-behavior")).toBe("important");
      expect(document.body.style.getPropertyValue("overflow")).toBe("scroll");
      expect(document.body.style.getPropertyPriority("overflow")).toBe("important");
      expect(document.body.style.getPropertyValue("overscroll-behavior")).toBe("contain");
      expect(document.body.style.getPropertyPriority("overscroll-behavior")).toBe("important");
      expect(document.body.style.getPropertyValue("padding-right")).toBe("10px");
      expect(document.body.style.getPropertyPriority("padding-right")).toBe("important");
    } finally {
      wrapper.unmount();
      styleEl.remove();
      document.documentElement.style.removeProperty("overflow");
      document.documentElement.style.removeProperty("overscroll-behavior");
      document.body.style.removeProperty("overflow");
      document.body.style.removeProperty("overscroll-behavior");
      document.body.style.removeProperty("padding-right");
    }
  });

  // Review a7 finding 4: radio groups in modal focus trap are keyed by form owner AND name.
  it("keys named radio groups by form owner and name in the light-DOM focus trap (a7 finding 4)", async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                { id: "a7-radio-dialog", open: true, title: "Radio groups" },
                {
                  default: () => [
                    h("form", { id: "a7-form-1" }, [
                      h("input", { id: "a7-r-form1-checked", type: "radio", name: "mode", value: "a", checked: true }),
                      h("input", { id: "a7-r-form1-unchecked", type: "radio", name: "mode", value: "b" }),
                    ]),
                    h("input", { id: "a7-r-noform-unchecked", type: "radio", name: "mode", value: "c" }),
                  ],
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    const dialogEl = wrapper.find("#a7-radio-dialog").element as HTMLElement;
    installDialogPolyfill(dialogEl);
    await nextTick();
    await nextTick();

    const closeBtn = dialogEl.querySelector("button.j3-dialog-close") as HTMLButtonElement;
    const form1Checked = dialogEl.querySelector("#a7-r-form1-checked") as HTMLInputElement;
    const form1Unchecked = dialogEl.querySelector("#a7-r-form1-unchecked") as HTMLInputElement;
    const noFormUnchecked = dialogEl.querySelector("#a7-r-noform-unchecked") as HTMLInputElement;

    // Checked radio in form-1 excludes only unchecked same-name radios in form-1, NOT the no-form radio group.
    const stops = modalFocusables(dialogEl);
    expect(stops).toContain(form1Checked);
    expect(stops).not.toContain(form1Unchecked);
    expect(stops).toContain(noFormUnchecked);

    // Tab from checked radio in form-1 must NOT be canceled or wrap to Close; forward Tab reaches the no-form group.
    form1Checked.focus();
    const tabFromForm1 = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabFromForm1);
    expect(tabFromForm1.defaultPrevented).toBe(false);

    // Tab from the true last stop (no-form unchecked radio) wraps to Close; Shift+Tab from Close wraps to no-form radio.
    noFormUnchecked.focus();
    const tabFromLast = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(tabFromLast);
    expect(tabFromLast.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeBtn);

    const shiftTabFromFirst = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
    dialogEl.dispatchEvent(shiftTabFromFirst);
    expect(shiftTabFromFirst.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(noFormUnchecked);
    wrapper.unmount();
  });

  // Review a7 finding 5: kit overlay stack follows native showModal() top-layer order when a parent opens with an open child modal.
  it("follows native showModal() top-layer order for Escape and cancel when a parent J3Dialog opens around an open J3Drawer (a7 finding 5)", async () => {
    const outerOpen = ref(false);
    const innerOpen = ref(true);
    const showOrder: string[] = [];

    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  id: "a7-outer-dialog",
                  open: outerOpen.value,
                  title: "Outer dialog",
                  "onUpdate:open": (v: boolean) => { outerOpen.value = v; },
                },
                {
                  default: () =>
                    h(
                      J3Drawer,
                      {
                        id: "a7-inner-drawer",
                        open: innerOpen.value,
                        title: "Inner drawer",
                        "onUpdate:open": (v: boolean) => { innerOpen.value = v; },
                      },
                      () => "Drawer body",
                    ),
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );

    const outerEl = wrapper.find("#a7-outer-dialog").element as HTMLDialogElement;
    const origShowModal = HTMLDialogElement.prototype.showModal;
    vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) {
      showOrder.push(this.id);
      if (typeof origShowModal === "function") {
        try { origShowModal.call(this); return; } catch { /* fallback */ }
      }
      this.setAttribute("open", "");
      Object.defineProperty(this, "open", { value: true, configurable: true, writable: true });
    });

    outerOpen.value = true;
    await nextTick();
    await nextTick();
    await nextTick();

    const innerEl = wrapper.find("#a7-inner-drawer").element as HTMLDialogElement;
    expect(showOrder).toEqual(["a7-inner-drawer", "a7-outer-dialog"]);
    expect(outerEl.open || outerEl.hasAttribute("open")).toBe(true);
    expect(innerEl.open || innerEl.hasAttribute("open")).toBe(true);

    // Outer opened last natively, so Escape on outer must close outer instead of deadlocking.
    outerEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    await nextTick();
    expect(outerOpen.value).toBe(false);

    // Reopen outer with inner still open: native cancel event on outer must also dismiss outer.
    showOrder.length = 0;
    outerOpen.value = true;
    await nextTick();
    await nextTick();
    await nextTick();
    expect(showOrder).toEqual(["a7-inner-drawer", "a7-outer-dialog"]);
    const cancelEv = new Event("cancel", { cancelable: true });
    outerEl.dispatchEvent(cancelEv);
    await nextTick();
    expect(cancelEv.defaultPrevented).toBe(true);
    expect(outerOpen.value).toBe(false);

    // Normal nested open order (outer first, then inner): Escape closes inner first, then outer.
    showOrder.length = 0;
    innerOpen.value = false;
    outerOpen.value = true;
    await nextTick();
    await nextTick();
    innerOpen.value = true;
    await nextTick();
    await nextTick();
    expect(showOrder).toEqual(["a7-outer-dialog", "a7-inner-drawer"]);
    const inner2 = wrapper.find("#a7-inner-drawer").element as HTMLDialogElement;
    inner2.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(innerOpen.value).toBe(false);
    expect(outerOpen.value).toBe(true);
    outerEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(outerOpen.value).toBe(false);
    wrapper.unmount();
  });

  // Review a7 finding 6: busy guards HTMLFormElement.submit() on method="dialog" forms (no submit event), keeping parent completion working.
  it("blocks HTMLFormElement.submit() on method=\"dialog\" forms while busy without patching globals (a7 finding 6)", async () => {
    const open = ref(true);
    const busy = ref(true);
    const updates: boolean[] = [];
    const submitEvents: Event[] = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(
                J3Dialog,
                {
                  id: "a7-busy-form-submit-dialog",
                  open: open.value,
                  busy: busy.value,
                  title: "Busy programmatic submit",
                  "onUpdate:open": (v: boolean) => {
                    updates.push(v);
                    open.value = v;
                  },
                },
                {
                  default: () =>
                    h(
                      "form",
                      {
                        id: "a7-method-dialog-form",
                        method: "dialog",
                        onSubmit: (e: Event) => { submitEvents.push(e); },
                      },
                      [
                        h(J3Button, { id: "a7-normal-submit", type: "submit" }, () => "Normal submit"),
                        h(
                          J3Button,
                          {
                            id: "a7-programmatic-submit",
                            type: "button",
                            onClick: () => {
                              (document.getElementById("a7-method-dialog-form") as HTMLFormElement).submit();
                            },
                          },
                          () => "Call form.submit()",
                        ),
                      ],
                    ),
                },
              ),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );

    await nextTick();
    await nextTick();
    const dialogEl = wrapper.find("#a7-busy-form-submit-dialog").element as HTMLDialogElement;
    expect(dialogEl.open).toBe(true);
    expect(open.value).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");

    // Clicking the button that calls form.submit() raises no submit event, yet must NOT dismiss while busy.
    await wrapper.find("#a7-programmatic-submit").trigger("click");
    await nextTick();
    await nextTick();
    expect(submitEvents).toHaveLength(0);
    expect(dialogEl.open).toBe(true);
    expect(open.value).toBe(true);
    expect(updates).toEqual([]);
    expect(document.documentElement.style.overflow).toBe("hidden");

    // Parent-driven completion while still busy closes cleanly and releases scroll lock.
    open.value = false;
    await nextTick();
    await nextTick();
    expect(dialogEl.open).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");

    // Reopen idle (busy=false): programmatic form.submit() closes natively and syncs update:open(false).
    busy.value = false;
    open.value = true;
    await nextTick();
    await nextTick();
    expect(dialogEl.open).toBe(true);
    await wrapper.find("#a7-programmatic-submit").trigger("click");
    await nextTick();
    await nextTick();
    expect(dialogEl.open).toBe(false);
    expect(open.value).toBe(false);
    expect(updates).toEqual([false]);
    expect(document.documentElement.style.overflow).toBe("");
    wrapper.unmount();
  });

  // Review a7 finding 7: scroll lock wins over stylesheet !important rules even without pre-existing inline !important declarations.
  it("overrides stylesheet !important overflow rules when locking scroll and restores exact inline declarations on unlock (a7 finding 7)", async () => {
    const styleEl = document.createElement("style");
    styleEl.textContent = "html, body { overflow: auto !important; overscroll-behavior: contain !important; }";
    document.head.appendChild(styleEl);

    expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
    expect(document.body.style.getPropertyValue("overflow")).toBe("");
    expect(getComputedStyle(document.documentElement).overflow).toBe("auto");
    expect(getComputedStyle(document.body).overflow).toBe("auto");

    const open = ref(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () =>
              h(J3Dialog, { open: open.value, title: "Stylesheet important lock", "onUpdate:open": (v: boolean) => { open.value = v; } }, () => "Body"),
            );
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    try {
      installDialogPolyfill(wrapper.find('[data-j3-cmp="J3Dialog"]').element as HTMLElement);
      open.value = true;
      await nextTick();
      await nextTick();
      expect(document.documentElement.style.getPropertyPriority("overflow")).toBe("important");
      expect(document.body.style.getPropertyPriority("overflow")).toBe("important");
      expect(getComputedStyle(document.documentElement).overflow).toBe("hidden");
      expect(getComputedStyle(document.body).overflow).toBe("hidden");
      expect(getComputedStyle(document.documentElement).overscrollBehavior).toBe("none");
      expect(getComputedStyle(document.body).overscrollBehavior).toBe("none");

      open.value = false;
      await nextTick();
      await nextTick();
      expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
      expect(document.documentElement.style.getPropertyPriority("overflow")).toBe("");
      expect(document.body.style.getPropertyValue("overflow")).toBe("");
      expect(document.body.style.getPropertyPriority("overflow")).toBe("");
      expect(getComputedStyle(document.documentElement).overflow).toBe("auto");
      expect(getComputedStyle(document.body).overflow).toBe("auto");

      // Also verify a normal-priority inline value is restored with normal priority (not promoted to important).
      document.documentElement.style.setProperty("overflow", "scroll");
      open.value = true;
      await nextTick();
      await nextTick();
      expect(getComputedStyle(document.documentElement).overflow).toBe("hidden");
      open.value = false;
      await nextTick();
      await nextTick();
      expect(document.documentElement.style.getPropertyValue("overflow")).toBe("scroll");
      expect(document.documentElement.style.getPropertyPriority("overflow")).toBe("");
    } finally {
      wrapper.unmount();
      styleEl.remove();
      document.documentElement.style.removeProperty("overflow");
      document.documentElement.style.removeProperty("overscroll-behavior");
      document.body.style.removeProperty("overflow");
      document.body.style.removeProperty("overscroll-behavior");
    }
  });

  // Review a7 finding 8: unresolved/stale/delayed aria-labelledby ID must not suppress fallback label or title.
  it("retains fallback label/title while aria-labelledby is unresolved and binds once the target mounts (a7 finding 8)", async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(J3Provider, null, () => [
              h(
                J3Dialog,
                { id: "a7-missing-label-dialog", open: true, label: "Settings", "aria-labelledby": "a7-async-heading" },
                () => "Settings body",
              ),
              h(
                J3Dialog,
                { id: "a7-missing-title-dialog", open: true, title: "Account", "aria-labelledby": "a7-async-title-heading" },
                () => "Account body",
              ),
            ]);
        },
      }),
      { attachTo: document.body, global: { plugins: [UI] } },
    );
    await nextTick();
    await nextTick();

    const labelDlg = wrapper.find("#a7-missing-label-dialog").element as HTMLElement;
    const titleDlg = wrapper.find("#a7-missing-title-dialog").element as HTMLElement;
    const titleH3 = titleDlg.querySelector("h3") as HTMLElement;

    // While IDs do not exist in DOM, fallback naming applies (no dangling aria-labelledby).
    expect(labelDlg.getAttribute("aria-labelledby")).toBeNull();
    expect(labelDlg.getAttribute("aria-label")).toBe("Settings");
    expect(titleDlg.getAttribute("aria-labelledby")).toBe(titleH3.id);
    expect(titleDlg.getAttribute("aria-label")).toBeNull();

    // Once the delayed heading renders asynchronously, aria-labelledby takes over.
    const asyncHeading = document.createElement("h2");
    asyncHeading.id = "a7-async-heading";
    asyncHeading.textContent = "Workspace settings";
    document.body.appendChild(asyncHeading);
    await nextTick();
    await nextTick();
    expect(labelDlg.getAttribute("aria-labelledby")).toBe("a7-async-heading");
    expect(labelDlg.getAttribute("aria-label")).toBeNull();

    // Removing the referenced heading restores the fallback label.
    asyncHeading.remove();
    await nextTick();
    await nextTick();
    expect(labelDlg.getAttribute("aria-labelledby")).toBeNull();
    expect(labelDlg.getAttribute("aria-label")).toBe("Settings");
    wrapper.unmount();
  });
});
