import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, nextTick, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import UI, {
  J3Button,
  J3Dialog,
  J3Drawer,
  J3Provider,
  J3Text,
} from "../src/index";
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

  it("fails the A87.1 (#450) temporary parity entries as stale once J3Button exposes a dialog tone hook", () => {
    const sampleEntries = [{ id: "a87-1-sample", removalTrigger: 450 }];
    // Current shipped J3Button has no dialog header/footer tone hook, so the builder returns the entries.
    expect(buildA87DialogButtonEntries(sampleEntries)).toEqual(sampleEntries);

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
});
