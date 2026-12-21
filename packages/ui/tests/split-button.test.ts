import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { mount, enableAutoUnmount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { J3Popover, J3Provider, J3SplitButton, type J3SplitButtonOption } from "../src/index";
import paths from "../src/icons/paths.json";
import { readUiStyles } from "./helpers/styles";

enableAutoUnmount(afterEach);

const rect = (top: number, left: number, height = 24, width = 80) => ({
  top, left, height, width, bottom: top + height, right: left + width,
});
let openPopovers: Set<Element>;

beforeEach(() => {
  openPopovers = new Set();
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return openPopovers.has(this);
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { openPopovers.add(this); },
    hidePopover(this: HTMLElement) { openPopovers.delete(this); },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 120, 160) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("renders both halves with accessible names, menu attributes and 8x5 chevron", () => {
  const wrapper = mount(J3SplitButton, {
    props: { label: "Sync now", options: ["From a date", "Full history"] },
  });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3SplitButton");
  expect(wrapper.attributes("data-variant")).toBe("primary");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");

  const buttons = wrapper.findAll("button");
  expect(buttons).toHaveLength(2);
  const [main, trigger] = buttons;
  expect(main.attributes()).toMatchObject({ type: "button", "aria-label": "Sync now" });
  expect(main.text()).toBe("Sync now");
  expect(main.classes()).toContain("j3-button--primary");

  expect(trigger.attributes()).toMatchObject({
    type: "button",
    "aria-label": "More actions",
    "aria-haspopup": "menu",
    "aria-expanded": "false",
  });
  const svg = trigger.get("svg.j3-split-button-chevron");
  expect(svg.attributes("width")).toBe("8");
  expect(svg.attributes("height")).toBe("5");
  expect(svg.attributes("viewBox")).toBe("0 0 8 5");
});

it("falls back to Run action aria-label when label is omitted and supports outline and danger variants", () => {
  const outline = mount(J3SplitButton, { props: { variant: "outline" } });
  expect(outline.classes()).toContain("j3-split-button--outline");
  expect(outline.attributes("data-variant")).toBe("outline");
  const [mainOutline] = outline.findAll("button");
  expect(mainOutline.attributes("aria-label")).toBe("Run action");
  expect(mainOutline.classes()).toContain("j3-button--secondary");

  const danger = mount(J3SplitButton, { props: { label: "Delete", variant: "danger" } });
  expect(danger.attributes("data-variant")).toBe("danger");
  expect(danger.findAll("button")[0].classes()).toContain("j3-button--danger");
});

it("emits click from the main half only when enabled and not loading", async () => {
  const wrapper = mount(J3SplitButton, { props: { label: "Sync now" } });
  const [main, trigger] = wrapper.findAll("button");

  await main.trigger("click");
  expect(wrapper.emitted("click")).toHaveLength(1);
  expect(wrapper.emitted("click")![0][0]).toBeInstanceOf(Event);

  await trigger.trigger("click");
  expect(wrapper.emitted("click")).toHaveLength(1);

  await wrapper.setProps({ disabled: true });
  expect(main.attributes("disabled")).toBeDefined();
  expect(trigger.attributes("disabled")).toBeDefined();
  await main.trigger("click");
  expect(wrapper.emitted("click")).toHaveLength(1);

  await wrapper.setProps({ disabled: false, loading: true });
  expect(main.attributes("disabled")).toBeUndefined();
  expect(main.attributes("aria-busy")).toBe("true");
  expect(main.attributes("aria-disabled")).toBe("true");
  expect(main.find("svg.j3-button-arc").exists()).toBe(true);
  expect(trigger.attributes("disabled")).toBeDefined();
  await main.trigger("click");
  expect(wrapper.emitted("click")).toHaveLength(1);
});

it("supports icon, iconOnly fallback to play, and custom icon slot", () => {
  const withFallback = mount(J3SplitButton, {
    props: { label: "Run job", iconOnly: true, variant: "outline" },
  });
  const main = withFallback.findAll("button")[0];
  expect(main.classes()).toContain("j3-button--icon-only");
  expect(main.attributes("aria-label")).toBe("Run job");
  expect(main.text()).toBe("");
  expect(main.get("path").attributes("d")).toBe(paths.play);

  const withIcon = mount(J3SplitButton, {
    props: { label: "Rotate", icon: "rotate", iconOnly: true, variant: "outline" },
  });
  expect(withIcon.findAll("button")[0].get("path").attributes("d")).toBe(paths.rotate);

  const withSlot = mount(J3SplitButton, {
    props: { label: "Custom", icon: "rotate", iconOnly: true },
    slots: { icon: () => h("span", { class: "custom-glyph" }, "*") },
  });
  expect(withSlot.findAll("button")[0].find(".custom-glyph").exists()).toBe(true);
  expect(withSlot.findAll("button")[0].find("path").exists()).toBe(false);
});

it("manages uncontrolled open state on trigger click, ArrowDown, ArrowUp, Escape and main click", async () => {
  const wrapper = mount(J3SplitButton, {
    attachTo: document.body,
    props: { label: "Study", variant: "outline", options: ["Study new", "Re-study"] },
  });
  const [main, trigger] = wrapper.findAll("button");

  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("true");
  expect(wrapper.classes()).toContain("j3-split-button--open");
  expect(wrapper.emitted("update:open")).toEqual([[true]]);

  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(wrapper.classes()).not.toContain("j3-split-button--open");
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);

  await trigger.trigger("keydown", { key: "ArrowDown" });
  expect(trigger.attributes("aria-expanded")).toBe("true");
  const firstItem = wrapper.get('[role="menuitem"]');
  expect(document.activeElement).toBe(firstItem.element);

  await firstItem.trigger("keydown", { key: "Escape" });
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger.element);

  await trigger.trigger("keydown", { key: "ArrowUp" });
  expect(trigger.attributes("aria-expanded")).toBe("true");

  await main.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(wrapper.emitted("click")).toHaveLength(1);
});

it("closes uncontrolled open state on outside pointerdown and when disabled or loading", async () => {
  const wrapper = mount(J3SplitButton, {
    attachTo: document.body,
    props: { label: "Sync now", options: ["From a date"] },
  });
  const [, trigger] = wrapper.findAll("button");

  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("true");

  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await nextTick();
  expect(trigger.attributes("aria-expanded")).toBe("false");

  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("true");
  await wrapper.setProps({ loading: true });
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);

  await wrapper.setProps({ loading: false });
  expect(trigger.attributes("aria-expanded")).toBe("false");

  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("true");
  await wrapper.setProps({ disabled: true });
  expect(trigger.attributes("aria-expanded")).toBe("false");
});

it("supports controlled v-model:open without mutating when the parent declines", async () => {
  const open = ref(false);
  const events: boolean[] = [];
  const wrapper = mount(() => h(J3SplitButton, {
    label: "Sync now",
    open: open.value,
    "onUpdate:open": (value: boolean) => { events.push(value); },
  }), { attachTo: document.body });
  const [, trigger] = wrapper.findAll("button");

  expect(trigger.attributes("aria-expanded")).toBe("false");
  await trigger.trigger("click");
  expect(events).toEqual([true]);
  expect(trigger.attributes("aria-expanded")).toBe("false");

  open.value = true;
  await nextTick();
  expect(trigger.attributes("aria-expanded")).toBe("true");
  expect(wrapper.classes()).toContain("j3-split-button--open");

  await trigger.trigger("keydown", { key: "Escape" });
  expect(events).toEqual([true, false]);
  expect(trigger.attributes("aria-expanded")).toBe("true");
});

it("requests closure when controlled open is true while initially or already loading or disabled", async () => {
  for (const blocker of ["loading", "disabled"] as const) {
    // Initial mount with open=true and loading/disabled=true
    const open = ref(true);
    const blocked = ref(true);
    const events: boolean[] = [];
    const wrapper = mount(() => h(J3SplitButton, {
      label: "Sync now",
      open: open.value,
      [blocker]: blocked.value,
      "onUpdate:open": (value: boolean) => {
        events.push(value);
        open.value = value;
      },
    }));
    const [, trigger] = wrapper.findAll("button");

    expect(events).toEqual([false]);
    expect(open.value).toBe(false);
    expect(trigger.attributes("aria-expanded")).toBe("false");

    // Clearing the blocker does not reopen
    blocked.value = false;
    await nextTick();
    expect(open.value).toBe(false);
    expect(trigger.attributes("aria-expanded")).toBe("false");

    // Subsequent parent open=true while already loading/disabled also requests closure
    blocked.value = true;
    await nextTick();
    open.value = true;
    await nextTick();
    expect(events).toEqual([false, false]);
    expect(open.value).toBe(false);
    expect(trigger.attributes("aria-expanded")).toBe("false");

    blocked.value = false;
    await nextTick();
    expect(open.value).toBe(false);
    expect(trigger.attributes("aria-expanded")).toBe("false");
    wrapper.unmount();
  }
});

it("closes on outside focusin without closing on internal focus movement and cleans up listeners", async () => {
  const addSpy = vi.spyOn(document, "addEventListener");
  const removeSpy = vi.spyOn(document, "removeEventListener");

  const outside = document.body.appendChild(document.createElement("button"));
  outside.type = "button";
  outside.textContent = "Next";

  const wrapper = mount(J3SplitButton, {
    attachTo: document.body,
    props: { label: "Sync now", options: ["From a date", "Full history"] },
  });
  const [, trigger] = wrapper.findAll("button");

  trigger.element.focus();
  await trigger.trigger("keydown", { key: "ArrowDown" });
  expect(trigger.attributes("aria-expanded")).toBe("true");

  // Moving focus between menu items stays inside the open menu (A130: leaving J3Menu for the main half closes it)
  const menuItems = wrapper.findAll('[role="menuitem"]');
  (menuItems[1].element as HTMLElement).focus();
  await nextTick();
  expect(trigger.attributes("aria-expanded")).toBe("true");

  // Moving focus to an external native button closes immediately
  outside.focus();
  await nextTick();
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);

  const addedFocusin = addSpy.mock.calls.filter(([type]) => type === "focusin").length;
  const removedFocusin = removeSpy.mock.calls.filter(([type]) => type === "focusin").length;
  const addedPointer = addSpy.mock.calls.filter(([type]) => type === "pointerdown").length;
  const removedPointer = removeSpy.mock.calls.filter(([type]) => type === "pointerdown").length;
  expect(addedFocusin).toBeGreaterThan(0);
  expect(removedFocusin).toBe(addedFocusin);
  expect(removedPointer).toBe(addedPointer);

  // Unmounting while open also cleans up both listeners
  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("true");
  wrapper.unmount();

  expect(removeSpy.mock.calls.filter(([type]) => type === "focusin").length).toBe(
    addSpy.mock.calls.filter(([type]) => type === "focusin").length,
  );
  expect(removeSpy.mock.calls.filter(([type]) => type === "pointerdown").length).toBe(
    addSpy.mock.calls.filter(([type]) => type === "pointerdown").length,
  );

  outside.remove();
  addSpy.mockRestore();
  removeSpy.mockRestore();
});

it("inherits selectable from J3Provider and allows prop override", () => {
  const wrapper = mount(() => h(J3Provider, { selectable: true }, () => [
    h(J3SplitButton, { label: "Inherited" }),
    h(J3SplitButton, { label: "Override", selectable: "all" }),
  ]));
  const roots = wrapper.findAll('[data-j3-cmp="J3SplitButton"]');
  expect(roots[0].attributes("data-j3-selectable")).toBe("true");
  expect(roots[1].attributes("data-j3-selectable")).toBe("all");
});

it("hydrates SSR output across variants and states without mismatch", async () => {
  const component = () => h("section", [
    h(J3SplitButton, { label: "Sync now", options: ["From a date", "Full history"] }),
    h(J3SplitButton, { label: "Refresh", icon: "rotate", iconOnly: true, variant: "outline", options: ["Reload"] }),
    h(J3SplitButton, { label: "Study", variant: "outline", open: true }),
    h(J3SplitButton, { label: "Delete", variant: "danger", loading: true }),
    h(J3SplitButton, { label: "Disabled", variant: "outline", disabled: true }),
  ]);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(component));
  const buttons = [...host.querySelectorAll("button")];
  expect(buttons).toHaveLength(10);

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

it("uses rem text metrics and v5 roles in its stylesheet", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const css = readUiStyles();
  const tokens = readFileSync(path.resolve(here, "../../../exports/tokens.css"), "utf8");
  const rules = [...css.matchAll(/[^{}]*\.j3-split-button[^{}]*\{([^}]*)\}/g)];
  expect(rules.length).toBeGreaterThan(0);
  const text = rules.flatMap(([, body]) => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const rule of text) expect(rule).not.toMatch(/\dpx/);
  expect(tokens).toContain("--color-v5-control: #c81a1a;");
  expect(tokens).toContain("--color-v5-rose: #e99499;");
});

describe("J3SplitButton menu (part 2)", () => {
  const richOptions: J3SplitButtonOption[] = [
    "From a date",
    { label: "Full history", icon: "rotate", keys: ["Shift", "R"] },
    { title: "Export CSV", keycap: "Ctrl E" },
    { divider: true },
    { name: "Archive (locked)", disabled: true },
    "-",
    { label: "Delete history", icon: "trash", danger: true, value: "delete" },
  ];

  it("opens J3Menu on click, ArrowDown and ArrowUp, sets aria-controls, and maps all option shapes", async () => {
    const wrapper = mount(J3SplitButton, {
      attachTo: document.body,
      props: { label: "Sync now", options: richOptions },
    });
    const trigger = wrapper.get("button.j3-split-button-trigger");

    expect(trigger.attributes("aria-haspopup")).toBe("menu");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.attributes("aria-controls")).toBeUndefined();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    // Click opens menu and links aria-controls
    await trigger.trigger("click");
    await nextTick();
    const menu = wrapper.get('[role="menu"]');
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(trigger.attributes("aria-controls")).toBe(menu.attributes("id"));

    const items = menu.findAll('[role="menuitem"]');
    expect(items).toHaveLength(5);
    expect(menu.findAll('[role="separator"]')).toHaveLength(2);
    expect(items[0].text()).toBe("From a date");
    expect(items[1].find(".j3-menu-icon [data-j3-cmp='J3Icon']").exists()).toBe(true);
    expect(items[1].findAll(".j3-menu-keys .j3-kbd").map(k => k.text())).toEqual(["Shift", "R"]);
    expect(items[2].find(".j3-menu-label").text()).toBe("Export CSV");
    expect(items[2].findAll(".j3-menu-keys .j3-kbd").map(k => k.text())).toEqual(["Ctrl", "E"]);
    expect(items[3].attributes("disabled")).toBe("");
    expect(items[3].attributes("aria-disabled")).toBe("true");
    expect(items[4].classes()).toContain("j3-menu-item--danger");
    expect(items[4].find(".j3-menu-icon [data-j3-cmp='J3Icon']").exists()).toBe(true);

    // Close by clicking trigger again
    await trigger.trigger("click");
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(trigger.attributes("aria-controls")).toBeUndefined();

    // ArrowDown focuses first enabled item
    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    const downItems = wrapper.findAll('[role="menuitem"]');
    expect(downItems[0].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(downItems[0].element);

    // Escape closes and returns focus to trigger
    await downItems[0].trigger("keydown", { key: "Escape" });
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);

    // ArrowUp focuses last enabled item
    await trigger.trigger("keydown", { key: "ArrowUp" });
    await nextTick();
    const upItems = wrapper.findAll('[role="menuitem"]');
    expect(upItems[4].attributes("tabindex")).toBe("0");
    expect(document.activeElement).toBe(upItems[4].element);
  });

  it("emits select with the original option, ignores disabled options, closes the menu and returns focus to the trigger", async () => {
    const objectOption = richOptions[6];
    const wrapper = mount(J3SplitButton, {
      attachTo: document.body,
      props: { label: "Sync now", options: richOptions },
    });
    const trigger = wrapper.get("button.j3-split-button-trigger");

    await trigger.trigger("click");
    await nextTick();
    const items = wrapper.findAll('[role="menuitem"]');

    // Disabled option does not emit select or close
    await items[3].trigger("click");
    await nextTick();
    expect(wrapper.emitted("select")).toBeUndefined();
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);

    // String option emits original string, closes menu, returns focus to trigger
    await items[0].trigger("click");
    await nextTick();
    expect(wrapper.emitted("select")?.[0]).toEqual(["From a date"]);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);

    // Object option emits exact original object reference
    await trigger.trigger("click");
    await nextTick();
    await wrapper.findAll('[role="menuitem"]')[4].trigger("click");
    await nextTick();
    expect(wrapper.emitted("select")?.[1]?.[0]).toBe(objectOption);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
  });

  it("closes the menu on outside press, disabled, loading, and supports controlled v-model:open with the real menu", async () => {
    const open = ref(false);
    const wrapper = mount(() => h(J3SplitButton, {
      label: "Sync now",
      options: richOptions,
      open: open.value,
      "onUpdate:open": (value: boolean) => { open.value = value; },
    }), { attachTo: document.body });
    const trigger = wrapper.get("button.j3-split-button-trigger");

    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    open.value = true;
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    expect(trigger.attributes("aria-controls")).toBe(wrapper.get('[role="menu"]').attributes("id"));

    // Outside press closes controlled menu via update:open
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await nextTick();
    expect(open.value).toBe(false);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    // A130: moving focus from the open menu to the main half closes the menu
    open.value = true;
    await nextTick();
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);
    (wrapper.get("button.j3-split-button-main").element as HTMLButtonElement).focus();
    await nextTick();
    expect(open.value).toBe(false);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    // Disabled and loading keep the menu closed
    const disabledWrapper = mount(J3SplitButton, {
      attachTo: document.body,
      props: { label: "Sync now", options: richOptions, disabled: true },
    });
    await disabledWrapper.get("button.j3-split-button-trigger").trigger("click");
    expect(disabledWrapper.find('[role="menu"]').exists()).toBe(false);

    const loadingWrapper = mount(J3SplitButton, {
      attachTo: document.body,
      props: { label: "Sync now", options: richOptions, loading: true },
    });
    await loadingWrapper.get("button.j3-split-button-trigger").trigger("click");
    expect(loadingWrapper.find('[role="menu"]').exists()).toBe(false);
  });

  it("hydrates SSR output with menu options (closed and open) without mismatch and activates interactively", async () => {
    const selected: J3SplitButtonOption[] = [];
    const component = () => h("section", [
      h(J3SplitButton, {
        label: "Sync now",
        options: richOptions,
        onSelect: (opt: J3SplitButtonOption) => { selected.push(opt); },
      }),
      h(J3SplitButton, {
        label: "Study",
        variant: "outline",
        open: true,
        options: ["Study new", { divider: true }, { label: "Re-study", keycap: "R" }],
      }),
    ]);
    const host = document.body.appendChild(document.createElement("div"));
    const html = await renderToString(createSSRApp(component));
    expect(html).toContain('role="menu"');
    expect(html).toContain('role="menuitem"');
    expect(html).toContain('role="separator"');
    host.innerHTML = html;

    const warn = vi.spyOn(console, "warn");
    const error = vi.spyOn(console, "error");
    const app = createSSRApp(component);
    app.mount(host);
    await nextTick();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();

    // Open the first split button after hydration and choose an option
    const firstTrigger = host.querySelectorAll<HTMLButtonElement>("button.j3-split-button-trigger")[0];
    firstTrigger.click();
    await nextTick();
    const firstMenu = host.querySelector<HTMLElement>(`#${CSS.escape(firstTrigger.getAttribute("aria-controls") ?? "")}`);
    expect(firstMenu).not.toBeNull();
    firstMenu!.querySelector<HTMLButtonElement>('[role="menuitem"]')!.click();
    await nextTick();
    expect(selected).toEqual(["From a date"]);

    app.unmount();
    host.remove();
  });

  it("verifies A121 R5 cascade tokens for the menu-open frame and J3Menu surface", () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const css = readUiStyles();
    const tokens = readFileSync(path.resolve(here, "../../../exports/tokens.css"), "utf8");
    expect(css).toContain(".j3-split-button--open:not(.j3-split-button--disabled)");
    expect(css).toContain(".j3-split-button > .j3-split-button-menu");
    expect(css).toContain(".j3-menu .j3-menu-item");
    expect(tokens).toContain("--color-v5-control: #c81a1a;");
    expect(tokens).toContain("--color-v5-hover: #0d0707;");
    expect(tokens).toContain("--color-v5-selected: #140808;");
    expect(tokens).toContain("--color-v5-danger: #f07178;");
    expect(tokens).toContain("--color-v5-line: #482b2b;");
  });

  it("closes the menu when focus lands on the main half after a null-relatedTarget menu item blur (a8.1)", async () => {
    const outside = document.body.appendChild(document.createElement("button"));
    outside.type = "button";
    outside.textContent = "Outside";

    const wrapper = mount(J3SplitButton, {
      attachTo: document.body,
      props: { label: "Sync now", options: ["From a date", "Full history"] },
    });
    const [main, trigger] = wrapper.findAll("button");

    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    const firstItem = wrapper.get('[role="menuitem"]').element as HTMLElement;
    expect(document.activeElement).toBe(firstItem);

    // Blurring with no relatedTarget (disabled row, separator, padding, scrollbar press) keeps the menu open.
    firstItem.blur();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(wrapper.find('[role="menu"]').exists()).toBe(true);

    // Moving focus to the split button's main half afterwards must close the menu (A130).
    (main.element as HTMLElement).focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);

    // Returning focus to the menu's own trigger after a null-relatedTarget blur keeps the menu open;
    // landing outside the panel and trigger afterwards closes it.
    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    (wrapper.get('[role="menuitem"]').element as HTMLElement).blur();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    (trigger.element as HTMLElement).focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    outside.focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    outside.remove();
  });

  it("scopes A130 placement anchor to the split button's own menu so an icon-slot J3Popover keeps its own opener edge and framing (a8.2)", async () => {
    const resizeObserved: Element[] = [];
    const intersectionObserved: Element[] = [];
    class SpyResizeObserver {
      observe(target: Element) { resizeObserved.push(target); }
      unobserve() {}
      disconnect() {}
    }
    class SpyIntersectionObserver {
      observe(target: Element) { intersectionObserved.push(target); }
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", SpyResizeObserver);
    vi.stubGlobal("IntersectionObserver", SpyIntersectionObserver);

    const wrapper = mount(J3SplitButton, {
      attachTo: document.body,
      props: { label: "Sync now", options: ["From a date", "Full history"] },
      slots: {
        icon: () => h("span", { onClick: (e: MouseEvent) => e.stopPropagation() }, [
          h(J3Popover, { label: "Hint" }, {
            trigger: ({ toggle }: { toggle: () => void }) => h("span", {
              class: "icon-popover-opener",
              onClick: (e: MouseEvent) => {
                e.stopPropagation();
                toggle();
              },
            }, "Hint"),
            default: () => h("p", "Icon hint"),
          }),
        ]),
      },
    });
    await nextTick();

    expect(wrapper.findAll("button button")).toHaveLength(0);
    const splitRoot = wrapper.get('[data-j3-cmp="J3SplitButton"]').element as HTMLElement;
    const splitTrigger = wrapper.get("button.j3-split-button-trigger").element as HTMLElement;
    const iconOpener = wrapper.get(".j3-split-button-main .icon-popover-opener").element as HTMLElement;

    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      let r = rect(200, 300, 24, 80);
      if (this === splitRoot) r = rect(200, 300, 24, 140);
      else if (this === splitTrigger) r = rect(200, 416, 24, 24);
      else if (this === iconOpener) r = rect(200, 480, 24, 60);
      else if (this.classList.contains("j3-popover-panel")) r = rect(0, 0, 120, 160);
      return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
    });
    const framedStyle = { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "rgb(72, 43, 43)" } as CSSStyleDeclaration;
    const framelessStyle = { borderTopWidth: "0px", borderTopStyle: "none", borderTopColor: "rgba(0, 0, 0, 0)" } as CSSStyleDeclaration;
    vi.spyOn(window, "getComputedStyle").mockImplementation((el: Element) => (el === splitRoot ? framedStyle : framelessStyle));

    // Opening the independent J3Popover inside #icon must anchor, frame, and observe its own 480 px opener, not the 300 px split root.
    resizeObserved.length = 0;
    intersectionObserved.length = 0;
    iconOpener.click();
    await nextTick();
    await nextTick();
    const hintPanel = wrapper.get('.j3-popover-panel[aria-label="Hint"]').element as HTMLElement;
    expect(hintPanel.style.left).toBe("480px");
    expect(hintPanel.style.minWidth).toBe("60px");
    expect(hintPanel.dataset.attach).toBe("detached");
    expect(splitRoot.getAttribute("data-j3-join")).toBeNull();
    expect(resizeObserved).toContain(iconOpener);
    expect(resizeObserved).not.toContain(splitRoot);
    expect(intersectionObserved).toContain(iconOpener);
    expect(intersectionObserved).not.toContain(splitRoot);

    // Close the icon popover and verify the split button's own menu still joins the 300 px framed split root (A130).
    iconOpener.click();
    await nextTick();
    resizeObserved.length = 0;
    intersectionObserved.length = 0;

    splitTrigger.click();
    await nextTick();
    await nextTick();
    const menuPanel = wrapper.get('[role="menu"]').element.closest<HTMLElement>(".j3-popover-panel")!;
    expect(menuPanel.style.left).toBe("300px");
    expect(menuPanel.style.minWidth).toBe("140px");
    expect(menuPanel.dataset.attach).toBe("join");
    expect(splitRoot.getAttribute("data-j3-join")).toBe("below");
    expect(resizeObserved).toContain(splitRoot);
    expect(intersectionObserved).toContain(splitRoot);
  });

  it("closes the menu when focus lands on the main half inside a closed ShadowRoot after a null-relatedTarget blur (a10.1)", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "closed" });
    const mountPoint = shadow.appendChild(document.createElement("div"));

    const wrapper = mount(J3SplitButton, {
      attachTo: mountPoint,
      props: { label: "Sync now", options: ["From a date", "Full history"] },
    });
    const [main, trigger] = wrapper.findAll("button");

    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    const firstItem = wrapper.get('[role="menuitem"]').element as HTMLElement;
    expect(shadow.activeElement).toBe(firstItem);

    // Focusing the menu item or trigger after a null-relatedTarget blur keeps the menu open inside the closed root.
    firstItem.blur();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    (trigger.element as HTMLElement).focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    // Simulate a browser-retargeted document focusin targeting the closed host while shadow.activeElement is inside the menu/trigger.
    host.dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");

    // Blurring the menu item with no relatedTarget and focusing the main half in the same closed ShadowRoot must close the menu.
    firstItem.focus();
    await nextTick();
    firstItem.blur();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    (main.element as HTMLElement).focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);

    wrapper.unmount();
    host.remove();
  });

  it("closes the menu when focus moves from trigger to main half inside an open ShadowRoot without reaching document (a10.1)", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const mountPoint = shadow.appendChild(document.createElement("div"));

    const wrapper = mount(J3SplitButton, {
      attachTo: mountPoint,
      props: { label: "Sync now", options: ["From a date", "Full history"] },
    });
    const [main, trigger] = wrapper.findAll("button");
    const mainEl = main.element as HTMLElement;
    const triggerEl = trigger.element as HTMLElement;

    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");

    // Move focus to the menu's own trigger (menu stays open).
    triggerEl.focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");

    // Simulate a same-shadow-root focus move from trigger to main where retargeting suppresses document-level focusin (composed: false).
    mainEl.dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: false, relatedTarget: triggerEl }));
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);

    // Also verify direct main.focus() from trigger closes in the open ShadowRoot.
    await trigger.trigger("keydown", { key: "ArrowDown" });
    await nextTick();
    triggerEl.focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("true");
    mainEl.focus();
    await nextTick();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    wrapper.unmount();
    host.remove();
  });
});
