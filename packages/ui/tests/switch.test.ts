import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref, vShow, withDirectives } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3Provider, J3Switch } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("renders a switch button with the track, the thumb and the label, and no On or Off word", async () => {
  const wrapper = mount(J3Switch, { props: { label: "Auto-save" } });
  const button = wrapper.get("button");
  expect(wrapper.element.tagName).toBe("BUTTON");
  expect(button.classes()).toContain("j3-switch");
  expect(button.attributes()).toMatchObject({ type: "button", role: "switch", "aria-checked": "false" });
  expect(button.attributes("aria-busy")).toBeUndefined();
  expect(wrapper.get(".j3-switch-track").attributes("aria-hidden")).toBe("true");
  expect(wrapper.find(".j3-switch-track > .j3-switch-thumb").exists()).toBe(true);
  expect(wrapper.text()).toBe("Auto-save");
  await wrapper.setProps({ modelValue: true });
  expect(button.attributes("aria-checked")).toBe("true");
  expect(wrapper.text()).toBe("Auto-save");
  expect(mount(J3Switch).find(".j3-switch-label").exists()).toBe(false);
});

it("emits update:modelValue with the opposite value on a press, and works with v-model", async () => {
  const on = ref(false);
  const wrapper = mount(() => h(J3Switch, { label: "Auto-save", modelValue: on.value, "onUpdate:modelValue": (value: boolean) => (on.value = value) }));
  await wrapper.get("button").trigger("click");
  expect(on.value).toBe(true);
  expect(wrapper.get("button").attributes("aria-checked")).toBe("true");
  await wrapper.get("button").trigger("click");
  expect(on.value).toBe(false);
});

it("ignores presses while busy or disabled, and marks them", async () => {
  const busy = mount(J3Switch, { props: { label: "Syncing", loading: true, modelValue: true } });
  expect(busy.get("button").attributes("aria-busy")).toBe("true");
  expect(busy.get("button").attributes("disabled")).toBeUndefined();
  await busy.get("button").trigger("click");
  expect(busy.emitted("update:modelValue")).toBeUndefined();
  await busy.setProps({ loading: false });
  await busy.get("button").trigger("click");
  expect(busy.emitted("update:modelValue")).toEqual([[false]]);
  const disabled = mount(J3Switch, { props: { label: "Locked", disabled: true } });
  expect(disabled.get("button").attributes("disabled")).toBeDefined();
  await disabled.get("button").trigger("click");
  expect(disabled.emitted("update:modelValue")).toBeUndefined();
});

it("takes the J3Field's id, description, invalid, required and disabled state, and both labels when it has its own", async () => {
  const locked = ref(false);
  const wrapper = mount(() => h(J3Fieldset, { legend: "Settings", disabled: locked.value }, () => [
    h(J3Field, { label: "Auto-save", hint: "Saves every change.", required: true }, () => h(J3Switch)),
    h(J3Field, { label: "Logging", error: "Needs a sink." }, () => h(J3Switch, { label: "Verbose token log" })),
  ]));
  const [bare, own] = wrapper.findAll("button");
  const [bareLabel, ownLabel] = wrapper.findAll("label");
  const bareId = bare.attributes("id")!;
  expect(bareLabel.attributes("for")).toBe(bareId);
  expect(bare.attributes()).toMatchObject({ "aria-describedby": `${bareId}-message`, "aria-required": "true" });
  expect(bare.attributes("aria-invalid")).toBeUndefined();
  expect(bare.attributes("aria-labelledby")).toBeUndefined();
  const ownId = own.attributes("id")!;
  expect(ownLabel.attributes("for")).toBe(ownId);
  expect(own.attributes()).toMatchObject({ "aria-describedby": `${ownId}-message`, "aria-invalid": "true" });
  expect(own.attributes("aria-labelledby")).toBe(`${ownId}-label ${own.get(".j3-switch-label").attributes("id")}`);
  locked.value = true;
  await nextTick();
  expect(wrapper.findAll("button").map(button => button.attributes("disabled"))).toEqual(["", ""]);
});

it("is chrome for selection unless the provider or the prop says otherwise", () => {
  expect(mount(J3Switch).get("button").attributes("data-j3-selectable")).toBe("false");
  const wrapper = mount(() => h(J3Provider, { selectable: true }, () => [h(J3Switch), h(J3Switch, { selectable: "all" })]));
  expect(wrapper.findAll(".j3-switch").map(toggle => toggle.attributes("data-j3-selectable"))).toEqual(["true", "all"]);
});

it("renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h(J3Fieldset, { legend: "Settings" }, () => [
    h(J3Field, { label: "Auto-save", hint: "Saves every change." }, () => h(J3Switch)),
    h(J3Switch, { label: "Syncing", loading: true, modelValue: true }),
    h(J3Switch, { label: "Locked", disabled: true }),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const id = html.match(/<button id="([^"]+)"/)?.[1];
  expect(id).toBeTruthy();
  expect(html).toContain(`for="${id}"`);
  expect(html).toContain(`aria-describedby="${id}-message"`);
  expect(html).toContain('aria-busy="true"');
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  const buttons = [...host.querySelectorAll("button")];
  expect(buttons[0].id).toBe(id);
  expect(buttons.map(button => button.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
  expect(buttons.map(button => button.disabled)).toEqual([false, false, true]);
  app.unmount();
  host.remove();
});

it("writes every J3Switch text size and line height in rem (D-056, A16)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  ([^{}\n@]*\.j3-switch(?![\w-])[^{]*)\{([^}]*)\}/g)].map(match => match[2]);
  expect(rules.length).toBeGreaterThan(0);
  const text = rules.flatMap(body => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
  // v1.38's 11.5 px label on an 18 px line (1.384615rem * 0.8125) and 12 px track font-size (0.923077rem * 0.8125, D-061).
  expect(css.match(/\n  \.j3-switch \{[^}]*font:[^;]*\/ ([\d.]+)rem/)?.[1]).toBe("1.1249996875");
  expect(css.match(/\n  \.j3-switch \.j3-switch-track \{[^}]*font-size: ([\d.]+)rem;/)?.[1]).toBe("0.7500000625");
});

it("keeps its own state when unbound and follows the parent when bound, as defineModel does (A3)", async () => {
  const alone = mount(J3Switch, { props: { label: "Auto-save" } });
  await alone.get("button").trigger("click");
  expect(alone.get("button").attributes("aria-checked")).toBe("true");
  await alone.get("button").trigger("click");
  expect(alone.get("button").attributes("aria-checked")).toBe("false");
  expect(alone.emitted("update:modelValue")).toEqual([[true], [false]]);
  const held = ref(false);
  const updates: boolean[] = [];
  const bound = mount(() => h(J3Switch, { label: "Held", modelValue: held.value, "onUpdate:modelValue": (value: boolean) => updates.push(value) }));
  await bound.get("button").trigger("click");
  expect(updates).toEqual([true]);
  expect(bound.get("button").attributes("aria-checked")).toBe("false");
  held.value = true;
  await nextTick();
  expect(bound.get("button").attributes("aria-checked")).toBe("true");
});

it("is one root, the switch button, so v-show and a template ref reach it (#219 review a4 F1)", async () => {
  const shown = ref(true);
  const switchRef = ref<InstanceType<typeof J3Switch> | null>(null);
  const wrapper = mount(() => withDirectives(h(J3Switch, { ref: switchRef, label: "Auto-save", loading: true }), [[vShow, shown.value]]));
  expect(wrapper.element.tagName).toBe("BUTTON");
  expect(switchRef.value?.$el).toBeInstanceOf(HTMLButtonElement);
  expect(wrapper.get("button").attributes("aria-busy")).toBe("true");
  shown.value = false;
  await nextTick();
  expect((wrapper.element as HTMLElement).style.display).toBe("none");
});

it("keeps a consumer's aria-invalid and aria-required, and joins its aria-describedby to the field's (#219 review a4 A-3)", () => {
  const alone = mount(J3Switch, { props: { label: "Sync" }, attrs: { "aria-invalid": "true", "aria-required": "true", "aria-describedby": "note" } });
  expect(alone.get("button").attributes()).toMatchObject({ "aria-invalid": "true", "aria-required": "true", "aria-describedby": "note" });
  const inField = mount(() => h(J3Field, { label: "Sync", hint: "Saved on change." }, () => [h(J3Switch, { "aria-describedby": "note" })]));
  const ids = inField.get("button").attributes("aria-describedby")?.split(" ") ?? [];
  expect(ids).toHaveLength(2);
  expect(ids[1]).toBe("note");
  expect(inField.find(`#${ids[0]}`).text()).toContain("Saved on change.");
  // The field's invalid and required states win over a consumer's false values.
  const conflict = mount(() => h(J3Field, { label: "Sync", error: "Turn sync on.", required: true }, () => [
    h(J3Switch, { "aria-invalid": "false", "aria-required": "false" }),
  ]));
  expect(conflict.get("button").attributes()).toMatchObject({ "aria-invalid": "true", "aria-required": "true" });
});

it("reads each density hook with the shipped value as its fallback and stays named by its label (#448)", () => {
  const css = readUiStyles();
  const root = css.match(/\n  \.j3-switch \{([^}]*)\}/)?.[1] ?? "";
  expect(root).toContain("min-width: var(--j3-switch-min-width, 0);");
  expect(root).toContain("justify-content: var(--j3-switch-justify-content, start);");
  const label = css.match(/\n  \.j3-switch \.j3-switch-label \{([^}]*)\}/)?.[1] ?? "";
  expect(label.trim().split(/\s*;\s*/).filter(Boolean)).toEqual([
    "position: var(--j3-switch-label-position, static)",
    "clip-path: var(--j3-switch-label-clip-path, none)",
    "width: var(--j3-switch-label-width, auto)",
    "height: var(--j3-switch-label-height, auto)",
    "overflow: var(--j3-switch-label-overflow, visible)",
  ]);

  // The hooks clip the label; they never take it out of the accessibility tree or change the markup that names the switch.
  expect(label).not.toMatch(/display|visibility/);
  const button = mount(J3Switch, { props: { label: "Auto-save" } }).get("button");
  expect(button.get(".j3-switch-label").text()).toBe("Auto-save");
  expect(button.get(".j3-switch-label").attributes("aria-hidden")).toBeUndefined();
});
