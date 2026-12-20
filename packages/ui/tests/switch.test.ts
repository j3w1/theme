import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3Provider, J3Switch } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("renders a switch button with the track, the thumb and the label, and no On or Off word", async () => {
  const wrapper = mount(J3Switch, { props: { label: "Auto-save" } });
  const button = wrapper.get("button");
  expect(button.element.tagName).toBe("BUTTON");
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
  const css = readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/index.css"), "utf8");
  const rules = [...css.matchAll(/\n  ([^{}\n@]*\.j3-switch(?![\w-])[^{]*)\{([^}]*)\}/g)].map(match => match[2]);
  expect(rules.length).toBeGreaterThan(0);
  const text = rules.flatMap(body => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
  // v1.38's 11.5 px label on an 18 px line.
  expect(css.match(/\n  \.j3-switch \{[^}]*font:[^;]*\/ ([\d.]+)rem/)?.[1]).toBe("1.125");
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

it("announces loading through a polite status named Saving beside the switch, outside its busy subtree (R-b3)", async () => {
  const wrapper = mount(J3Switch, { props: { label: "Syncing", loading: true, modelValue: true }, attrs: { class: "extra", "data-row": "1" } });
  const button = wrapper.get("button");
  expect(button.attributes()).toMatchObject({ "aria-busy": "true", "data-row": "1" });
  expect(button.classes()).toEqual(expect.arrayContaining(["j3-switch", "extra"]));
  const status = wrapper.get(".j3-switch-status");
  expect(status.attributes()).toMatchObject({ role: "status", "aria-label": "Saving" });
  expect(status.attributes("data-row")).toBeUndefined();
  expect(button.find(".j3-switch-status").exists()).toBe(false);
  await wrapper.setProps({ loading: false });
  expect(wrapper.find(".j3-switch-status").exists()).toBe(false);
  expect(button.attributes("aria-busy")).toBeUndefined();
});
