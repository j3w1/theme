import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { J3Button, J3Wizard } from "../src/index";

const steps = ["Prepare", { label: "Verify", id: 2 }, "Send"];
afterEach(() => vi.restoreAllMocks());

it("requests one step at a time and emits finish only on the last step", async () => {
  const wizard = mount(J3Wizard, { props: { steps } });
  const [back, forward] = wizard.findAll("button");
  expect(wizard.findAllComponents(J3Button)).toHaveLength(2);
  expect(back.text()).toBe("Back");
  expect(back.element.disabled).toBe(true);
  await back.trigger("click");
  expect(wizard.emitted("update:modelValue")).toBeUndefined();
  expect(forward.text()).toBe("Next");
  await forward.trigger("click");
  expect(wizard.emitted("update:modelValue")).toEqual([[1]]);
  expect(wizard.get("[aria-current=step]").text()).toContain("1. Prepare");
  await wizard.setProps({ modelValue: 1 });
  await back.trigger("click");
  await forward.trigger("click");
  expect(wizard.emitted("update:modelValue")).toEqual([[1], [0], [2]]);
  expect(wizard.emitted("finish")).toBeUndefined();
  await wizard.setProps({ modelValue: 2 });
  expect(forward.text()).toBe("Finish");
  await forward.trigger("click");
  expect(wizard.emitted("finish")).toEqual([[]]);
  expect(wizard.emitted("update:modelValue")).toHaveLength(3);
  wizard.unmount();
});

it.each([
  { steps: [], modelValue: 0 },
  { steps, modelValue: -2 },
  { steps, modelValue: steps.length + 1 },
  { steps, modelValue: 0.5 },
])("has no current step or navigation for $modelValue in $steps", async props => {
  const wizard = mount(J3Wizard, {
    props,
    slots: { default: ({ index, step }) => h("strong", `${index} ${step}`) },
  });
  const [back, next] = wizard.findAll("button");
  await back.trigger("click");
  await next.trigger("click");
  expect(wizard.emitted("update:modelValue")).toBeUndefined();
  expect(wizard.emitted("finish")).toBeUndefined();
  expect(back.element.disabled).toBe(true);
  expect(next.element.disabled).toBe(true);
  expect(next.text()).toBe("Next");
  expect(wizard.find("[aria-current], .j3-wizard-step--done").exists()).toBe(false);
  expect(wizard.get("[aria-live]").text()).toBe("");
  expect(wizard.get("strong").text()).toBe("-1 undefined");
  wizard.unmount();
});

it("waits for a valid controlled index after the list shrinks", async () => {
  const wizard = mount(J3Wizard, { props: { steps, modelValue: 2 } });
  const [back, forward] = wizard.findAll("button");
  await wizard.setProps({ steps: ["Prepare"] });
  await forward.trigger("click");
  await back.trigger("click");
  expect(wizard.emitted("finish")).toBeUndefined();
  expect(wizard.emitted("update:modelValue")).toBeUndefined();
  expect(wizard.find("[aria-current]").exists()).toBe(false);
  await wizard.setProps({ modelValue: 0 });
  expect(wizard.get("[aria-current]").text()).toContain("1. Prepare");
  expect(back.element.disabled).toBe(true);
  expect(forward.text()).toBe("Finish");
  await forward.trigger("click");
  expect(wizard.emitted("finish")).toEqual([[]]);
  wizard.unmount();
});

it("updates the step and busy announcements independently across ticks", async () => {
  const wizard = mount(J3Wizard, { props: { steps } });
  const step = wizard.get("[aria-live=polite]");
  await wizard.setProps({ busy: true });
  expect(step.text()).toBe("Step 1 of 3: Prepare");
  const busy = wizard.get("[role=status]");
  expect(busy.text()).toBe("Next in progress");
  await wizard.setProps({ modelValue: 1 });
  expect(step.text()).toBe("Step 2 of 3: Verify");
  expect(busy.text()).toBe("Next in progress");
  await wizard.setProps({ busy: false });
  expect(step.text()).toBe("Step 2 of 3: Verify");
  expect(busy.text()).toBe("");
  await wizard.setProps({ modelValue: 2 });
  await wizard.setProps({ busy: true });
  expect(step.text()).toBe("Step 3 of 3: Send");
  expect(busy.text()).toBe("Finish in progress");
  wizard.unmount();
});

it("renders the indexed step, named actions and custom labels, with content selection", async () => {
  const wizard = mount(J3Wizard, {
    props: { steps, modelValue: 1, backLabel: "Previous", nextLabel: "Continue", finishLabel: "Publish", selectable: "all" },
    slots: {
      default: ({ index, step }) => h("strong", index + " " + JSON.stringify(step)),
      actions: () => h("button", "Save draft"),
    },
  });
  expect(wizard.attributes("data-j3-selectable")).toBe("all");
  expect(wizard.get("strong").text()).toBe('1 {"label":"Verify","id":2}');
  expect(wizard.findAll("button").map(button => button.text())).toEqual(["Previous", "Save draft", "Continue"]);
  await wizard.setProps({ modelValue: 2, steps: [{ title: "Choose" }, { name: "Review" }, "Publish"] });
  expect(wizard.get("strong").text()).toBe('2 "Publish"');
  expect(wizard.get("ol").text()).toContain("1. Choose (done)");
  expect(wizard.get("ol").text()).toContain("2. Review (done)");
  expect(wizard.findAll("button").at(-1)?.text()).toBe("Publish");
  wizard.unmount();
});

it("disables forward only when disabled and blocks both directions while busy", async () => {
  const wizard = mount(J3Wizard, { props: { steps, modelValue: 1, disabled: true } });
  const [back, forward] = wizard.findAll("button");
  expect(forward.element.disabled).toBe(true);
  await forward.trigger("click");
  await back.trigger("click");
  expect(wizard.emitted("update:modelValue")).toEqual([[0]]);
  for (const modelValue of [1, 2]) {
    await wizard.setProps({ disabled: false, busy: true, modelValue });
    expect(back.element.disabled).toBe(true);
    expect(forward.element.disabled).toBe(false);
    expect(forward.attributes("aria-busy")).toBe("true");
    expect(forward.attributes("aria-disabled")).toBe("true");
    expect(forward.get("svg").attributes("viewBox")).toBe("0 0 12 12");
    await back.trigger("click");
    await forward.trigger("click");
  }
  expect(wizard.emitted("finish")).toBeUndefined();
  expect(wizard.emitted("update:modelValue")).toEqual([[0]]);
  wizard.unmount();
});

it("hydrates the busy step and scoped content without changing server markup", async () => {
  const tree = () => h(J3Wizard, { steps, modelValue: 1, busy: true }, { default: ({ index }: { index: number }) => h("strong", index) });
  const html = await renderToString(createSSRApp(tree));
  expect(html).toContain('aria-current="step"');
  expect(html).toContain("<strong>1</strong>");
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  const host = document.createElement("div");
  host.innerHTML = html;
  const current = host.querySelector("[aria-current]");
  const app = createSSRApp(tree);
  app.mount(host);
  expect(host.querySelector("[aria-current]")).toBe(current);
  expect([...warn.mock.calls, ...error.mock.calls].flat().join(" ")).not.toMatch(/hydration|mismatch/i);
  app.unmount();
});

it("keeps wizard type and line heights in rem (A16, D-061)", () => {
  const css = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/index.css"), "utf8");
  const rules = [...css.matchAll(/\.j3-wizard[^{]*\{([^}]*)\}/g)];
  const text = rules.flatMap(([, body]) => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration).not.toMatch(/\dpx/);
});
