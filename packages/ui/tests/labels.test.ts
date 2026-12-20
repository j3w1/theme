import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { expect, it } from "vitest";
import UI, { J3Avatar, J3Badge, J3Chip, J3Provider } from "../src/index";

it("J3Badge renders a static span by default with quiet tone and chrome selection", () => {
  const wrapper = mount(J3Badge, { props: { label: "ok" } });
  expect(wrapper.element.tagName).toBe("SPAN");
  expect(wrapper.classes()).toEqual(["j3-badge", "j3-badge--quiet"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Badge");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.attributes("disabled")).toBeUndefined();
  expect(wrapper.text()).toBe("ok");
});

it("J3Badge resolves status states and action tone, formats numbers, and prefers default slot", () => {
  const cases: Array<[string, string]> = [
    ["ok", "j3-badge--ok"],
    ["success", "j3-badge--ok"],
    ["warn", "j3-badge--warn"],
    ["warning", "j3-badge--warn"],
    ["waiting", "j3-badge--warn"],
    ["danger", "j3-badge--danger"],
    ["error", "j3-badge--danger"],
    ["failed", "j3-badge--danger"],
    ["fail", "j3-badge--danger"],
    ["down", "j3-badge--danger"],
    ["info", "j3-badge--info"],
    ["working", "j3-badge--info"],
    ["action", "j3-badge--action"],
    ["quiet", "j3-badge--quiet"],
  ];
  for (const [tone, cls] of cases) {
    const wrapper = mount(J3Badge, { props: { label: tone, tone: tone as never } });
    expect(wrapper.classes()).toContain(cls);
  }
  const num = mount(J3Badge, { props: { label: 1280 } });
  expect(num.text()).toBe("1,280");
  const slotted = mount(J3Badge, { props: { label: "ignored" }, slots: { default: () => "Custom" } });
  expect(slotted.text()).toBe("Custom");
});

it("J3Badge supports pressed toggle button, removable button, disabled state, and emits click/remove", async () => {
  const toggle = mount(J3Badge, { props: { label: "Alerts", pressed: false } });
  expect(toggle.element.tagName).toBe("BUTTON");
  expect(toggle.attributes("type")).toBe("button");
  expect(toggle.attributes("aria-pressed")).toBe("false");
  await toggle.trigger("click");
  expect(toggle.emitted("click")).toHaveLength(1);

  const disabledToggle = mount(J3Badge, { props: { label: "Alerts", pressed: true, disabled: true } });
  expect(disabledToggle.attributes("disabled")).toBeDefined();
  expect(disabledToggle.attributes("aria-pressed")).toBe("true");
  await disabledToggle.trigger("click");
  expect(disabledToggle.emitted("click")).toBeUndefined();

  const removable = mount(J3Badge, { props: { label: "Draft", removable: true } });
  expect(removable.element.tagName).toBe("SPAN");
  const removeBtn = removable.get("button.j3-badge-remove");
  expect(removeBtn.attributes("aria-label")).toBe("Remove Draft");
  await removeBtn.trigger("click");
  expect(removable.emitted("remove")).toHaveLength(1);
  expect(removable.emitted("click")).toBeUndefined();

  const disabledSpan = mount(J3Badge, { props: { label: "Locked", removable: true, disabled: true } });
  expect(disabledSpan.attributes("aria-disabled")).toBe("true");
  expect(disabledSpan.attributes("disabled")).toBeUndefined();
  expect(disabledSpan.get("button.j3-badge-remove").attributes("disabled")).toBeDefined();
  await disabledSpan.get("button.j3-badge-remove").trigger("click");
  expect(disabledSpan.emitted("remove")).toBeUndefined();
});

it("J3Chip renders static span, tones, variants (code, version, unit), and unit ignores interactive props", () => {
  const plain = mount(J3Chip, { props: { label: "Batch 14" } });
  expect(plain.element.tagName).toBe("SPAN");
  expect(plain.classes()).toEqual(["j3-chip", "j3-chip--quiet"]);
  expect(plain.attributes("data-j3-cmp")).toBe("J3Chip");
  expect(plain.attributes("data-j3-selectable")).toBe("false");

  for (const [tone, cls] of [
    ["ok", "j3-chip--ok"],
    ["warning", "j3-chip--warn"],
    ["error", "j3-chip--danger"],
    ["info", "j3-chip--info"],
    ["violet", "j3-chip--violet"],
    ["bright", "j3-chip--bright"],
  ] as const) {
    const w = mount(J3Chip, { props: { label: tone, tone } });
    expect(w.classes()).toContain(cls);
  }

  expect(mount(J3Chip, { props: { label: "R14", variant: "code" } }).classes()).toContain("j3-chip--code");
  expect(mount(J3Chip, { props: { label: "v5.0.0", variant: "version" } }).classes()).toContain("j3-chip--version");

  const unit = mount(J3Chip, { props: { label: "USD", variant: "unit", pressed: true, removable: true } });
  expect(unit.element.tagName).toBe("SPAN");
  expect(unit.classes()).toEqual(["j3-chip", "j3-chip--unit"]);
  expect(unit.attributes("aria-pressed")).toBeUndefined();
  expect(unit.find("button").exists()).toBe(false);
  expect(unit.text()).toBe("USD");
});

it("J3Chip renders interactive button when pressed is boolean, removable chip with 7x7 SVG cross, and respects disabled", async () => {
  const filter = mount(J3Chip, { props: { label: "Forms", pressed: false } });
  expect(filter.element.tagName).toBe("BUTTON");
  expect(filter.attributes("type")).toBe("button");
  expect(filter.attributes("aria-pressed")).toBe("false");
  await filter.trigger("click");
  expect(filter.emitted("click")).toHaveLength(1);

  const selected = mount(J3Chip, { props: { label: "Forms", pressed: true } });
  expect(selected.attributes("aria-pressed")).toBe("true");

  const disabled = mount(J3Chip, { props: { label: "Archived", pressed: false, disabled: true } });
  expect(disabled.attributes("disabled")).toBeDefined();
  await disabled.trigger("click");
  expect(disabled.emitted("click")).toBeUndefined();

  const removable = mount(J3Chip, { props: { label: "Peru", removable: true } });
  expect(removable.element.tagName).toBe("SPAN");
  expect(removable.classes()).toContain("j3-chip--removable");
  const removeBtn = removable.get("button.j3-chip-remove");
  expect(removeBtn.attributes("aria-label")).toBe("Remove Peru");
  const svg = removeBtn.get("svg");
  expect(svg.attributes("viewBox")).toBe("0 0 7 7");
  expect(svg.attributes("width")).toBe("7");
  expect(svg.attributes("height")).toBe("7");
  await removeBtn.trigger("click");
  expect(removable.emitted("remove")).toHaveLength(1);
  expect(removable.emitted("click")).toBeUndefined();
});

it("J3Avatar renders role=img, aria-label, initials fallback, image error recovery, rem sizing, and presence dot", async () => {
  const def = mount(J3Avatar, { props: { name: "Ana" } });
  expect(def.element.tagName).toBe("SPAN");
  expect(def.attributes("role")).toBe("img");
  expect(def.attributes("aria-label")).toBe("Ana");
  expect(def.attributes("data-j3-cmp")).toBe("J3Avatar");
  expect(def.attributes("data-j3-selectable")).toBe("true");
  expect(def.text()).toBe("An");
  expect(def.attributes("style")).toContain("calc(");

  const anon = mount(J3Avatar);
  expect(anon.text()).toBe("?");
  expect(anon.attributes("aria-label")).toBe("");

  const present = mount(J3Avatar, { props: { name: "Ana", size: 32, presence: "online" } });
  expect(present.attributes("aria-label")).toBe("Ana · online");
  expect(present.classes()).toContain("j3-avatar--presence");
  const dot = present.get("i.j3-avatar-presence");
  expect(dot.classes()).toContain("j3-avatar-presence--online");
  expect(dot.attributes("aria-hidden")).toBe("true");

  const withImg = mount(J3Avatar, { props: { name: "Ming", src: "/ming.png", presence: "busy" } });
  expect(withImg.find("img.j3-avatar-image").exists()).toBe(true);
  expect(withImg.get("img").attributes("alt")).toBe("");
  await withImg.get("img").trigger("error");
  expect(withImg.find("img").exists()).toBe(false);
  expect(withImg.text()).toBe("Mi");
  await withImg.setProps({ src: "/ming-2.png" });
  expect(withImg.find("img.j3-avatar-image").exists()).toBe(true);
});

it("J3Badge, J3Chip, and J3Avatar render cleanly in SSR and inherit provider selection", async () => {
  const html = await renderToString(createSSRApp(() =>
    h(J3Provider, { selectable: true }, () => [
      h(J3Badge, { label: 24, tone: "action" }),
      h(J3Chip, { label: "Forms", pressed: true }),
      h(J3Chip, { label: "USD", variant: "unit" }),
      h(J3Avatar, { name: "MK", size: 32, presence: "away" }),
    ]),
  ).use(UI));
  expect(html).toContain('data-j3-cmp="J3Badge"');
  expect(html).toContain("j3-badge--action");
  expect(html).toContain("24");
  expect(html).toContain('data-j3-cmp="J3Chip"');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain("j3-chip--unit");
  expect(html).toContain('data-j3-cmp="J3Avatar"');
  expect(html).toContain("j3-avatar-presence--away");
  expect(html).toContain('aria-label="MK · away"');
});
