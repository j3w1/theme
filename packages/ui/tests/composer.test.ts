import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it, vi } from "vitest";
import UI, { J3Button, J3Composer, J3Provider, components } from "../src/index";

describe("J3Composer", () => {
  it("is exported from @j3w1/ui and registered globally by the plugin", () => {
    expect(J3Composer).toBeDefined();
    expect(components.J3Composer).toBe(J3Composer);
    const app = createSSRApp({ template: "<div />" });
    app.use(UI);
    expect(app.component("J3Composer")).toBe(J3Composer);
  });

  it("renders all 4 inventory states: Empty · mic, Typing · send, Sending, Disabled (38%)", async () => {
    // 1. Empty · mic
    const empty = mount(J3Composer, {
      props: { modelValue: "", emoji: true, attach: true, camera: true, voice: true },
    });
    expect(empty.classes()).toContain("j3-composer");
    expect(empty.attributes("data-j3-cmp")).toBe("J3Composer");
    expect(empty.find(".j3-composer-emoji").attributes("aria-label")).toBe("Emoji");
    expect(empty.find(".j3-composer-attach").attributes("aria-label")).toBe("Attach file");
    expect(empty.find(".j3-composer-camera").attributes("aria-label")).toBe("Camera");
    const micBtn = empty.find(".j3-composer-send");
    expect(micBtn.classes()).toContain("j3-composer-send--mic");
    expect(micBtn.attributes("aria-label")).toBe("Record voice message");
    expect(micBtn.attributes("disabled")).toBeUndefined();
    await micBtn.trigger("click");
    expect(empty.emitted("record")).toHaveLength(1);
    expect(empty.emitted("send")).toBeUndefined();

    // 2. Typing · send
    const typing = mount(J3Composer, {
      props: { modelValue: "Las cajas salen hoy.", emoji: true, attach: true, camera: true, voice: true },
    });
    expect(typing.find(".j3-composer-camera").exists()).toBe(false);
    const sendBtn = typing.find(".j3-composer-send");
    expect(sendBtn.classes()).not.toContain("j3-composer-send--mic");
    expect(sendBtn.attributes("aria-label")).toBe("Send");
    expect(sendBtn.attributes("disabled")).toBeUndefined();
    await sendBtn.trigger("click");
    expect(typing.emitted("send")).toEqual([["Las cajas salen hoy."]]);
    expect(typing.emitted("record")).toBeUndefined();
    // Caller owns clearing modelValue
    expect(typing.find("textarea").element.value).toBe("Las cajas salen hoy.");

    // 3. Sending (loading)
    const sending = mount(J3Composer, {
      props: { modelValue: "Las cajas salen hoy.", loading: true, attach: true },
    });
    expect(sending.find(".j3-composer-camera").exists()).toBe(false);
    expect(sending.find("textarea").attributes("readonly")).toBeDefined();
    const busyBtn = sending.find(".j3-composer-send");
    expect(busyBtn.attributes("aria-busy")).toBe("true");
    expect(busyBtn.attributes("aria-label")).toBe("Send");
    await busyBtn.trigger("click");
    expect(sending.emitted("send")).toBeUndefined();

    // 4. Disabled (38%)
    const disabled = mount(J3Composer, {
      props: { modelValue: "", disabled: true, attach: true, voice: true },
    });
    expect(disabled.classes()).toContain("j3-composer--disabled");
    expect(disabled.find("textarea").attributes("disabled")).toBeDefined();
    expect(disabled.find(".j3-composer-emoji").attributes("disabled")).toBeDefined();
    expect(disabled.find(".j3-composer-attach").attributes("disabled")).toBeDefined();
    expect(disabled.find(".j3-composer-camera").attributes("disabled")).toBeDefined();
    expect(disabled.find(".j3-composer-send").attributes("disabled")).toBeDefined();
    await disabled.find(".j3-composer-send").trigger("click");
    expect(disabled.emitted("record")).toBeUndefined();
    expect(disabled.emitted("send")).toBeUndefined();
  });

  it("disables Send when voice is false and draft is empty or whitespace-only", async () => {
    const wrapper = mount(J3Composer, {
      props: { modelValue: "   ", voice: false },
    });
    const sendBtn = wrapper.find(".j3-composer-send");
    expect(sendBtn.attributes("aria-label")).toBe("Send");
    expect(sendBtn.attributes("disabled")).toBeDefined();

    await wrapper.setProps({ modelValue: "Ready" });
    expect(sendBtn.attributes("disabled")).toBeUndefined();
  });

  it("sends on Enter (including on phones, Jobs ruling 3), inserts newline on Shift+Enter, and ignores IME composing", async () => {
    const wrapper = mount(J3Composer, {
      props: { modelValue: "Confirm batch 14" },
    });
    const ta = wrapper.find("textarea");
    expect(ta.attributes("enterkeyhint")).toBe("send");

    // Plain Enter sends and prevents default
    const enterEvent = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    ta.element.dispatchEvent(enterEvent);
    expect(enterEvent.defaultPrevented).toBe(true);
    expect(wrapper.emitted("send")).toEqual([["Confirm batch 14"]]);

    // Shift+Enter does NOT prevent default or send
    const shiftEnter = new KeyboardEvent("keydown", { key: "Enter", shiftKey: true, cancelable: true });
    ta.element.dispatchEvent(shiftEnter);
    expect(shiftEnter.defaultPrevented).toBe(false);
    expect(wrapper.emitted("send")).toHaveLength(1);

    // IME composing Enter does NOT prevent default or send
    const composingEnter = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, cancelable: true });
    ta.element.dispatchEvent(composingEnter);
    expect(composingEnter.defaultPrevented).toBe(false);
    expect(wrapper.emitted("send")).toHaveLength(1);

    // Whitespace-only draft never sends on Enter
    await wrapper.setProps({ modelValue: "   \n  " });
    const emptyEnter = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    ta.element.dispatchEvent(emptyEnter);
    expect(emptyEnter.defaultPrevented).toBe(true);
    expect(wrapper.emitted("send")).toHaveLength(1);

    // Readonly blocks Enter send
    await wrapper.setProps({ modelValue: "Locked draft", readonly: true });
    const roEnter = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    ta.element.dispatchEvent(roEnter);
    expect(wrapper.emitted("send")).toHaveLength(1);
  });

  it("emits update:modelValue on input, emits toolbar events, supports actions slot, and renders state labels", async () => {
    const wrapper = mount(J3Composer, {
      props: {
        modelValue: "",
        label: "Reply",
        placeholder: "Write a reply",
        state: "proposed",
        lang: "es",
      },
      slots: {
        actions: () => h(J3Button, { variant: "tertiary", "aria-label": "Template" }, () => "T"),
      },
    });
    expect(wrapper.attributes("data-state")).toBe("proposed");
    expect(wrapper.find(".j3-composer-state").text()).toBe("Agent-proposed draft");
    const ta = wrapper.find("textarea");
    expect(ta.attributes("aria-label")).toBe("Reply");
    expect(ta.attributes("placeholder")).toBe("Write a reply");
    expect(ta.attributes("lang")).toBe("es");

    await wrapper.find(".j3-composer-emoji").trigger("click");
    await wrapper.find(".j3-composer-attach").trigger("click");
    await wrapper.find(".j3-composer-camera").trigger("click");
    expect(wrapper.emitted("emoji")).toHaveLength(1);
    expect(wrapper.emitted("attach")).toHaveLength(1);
    expect(wrapper.emitted("camera")).toHaveLength(1);
    expect(wrapper.find('[aria-label="Template"]').exists()).toBe(true);

    await ta.setValue("Hola");
    expect(wrapper.emitted("update:modelValue")).toEqual([["Hola"]]);
    expect(wrapper.find(".j3-composer-camera").exists()).toBe(false);

    for (const [state, text] of [
      ["draft", "Draft"],
      ["approved", "Approved"],
      ["held", "On hold"],
      ["custom", "custom"],
    ] as const) {
      await wrapper.setProps({ state });
      expect(wrapper.find(".j3-composer-state").text()).toBe(text);
    }
  });

  it("hides optional buttons when emoji/attach/camera are false, exposes focus(), and supports auto-grow fallback", async () => {
    const origSupports = globalThis.CSS?.supports;
    vi.stubGlobal("CSS", { supports: () => false });
    try {
      const wrapper = mount(J3Composer, {
        props: { modelValue: "Line 1", emoji: false, attach: false, camera: false },
        attachTo: document.body,
      });
      expect(wrapper.find(".j3-composer-emoji").exists()).toBe(false);
      expect(wrapper.find(".j3-composer-attach").exists()).toBe(false);
      expect(wrapper.find(".j3-composer-camera").exists()).toBe(false);

      const ta = wrapper.find("textarea").element;
      Object.defineProperty(ta, "scrollHeight", { configurable: true, value: 96 });
      await wrapper.setProps({ modelValue: "Line 1\nLine 2\nLine 3" });
      await nextTick();
      expect(ta.style.height).toBe("96px");

      (wrapper.vm as unknown as { focus: () => void }).focus();
      expect(document.activeElement).toBe(ta);
      wrapper.unmount();
    } finally {
      if (origSupports) {
        vi.stubGlobal("CSS", { supports: origSupports });
      } else {
        vi.unstubAllGlobals();
      }
    }
  });

  it("renders cleanly under SSR with J3ScrollArea wrapper and selectable semantics", async () => {
    const app = createSSRApp(
      defineComponent({
        render: () =>
          h(J3Provider, null, () =>
            h(J3Composer, {
              modelValue: "Las cajas salen hoy.",
              label: "Reply",
              state: "draft",
              selectable: false,
            }),
          ),
      }),
    );
    app.use(UI);
    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3Composer"');
    expect(html).toContain('data-j3-selectable="false"');
    expect(html).toContain("Draft");
    expect(html).toContain("Las cajas salen hoy.");
  });
});

describe("Composer interaction boundaries", () => {
  it("leaves composition and repeated Enter events to the editor", async () => {
    const wrapper = mount(J3Composer, { props: { modelValue: "待つ" } });
    const area = wrapper.get("textarea");
    await area.trigger("compositionstart");
    await area.trigger("keydown", { key: "Enter", ctrlKey: true });
    await area.trigger("compositionend");
    const enter = new KeyboardEvent("keydown", { key: "Enter", cancelable: true, metaKey: true });
    Object.defineProperty(enter, "keyCode", { value: 229 });
    area.element.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    await area.trigger("keydown", { key: "Enter", repeat: true });
    expect(wrapper.emitted("send")).toBeUndefined();
    wrapper.unmount();
  });

  it.each([true, false])("sends a trimmed draft once when the caller accepts=%s", async accepted => {
    const value = ref("");
    const sent: string[] = [];
    const wrapper = mount(defineComponent({
      setup: () => () => h(J3Composer, {
        modelValue: value.value, modelModifiers: { trim: true },
        "onUpdate:modelValue": (text: string) => { value.value = text; },
        onSend: (text: string) => { sent.push(text); if (accepted) value.value = ""; },
      }),
    }));
    const area = wrapper.get("textarea");
    area.element.value = " first ";
    await area.trigger("input");
    expect(value.value).toBe("first");
    await area.trigger("keydown", { key: "Enter" });
    await area.trigger("keydown", { key: "Enter" });
    expect(sent).toEqual(["first"]);
    expect(area.element.value).toBe(accepted ? "" : "first");
    area.element.value = "next";
    await area.trigger("input");
    await wrapper.get(".j3-composer-send").trigger("click");
    expect(sent).toEqual(["first", "next"]);
    wrapper.unmount();
  });

  it("blocks simultaneous click and Enter submissions of the same draft", async () => {
    const wrapper = mount(J3Composer, { props: { modelValue: "once" } });
    wrapper.get(".j3-composer-send").element.dispatchEvent(new MouseEvent("click"));
    await wrapper.get("textarea").trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("send")).toEqual([["once"]]);
    wrapper.unmount();
  });

  it.each(["disabled", "readonly", "loading"])("locks slotted actions when %s", flag => {
    const wrapper = mount(J3Composer, { props: { [flag]: true }, slots: { actions: () => h("button", { id: "extra" }) } });
    expect(wrapper.get("#extra").element.closest("[inert]")).not.toBeNull();
    wrapper.unmount();
  });

  it("blocks the built-in actions while sending without fading them", async () => {
    const wrapper = mount(J3Composer, { props: { loading: true } });
    for (const name of ["emoji", "attach"]) {
      const button = wrapper.get(`.j3-composer-${name}`);
      expect(button.attributes("disabled")).toBeUndefined();
      expect(button.element.hasAttribute("inert")).toBe(true);
    }
    await wrapper.setProps({ loading: false, readonly: true });
    expect(wrapper.get(".j3-composer-attach").attributes("disabled")).toBeDefined();
    wrapper.unmount();
  });

  it("embeds the scroll viewport outside the tab order", () => {
    const wrapper = mount(J3Composer, { props: { modelValue: "long\n".repeat(50) } });
    expect(wrapper.get(".j3-scroll-area-viewport").attributes("tabindex")).toBe("-1");
    wrapper.unmount();
  });

  it("remeasures fallback height when the textarea width changes", async () => {
    const observers = new Map<Element, ResizeObserverCallback>();
    vi.stubGlobal("CSS", { supports: () => false });
    vi.stubGlobal("ResizeObserver", class {
      constructor(private callback: ResizeObserverCallback) {}
      observe(el: Element) { observers.set(el, this.callback); }
      unobserve(el: Element) { observers.delete(el); }
      disconnect() { for (const [el, fn] of observers) if (fn === this.callback) observers.delete(el); }
    });
    try {
      const wrapper = mount(J3Composer);
      const el = wrapper.get("textarea").element;
      Object.defineProperty(el, "scrollHeight", { configurable: true, value: 124 });
      observers.get(el)?.([{ target: el, contentRect: new DOMRect(0, 0, 120, 38), borderBoxSize: [], contentBoxSize: [], devicePixelContentBoxSize: [] }], {} as ResizeObserver);
      await nextTick();
      expect(el.style.height).toBe("124px");
      wrapper.unmount();
      expect(observers.has(el)).toBe(false);
    } finally { vi.unstubAllGlobals(); }
  });
});

// These callers all bind v-model.lazy, which the composer ignores: held-back text was lost or reached another chat.
describe("Composer drafts and locks", () => {
  const LOCKS = ["readonly", "loading", "disabled"];

  function composer() {
    const text = ref(""), locked = ref<Record<string, boolean>>({}), sent: string[] = [];
    const wrapper = mount(defineComponent({
      components: { J3Composer },
      setup: () => ({ text, locked, onSend: (value: string) => { sent.push(value); text.value = ""; } }),
      template: '<J3Composer v-bind="locked" v-model.lazy="text" @send="onSend" />',
    }));
    return { wrapper, text, locked, sent, area: wrapper.get("textarea") };
  }

  /** Two chats, each with its own draft; the lock stands before v-model, the order that once lost text. */
  function chats(flag: string, keyed: boolean) {
    const drafts = ref<Record<string, string>>({ a: "", b: "" }), chat = ref("a"), locked = ref(false), sent: string[] = [];
    const wrapper = mount(defineComponent({
      components: { J3Composer },
      setup: () => ({ drafts, chat, locked, onSend: (value: string) => { sent.push(`${chat.value}:${value}`); } }),
      template: `<J3Composer ${keyed ? ':key="chat"' : ""} :${flag}="locked" v-model.lazy="drafts[chat]" @send="onSend" />`,
    }), { attachTo: document.body });
    return { wrapper, drafts, chat, locked, sent };
  }

  it("gives the app every edit at once and emits nothing more when the field is left", async () => {
    const wrapper = mount(J3Composer, { props: { modelValue: "", modelModifiers: { lazy: true } as Record<string, boolean> } });
    const area = wrapper.get("textarea");
    area.element.value = "note";
    await area.trigger("input");
    expect(wrapper.emitted("update:modelValue")).toEqual([["note"]]);
    await area.trigger("change");
    await area.trigger("blur");
    expect(wrapper.emitted("update:modelValue")).toEqual([["note"]]);
    wrapper.unmount();
  });

  it("sends the same text again after the caller cleared the first one", async () => {
    const { wrapper, text, sent, area } = composer();
    area.element.value = "OK";
    await area.trigger("input");
    await area.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(text.value).toBe("");
    text.value = "OK";
    await nextTick();
    expect(wrapper.get(".j3-composer-send").attributes("disabled")).toBeUndefined();
    await area.trigger("keydown", { key: "Enter" });
    expect(sent).toEqual(["OK", "OK"]);
    wrapper.unmount();
  });

  it.each(LOCKS)("keeps typed text through a %s lock and a blur", async flag => {
    const { wrapper, text, locked, area } = composer();
    area.element.value = "unsent";
    await area.trigger("input");
    locked.value = { [flag]: true };
    await nextTick();
    await area.trigger("change");
    await area.trigger("blur");
    expect(text.value).toBe("unsent");
    expect(area.element.value).toBe("unsent");
    locked.value = {};
    await nextTick();
    await area.trigger("blur");
    expect(text.value).toBe("unsent");
    expect(area.element.value).toBe("unsent");
    wrapper.unmount();
  });

  it.each(LOCKS.flatMap(flag => [[flag, true, true], [flag, true, false], [flag, false, true], [flag, false, false]] as const))(
    "keeps text in its own chat when %s arrives with a switch (keyed=%s, same update=%s)", async (flag, keyed, together) => {
      const { wrapper, drafts, chat, locked, sent } = chats(flag, keyed);
      const first = wrapper.get("textarea").element;
      first.focus();
      first.value = "for A";
      await wrapper.get("textarea").trigger("input");
      locked.value = true;
      if (!together) await nextTick();
      chat.value = "b";
      await nextTick();
      // Chromium fires these on a focused field while it is being removed.
      first.dispatchEvent(new Event("change"));
      first.dispatchEvent(new FocusEvent("blur"));
      locked.value = false;
      await nextTick();
      expect(wrapper.get("textarea").element.value).toBe("");
      await wrapper.get("textarea").trigger("keydown", { key: "Enter" });
      expect(sent).toEqual([]);
      expect(drafts.value).toEqual({ a: "for A", b: "" });
      wrapper.unmount();
    });

  it("keeps text in its own chat when a focused, keyed composer is replaced without a lock", async () => {
    const { wrapper, drafts, chat, sent } = chats("readonly", true);
    const first = wrapper.get("textarea").element;
    first.focus();
    first.value = "for A";
    await wrapper.get("textarea").trigger("input");
    chat.value = "b";
    await nextTick();
    first.dispatchEvent(new Event("change"));
    first.dispatchEvent(new FocusEvent("blur"));
    await nextTick();
    expect(drafts.value).toEqual({ a: "for A", b: "" });
    await wrapper.get("textarea").trigger("keydown", { key: "Enter" });
    expect(sent).toEqual([]);
    wrapper.unmount();
  });

  it.each(LOCKS)("keeps the app's new text when it arrives together with a %s lock", async flag => {
    const { wrapper, drafts, locked, sent } = chats(flag, false);
    const area = wrapper.get("textarea");
    area.element.value = "half typed";
    await area.trigger("input");
    drafts.value.a = "proposal";
    locked.value = true;
    await nextTick();
    expect(drafts.value.a).toBe("proposal");
    expect(area.element.value).toBe("proposal");
    locked.value = false;
    await nextTick();
    await area.trigger("keydown", { key: "Enter" });
    expect(sent).toEqual(["a:proposal"]);
    wrapper.unmount();
  });

  it("keeps text from an unfinished composition when a lock arrives, and sends nothing", async () => {
    const { wrapper, text, locked, sent, area } = composer();
    await area.trigger("compositionstart");
    area.element.value = "にほ";
    await area.trigger("input");
    locked.value = { readonly: true };
    await nextTick();
    await area.trigger("compositionend");
    await area.trigger("keydown", { key: "Enter", keyCode: 229 });
    await area.trigger("keydown", { key: "Enter" });
    expect(sent).toEqual([]);
    expect(text.value).toBe("にほ");
    expect(area.element.value).toBe("にほ");
    wrapper.unmount();
  });

  it("does not bring sent text back when sending locks the composer", async () => {
    const { wrapper, text, locked, sent, area } = composer();
    area.element.value = "OK";
    await area.trigger("input");
    await area.trigger("keydown", { key: "Enter" });
    locked.value = { loading: true };
    await nextTick();
    locked.value = {};
    await nextTick();
    await area.trigger("keydown", { key: "Enter" });
    expect(sent).toEqual(["OK"]);
    expect(text.value).toBe("");
    expect(area.element.value).toBe("");
    wrapper.unmount();
  });

  it("ignores a held Enter on the primary button", async () => {
    const wrapper = mount(J3Composer, { props: { modelValue: "hi" } });
    const button = wrapper.get(".j3-composer-send").element;
    const press = (repeat: boolean, key = "Enter") => {
      const event = new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true });
      button.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(press(false)).toBe(false);
    expect(press(true)).toBe(true);
    expect(press(true, "Tab")).toBe(false);
    wrapper.unmount();
  });

  // happy-dom matches :disabled on the element's own attribute only; chat-row.spec.mjs proves the button itself.
  it.each(["disabled", "readonly", "loading"])("disables the slotted actions' fieldset when %s", async flag => {
    const wrapper = mount(J3Composer, { props: { [flag]: true }, slots: { actions: () => h("button", { id: "extra", type: "submit" }) } });
    const fieldset = wrapper.get("#extra").element.closest("fieldset")!;
    expect(fieldset.hasAttribute("disabled")).toBe(true);
    await wrapper.setProps({ [flag]: false });
    expect(fieldset.hasAttribute("disabled")).toBe(false);
    expect(fieldset.getAttribute("role")).toBe("presentation");
    wrapper.unmount();
  });
});
