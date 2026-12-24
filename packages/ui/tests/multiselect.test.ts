import path from "node:path";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, reactive, shallowRef, toRaw } from "vue";
import { afterEach, beforeEach, expect, expectTypeOf, it, vi } from "vitest";
import { components, J3Chip, J3Field, J3Fieldset, J3Multiselect, J3Select, type J3MultiselectProps } from "../src/index";
import { readUiStyles } from "./helpers/styles";

beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 20, 112, 24));
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it("retains the focused Tab stop when a raw object key becomes a proxy after insertion", async () => {
  const key = {};
  const options = shallowRef([{ label: "Red", value: key }]);
  const wrapper = mount(() => h(J3Select, { label: "Colour", options: options.value, open: true }), { attachTo: document.body });
  const red = wrapper.get<HTMLButtonElement>("[role=option]").element;
  red.focus();
  options.value = [{ label: "Rose", value: {} }, { label: "Red", value: reactive(key) }];
  await nextTick();
  expect(document.activeElement === red).toBe(true);
  expect(red.tabIndex).toBe(0);
  wrapper.unmount();
});

const props = { label: "Colours", options: ["Red", "Rose", "-", { label: "Mint", disabled: true }], modelValue: ["Red"] };
it("registers an array model and toggles only enabled choices without closing or mutating the input", async () => {
  expect(J3Multiselect).toBeDefined();
  expect(components.J3Multiselect).toBe(J3Multiselect);
  expectTypeOf<J3MultiselectProps<number>["modelValue"]>().toEqualTypeOf<readonly number[] | undefined>();
  const wrapper = mount(J3Multiselect, { props });
  await wrapper.get("[aria-haspopup]").trigger("click");
  expect(wrapper.get("[role=listbox]").attributes("aria-multiselectable")).toBe("true");
  expect(wrapper.findAll("[role=separator]")).toHaveLength(1);
  const rows = wrapper.findAll("[role=option]");
  expect(rows.map(row => row.attributes("aria-selected"))).toEqual(["true", "false", "false"]);
  await rows[1].trigger("click");
  await rows[0].trigger("click");
  await rows[2].trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([[["Red", "Rose"]], [[]]]);
  expect(wrapper.emitted("select")).toEqual([["Rose"], ["Red"]]);
  expect(wrapper.emitted("update:open")).toEqual([[true]]);
  expect(props.modelValue).toEqual(["Red"]);
  wrapper.unmount();
});

it("keeps both controls linked to the same multi listbox while announcing no matches outside it", async () => {
  const wrapper = mount(J3Multiselect, { props: { ...props, searchable: true, open: true }, attachTo: document.body });
  const trigger = wrapper.get("[aria-haspopup]");
  const filter = wrapper.get("input");
  const list = wrapper.get("[role=listbox]").element;
  await filter.setValue("xyz");
  expect(trigger.attributes("aria-expanded")).toBe("true");
  for (const control of [trigger, filter]) {
    expect(document.getElementById(control.attributes("aria-controls") ?? "")).toBe(list);
  }
  expect(wrapper.findAll("[role=listbox]")).toHaveLength(1);
  expect(list.getAttribute("aria-multiselectable")).toBe("true");
  expect(list.childElementCount).toBe(0);
  const status = wrapper.get("[role=status]");
  expect(status.text()).toBe("No matches");
  expect(list.contains(status.element)).toBe(false);
  await filter.setValue("");
  expect(wrapper.get("[role=listbox]").element).toBe(list);
  expect(wrapper.find("[role=status]").exists()).toBe(false);
  wrapper.unmount();
});

it("leaves the multi listbox empty when an options update keeps only dividers", async () => {
  const wrapper = mount(J3Multiselect, { props: { ...props, open: true }, attachTo: document.body });
  const list = wrapper.get("[role=listbox]").element;
  await wrapper.setProps({ options: ["-"] });
  await nextTick();
  expect(wrapper.get("[role=listbox]").element).toBe(list);
  expect(list.childElementCount).toBe(0);
  expect(wrapper.find("[role=separator]").exists()).toBe(false);
  expect(wrapper.get("[role=status]").text()).toBe("No matches");
  wrapper.unmount();
});

function applyMultiselectStyles() {
  // Happy DOM does not parse cascade layers. Exercise the component rules against the mounted controls.
  const css = readUiStyles(path.join(import.meta.dirname, "../src/styles/components/j3multiselect.css"));
  const style = document.createElement("style");
  style.textContent = css.split("@layer j3.components {")[1].trim().slice(0, -1);
  document.body.append(style);
}

it.each(["below", "above"])("keeps the joined edge open %s when Clear removes the last chip", async side => {
  const wrapper = mount(J3Multiselect, {
    props: { ...props, searchable: true, open: true }, attachTo: document.body,
    global: { stubs: { transition: false } },
  });
  const trigger = wrapper.get("[aria-haspopup]").element;
  const panel = wrapper.get<HTMLElement>(".j3-popover-panel").element;
  await wrapper.get(".j3-multiselect-clear").trigger("click");
  await wrapper.setProps({ modelValue: [] });
  expect(wrapper.findComponent(J3Chip).exists()).toBe(false);
  expect(wrapper.get("[aria-haspopup]").element).toBe(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  // Supply the popup's placement here. Chromium checks the actual flip and overhangs.
  panel.setAttribute("data-attach", "join");
  panel.setAttribute("data-side", side);
  applyMultiselectStyles();
  const edge = side === "below" ? "borderTopWidth" : "borderBottomWidth";
  expect(getComputedStyle(panel)[edge]).toBe("0px");
  wrapper.unmount();
});

it("uses the compact chip height as a minimum so scaled lines can grow", () => {
  applyMultiselectStyles();
  const wrapper = mount(J3Multiselect, { props, attachTo: document.body });
  const chip = getComputedStyle(wrapper.get(".j3-chip").element);
  expect(chip.height).toBe("auto");
  expect(chip.minHeight).toBe("18px");
  wrapper.unmount();
});

it("keeps v1.38's chip line box, capped at the 16 px content box, and grows it with the font (A81)", () => {
  // jsdom cannot compute max(), so read the chip rule itself.
  const chip = readUiStyles().match(/\.j3-multiselect \.j3-multiselect-chips > \.j3-chip \{[^}]*\}/)?.[0] ?? "";
  expect(chip).toMatch(/line-height:\s*max\(1\.2em,\s*min\(0\.9999998125rem,\s*16px\)\);/);
  expect(chip).toMatch(/min-height:\s*18px;/);
});

it("sets wrapped chip rows 8 px and neighbours 4 px apart, as v1.38 does", () => {
  const list = readUiStyles().match(/\.j3-multiselect \.j3-multiselect-chips \{[^}]*\}/)?.[0] ?? "";
  expect(list).toContain("gap: var(--v5-size-space-8) var(--v5-size-space-4);");
});

it("uses removable J3Chips, keeps filtered selections and clears all without select", async () => {
  const wrapper = mount(J3Multiselect, { props: { ...props, modelValue: ["Rose", "Red"], searchable: true, open: true } });
  expect(wrapper.findAllComponents(J3Chip).map(chip => chip.text())).toEqual(["Red", "Rose"]);
  await wrapper.get('[aria-label="Remove Red"]').trigger("click");
  expect(wrapper.emitted("update:modelValue")).toEqual([[["Rose"]]]);
  await wrapper.get("input").setValue("xyz");
  expect(wrapper.get("[role=status]").text()).toBe("No matches");
  await wrapper.get(".j3-multiselect-clear").trigger("click");
  expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
  expect(wrapper.emitted("select")).toBeUndefined();
  await wrapper.setProps({ modelValue: [] });
  expect(wrapper.get(".j3-multiselect-clear").attributes("disabled")).toBeDefined();
  expect(wrapper.get("[aria-haspopup]").text()).toBe("Choose");
  wrapper.unmount();
});

it("passes trigger and option scopes and compares proxied object keys by identity", async () => {
  const key = {};
  const wrapper = mount(J3Multiselect, {
    props: { label: "City", searchable: true, options: [{ label: "Líma", value: key }, "York"], modelValue: [reactive(key)] },
    slots: {
      trigger: ({ open, toggle }) => h("button", { onClick: toggle }, String(open)),
      option: ({ selected, query, highlight, option }) => h("span", [String(selected), query, highlight(typeof option === "object" ? option.label! : option)]),
    },
  });
  await wrapper.get("button").trigger("click");
  expect(wrapper.get("button").text()).toBe("true");
  await wrapper.get("input").setValue("lim");
  expect(wrapper.get("[role=option]").text()).toBe("truelimLíma");
  expect(wrapper.get("mark").text()).toBe("Lím");
  await wrapper.get("input").trigger("keydown", { key: "Enter" });
  expect(wrapper.emitted("update:modelValue")).toEqual([[[]]]);
  await wrapper.setProps({ modelValue: [] });
  await wrapper.get("[role=option]").trigger("click");
  const [values] = wrapper.emitted<[object[]]>("update:modelValue")!.at(-1)!;
  expect(toRaw(values[0])).toBe(key);
  wrapper.unmount();
});

it("hydrates field ids, the error, description, required state and chips", async () => {
  const render = () => h(J3Field, { label: "Palette", hint: "Pick two", required: true },
    () => h(J3Multiselect, { ...props, error: "Another colour" }));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(render));
  const trigger = host.querySelector<HTMLButtonElement>("[aria-haspopup]")!;
  expect(trigger).toBeTruthy();
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  const app = createSSRApp(render);
  app.mount(host);
  expect(host.querySelector("[aria-haspopup]")).toBe(trigger);
  expect(trigger.id).toBe(host.querySelector("label")?.htmlFor);
  expect(trigger.getAttribute("aria-labelledby")).toContain(trigger.id + "-label");
  expect(trigger.getAttribute("aria-describedby")).toBe(trigger.id + "-message " + trigger.id + "-error");
  expect(trigger.getAttribute("aria-invalid")).toBe("true");
  expect(host.querySelector(".j3-chip")?.textContent).toBe("Red");
  trigger.click();
  await nextTick();
  expect(host.querySelector("[role=listbox]")?.getAttribute("aria-required")).toBe("true");
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  app.unmount();
});

it("disables the trigger and removals through the control, field and fieldset", () => {
  const wrapper = mount(() => [
    h(J3Multiselect, { ...props, disabled: true, open: true }),
    h(J3Field, { label: "Palette", disabled: true }, () => h(J3Multiselect, props)),
    h(J3Fieldset, { legend: "Artwork", disabled: true }, () => h(J3Multiselect, props)),
  ]);
  expect(wrapper.findAll("button:disabled")).toHaveLength(6);
  expect(wrapper.find("[role=listbox]").exists()).toBe(false);
});

it("uses scalable text for the multi trigger, chips and list", () => {
  const css = readUiStyles();
  expect(typographyIn(css).length).toBeGreaterThan(0);
  expect(typographyViolations(css)).toEqual([]);
});

// A81: a px value in line-height is allowed only as the fixed content-box cap inside min(), and that min()
// must sit inside max() with an em; every other line-height is unitless, em or rem. The only cap is the
// chip's own approved value on the chip's own rule. Font sizes are em, rem or %; the font shorthand is
// only inherit. Properties and units are case-insensitive, !important is ignored, nested rules count.
const chipRule = ".j3-multiselect .j3-multiselect-chips > .j3-chip";
const chipLineHeight = "max(1.2em, min(0.9999998125rem, 16px))";
const number = String.raw`[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?`;
const lineHeight = new RegExp(`^${number}(?:em|rem)?$`, "i");
const fontSize = new RegExp(`^${number}(?:em|rem|%)$`, "i");

type Typography = { selector: string; nested: string[]; property: string; value: string };

// Every font, font-size and line-height declaration in a rule whose selector, or an enclosing rule's,
// names .j3-multiselect. At-rule blocks such as @layer are transparent.
function typographyIn(css: string): Typography[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const found: Typography[] = [];
  const stack: string[] = [];
  let text = "";
  for (const char of source) {
    if (char === "{") { stack.push(text.trim()); text = ""; continue; }
    if (char !== ";" && char !== "}") { text += char; continue; }
    const declaration = text.trim();
    text = "";
    const rules = stack.filter(selector => !selector.startsWith("@"));
    const match = /^([a-z-]+)\s*:([\s\S]*)$/i.exec(declaration);
    if (match && rules.some(selector => /\.j3-multiselect\b/i.test(selector))) {
      const property = match[1].toLowerCase();
      if (property === "font" || property === "font-size" || property === "line-height") {
        const value = match[2].replace(/!\s*important\s*$/i, "").trim();
        found.push({ selector: rules.at(-1) ?? "", nested: rules, property, value });
      }
    }
    if (char === "}") stack.pop();
  }
  return found;
}

function typographyViolations(css: string) {
  return typographyIn(css).filter(({ selector, nested, property, value }) => {
    if (property === "font") return value.toLowerCase() !== "inherit";
    if (property === "font-size") return !fontSize.test(value);
    if (lineHeight.test(value)) return false;
    return !(nested.length === 1 && selector === chipRule && value === chipLineHeight);
  }).map(({ selector, property, value }) => `${selector} { ${property}: ${value} }`);
}

it("allows a px line height only as the chip's approved content-box cap (A81)", () => {
  const at = (selector: string, body: string) => `@layer j3 { ${selector} { ${body} } }`;
  const other = ".j3-multiselect .j3-multiselect-search";
  const ok = (css: string) => expect(typographyViolations(css), css).toEqual([]);
  const bad = (css: string) => expect(typographyViolations(css), css).toHaveLength(1);
  ok(at(chipRule, `line-height: ${chipLineHeight};`));
  for (const value of ["1", "+1.25em", "1.2rem !important", "1.230769REM", ".5em"]) ok(at(other, `line-height: ${value};`));
  for (const value of ["0.846154rem", "1em", "85%"]) ok(at(other, `font-size: ${value};`));
  ok(at(other, "font: inherit;"));
  // Pixels, other caps, other rules, keywords and custom properties are refused.
  for (const value of ["20PX", "16px", "max(1em, 16px)", "max(1em, min(1rem, 99px))", "max(2em, min(1rem, 16px))",
    "max(1em, min(1rem, 16px))", "normal", "inherit", "var(--missing, 20PX)", "var(--v5-size-control-height)"]) {
    bad(at(other, `line-height: ${value};`));
  }
  bad(at(other, `line-height: ${chipLineHeight};`));
  bad(at(`${chipRule}:hover`, `line-height: ${chipLineHeight};`));
  for (const value of ["13PX", "var(--v5-size-control-height)", "normal"]) bad(at(other, `font-size: ${value};`));
  bad(at(other, "font: 1rem/120% sans-serif;"));
  // Upper-case properties and nested rules are still read.
  bad(at(other, "LINE-HEIGHT: 20PX;"));
  bad(at(other, "FONT-SIZE: 13PX;"));
  bad(`.j3-multiselect { .j3-multiselect-option { line-height: 20PX; } }`);
  // The chip exception holds only on the chip rule at top level, not nested inside another rule.
  bad(`.j3-multiselect { ${chipRule} { line-height: ${chipLineHeight}; } }`);
});

it("marks the root while it draws its own label, and only then (#448, A179)", () => {
  const base = { options: ["Lin", "Mei"], modelValue: ["Lin"] };
  const marker = (own: Record<string, unknown>) =>
    mount(J3Multiselect, { props: { ...base, ...own } }).get(".j3-multiselect").attributes("data-j3-labelled");
  expect(marker({ label: "Suppliers" })).toBe("");
  expect(marker({ "aria-label": "Suppliers" })).toBeUndefined();
  const inField = mount(J3Field, {
    props: { label: "Suppliers" }, slots: { default: () => h(J3Multiselect, { ...base, label: "Own" }) },
  });
  expect(inField.get(".j3-multiselect").attributes("data-j3-labelled")).toBeUndefined();
});
