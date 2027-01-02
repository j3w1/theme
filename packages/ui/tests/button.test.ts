import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick, ref } from "vue";
import { J3Button, J3ButtonGroup, J3Cluster, J3Icon, J3IconButton, J3Provider, J3ToggleButton } from "../src/index";

describe("J3Button", () => {
  it("renders each level with its native type and emits one click when enabled", async () => {
    for (const [variant, type] of [
      ["primary", undefined], ["secondary", "submit"], ["tertiary", "reset"], ["danger", undefined],
    ] as const) {
      const wrapper = mount(J3Button, { props: { variant, type }, slots: { default: "Save changes" } });
      const button = wrapper.get("button");
      expect(button.classes(), variant).toEqual(["j3-button", `j3-button--${variant}`]);
      expect(button.text()).toBe("Save changes");
      expect(button.attributes("type")).toBe(type ?? "button");
      await button.trigger("click");
      expect(wrapper.emitted("click"), variant).toHaveLength(1);
      wrapper.unmount();
    }
  });

  it("does not emit click when disabled", async () => {
    const wrapper = mount(J3Button, {
      props: { disabled: true },
      slots: { default: "Locked" },
    });

    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("inherits selectable from J3Provider (off by default) and allows component override", () => {
    const defaultProvider = mount(J3Provider, {
      slots: {
        default: () => h(J3Button, null, { default: () => "Default" }),
      },
    });
    expect(defaultProvider.get("button").attributes("data-j3-selectable")).toBe("false");
    expect(mount(J3Button, { slots: { default: "Alone" } }).get("button").attributes("data-j3-selectable")).toBe("false");
    expect(mount(J3Button, { props: { selectable: true }, slots: { default: "Alone" } }).get("button").attributes("data-j3-selectable")).toBe("true");

    const inherited = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => h(J3Button, null, { default: () => "Inherited" }),
      },
    });
    expect(inherited.get("button").attributes("data-j3-selectable")).toBe("false");

    const overridden = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => h(J3Button, { selectable: "all" }, { default: () => "Override" }),
      },
    });
    expect(overridden.get("button").attributes("data-j3-selectable")).toBe("all");

    const overriddenTrue = mount(J3Provider, {
      props: { selectable: false },
      slots: {
        default: () => h(J3Button, { selectable: true }, { default: () => "Selectable" }),
      },
    });
    expect(overriddenTrue.get("button").attributes("data-j3-selectable")).toBe("true");
  });
});

describe("J3Button levels, loading and icon (C1 row 1)", () => {
  it("is natively disabled, marked aria-disabled, and emits no click", async () => {
    const wrapper = mount(J3Button, { props: { disabled: true }, slots: { default: "Locked" } });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeDefined();
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.attributes("aria-busy")).toBeUndefined();
    button.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(wrapper.emitted("click")).toBeUndefined();
  });

  it("while loading stays focusable, sets aria-busy, draws one 12 px arc and blocks every click", async () => {
    const wrapper = mount(J3Button, { props: { loading: true, type: "submit" }, slots: { default: "Saving" }, attachTo: document.body });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeUndefined();
    expect(button.attributes("aria-busy")).toBe("true");
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.classes()).toContain("j3-button--busy");
    expect(button.text()).toBe("Saving");
    const arcs = button.findAll("svg.j3-button-arc");
    expect(arcs).toHaveLength(1);
    expect(arcs[0].attributes()).toMatchObject({ viewBox: "0 0 12 12", "aria-hidden": "true" });
    expect(arcs[0].get("path").attributes()).toMatchObject({ d: "M6 1.5A4.5 4.5 0 1 1 1.5 6", stroke: "currentColor", "stroke-width": "1.5" });
    button.element.focus();
    expect(document.activeElement).toBe(button.element);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    button.element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(wrapper.emitted("click")).toBeUndefined();

    await wrapper.setProps({ loading: false });
    expect(button.attributes("aria-busy")).toBeUndefined();
    expect(button.attributes("aria-disabled")).toBeUndefined();
    expect(button.find("svg.j3-button-arc").exists()).toBe(false);
    await button.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
    wrapper.unmount();
  });

  it("does not submit its form while loading", () => {
    let submits = 0;
    const form = document.body.appendChild(document.createElement("form"));
    form.addEventListener("submit", event => { submits += 1; event.preventDefault(); });
    const wrapper = mount(J3Button, { props: { type: "submit", loading: true }, slots: { default: "Saving" }, attachTo: form });
    wrapper.get("button").element.click();
    expect(submits).toBe(0);
    wrapper.unmount();
    form.remove();
  });

  it("disabled wins over loading: no arc and no aria-busy", () => {
    const button = mount(J3Button, { props: { loading: true, disabled: true }, slots: { default: "Save" } }).get("button");
    expect(button.find("svg.j3-button-arc").exists()).toBe(false);
    expect(button.attributes("aria-busy")).toBeUndefined();
    expect(button.classes()).not.toContain("j3-button--busy");
  });

  it("defers the busy arc by loadingDelay ms while blocking clicks immediately (#1208)", async () => {
    vi.useFakeTimers();
    const wrapper = mount(J3Button, { props: { loading: true, loadingDelay: 200 }, slots: { default: "Save" }, attachTo: document.body });
    try {
      const button = wrapper.get("button");
      expect(button.attributes("aria-busy")).toBe("true");
      expect(button.attributes("aria-disabled")).toBe("true");
      expect(button.classes()).not.toContain("j3-button--busy");
      expect(button.find("svg.j3-button-arc").exists()).toBe(false);
      await button.trigger("click");
      expect(wrapper.emitted("click")).toBeUndefined();

      // Finish before 200 ms: spinner never flashes.
      vi.advanceTimersByTime(150);
      await nextTick();
      expect(button.find("svg.j3-button-arc").exists()).toBe(false);
      await wrapper.setProps({ loading: false });
      vi.advanceTimersByTime(200);
      await nextTick();
      expect(button.find("svg.j3-button-arc").exists()).toBe(false);

      // Stay loading past 200 ms: spinner appears.
      await wrapper.setProps({ loading: true });
      vi.advanceTimersByTime(200);
      await nextTick();
      expect(button.classes()).toContain("j3-button--busy");
      expect(button.find("svg.j3-button-arc").exists()).toBe(true);
    } finally {
      wrapper.unmount();
      vi.useRealTimers();
    }
  });

  it.each(["true", true])("aria-disabled %s from the app blocks clicks and submits, takes the disabled look and keeps the button focusable", async value => {
    let submits = 0;
    const form = document.body.appendChild(document.createElement("form"));
    form.addEventListener("submit", event => { submits += 1; event.preventDefault(); });
    const wrapper = mount(J3Button, { props: { type: "submit" }, attrs: { "aria-disabled": value }, slots: { default: "Send" }, attachTo: form });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeUndefined();
    expect(button.attributes("aria-disabled")).toBe("true");
    expect(button.classes()).toContain("j3-button--disabled");
    button.element.focus();
    expect(document.activeElement).toBe(button.element);
    // Enter and Space reach a native button as a click.
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    button.element.dispatchEvent(click);
    button.element.click();
    expect(click.defaultPrevented).toBe(true);
    expect(submits).toBe(0);
    expect(wrapper.emitted("click")).toBeUndefined();

    await wrapper.setProps({ "aria-disabled": "false" } as Record<string, unknown>);
    expect(button.classes()).not.toContain("j3-button--disabled");
    button.element.click();
    expect(wrapper.emitted("click")).toHaveLength(1);
    expect(submits).toBe(1);
    wrapper.unmount();
    form.remove();
  });

  it("keeps the app's ariaDisabled on the button after loading ends", async () => {
    const wrapper = mount(J3Button, { props: { loading: true }, attrs: { ariaDisabled: true }, slots: { default: "Save" } });
    await wrapper.setProps({ loading: false });
    expect(wrapper.get("button").attributes("aria-disabled")).toBe("true");
    expect(wrapper.get("button").classes()).toContain("j3-button--disabled");
  });

  it("aria-disabled wins over loading, as disabled does, and reaches an icon button and a toggle", () => {
    const busy = mount(J3Button, { props: { loading: true }, attrs: { "aria-disabled": "true" }, slots: { default: "Save" } }).get("button");
    expect(busy.classes()).not.toContain("j3-button--busy");
    expect(busy.attributes("aria-busy")).toBeUndefined();
    const icon = mount(J3IconButton, { props: { label: "Refresh", icon: "reset" }, attrs: { "aria-disabled": "true" } });
    icon.get("button").element.click();
    expect(icon.get("button").classes()).toContain("j3-button--disabled");
    expect(icon.emitted("click")).toBeUndefined();
    const toggle = mount(J3ToggleButton, { props: { label: "Wrap", modelValue: false }, attrs: { "aria-disabled": "true" } });
    toggle.get("button").element.click();
    expect(toggle.get("button").classes()).toContain("j3-button--disabled");
    expect(toggle.emitted("update:modelValue")).toBeUndefined();
  });

  it("draws its icon prop as a 16 px J3Icon before the label, and 18 px (primary 20 px) when it has no label", () => {
    const labelled = mount(J3Button, { props: { icon: "save" }, slots: { default: "Save" } });
    const icon = labelled.getComponent(J3Icon);
    expect(icon.props()).toMatchObject({ name: "save", size: 16 });
    expect(labelled.findAll(".j3-button-label")).toHaveLength(1);
    const label = labelled.get("button > span.j3-button-label");
    expect(label.element.firstElementChild).toBe(icon.element);
    expect(label.get(".j3-icon").element).toBe(icon.element);
    expect(label.text()).toBe("Save");
    expect(labelled.get("button").classes()).not.toContain("j3-button--icon-only");

    const only = mount(J3Button, { props: { icon: "save" }, attrs: { "aria-label": "Save" } });
    expect(only.get("button").classes()).toContain("j3-button--icon-only");
    expect(only.get("button").attributes("aria-label")).toBe("Save");
    expect(only.getComponent(J3Icon).props("size")).toBe(18);
    const primary = mount(J3Button, { props: { icon: "save", variant: "primary" }, attrs: { "aria-label": "Save" } });
    expect(primary.getComponent(J3Icon).props("size")).toBe(20);
    // J3Icon draws with currentColor; the button sets the colour.
    expect(only.get("svg.j3-icon-glyph").attributes("stroke")).toBe("currentColor");
    expect(only.get("svg.j3-icon-glyph").attributes("stroke-width")).toBe("1.8");
  });

  it("puts the icon slot before the label in place of the icon prop", () => {
    const wrapper = mount(J3Button, { props: { icon: "save" }, slots: { default: "Export", icon: () => h("svg", { class: "own-icon" }) } });
    expect(wrapper.findComponent(J3Icon).exists()).toBe(false);
    expect(wrapper.get("button > span.j3-button-label").element.firstElementChild?.classList.contains("own-icon")).toBe(true);
  });

  it("draws the mark slot first, then the icon, then the text; a mark alone is icon-only", () => {
    const mark = () => h("svg", { class: "own-mark" });
    const wrapper = mount(J3Button, { props: { icon: "save" }, slots: { default: () => h("b", "Send"), mark } });
    const label = wrapper.get("button > span.j3-button-label");
    expect([...label.element.children].map(child => child.getAttribute("class") ?? child.tagName)).toEqual(["own-mark", expect.stringContaining("j3-icon"), "B"]);
    expect(wrapper.get("button").classes()).not.toContain("j3-button--icon-only");
    const only = mount(J3Button, { slots: { mark }, attrs: { "aria-label": "Send to North" } });
    expect(only.get("button").classes()).toContain("j3-button--icon-only");
    expect(only.get("button > span.j3-button-label").element.firstElementChild?.classList.contains("own-mark")).toBe(true);
  });

  it("exposes focus()", () => {
    const wrapper = mount(J3Button, { slots: { default: "Focus me" }, attachTo: document.body });
    (wrapper.vm as unknown as { focus(): void }).focus();
    expect(document.activeElement).toBe(wrapper.get("button").element);
    wrapper.unmount();
  });

  it("renders on the server without a window or document, with the same markup and no comments for unset parts", async () => {
    const render = (props: Record<string, unknown>, label?: string) =>
      renderToString(createSSRApp({ render: () => h(J3Button, props, label === undefined ? undefined : () => label) }));
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    try {
      expect(await render({}, "Save")).toBe('<button type="button" class="j3-button j3-button--secondary" data-j3-selectable="false"><span class="j3-button-label"><!--[-->Save<!--]--></span></button>');
      expect(await render({ variant: "primary", loading: true }, "Save")).toBe(
        '<button type="button" class="j3-button j3-button--primary j3-button--busy" data-j3-selectable="false" aria-disabled="true" aria-busy="true"><span class="j3-button-label"><!--[-->Save<!--]--></span>'
        + '<svg class="j3-button-arc" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 1.5A4.5 4.5 0 1 1 1.5 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path></svg></button>');
      const icon = await render({ icon: "save", disabled: true }, "Save");
      expect(icon).toMatch(/^<button type="button" disabled class="j3-button j3-button--secondary" data-j3-selectable="false" aria-disabled="true"><span class="j3-button-label"><span class="j3-icon" [^>]*style="width:16px;height:16px;"[^>]*><svg [^>]*><path d="[^"]+"><\/path><\/svg><\/span><!--\[-->Save<!--\]--><\/span><\/button>$/);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("J3Button label (A78)", () => {
  it("keeps an icon-only button's icon inside the label and the busy arc after it", () => {
    const button = mount(J3Button, { props: { icon: "save", loading: true }, attrs: { "aria-label": "Save" } });
    const label = button.get("button > span.j3-button-label");
    expect(label.element.firstElementChild).toBe(button.getComponent(J3Icon).element);
    expect(label.element.nextElementSibling).toBe(button.get("button > svg.j3-button-arc").element);
  });

  it("gives grouped text its own box inside the label, and only in a group (#430 reviews a3, a4)", async () => {
    const lone = mount(J3Button, { props: { icon: "save" }, slots: { default: () => "Save" } });
    expect(lone.find(".j3-button-text").exists()).toBe(false);
    expect(lone.get("button > span.j3-button-label").text()).toBe("Save");
    const row = mount(J3ButtonGroup, { props: { label: "Row" }, slots: { default: () => h(J3Button, { icon: "save" }, () => "Save") } });
    const label = row.get("button > span.j3-button-label");
    expect([...label.element.children].map(child => child.getAttribute("class") ?? "")).toEqual([expect.stringContaining("j3-icon"), "j3-button-text"]);
    expect(label.get(":scope > span.j3-button-text").text()).toBe("Save");
    const rule = readUiStyles().match(/\n  \.j3-button-group > \.j3-button > \.j3-button-label > \.j3-button-text \{([^}]+)\}/)?.[1];
    expect(rule).toContain("min-width: 0;");
    expect(rule).toContain("overflow: hidden;");
    expect(rule).toContain("text-overflow: ellipsis;");
  });

  it("inherits the button line, centres the content and clips it like v1.38", () => {
    const block = readUiStyles().match(/\n  \.j3-button > \.j3-button-label \{([^}]+)\}/)?.[1];
    expect(block).toBeDefined();
    expect(block).toContain("display: inline-flex;");
    expect(block).toContain("align-items: center;");
    expect(block).toContain("justify-content: center;");
    expect(block).toContain("gap: var(--v5-size-control-icon-gap);");
    expect(block).toContain("vertical-align: middle;");
    expect(block).toContain("line-height: inherit;");
    expect(block).toContain("max-width: 100%;");
    expect(block).toContain("white-space: pre;");
    expect(block).toContain("overflow: hidden;");
    expect(block).toContain("text-overflow: ellipsis;");
  });
});

describe("J3ButtonGroup member height (#433)", () => {
  it("keeps grouped labelled buttons at the control height less the frame, with no vertical padding, as v1.38 does at every text scale", () => {
    const block = readUiStyles().match(/\n  \.j3-button-group > \.j3-button:not\(\.j3-button--icon-only\) \{([^}]+)\}/)?.[1];
    expect(block).toBeDefined();
    const inside = "calc(var(--density-control-height, var(--v5-size-control-height)) - 2 * var(--v5-size-hair))";
    const declarations = block!.split(";").map(d => d.trim()).filter(Boolean);
    expect(declarations).toContain(`height: ${inside}`);
    expect(declarations).toContain(`min-height: ${inside}`);
    expect(declarations).toContain("padding-block: 0");
    expect(declarations.filter(d => /^(height|min-height|padding|padding-block|padding-top|padding-bottom):/.test(d))).toHaveLength(3);
  });

  it("matches v1.38's grouped member values: white-space normal, isolated pressed toggles and the initial outline width at rest (A106, A107)", () => {
    const css = readUiStyles();
    const rule = (selector: string) => css.match(new RegExp(`\\n  ${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]+)\\}`))?.[1]
      ?.split(";").map(d => d.trim()).filter(Boolean);
    expect(rule(".j3-button-group > .j3-button")).toEqual(["border: 0", "min-width: 0", "white-space: normal"]);
    expect(rule(".j3-button-group > .j3-button[aria-pressed]")).toEqual(["isolation: isolate"]);
    expect(rule(".j3-button-group > .j3-button:not(:focus-visible)")).toEqual(["outline-width: medium"]);
  });
});

describe("J3Button row look (A18 B1)", () => {
  class Recorder {
    static live = new Set<Recorder>();
    static made = 0;
    constructor(public callback: unknown) { Recorder.made += 1; Recorder.live.add(this); }
    observe(): void {}
    unobserve(): void {}
    disconnect(): void { Recorder.live.delete(this); }
  }

  it("shares one ResizeObserver and one MutationObserver per row container and disconnects them with its last button", async () => {
    Recorder.live.clear();
    Recorder.made = 0;
    vi.stubGlobal("ResizeObserver", class extends Recorder {});
    vi.stubGlobal("MutationObserver", class extends Recorder {});
    try {
      const shown = ref(true);
      const wrapper = mount(() => h(J3Cluster, null, () => [
        h(J3Button, null, () => "One"),
        h(J3Button, null, () => "Two"),
        h(J3Button, null, () => "Three"),
        shown.value ? h(J3Button, null, () => "Four") : null,
      ]), { attachTo: document.body });
      expect(Recorder.made).toBe(2);
      expect(Recorder.live.size).toBe(2);
      shown.value = false;
      await nextTick();
      expect(Recorder.live.size).toBe(2);
      wrapper.unmount();
      expect(Recorder.live.size).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("warns in development when an icon-only button has no accessible name, and not when it has one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const named = (text: unknown) => String(text).includes("J3Button: an icon-only button needs an accessible name");
    try {
      mount(J3Button, { props: { icon: "save" } });
      mount(J3Button, { props: { icon: "save" }, slots: { icon: () => h("svg") } });
      expect(warn.mock.calls.filter(([text]) => named(text))).toHaveLength(2);
      warn.mockClear();
      for (const attrs of [{ "aria-label": "Save" }, { "aria-labelledby": "save-label" }, { title: "Save" }]) {
        mount(J3Button, { props: { icon: "save" }, attrs });
      }
      mount(J3Button, { props: { icon: "save" }, slots: { default: "Save" } });
      expect(warn.mock.calls.filter(([text]) => named(text))).toEqual([]);
    } finally {
      warn.mockRestore();
    }
  });

  it("never marks a row on the server", async () => {
    const html = await renderToString(createSSRApp({ render: () => h(J3Cluster, null, () => [h(J3Button, null, () => "One"), h(J3Button, null, () => "Two")]) }));
    expect(html).not.toContain("data-j3-in-row");
    expect(html.match(/<button /g)).toHaveLength(2);
  });

  it("pins J3Button's line-height to v1.38's 1.692308rem * 0.8125 (D-061)", () => {
    const css = readUiStyles();
    const start = css.indexOf("\n  .j3-button {");
    expect(start).toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf("}", start));
    expect(block).toContain("line-height: 1.37500025rem;");
  });

  it("gets its text without spaces around it in every kit component (#863)", () => {
    // Vue keeps one space where text stands on its own line, and the label shows spaces (white-space: pre, as v1.38).
    const dir = path.resolve(__dirname, "../src/components");
    const padded: string[] = [];
    let buttons = 0;
    for (const file of readdirSync(dir).filter((name) => name.endsWith(".vue"))) {
      const source = readFileSync(path.join(dir, file), "utf8");
      for (const [, body] of source.matchAll(/<J3Button\b(?:"[^"]*"|[^">])*(?<!\/)>(.*?)<\/J3Button>/gs)) {
        buttons += 1;
        if (/^\s+[^\s<]|[^\s>]\s+$/.test(body!)) padded.push(`${file}: ${body!.trim()}`);
      }
    }
    expect(buttons).toBeGreaterThan(20);
    expect(padded).toEqual([]);
  });
});
