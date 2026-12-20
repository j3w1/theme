import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, ref } from "vue";
import { expect, it } from "vitest";
import UI, { J3Disclosure, J3Provider } from "../src/index";

it("renders a closed full-width disclosure row by default with a rose chevron after the title", () => {
  const wrapper = mount(J3Disclosure, {
    props: { label: "Shipment details" },
    slots: { default: () => "18 labels · 2 cartons" },
  });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Disclosure");
  expect(wrapper.classes()).toEqual(expect.arrayContaining(["j3-disclosure", "j3-disclosure--row"]));
  expect(wrapper.classes()).not.toContain("j3-disclosure--open");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");

  const button = wrapper.find("button.j3-disclosure-trigger");
  expect(button.exists()).toBe(true);
  expect(button.attributes("type")).toBe("button");
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(button.attributes("aria-controls")).toBeUndefined();
  expect(button.element.children[0].className).toContain("j3-disclosure-title");
  expect(button.element.children[0].textContent).toBe("Shipment details");
  expect(button.element.children[1].className).toContain("j3-disclosure-chevron");
  expect(button.element.children[1].getAttribute("aria-hidden")).toBe("true");
  expect(button.element.children[1].textContent).toBe("›");
  expect(wrapper.find(".j3-disclosure-body").exists()).toBe(false);
});

it("toggles open and closed on click, emits update:open, and syncs external open prop changes", async () => {
  const open = ref(false);
  const emitted: boolean[] = [];
  const wrapper = mount(() =>
    h(
      J3Disclosure,
      {
        label: "Details",
        open: open.value,
        "onUpdate:open": (next: boolean) => {
          open.value = next;
          emitted.push(next);
        },
      },
      { default: () => "No unresolved changes." },
    ),
  );
  const button = wrapper.find("button.j3-disclosure-trigger");
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(wrapper.find(".j3-disclosure-body").exists()).toBe(false);

  await button.trigger("click");
  expect(open.value).toBe(true);
  expect(emitted).toEqual([true]);
  expect(wrapper.classes()).toContain("j3-disclosure--open");
  expect(button.attributes("aria-expanded")).toBe("true");
  const body = wrapper.find(".j3-disclosure-body");
  expect(body.exists()).toBe(true);
  expect(body.text()).toBe("No unresolved changes.");
  expect(button.attributes("aria-controls")).toBe(body.attributes("id"));

  await button.trigger("click");
  expect(open.value).toBe(false);
  expect(emitted).toEqual([true, false]);
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(wrapper.find(".j3-disclosure-body").exists()).toBe(false);

  open.value = true;
  await wrapper.vm.$nextTick();
  expect(wrapper.find(".j3-disclosure-body").exists()).toBe(true);
  expect(button.attributes("aria-expanded")).toBe("true");
});

it("works uncontrolled when update:open is not bound", async () => {
  const wrapper = mount(J3Disclosure, {
    props: { label: "Diagnostics" },
    slots: { default: () => "exit 0" },
  });
  await wrapper.find("button.j3-disclosure-trigger").trigger("click");
  expect(wrapper.find(".j3-disclosure-body").text()).toBe("exit 0");
  expect(wrapper.emitted("update:open")).toEqual([[true]]);
});

it("blocks toggling and emitting when disabled", async () => {
  const wrapper = mount(J3Disclosure, {
    props: { label: "Details", disabled: true },
    slots: { default: () => "No unresolved changes." },
  });
  expect(wrapper.classes()).toContain("j3-disclosure--disabled");
  const button = wrapper.find("button.j3-disclosure-trigger");
  expect(button.attributes("disabled")).toBeDefined();
  await button.trigger("click");
  expect(wrapper.emitted("update:open")).toBeUndefined();
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(wrapper.find(".j3-disclosure-body").exists()).toBe(false);
});

it("supports the #summary slot override in default and summary variants", () => {
  const wrapper = mount(J3Disclosure, {
    props: { label: "Fallback" },
    slots: {
      summary: () => h("span", { class: "custom-summary" }, "Custom summary"),
      default: () => "Body",
    },
  });
  expect(wrapper.find(".j3-disclosure-title .custom-summary").text()).toBe("Custom summary");
});

it("renders the compact summary variant with leading chevron, preview count, and default item list", async () => {
  const items = ["packing.pdf", "invoice.pdf", "customs.pdf", "labels.pdf", "receipt.pdf"];
  const wrapper = mount(J3Disclosure, {
    props: {
      variant: "summary",
      summaryPrefix: "Included",
      summaryItems: items,
      previewCount: 3,
    },
  });
  expect(wrapper.classes()).toContain("j3-disclosure--summary");
  const button = wrapper.find("button.j3-disclosure-trigger");
  expect(button.element.children[0].className).toContain("j3-disclosure-chevron");
  expect(button.element.children[1].className).toContain("j3-disclosure-title");
  expect(button.find(".j3-disclosure-title").text()).toBe("Included: packing.pdf, invoice.pdf, customs.pdf and 2 more");

  await button.trigger("click");
  const listItems = wrapper.findAll(".j3-disclosure-body ul.j3-disclosure-list > li");
  expect(listItems.map(li => li.text())).toEqual(items);
});

it("activates summary variant automatically when summaryItems is non-empty and omits overflow wording when all fit", () => {
  const wrapper = mount(J3Disclosure, {
    props: { summaryPrefix: "Attached", summaryItems: ["a.txt", "b.txt"], previewCount: 3 },
  });
  expect(wrapper.classes()).toContain("j3-disclosure--summary");
  expect(wrapper.find(".j3-disclosure-title").text()).toBe("Attached: a.txt, b.txt");
});

it("inherits selectable from J3Provider and honours explicit selectable overrides", () => {
  const wrapper = mount(() =>
    h(J3Provider, { selectable: false }, () => [
      h(J3Disclosure, { label: "Inherited" }),
      h(J3Disclosure, { label: "Override", selectable: "all" }),
    ]),
  );
  const disclosures = wrapper.findAll('[data-j3-cmp="J3Disclosure"]');
  expect(disclosures[0].attributes("data-j3-selectable")).toBe("false");
  expect(disclosures[1].attributes("data-j3-selectable")).toBe("all");
});

it("renders live SSR markup in closed, open, and summary states", async () => {
  const closedHtml = await renderToString(
    createSSRApp(() =>
      h(J3Provider, null, () =>
        h(J3Disclosure, { label: "Details", open: false }, { default: () => "Hidden body" }),
      ),
    ).use(UI),
  );
  expect(closedHtml).toContain('aria-expanded="false"');
  expect(closedHtml).not.toContain("Hidden body");

  const openHtml = await renderToString(
    createSSRApp(() =>
      h(J3Provider, null, () =>
        h(J3Disclosure, { label: "Details", open: true }, { default: () => "Visible body" }),
      ),
    ).use(UI),
  );
  expect(openHtml).toContain('aria-expanded="true"');
  expect(openHtml).toContain("Visible body");
  expect(openHtml).toContain("j3-disclosure--open");

  const summaryHtml = await renderToString(
    createSSRApp(() =>
      h(J3Provider, null, () =>
        h(J3Disclosure, { variant: "summary", open: true, summaryItems: ["a", "b", "c", "d"] }),
      ),
    ).use(UI),
  );
  expect(summaryHtml).toContain("Included: a, b, c and 1 more");
  expect(summaryHtml).toContain("j3-disclosure-list");
});

it("ships layered, prefixed, zero-literal disclosure CSS with forced-colors and reduced-motion rules", () => {
  const css = readUiStyles();
  expect(css).toContain(".j3-disclosure");
  expect(css).toContain(".j3-disclosure-trigger:focus-visible");
  expect(css).toContain("outline-offset: -1px");
  expect(css).toContain("var(--color-v5-selected)");
  expect(css).toContain("var(--color-v5-rose)");
  expect(css).toContain("var(--color-v5-heading)");
  expect(css).toContain("var(--color-v5-focus)");
  expect(css).toContain("var(--v5-state-disabled-opacity)");
  expect(css).toContain("Highlight");
  expect(css).toContain('data-j3-motion="reduce"');
});
