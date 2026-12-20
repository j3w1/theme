import { mount } from "@vue/test-utils";
import { readUiStyles } from "./helpers/styles";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, onUpdated, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { J3Button, J3Wizard } from "../src/index";
import { focusRings } from "../src/metadata/focus";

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
  const css = readUiStyles();
  const rules = [...css.matchAll(/\.j3-wizard[^{]*\{([^}]*)\}/g)];
  const text = rules.flatMap(([, body]) => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration).not.toMatch(/\dpx/);
});

it("hands focus to a native input button in the actions slot before falling back to the body", async () => {
  const wizard = mount(J3Wizard, {
    attachTo: document.body,
    props: { steps, modelValue: 1, disabled: true },
    slots: { actions: () => h("input", { type: "button", value: "Save draft" }) },
  });
  const back = wizard.findAll("button")[0].element;
  const saveDraft = wizard.get('input[type="button"]').element as HTMLInputElement;
  back.focus();
  expect(document.activeElement).toBe(back);
  await wizard.setProps({ modelValue: 0 });
  await nextTick();
  expect(back.disabled).toBe(true);
  expect(document.activeElement).toBe(saveDraft);
  wizard.unmount();
});

it.each(["open", "closed"] as const)("hands focus to an available action inside a %s shadow root without stealing external focus", async mode => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode });
  const container = document.createElement("div");
  shadow.appendChild(container);
  const wizard = mount(J3Wizard, {
    attachTo: container,
    props: { steps, modelValue: 1 },
  });
  const [back, next] = wizard.findAll("button").map(b => b.element);
  back.focus();
  expect(shadow.activeElement).toBe(back);
  await wizard.setProps({ modelValue: 0 });
  await nextTick();
  expect(back.disabled).toBe(true);
  expect(shadow.activeElement).toBe(next);

  // Moving focus outside the shadow root in the same update must not be stolen back.
  const external = document.createElement("button");
  external.textContent = "Outside";
  document.body.appendChild(external);
  await wizard.setProps({ modelValue: 1 });
  back.focus();
  expect(shadow.activeElement).toBe(back);
  const update = wizard.setProps({ modelValue: 0 });
  external.focus();
  await update;
  await nextTick();
  expect(document.activeElement).toBe(external);

  wizard.unmount();
  external.remove();
  host.remove();
});

it.each(["open", "closed"] as const)("does not steal focus when a parent updated hook moves focus onto a focusable %s shadow host (a5.1)", async mode => {
  const host = document.createElement("div");
  host.tabIndex = -1;
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode });
  const container = document.createElement("div");
  shadow.appendChild(container);
  const step = ref(1);
  let focusHostOnUpdate = false;
  const Host = defineComponent(() => {
    onUpdated(() => {
      if (focusHostOnUpdate) {
        focusHostOnUpdate = false;
        host.focus();
      }
    });
    return () => h(J3Wizard, { steps, modelValue: step.value });
  });
  const wrapper = mount(Host, { attachTo: container });
  const [back] = wrapper.findAll("button").map(b => b.element);
  back.focus();
  expect(shadow.activeElement).toBe(back);
  focusHostOnUpdate = true;
  step.value = 0;
  await nextTick();
  await nextTick();
  expect(back.disabled).toBe(true);
  expect(document.activeElement).toBe(host);
  expect(shadow.activeElement).toBeFalsy();
  wrapper.unmount();
  host.remove();
});

it("hands focus to an enabled input type=image in the actions slot before falling back to the body (a5.2)", async () => {
  const wizard = mount(J3Wizard, {
    attachTo: document.body,
    props: { steps, modelValue: 1, disabled: true },
    slots: { actions: () => h("input", { type: "image", alt: "Submit with icon" }) },
  });
  const back = wizard.findAll("button")[0].element;
  const imageSubmit = wizard.get('input[type="image"]').element as HTMLInputElement;
  back.focus();
  expect(document.activeElement).toBe(back);
  await wizard.setProps({ modelValue: 0 });
  await nextTick();
  expect(back.disabled).toBe(true);
  expect(document.activeElement).toBe(imageSubmit);
  wizard.unmount();
});

it("maps the body fallback focus-visible ring to Highlight in forced-colors mode and registers it out of Tab order (a5.3, a5.4)", () => {
  const css = readUiStyles();
  expect(css).toMatch(/@media\s*\(forced-colors:\s*active\)\s*\{[^}]*\.j3-wizard\s*>\s*\.j3-wizard-body:focus-visible[^}]*outline-color:\s*Highlight/s);
  const bodyEntry = focusRings.J3Wizard.find(entry => entry.selector === ".j3-wizard-body");
  expect(bodyEntry).toBeDefined();
  expect(bodyEntry?.ring).toEqual({ offset: -1 });
  expect(bodyEntry?.tabStop).toBe(false);
});

it("hands focus to native details disclosure, contenteditable host, and area[href] actions without explicit tabindex (a6.1)", async () => {
  for (const [label, renderSlot, selector] of [
    ["details without summary", () => h("details", "More info"), "details"],
    ["contenteditable host", () => h("div", { contenteditable: "true" }, "Notes"), '[contenteditable="true"]'],
    ["area[href]", () => h("map", { name: "act" }, [h("area", { href: "#help", alt: "Help" })]), "area[href]"],
  ] as const) {
    const wizard = mount(J3Wizard, {
      attachTo: document.body,
      props: { steps, modelValue: 1, disabled: true },
      slots: { actions: renderSlot },
    });
    const back = wizard.findAll("button")[0].element;
    const target = wizard.get(selector).element as HTMLElement;
    back.focus();
    await wizard.setProps({ modelValue: 0 });
    await nextTick();
    expect(document.activeElement, label).toBe(target);
    wizard.unmount();
  }
});

it("skips a slotted action inside an aria-disabled group and falls back to the body (a6.2)", async () => {
  const wizard = mount(J3Wizard, {
    attachTo: document.body,
    props: { steps, modelValue: 1, disabled: true },
    slots: {
      actions: () => h("div", { role: "group", "aria-disabled": "true" }, [
        h("select", [h("option", "Option A")]),
      ]),
    },
  });
  const back = wizard.findAll("button")[0].element;
  const body = wizard.get(".j3-wizard-body").element;
  back.focus();
  await wizard.setProps({ modelValue: 0 });
  await nextTick();
  expect(document.activeElement).toBe(body);
  wizard.unmount();
});

it("does not skip enabled wizard buttons inside an open dialog nested under an inert ancestor (a6.3)", async () => {
  const inertWrap = document.createElement("div");
  inertWrap.setAttribute("inert", "");
  const dialog = document.createElement("dialog");
  inertWrap.appendChild(dialog);
  document.body.appendChild(inertWrap);
  dialog.showModal();
  const wizard = mount(J3Wizard, {
    attachTo: dialog,
    props: { steps, modelValue: 1 },
  });
  const [back, next] = wizard.findAll("button").map(b => b.element);
  // Simulate browser modal focusability (Happy DOM marks inert descendants unfocusable even inside showModal):
  // verify J3Wizard does not pre-reject Back with an [inert] * selector before calling Back.focus().
  const focusSpy = vi.spyOn(back, "focus").mockImplementation(() => {
    Object.defineProperty(document, "activeElement", { configurable: true, value: back });
  });
  Object.defineProperty(document, "activeElement", { configurable: true, value: next });
  await wizard.setProps({ disabled: true });
  await nextTick();
  expect(focusSpy).toHaveBeenCalledTimes(1);
  delete (document as unknown as Record<string, unknown>).activeElement;
  wizard.unmount();
  inertWrap.remove();
});

it("preserves focus when a fallback action's focus handler redirects focus elsewhere (a6.4)", async () => {
  const outside = document.createElement("button");
  outside.textContent = "Outside target";
  document.body.appendChild(outside);
  const wizard = mount(J3Wizard, {
    attachTo: document.body,
    props: { steps, modelValue: 1, disabled: true },
    slots: {
      actions: () => h("input", {
        type: "image",
        alt: "Redirect",
        onFocus() { outside.focus(); },
      }),
    },
  });
  const back = wizard.findAll("button")[0].element;
  back.focus();
  await wizard.setProps({ modelValue: 0 });
  await nextTick();
  expect(document.activeElement).toBe(outside);
  wizard.unmount();
  outside.remove();
});
