import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, h, nextTick, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { enableAutoUnmount, mount } from "@vue/test-utils";
import UI, { J3Button, J3ConfirmDialog, J3Dialog, J3Provider } from "../src/index";
import { confirmDialogMetadata } from "../src/metadata/confirm-dialog";
import { buttonLook, type ButtonState } from "./helpers/button-cascade";
import { readUiStyles } from "./helpers/styles";

// Behaviour suite for J3ConfirmDialog (C2 row 22, #392), v1.38 messages.js J3ConfirmDialog on Dialog.vue:
// the safe action first and focused, parent-owned completion, and no dismissal or second confirm while busy.

enableAutoUnmount(afterEach);

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

type Props = Record<string, unknown>;

/** Mounts an opener and a confirm dialog whose parent owns `open`, and records every event in order. */
async function openDialog(props: Props = {}, slots: Record<string, () => unknown> = {}) {
  const open = ref(false);
  const live = ref<Props>(props);
  const log: string[] = [];
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(J3Provider, null, () => [
          h(J3Button, { id: "opener", onClick: () => { open.value = true; } }, () => "Review"),
          h(J3ConfirmDialog, {
            id: "confirm",
            title: "Publish v5.0.0?",
            message: "Creates an immutable release tarball.",
            confirm: "Publish",
            ...live.value,
            open: open.value,
            "onUpdate:open": (value: boolean) => { log.push(`open:${value}`); open.value = value; },
            onConfirm: () => { log.push("confirm"); },
            onCancel: () => { log.push("cancel"); },
          }, slots),
        ]),
    }),
    { attachTo: document.body, global: { plugins: [UI] } },
  );
  const opener = wrapper.get("#opener");
  (opener.element as HTMLElement).focus();
  await opener.trigger("click");
  await nextTick();
  await nextTick();
  const dialog = wrapper.get("#confirm");
  const buttons = () => dialog.findAll("footer > button");
  return { open, live, log, wrapper, dialog, opener, buttons };
}

const isOpen = (element: Element) => element.hasAttribute("open");

describe("J3ConfirmDialog (C2-15)", () => {
  it("is exported, registered globally, and builds on J3Dialog with v1.38's dialog role and title name", async () => {
    const registered = mount(defineComponent({ template: `<J3ConfirmDialog title="Delete draft?" />` }), { global: { plugins: [UI] } });
    expect(registered.find('[data-j3-cmp="J3ConfirmDialog"]').exists()).toBe(true);

    const { dialog } = await openDialog();
    expect(dialog.element.tagName).toBe("DIALOG");
    expect(isOpen(dialog.element)).toBe(true);
    expect(dialog.classes()).toEqual(expect.arrayContaining(["j3-dialog", "j3-dialog--sm", "j3-confirm-dialog"]));
    expect(dialog.attributes("role")).toBe("dialog");
    expect(dialog.attributes("aria-modal")).toBe("true");
    expect(dialog.get("h3").text()).toBe("Publish v5.0.0?");
    expect(dialog.attributes("aria-labelledby")).toBe(dialog.get("h3").attributes("id"));
    expect(dialog.get(".j3-dialog-body").text()).toBe("Creates an immutable release tarball.");
  });

  it("puts the safe action first, focuses it on open, and returns focus to the opener on close", async () => {
    const { open, buttons, opener } = await openDialog();
    expect(buttons().map((button) => button.text())).toEqual(["Cancel", "Publish"]);
    expect(buttons()[0]!.classes()).toContain("j3-button--secondary");
    expect(buttons()[1]!.classes()).toContain("j3-button--primary");
    expect(document.activeElement).toBe(buttons()[0]!.element);
    open.value = false;
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(opener.element);
  });

  it("keeps Tab and Shift+Tab inside: Close, Cancel, confirm, and round", async () => {
    const { dialog, buttons } = await openDialog();
    const close = dialog.get("button.j3-dialog-close");
    const confirm = buttons()[1]!;
    (confirm.element as HTMLElement).focus();
    await confirm.trigger("keydown", { key: "Tab" });
    expect(document.activeElement).toBe(close.element);
    await close.trigger("keydown", { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(confirm.element);
  });

  it("uses v1.38's default labels when none, or only blank ones, are given", async () => {
    for (const blank of [undefined, "", "  "]) {
      const { dialog, buttons, wrapper } = await openDialog({ title: blank, confirm: blank, cancel: blank, message: undefined });
      expect(dialog.get("h3").text()).toBe("Confirm");
      expect(buttons().map((button) => button.text())).toEqual(["Cancel", "Confirm"]);
      wrapper.unmount();
    }
  });

  it("marks a danger confirm with the danger button and prefers the default slot over message", async () => {
    const { dialog, buttons } = await openDialog(
      { danger: true, confirm: "Delete draft", cancel: "Keep editing" },
      { default: () => h("p", { id: "body" }, "Three labels go with it.") },
    );
    expect(buttons().map((button) => button.text())).toEqual(["Keep editing", "Delete draft"]);
    expect(buttons()[1]!.classes()).toContain("j3-button--danger");
    expect(dialog.get(".j3-dialog-body").text()).toBe("Three labels go with it.");
  });

  it("only asks the parent to complete: confirm emits confirm and leaves the dialog open", async () => {
    const { dialog, buttons, log, open } = await openDialog();
    await buttons()[1]!.trigger("click");
    expect(log).toEqual(["confirm"]);
    expect(isOpen(dialog.element)).toBe(true);
    open.value = false;
    await nextTick();
    expect(isOpen(dialog.element)).toBe(false);
  });

  it("emits cancel, then update:open(false), from Cancel only; Close, Escape and the backdrop just close", async () => {
    const cancelled = await openDialog();
    await cancelled.buttons()[0]!.trigger("click");
    expect(cancelled.log).toEqual(["cancel", "open:false"]);
    expect(isOpen(cancelled.dialog.element)).toBe(false);
    cancelled.wrapper.unmount();

    const dismissals: Array<(d: Awaited<ReturnType<typeof openDialog>>["dialog"]) => Promise<unknown>> = [
      (dialog) => dialog.get("button.j3-dialog-close").trigger("click"),
      (dialog) => dialog.trigger("keydown", { key: "Escape" }),
      async (dialog) => { await dialog.trigger("pointerdown"); await dialog.trigger("click"); },
    ];
    for (const dismiss of dismissals) {
      const { dialog, log, wrapper } = await openDialog();
      await dismiss(dialog);
      expect(log).toEqual(["open:false"]);
      wrapper.unmount();
    }
  });

  it("cannot be dismissed or confirmed again while loading, then hands control back to the parent", async () => {
    const { dialog, buttons, log, live } = await openDialog({ danger: true });
    await buttons()[1]!.trigger("click");
    (buttons()[1]!.element as HTMLElement).focus();
    live.value = { danger: true, loading: true };
    await nextTick();

    const [cancel, confirm] = buttons();
    expect(confirm!.attributes("aria-busy")).toBe("true");
    expect(confirm!.attributes("aria-disabled")).toBe("true");
    expect(confirm!.find("svg.j3-button-arc").exists()).toBe(true);
    // v1.38 keeps Cancel's look while busy, so it stays focusable and says it is unavailable.
    expect(cancel!.attributes("aria-disabled")).toBe("true");
    expect((cancel!.element as HTMLButtonElement).disabled).toBe(false);
    expect(document.activeElement).toBe(confirm!.element);
    expect(dialog.get(".j3-dialog-content").attributes("aria-busy")).toBe("true");
    expect(dialog.get('[role="status"]').text()).toBe("Working");

    await confirm!.trigger("click");
    await cancel!.trigger("click");
    await dialog.get("button.j3-dialog-close").trigger("click");
    await dialog.trigger("keydown", { key: "Escape" });
    await dialog.trigger("cancel");
    await dialog.trigger("pointerdown");
    await dialog.trigger("click");
    expect(log).toEqual(["confirm"]);
    expect(isOpen(dialog.element)).toBe(true);

    // The action failed: the parent clears loading, and both choices work again.
    live.value = { danger: true, loading: false };
    await nextTick();
    expect(buttons()[0]!.attributes("aria-disabled")).toBeUndefined();
    await buttons()[1]!.trigger("click");
    await buttons()[0]!.trigger("click");
    expect(log).toEqual(["confirm", "confirm", "cancel", "open:false"]);
  });

  it("reports one cancel and one close when the cancel handler calls the exposed close()", async () => {
    const open = ref(true);
    const dialog = ref<{ close(): void } | null>(null);
    let cancels = 0;
    const updates: boolean[] = [];
    const wrapper = mount(defineComponent({
      setup: () => () => h(J3ConfirmDialog, {
        ref: dialog, id: "confirm", title: "Discard?", open: open.value,
        "onUpdate:open": (value: boolean) => { updates.push(value); open.value = value; },
        onCancel: () => { cancels += 1; if (cancels < 5) dialog.value!.close(); },
      }),
    }), { attachTo: document.body, global: { plugins: [UI] } });
    await nextTick();
    await wrapper.findAll("footer > button")[0]!.trigger("click");
    await nextTick();
    expect(cancels).toBe(1);
    expect(updates).toEqual([false]);
    expect(open.value).toBe(false);
  });

  it("does not report a cancel that J3Dialog refuses because its body is busy", async () => {
    const { buttons, log } = await openDialog({}, { default: () => h("div", { "aria-busy": "true" }, "Checking") });
    await buttons()[0]!.trigger("click");
    expect(log).toEqual([]);
  });

  it("keeps persistent dialogs open on Escape and backdrop, but lets both footer actions through", async () => {
    const { dialog, buttons, log } = await openDialog({ persistent: true });
    await dialog.trigger("keydown", { key: "Escape" });
    await dialog.trigger("pointerdown");
    await dialog.trigger("click");
    expect(log).toEqual([]);
    await buttons()[1]!.trigger("click");
    await buttons()[0]!.trigger("click");
    expect(log).toEqual(["confirm", "cancel", "open:false"]);
  });

  it("forwards width, class and attributes, and exposes open() and close()", async () => {
    const onUpdate = vi.fn();
    const wrapper = mount(J3ConfirmDialog, {
      props: { open: false, width: "md", "onUpdate:open": onUpdate },
      attrs: { class: "mine", "aria-describedby": "why" },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-confirm-dialog", "j3-dialog--md", "mine"]));
    expect(wrapper.attributes("aria-describedby")).toBe("why");
    wrapper.vm.open();
    await wrapper.setProps({ open: true });
    wrapper.vm.close();
    expect(onUpdate.mock.calls).toEqual([[true], [false]]);
  });

  it("server-renders every state, open, closed and as a specimen, without a browser", async () => {
    const states = [{}, { danger: true }, { danger: true, loading: true }];
    for (const state of states) {
      for (const open of [false, true]) {
        for (const specimen of [false, true]) {
          const html = await renderToString(createSSRApp({
            setup() {
              if (specimen) provide("j3-specimen", true);
              return () => h(J3ConfirmDialog, { ...state, open, title: "Delete draft?", message: "Removes the draft permanently.", confirm: "Delete" });
            },
          }));
          // A closed specimen draws nothing, not an empty frame (#377).
          expect(html.includes("<section")).toBe(specimen && open);
          expect(html.includes("<dialog")).toBe(!specimen);
          expect(html.includes("Removes the draft permanently.")).toBe(open);
          expect(html.includes("j3-button--danger")).toBe(open && "danger" in state);
          expect(html.includes("j3-button-arc")).toBe(open && "loading" in state);
        }
      }
    }
  });

  it("documents the props, slot, events and methods it has", () => {
    expect(Object.keys(confirmDialogMetadata.props)).toEqual(
      ["open", "title", "message", "confirm", "cancel", "danger", "loading", "width", "persistent", "selectable"],
    );
    expect(Object.keys(confirmDialogMetadata.slots)).toEqual(["default"]);
    expect(Object.keys(confirmDialogMetadata.events)).toEqual(["update:open", "confirm", "cancel"]);
    expect(Object.keys(confirmDialogMetadata.methods)).toEqual(["open", "close"]);
  });

  it("uses no literal colour and keeps the busy arc readable in forced colours", () => {
    const css = readFileSync(path.resolve(__dirname, "../src/styles/components/j3confirmdialog.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toMatch(/@media \(forced-colors: active\)[\s\S]*\.j3-button-arc \{ color: ButtonText; \}/);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i);
  });

  it("fills only its danger confirm through J3Button's hooks, over J3Dialog's canvas footer fill, and ignores the pointer while busy (A183)", () => {
    const css = readUiStyles();
    const v5 = (role: string) => `var(--color-v5-${role})`;
    const root = mount({
      setup() {
        provide("j3-specimen", true);
        return () => [
          h(J3ConfirmDialog, { id: "danger", open: true, danger: true }),
          h(J3ConfirmDialog, { id: "busy", open: true, danger: true, loading: true }),
          h(J3ConfirmDialog, { id: "standard", open: true }),
          h(J3Dialog, { id: "plain", open: true, title: "Delete draft?" }, { footer: () => [h(J3Button, () => "Cancel"), h(J3Button, { variant: "danger" }, () => "Delete")] }),
        ];
      },
    }, { attachTo: document.body }).element.parentElement!;
    const look = (id: string, states: ButtonState[] = []) => {
      const { color, background, borderColor } = buttonLook(css, root.querySelector(`#${id} footer > button:last-child`)!, states);
      return { color, background, borderColor };
    };
    const filled = { color: v5("heading"), background: v5("danger-fill"), borderColor: v5("danger-fill-border") };
    const hovered = { color: v5("heading"), background: v5("danger-fill-hover"), borderColor: v5("bright") };
    for (const states of [[], ["active"], ["focus-visible"]] as ButtonState[][]) expect(look("danger", states), `${states}`).toEqual(filled);
    for (const states of [["hover"], ["hover", "active"]] as ButtonState[][]) expect(look("danger", states), `${states}`).toEqual(hovered);
    for (const states of [[], ["hover"], ["active"], ["hover", "active"], ["focus-visible"]] as ButtonState[][]) expect(look("busy", states), `busy ${states}`).toEqual(filled);
    // Every other button keeps its own look: a primary confirm, and a danger button in a plain J3Dialog.
    expect(look("standard").background).toBe("var(--color-action-primary-bg)");
    expect(look("plain")).toEqual({ color: v5("danger"), background: v5("canvas"), borderColor: v5("active") });
    expect(look("plain", ["hover"])).toEqual({ color: v5("danger"), background: v5("hover"), borderColor: v5("active") });
  });
});
