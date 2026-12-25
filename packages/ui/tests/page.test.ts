import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Badge, J3Button, J3Page, J3PageHeader, J3Provider, J3ScrollArea } from "../src/index";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => vi.restoreAllMocks());

it("renders the page as a main landmark with its header, content and no footer by default", () => {
  const wrapper = mount(J3Page, {
    props: { title: "Batch review", description: "5 orders awaiting sign-off" },
    slots: { default: () => h("p", { class: "body" }, "Order 4471") },
  });
  expect(wrapper.element.tagName).toBe("MAIN");
  expect(wrapper.classes()).toEqual(["j3-page"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Page");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.attributes("role")).toBeUndefined();
  expect(wrapper.attributes("tabindex")).toBeUndefined();
  const children = [...wrapper.element.children].map(node => `${node.tagName.toLowerCase()}.${node.className}`);
  expect(children).toEqual(["header.j3-page-header", "p.body"]);
  const header = wrapper.getComponent(J3PageHeader);
  expect(header.props("level")).toBe(1);
  expect(wrapper.findAll("h1").map(node => node.text())).toEqual(["Batch review"]);
  expect(wrapper.findAll("h2, h3, h4, h5, h6")).toHaveLength(0);
  expect(wrapper.get("small.j3-page-header-description").text()).toBe("5 orders awaiting sign-off");
  expect(wrapper.find("footer").exists()).toBe(false);
  expect(wrapper.findComponent(J3ScrollArea).exists()).toBe(false);
  wrapper.unmount();
});

it("draws the header from a title or an actions slot, lets the header slot replace it, and adds the footer row", () => {
  const bare = mount(J3Page, { props: { description: "Only a description" }, slots: { default: () => "Body" } });
  expect(bare.find("header").exists()).toBe(false);
  expect(bare.text()).toBe("Body");
  bare.unmount();

  const actions = mount(J3Page, { slots: { actions: () => h(J3Button, null, () => "Export"), footer: () => h(J3Button, null, () => "Sign off") } });
  const header = actions.get("header.j3-page-header");
  expect(header.get(".j3-page-header-actions").text()).toBe("Export");
  expect(header.get("h1").text()).toBe("");
  const footer = actions.get("main > footer.j3-page-footer");
  expect(footer.text()).toBe("Sign off");
  expect(actions.element.lastElementChild).toBe(footer.element);
  actions.unmount();

  const custom = mount(J3Page, {
    props: { title: "Ignored" },
    slots: { header: () => h(J3PageHeader, { title: "Section", level: 2 }), actions: () => "Not drawn" },
  });
  expect(custom.findAll("header")).toHaveLength(1);
  expect(custom.get("header h2").text()).toBe("Section");
  expect(custom.find("h1").exists()).toBe(false);
  expect(custom.text()).not.toContain("Not drawn");
  custom.unmount();
});

it("scrolls the content in a scroll area named by the title when a valid height is given", async () => {
  const wrapper = mount(J3Page, { props: { title: "Log" }, slots: { default: () => h("p", "Line") } });
  const area = () => wrapper.findComponent(J3ScrollArea);
  expect(area().exists()).toBe(false);
  await wrapper.setProps({ height: 240 });
  expect(area().props("label")).toBe("Log");
  expect(area().props("scrollKey")).toBeUndefined();
  expect((area().element as HTMLElement).style.height).toBe("240px");
  expect(area().get("p").text()).toBe("Line");
  expect(wrapper.get("header").element.nextElementSibling).toBe(area().element);
  await wrapper.setProps({ height: " 50vh " });
  expect((area().element as HTMLElement).style.height).toBe("50vh");
  // v1.38 scrolls only for a truthy height (p.height ?), so 0 is unset, never a 0 px scroll area.
  for (const height of [0, -0, -1, Number.NaN, Number.POSITIVE_INFINITY, "", "  ", undefined]) {
    await wrapper.setProps({ height });
    expect(area().exists()).toBe(false);
    expect(wrapper.get("p").text()).toBe("Line");
  }
  wrapper.unmount();
});

it("names the scroll region by the title also under a header slot, and leaves aria-label on the main landmark (review a8)", () => {
  const wrapper = mount(J3Page, {
    props: { title: "Recent activity", height: 120 },
    attrs: { "aria-label": "Activity page" },
    slots: { header: () => h("h2", { class: "custom" }, "Activity"), default: () => h("p", "Line") },
  });
  expect(wrapper.find("h1").exists()).toBe(false);
  expect(wrapper.get("h2.custom").text()).toBe("Activity");
  expect(wrapper.attributes("aria-label")).toBe("Activity page");
  const viewport = wrapper.get(".j3-scroll-area-viewport");
  expect(viewport.attributes("role")).toBe("region");
  expect(viewport.attributes("aria-label")).toBe("Recent activity");
  wrapper.unmount();
});

it("marks a compact page with a class only, as v1.38 does, and passes attributes to the landmark", () => {
  const wrapper = mount(J3Page, { props: { compact: true }, attrs: { role: "region", "aria-label": "Preview" } });
  expect(wrapper.classes()).toEqual(["j3-page", "j3-page--compact"]);
  expect(wrapper.attributes("role")).toBe("region");
  expect(wrapper.attributes("aria-label")).toBe("Preview");
  wrapper.unmount();
});

it("renders the page header as a header row with a heading, its description, leading content and an actions box", () => {
  const wrapper = mount(J3PageHeader, {
    props: { title: "Shipments", description: "8 in transit" },
    slots: { leading: () => h("span", { class: "lead" }, "◆"), actions: () => h(J3Button, null, () => "Refresh") },
  });
  expect(wrapper.element.tagName).toBe("HEADER");
  expect(wrapper.classes()).toEqual(["j3-page-header"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3PageHeader");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.attributes("role")).toBeUndefined();
  const children = [...wrapper.element.children].map(node => `${node.tagName.toLowerCase()}.${node.className}`);
  expect(children).toEqual(["span.lead", "div.j3-page-header-text", "div.j3-page-header-actions"]);
  const text = wrapper.get(".j3-page-header-text");
  expect([...text.element.children].map(node => `${node.tagName.toLowerCase()}.${node.className}`))
    .toEqual(["h1.j3-page-header-title", "small.j3-page-header-description"]);
  expect(text.get("h1").text()).toBe("Shipments");
  expect(text.get("small").text()).toBe("8 in transit");
  expect(wrapper.get(".j3-page-header-actions").text()).toBe("Refresh");
  wrapper.unmount();

  const plain = mount(J3PageHeader, { props: { title: "Shipments" } });
  expect(plain.find("small").exists()).toBe(false);
  expect(plain.find(".j3-badge").exists()).toBe(false);
  expect(plain.get(".j3-page-header-actions").element.childElementCount).toBe(0);
  plain.unmount();
});

it("renders J3PageHeader count through J3Badge between the title and actions, writes numbers as 1,200 in every provider locale, and forwards it from J3Page", async () => {
  const header = mount(J3PageHeader, {
    props: { title: "Shipments", level: 2, count: 8 },
    slots: { actions: () => h(J3Button, null, () => "Refresh") },
  });
  const children = [...header.element.children].map(node => `${node.tagName.toLowerCase()}.${node.className}`);
  expect(children).toEqual(["div.j3-page-header-text", "span.j3-badge j3-badge--quiet", "div.j3-page-header-actions"]);
  const badge = header.getComponent(J3Badge);
  expect(badge.props("label")).toBe(8);
  expect(badge.text()).toBe("8");
  expect(badge.attributes("data-j3-selectable")).toBe("false");

  await header.setProps({ count: 0 });
  expect(header.getComponent(J3Badge).text()).toBe("0");
  await header.setProps({ count: "8 open" });
  expect(header.getComponent(J3Badge).text()).toBe("8 open");
  for (const empty of [undefined, null, ""]) {
    await header.setProps({ count: empty as never });
    expect(header.findComponent(J3Badge).exists()).toBe(false);
  }
  header.unmount();

  const localized = mount(J3Provider, {
    props: { locale: "de-DE" },
    slots: { default: () => h(J3PageHeader, { title: "Shipments", count: 1200 }) },
  });
  expect(localized.getComponent(J3Badge).text()).toBe("1,200");
  localized.unmount();

  const pageWithCount = mount(J3Page, { props: { title: "Batch review", count: 5 } });
  expect(pageWithCount.getComponent(J3PageHeader).props("count")).toBe(5);
  expect(pageWithCount.getComponent(J3Badge).text()).toBe("5");
  pageWithCount.unmount();

  const pageCountOnly = mount(J3Page, { props: { count: 5 }, slots: { default: () => "Body" } });
  expect(pageCountOnly.find("header").exists()).toBe(false);
  expect(pageCountOnly.findComponent(J3Badge).exists()).toBe(false);
  pageCountOnly.unmount();
});

it("draws heading levels 1 to 6 from a number or its numeric string, falls back to 1 otherwise, and lets the default slot replace the title", async () => {
  const wrapper = mount(J3PageHeader, { props: { title: "Shipments" } });
  const tag = () => wrapper.get(".j3-page-header-title").element.tagName;
  expect(tag()).toBe("H1");
  // v1.38 renders "h" + level, so a numeric string draws the same heading as its number.
  for (const level of [1, 2, 3, 4, 5, 6, "1", "2", "3", "4", "5", "6"] as const) {
    await wrapper.setProps({ level });
    expect(tag()).toBe(`H${level}`);
    expect(wrapper.findAll("h1, h2, h3, h4, h5, h6")).toHaveLength(1);
  }
  for (const level of [0, 7, 2.5, -1, Number.NaN, "0", "7", "2.5", " 2", "02", "", "h2"]) {
    await wrapper.setProps({ level: level as never });
    expect(tag()).toBe("H1");
  }
  wrapper.unmount();

  const slotted = mount(J3PageHeader, { props: { title: "Ignored", level: 3 }, slots: { default: () => [h("em", "Carton"), " 4471"] } });
  expect(slotted.get("h3").html()).toBe('<h3 class="j3-page-header-title"><em>Carton</em> 4471</h3>');
  slotted.unmount();
});

it("follows the provider scope and an explicit selection preference", () => {
  const wrapper = mount(J3Provider, {
    props: { selectable: false },
    slots: { default: () => [h(J3Page, { title: "Page" }), h(J3PageHeader, { title: "Head", selectable: "all" })] },
  });
  const marked = wrapper.findAll("[data-j3-cmp]").slice(1).map(node => [node.attributes("data-j3-cmp"), node.attributes("data-j3-selectable")]);
  expect(marked).toEqual([["J3Page", "false"], ["J3PageHeader", "false"], ["J3PageHeader", "all"]]);
  wrapper.unmount();
});

it("hydrates a page with its header, scroll area and footer without mismatches", async () => {
  const tree = () => h(J3Provider, () => [
    h(J3Page, { title: "Batch review", description: "5 orders", height: 120 }, {
      actions: () => h(J3Button, null, () => "Export"),
      default: () => [h("p", "Order 4471")],
      footer: () => h(J3Button, { variant: "primary" }, () => "Sign off"),
    }),
    h("section", [h(J3PageHeader, { title: "Shipments", level: 2, count: 8 }, { leading: () => h("span", "◆") })]),
  ]);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(html).toContain('<main class="j3-page" data-j3-cmp="J3Page" data-j3-selectable="true">');
  expect(html).toContain('<h1 class="j3-page-header-title"><!--[-->Batch review<!--]--></h1>');
  expect(html).toContain('<h2 class="j3-page-header-title"><!--[-->Shipments<!--]--></h2>');
  expect(html).toContain('<span class="j3-badge j3-badge--quiet" data-j3-cmp="J3Badge" data-j3-selectable="false"><!--[-->8<!--]--><!--v-if--></span>');
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const client = createSSRApp(tree).use(UI);
  client.mount(host);
  const messages = [...warn.mock.calls, ...error.mock.calls].map(args => args.map(String).join(" "));
  expect(messages.filter(text => /hydration/i.test(text))).toEqual([]);
  expect(host.innerHTML).toBe(html);
  client.unmount();
  host.remove();
});

it("writes every font size and text line height of the page blocks as D-061 rem products, tokens or unitless leadings", () => {
  // A60: the page blocks live in their own stylesheets, read in their cascade order.
  const css = ["j3page", "j3pageheader"].map(id => "\n" + readFileSync(path.join(pkgRoot, `src/styles/components/${id}.css`), "utf8")).join("");
  const start = css.indexOf("/* J3Page, from v1.38");
  const header = css.indexOf("/* J3PageHeader, from v1.38", start);
  const end = css.indexOf("\n}", header);
  expect([start, header, end].every(index => index > 0)).toBe(true);
  const block = css.slice(start, end);
  const tokens = readFileSync(path.join(pkgRoot, "../../exports/tokens.css"), "utf8");
  const resolve = (value: string): string => {
    const name = value.match(/^var\((--[\w-]+)\)$/)?.[1];
    if (!name) return value;
    const own = block.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1] ?? tokens.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1];
    return own ? resolve(own.trim()) : `unresolved ${name}`;
  };
  const declarations = [...block.matchAll(/(font-size|line-height):\s*([^;]+);/g)].map(([, property, value]) => [property, value.trim(), resolve(value.trim())]);
  expect(declarations.length).toBeGreaterThanOrEqual(10);
  // Every declaration is either a resolved v5 token (rem or unitless leading) or an exact calc(<v1.38-rem> * 0.8125)
  // product per D-061; bare rounded rem literals (such as 1.125rem or 1rem) fail.
  const wrong = declarations.filter(([property, raw, resolved]) => {
    if (raw.startsWith("var(")) {
      return !(/^\d*\.?\d+rem$/.test(resolved) || (property === "line-height" && /^\d*\.?\d+$/.test(resolved)));
    }
    return !/^calc\(\d*\.?\d+rem \* 0\.8125\)$/.test(raw);
  });
  expect(wrong).toEqual([]);
});
