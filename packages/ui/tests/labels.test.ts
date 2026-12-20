import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { expect, it } from "vitest";
import UI, { J3Avatar, J3Badge, J3Chip, J3Icon, J3Provider } from "../src/index";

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
  expect(removeBtn.classes()).toContain("j3-button");
  expect(removeBtn.classes()).toContain("j3-button--tertiary");
  expect(removeBtn.classes()).toContain("j3-button--icon-only");
  expect(removeBtn.attributes("aria-label")).toBe("Remove Draft");
  const removeIcon = removeBtn.get('[data-j3-cmp="J3Icon"]');
  expect(removeIcon.attributes("style")).toContain("width: 18px");
  expect(removeIcon.attributes("style")).toContain("height: 18px");
  expect(removeIcon.get("svg").attributes("viewBox")).toBe("0 0 24 24");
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
  expect(anon.attributes("role")).toBeUndefined();
  expect(anon.attributes("aria-label")).toBeUndefined();
  expect(anon.attributes("aria-hidden")).toBe("true");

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

it("a2.2: removable J3Chip and J3Badge derive remove aria-label from default slot text, falling back to label or Remove (client + SSR)", async () => {
  const chipSlot = mount(J3Chip, { props: { removable: true }, slots: { default: () => "Peru" } });
  expect(chipSlot.get("button.j3-chip-remove").attributes("aria-label")).toBe("Remove Peru");

  const badgeSlot = mount(J3Badge, { props: { removable: true }, slots: { default: () => "Draft" } });
  expect(badgeSlot.get("button.j3-badge-remove").attributes("aria-label")).toBe("Remove Draft");

  const chipOverride = mount(J3Chip, { props: { label: "Old", removable: true }, slots: { default: () => "Peru" } });
  expect(chipOverride.get("button.j3-chip-remove").attributes("aria-label")).toBe("Remove Peru");

  const chipNested = mount(J3Chip, {
    props: { removable: true },
    slots: { default: () => h("span", [h("strong", "Pe"), "ru"]) },
  });
  expect(chipNested.get("button.j3-chip-remove").attributes("aria-label")).toBe("Remove Peru");

  const chipIconSlotWithLabel = mount(J3Chip, {
    props: { label: "Peru", removable: true },
    slots: { default: () => h(J3Icon, { name: "save" }) },
  });
  expect(chipIconSlotWithLabel.get("button.j3-chip-remove").attributes("aria-label")).toBe("Remove Peru");

  const chipUnnamed = mount(J3Chip, { props: { removable: true } });
  expect(chipUnnamed.get("button.j3-chip-remove").attributes("aria-label")).toBe("Remove");

  const badgeUnnamed = mount(J3Badge, { props: { removable: true } });
  expect(badgeUnnamed.get("button.j3-badge-remove").attributes("aria-label")).toBe("Remove");

  const ssrHtml = await renderToString(createSSRApp(() => [
    h(J3Chip, { removable: true }, () => "Peru"),
    h(J3Badge, { removable: true }, () => "Draft"),
    h(J3Chip, { label: "Old", removable: true }, () => "Peru"),
    h(J3Chip, { removable: true }),
    h(J3Badge, { removable: true }),
  ]).use(UI));
  expect(ssrHtml).toContain('aria-label="Remove Peru"');
  expect(ssrHtml).toContain('aria-label="Remove Draft"');
  expect(ssrHtml).toContain('aria-label="Remove"');
  expect(ssrHtml).not.toContain('aria-label="Remove "');
  expect(ssrHtml).not.toContain('aria-label="Remove Old"');
});

it("a2.9: J3Avatar hides unnamed/src-only avatars as decorative and preserves caller aria-label or aria-labelledby (client + SSR)", async () => {
  const srcOnly = mount(J3Avatar, { props: { src: "/ada.png" } });
  expect(srcOnly.attributes("role")).toBeUndefined();
  expect(srcOnly.attributes("aria-label")).toBeUndefined();
  expect(srcOnly.attributes("aria-hidden")).toBe("true");

  const empty = mount(J3Avatar);
  expect(empty.attributes("role")).toBeUndefined();
  expect(empty.attributes("aria-label")).toBeUndefined();
  expect(empty.attributes("aria-hidden")).toBe("true");

  const nameOnly = mount(J3Avatar, { props: { name: "Ana" } });
  expect(nameOnly.attributes("role")).toBe("img");
  expect(nameOnly.attributes("aria-label")).toBe("Ana");
  expect(nameOnly.attributes("aria-hidden")).toBeUndefined();

  const callerLabel = mount(J3Avatar, { props: { src: "/ada.png" }, attrs: { "aria-label": "Ada portrait" } });
  expect(callerLabel.attributes("role")).toBe("img");
  expect(callerLabel.attributes("aria-label")).toBe("Ada portrait");
  expect(callerLabel.attributes("aria-hidden")).toBeUndefined();

  const callerLabelledBy = mount(J3Avatar, { props: { src: "/ada.png" }, attrs: { "aria-labelledby": "user-heading" } });
  expect(callerLabelledBy.attributes("role")).toBe("img");
  expect(callerLabelledBy.attributes("aria-label")).toBeUndefined();
  expect(callerLabelledBy.attributes("aria-labelledby")).toBe("user-heading");
  expect(callerLabelledBy.attributes("aria-hidden")).toBeUndefined();

  const ssrSrcOnly = await renderToString(createSSRApp(() => h(J3Avatar, { src: "/ada.png" })).use(UI));
  expect(ssrSrcOnly).toContain('aria-hidden="true"');
  expect(ssrSrcOnly).not.toContain('role="img"');
  expect(ssrSrcOnly).not.toContain("aria-label=");

  const ssrEmpty = await renderToString(createSSRApp(() => h(J3Avatar)).use(UI));
  expect(ssrEmpty).toContain('aria-hidden="true"');
  expect(ssrEmpty).not.toContain('role="img"');
  expect(ssrEmpty).not.toContain("aria-label=");

  const ssrCaller = await renderToString(createSSRApp(() => h(J3Avatar, { src: "/ada.png", "aria-label": "Ada portrait" })).use(UI));
  expect(ssrCaller).toContain('role="img"');
  expect(ssrCaller).toContain('aria-label="Ada portrait"');
  expect(ssrCaller).not.toContain('aria-hidden="true"');

  const ssrLabelledBy = await renderToString(createSSRApp(() => h(J3Avatar, { src: "/ada.png", "aria-labelledby": "user-heading" })).use(UI));
  expect(ssrLabelledBy).toContain('role="img"');
  expect(ssrLabelledBy).toContain('aria-labelledby="user-heading"');
  expect(ssrLabelledBy).not.toContain("aria-label=");
  expect(ssrLabelledBy).not.toContain('aria-hidden="true"');
});

it("a2.4: j3avatar parity spec follows Analyst A33 and drops Alt tint without substituting 40 px", async () => {
  const parityPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "parity/j3avatar.mjs");
  const mod = (await import(pathToFileURL(parityPath).href)) as { default: { states: Record<string, unknown> } };
  expect(Object.keys(mod.default.states)).toEqual(["small", "medium"]);
});

it("a2.10: verify-clean-install keeps pre-C1 popoverProps untouched and isolates popoverCountProps in the C3 block", () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  const source = readFileSync(path.join(repoRoot, "scripts/verify-clean-install.mjs"), "utf8");
  expect(source).toContain('export const popoverProps: J3PopoverProps = { label: "Details", open: undefined, disabled: false };');
  const c3Section = source.split("// C3 components: props checks (C3 coordinator).")[1] ?? "";
  expect(c3Section).toContain('export const popoverCountProps: J3PopoverProps = { label: "Filter", count: 8 };');
});

it("a4.1 & a4.2: removable J3Badge and J3Chip update remove button aria-label when parent replaces slot function", async () => {
  const current = ref("Peru");
  const Host = defineComponent({
    setup() {
      return () => {
        const snapshot = current.value;
        return h("div", [
          h(J3Badge, { removable: true }, { default: () => snapshot }),
          h(J3Chip, { removable: true }, { default: () => snapshot }),
        ]);
      };
    },
  });
  const w = mount(Host);
  expect(w.find(".j3-badge-remove").attributes("aria-label")).toBe("Remove Peru");
  expect(w.find(".j3-chip-remove").attributes("aria-label")).toBe("Remove Peru");

  current.value = "Chile";
  await nextTick();
  expect(w.find(".j3-badge").text()).toContain("Chile");
  expect(w.find(".j3-badge-remove").attributes("aria-label")).toBe("Remove Chile");
  expect(w.find(".j3-chip").text()).toContain("Chile");
  expect(w.find(".j3-chip-remove").attributes("aria-label")).toBe("Remove Chile");
});

it("a4.3: J3Avatar ignores non-standard camel-case ariaLabel/ariaLabelledby in SSR so it never emits unnamed role=img", async () => {
  const ssrCamel = await renderToString(
    createSSRApp(() => h(J3Avatar, { src: "/ada.png", ariaLabel: "Ada portrait" } as Record<string, unknown>)).use(UI),
  );
  expect(ssrCamel).toContain('aria-hidden="true"');
  expect(ssrCamel).not.toContain('role="img"');

  const ssrCamelBy = await renderToString(
    createSSRApp(() => h(J3Avatar, { src: "/ada.png", ariaLabelledby: "user-heading" } as Record<string, unknown>)).use(UI),
  );
  expect(ssrCamelBy).toContain('aria-hidden="true"');
  expect(ssrCamelBy).not.toContain('role="img"');
});
