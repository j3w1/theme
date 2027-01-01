import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Prose, J3Provider } from "../src/index";
import {
  J3ApiTable,
  J3Callout,
  J3DocsLayout,
  J3DocsOutline,
  J3DosAndDonts,
  J3Pager,
} from "../src/docs";

describe("C6-02 docs-kit base (@j3w1/ui/docs)", () => {
  it("J3DocsLayout renders default fallbacks, custom slots, wide class, and propagates selectable", async () => {
    const fallback = mount(J3DocsLayout, { global: { plugins: [UI] } });
    expect(fallback.find(".j3-docs-layout-nav").text()).toBe("Contents");
    expect(fallback.find(".j3-docs-layout-content").text()).toBe("Guide content");
    expect(fallback.find(".j3-docs-layout-outline").text()).toBe("On this page");
    expect(fallback.classes()).not.toContain("j3-docs-layout--wide");
    fallback.unmount();

    const slotted = mount(J3DocsLayout, {
      props: { wide: true, selectable: "all" },
      slots: {
        navigation: () => "Portlight",
        default: () => h(J3Prose, { as: "section" }, () => [h("h4", "First shipment"), h("p", "Choose a departure port.")]),
        outline: () => "On this page",
      },
      global: { plugins: [UI] },
    });
    expect(slotted.classes()).toContain("j3-docs-layout--wide");
    expect(slotted.attributes("data-j3-selectable")).toBe("all");
    for (const el of slotted.findAll("[data-j3-selectable]")) {
      expect(el.attributes("data-j3-selectable")).toBe("all");
    }
    slotted.unmount();
  });

  it("J3DocsOutline renders items, active location, marker geometry, prefix, extra slot, and safe hrefs", async () => {
    const items = [
      { id: "usage", text: "Usage" },
      { id: "examples", label: "Examples" },
      { id: "api", text: "API" },
      { id: "javascript:alert(1)", text: "Unsafe" },
    ];
    const wrapper = mount(J3DocsOutline, {
      props: {
        items,
        active: "api",
        prefix: "j3docsoutline-",
        marker: { top: 48, height: 24 },
      },
      slots: {
        extra: () => h("a", { href: "#top" }, "Back to top"),
      },
      global: { plugins: [UI] },
    });

    const links = wrapper.findAll("a.j3-docs-outline-link");
    expect(links).toHaveLength(4);
    expect(links[0].attributes("href")).toBe("#j3docsoutline-usage");
    expect(links[1].text()).toBe("Examples");
    expect(links[2].attributes("data-active")).toBe("true");
    expect(links[2].attributes("aria-current")).toBe("location");
    expect(links[0].attributes("aria-current")).toBeUndefined();
    expect(wrapper.get(".j3-docs-outline-marker").attributes("style")).toContain("translateY(48px)");
    expect(wrapper.get(".j3-docs-outline-marker").attributes("style")).toContain("height: 24px");
    expect(wrapper.find(".j3-docs-outline-extra a").text()).toBe("Back to top");

    await links[1].trigger("click");
    expect(wrapper.emitted("navigate")).toEqual([["examples"]]);

    // An id is only ever a fragment, never a URL: the component adds the leading "#".
    await wrapper.setProps({ prefix: "" });
    expect(wrapper.findAll("a.j3-docs-outline-link")[3].attributes("href")).toBe("#javascript:alert(1)");
    await wrapper.setProps({ items: [{ id: "update:open" }, { id: "/api" }, { id: "#usage" }, { id: "" }, { id: "a\u0000b" }] });
    const hrefs = () => wrapper.findAll("a.j3-docs-outline-link").map((link) => link.attributes("href"));
    expect(hrefs()).toEqual(["#update:open", "#/api", "#usage", undefined, undefined]);
    await wrapper.setProps({ prefix: "p-" });
    expect(hrefs().slice(0, 2)).toEqual(["#p-update:open", "#p-/api"]);

    // An unsafe prefix gives no href at all.
    for (const prefix of ["javascript:", " JavaScript:", "#javascript:", "data:", "vbscript:", "\u0001x"]) {
      await wrapper.setProps({ prefix });
      expect(hrefs(), prefix).toEqual([undefined, undefined, undefined, undefined, undefined]);
    }

    // Non-finite marker values omit the marker cleanly.
    await wrapper.setProps({ marker: { top: Number.NaN, height: 24 } });
    expect(wrapper.find(".j3-docs-outline-marker").exists()).toBe(false);
    wrapper.unmount();
  });

  it("J3Pager renders both ends, first-page / last-page states, and strips unsafe link schemes", async () => {
    const both = mount(J3Pager, {
      props: {
        previous: { label: "Getting started", id: "build-docs-getting-started" },
        next: { label: "Reference", id: "build-docs-reference" },
      },
      global: { plugins: [UI] },
    });
    expect(both.get("a.j3-pager-prev").attributes("href")).toBe("#build-docs-getting-started");
    expect(both.get("a.j3-pager-next").attributes("href")).toBe("#build-docs-reference");
    both.unmount();

    const first = mount(J3Pager, {
      props: { next: { label: "Reference", id: "build-docs-reference" } },
      global: { plugins: [UI] },
    });
    expect(first.find(".j3-pager-prev").exists()).toBe(false);
    expect(first.find(".j3-pager-spacer").exists()).toBe(true);
    expect(first.get("a.j3-pager-next").text()).toContain("Reference");
    first.unmount();

    const last = mount(J3Pager, {
      props: { previous: { label: "Getting started", id: "update:open" } },
      global: { plugins: [UI] },
    });
    expect(last.get("a.j3-pager-prev").attributes("href")).toBe("#update:open");
    expect(last.find(".j3-pager-next").exists()).toBe(false);
    expect(last.find(".j3-pager-spacer").exists()).toBe(true);

    // href follows the kit's link rule; an empty href falls back to id.
    for (const href of ["guide/start.html", "guide.md", "?v=5", "/api", "../up", "#x", "https://example.com/x"]) {
      await last.setProps({ previous: { label: "Link", href, id: "unused" } });
      expect(last.get("a.j3-pager-prev").attributes("href")).toBe(href);
    }
    await last.setProps({ previous: { label: "Link", href: "", id: "x" } });
    expect(last.get("a.j3-pager-prev").attributes("href")).toBe("#x");
    last.unmount();

    const unsafe = mount(J3Pager, {
      props: {
        previous: { label: "Bad", href: "javascript:alert(1)" },
        next: { label: "Network", href: "//evil.example/x" },
      },
      global: { plugins: [UI] },
    });
    expect(unsafe.findAll("a")).toHaveLength(0);
    expect(unsafe.findAll(".j3-pager-link--static")).toHaveLength(2);
    unsafe.unmount();
  });

  it("J3ApiTable renders API and contract headers, rows, roles, and propagates selectable", async () => {
    const wrapper = mount(J3ApiTable, {
      props: {
        name: "Shipment",
        rows: [
          ["reference", "string", "Public shipment reference."],
          ["includeStops", "boolean · true", "Include scheduled stops."],
          ["@refresh", "event", "Request the latest estimate."],
        ],
        selectable: false,
      },
      global: { plugins: [UI] },
    });
    const table = wrapper.get('[role="table"]');
    expect(table.attributes("aria-label")).toBe("Shipment API");
    expect(table.attributes("data-api")).toBe("Shipment");
    expect(wrapper.findAll('[role="columnheader"]').map((el) => el.text())).toEqual([
      "Name",
      "Type and default",
      "Description",
    ]);
    expect(wrapper.findAll('.j3-api-table-row[role="row"]')).toHaveLength(3);
    for (const el of wrapper.findAll("[data-j3-selectable]")) {
      expect(el.attributes("data-j3-selectable")).toBe("false");
    }

    await wrapper.setProps({ contract: true });
    expect(wrapper.get('[role="table"]').attributes("aria-label")).toBe("Shipment");
    expect(wrapper.get('[role="table"]').attributes("data-api-interface")).toBe("Shipment");
    expect(wrapper.findAll('[role="columnheader"]')[1].text()).toBe("Type");
    wrapper.unmount();
  });

  it("J3ApiTable renders each row name as a copyable inline J3Code chip", async () => {
    const copied: string[] = [];
    const writeText = vi.fn(async (text: string) => {
      copied.push(text);
    });
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mount(J3ApiTable, {
      attachTo: document.body,
      props: {
        name: "Shipment",
        rows: [
          ["brand", "string", "Carrier brand."],
          ["truncate", "boolean · false", "Truncate long labels."],
        ],
      },
      global: { plugins: [UI] },
    });
    try {
      const cells = wrapper.findAll('.j3-api-table-name[role="cell"]');
      expect(cells).toHaveLength(2);
      const chips = wrapper.findAll('.j3-api-table-name > code.j3-code--inline[data-copy-chip][role="button"][tabindex="0"]');
      expect(chips).toHaveLength(2);
      expect(chips.map((el) => el.text())).toEqual(["brand", "truncate"]);

      await chips[0].trigger("click");
      await nextTick();
      await chips[1].trigger("keydown", { key: "Enter" });
      await nextTick();
      await chips[0].trigger("keydown", { key: " " });
      await nextTick();

      expect(copied).toEqual(["brand", "truncate", "brand"]);
    } finally {
      wrapper.unmount();
      if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
      else delete (navigator as unknown as Record<string, unknown>).clipboard;
    }
  });

  it("J3DosAndDonts renders paired Do and Don't guidance cards", () => {
    const wrapper = mount(J3DosAndDonts, {
      props: {
        good: "Give a precise ETA and the time of the last update.",
        bad: "Avoid reporting an estimate as a confirmed arrival.",
      },
      global: { plugins: [UI] },
    });
    expect(wrapper.get(".j3-dos-and-donts-do .j3-dos-and-donts-heading").text()).toBe("✓ Do");
    expect(wrapper.get(".j3-dos-and-donts-do .j3-dos-and-donts-copy").text()).toContain("precise ETA");
    expect(wrapper.get(".j3-dos-and-donts-dont .j3-dos-and-donts-heading").text()).toBe("× Don’t");
    expect(wrapper.get(".j3-dos-and-donts-dont .j3-dos-and-donts-copy").text()).toContain("confirmed arrival");
    wrapper.unmount();
  });

  it("J3Callout renders all kinds, error->danger mapping, custom title/slot, unknown fallback, and selection scope", async () => {
    const wrapper = mount(J3Callout, {
      props: { kind: "tip", title: "Track a shipment", text: "Pin the container.", selectable: "all" },
      global: { plugins: [UI] },
    });
    expect(wrapper.classes()).toContain("j3-callout--tip");
    expect(wrapper.get(".j3-callout-title").text()).toContain("Track a shipment");
    expect(wrapper.text()).toContain("Pin the container.");
    expect(wrapper.get('[data-j3-cmp="J3Icon"]').attributes("data-j3-selectable")).toBe("all");

    await wrapper.setProps({ kind: "error", title: undefined, text: "Check the destination." });
    expect(wrapper.classes()).toContain("j3-callout--danger");
    expect(wrapper.get(".j3-callout-title").text()).toContain("Error");

    await wrapper.setProps({ kind: "unknown" as never });
    expect(wrapper.classes()).toContain("j3-callout--note");
    expect(wrapper.get(".j3-callout-title").text()).toContain("Note");
    await wrapper.setProps({ kind: "toString" as never });
    expect(wrapper.classes()).toContain("j3-callout--note");
    wrapper.unmount();

    const slotted = mount(J3Callout, {
      props: { kind: "warning" },
      slots: { default: () => h("p", "Check the port code before dispatch.") },
      global: { plugins: [UI] },
    });
    expect(slotted.classes()).toContain("j3-callout--warning");
    expect(slotted.get("p").text()).toBe("Check the port code before dispatch.");
    slotted.unmount();
  });

  it("renders all six components deterministically under SSR", async () => {
    const app = createSSRApp({
      render: () =>
        h(J3Provider, null, () => [
          h(J3DocsLayout, { wide: true }, {
            navigation: () => "Portlight",
            default: () => [
              h(J3Callout, { kind: "tip", title: "Track", text: "Pin the container." }),
              h(J3DosAndDonts, { good: "Use precise dates.", bad: "Avoid vague ETAs." }),
              h(J3ApiTable, { name: "Shipment", rows: [["reference", "string", "Public reference."]] }),
              h(J3Pager, { previous: { id: "start", label: "Start" }, next: { id: "api", label: "API" } }),
            ],
            outline: () => h(J3DocsOutline, { items: [{ id: "usage", text: "Usage" }], active: "usage" }),
          }),
        ]),
    });
    app.use(UI);
    const html = await renderToString(app);
    for (const cmp of ["J3DocsLayout", "J3DocsOutline", "J3Pager", "J3ApiTable", "J3DosAndDonts", "J3Callout"]) {
      expect(html).toContain(`data-j3-cmp="${cmp}"`);
    }
  });

  it("uses only approved CSS variables (zero literal colours) in all six C6-02 stylesheets", () => {
    for (const file of [
      "j3docslayout.css",
      "j3docsoutline.css",
      "j3pager.css",
      "j3apitable.css",
      "j3dosanddonts.css",
      "j3callout.css",
    ]) {
      const css = readFileSync(resolve(import.meta.dirname, `../src/styles/components/${file}`), "utf8");
      expect(css, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(css, file).not.toMatch(/\b(?:rgb|rgba|hsl|hsla|oklch)\(/i);
    }
  });
});
