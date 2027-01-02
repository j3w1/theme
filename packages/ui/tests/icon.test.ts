import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { computed, createSSRApp, defineComponent, h, nextTick, ref, withDirectives } from "vue";
import { expect, it } from "vitest";
import UI, { J3Icon, J3Provider, useJ3Config, useSelectable, vJ3Selectable } from "../src/index";
import paths from "../src/icons/paths.json";
import { STATUS_GLYPHS } from "../src/metadata/display";

it("renders decorative icons in currentColor with density sizing, brand class and explicit pixel overrides", async () => {
  const wrapper = mount(J3Icon, { props: { name: "incoming" } });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Icon");
  expect(wrapper.attributes("aria-hidden")).toBe("true");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.classes()).toEqual(["j3-icon"]);
  expect(wrapper.attributes("style")).toBeUndefined();
  expect(wrapper.get("svg").attributes("focusable")).toBe("false");
  expect(wrapper.get("svg").attributes("stroke")).toBe("currentColor");
  // Presentation fallback for pages without styles.css; the stylesheet sets the same width.
  expect(wrapper.get("svg").attributes("stroke-width")).toBe("1.8");
  expect(wrapper.get("svg").attributes("viewBox")).toBe("0 0 24 24");
  expect(wrapper.get("path").attributes("d")).toBeTruthy();
  for (const brand of [true, false]) {
    await wrapper.setProps({ brand, size: 18 });
    expect(wrapper.classes()).toEqual(brand ? ["j3-icon", "j3-icon-brand"] : ["j3-icon"]);
    expect(wrapper.element.style.color).toBe("");
    expect(wrapper.element.style.width).toBe("18px");
    expect(wrapper.element.style.height).toBe("18px");
  }
  await wrapper.setProps({ size: -1 });
  expect(wrapper.element.style.width).toBe("");
  wrapper.unmount();
});

it("draws the six pull-request state icons with default colour classes and accessible labels", () => {
  const cases = [
    ["pr-draft", "Draft pull request"],
    ["pr-running", "Pull request checks running"],
    ["pr-failed", "Pull request checks failed"],
    ["pr-ready", "Pull request ready"],
    ["pr-merged", "Merged pull request"],
    ["pr-closed", "Closed pull request"],
  ] as const;
  for (const [name, label] of cases) {
    const wrapper = mount(J3Icon, { props: { name }, global: { plugins: [UI] } });
    expect(wrapper.classes()).toEqual(["j3-icon", `j3-icon--${name}`]);
    expect(wrapper.attributes("aria-hidden")).toBeUndefined();
    expect(wrapper.get("svg").attributes("role")).toBe("img");
    expect(wrapper.get("svg").attributes("aria-label")).toBe(label);
    expect(wrapper.get("svg path").attributes("d")).toBeTruthy();
    wrapper.unmount();
  }
});

it("loads the frozen unmodified mark and ignores unknown or inherited property names", async () => {
  const wrapper = mount(J3Icon, { props: { name: "j3w1" } });
  const data = wrapper.get("img").attributes("src")!;
  expect(data).toMatch(/^data:image\/svg\+xml,/);
  const bytes = decodeURIComponent(data.slice(data.indexOf(",") + 1));
  expect(createHash("sha256").update(bytes).digest("hex")).toBe("bd800ecf4cc5d47ac4a21cc53639d10eac761003218beb196c215a6b2cf45cfc");
  for (const name of ["constructor", "__proto__", "unknown"]) {
    await wrapper.setProps({ name });
    expect(wrapper.find(".j3-icon").exists()).toBe(false);
  }
  wrapper.unmount();
});

it("propagates locale, time zone, motion and icon overrides through nested scopes", async () => {
  const Save = () => h("svg", { "data-source": "provider" });
  const Reader = defineComponent({
    setup() {
      const config = useJ3Config();
      return () => h("output", config.value.locale + " " + config.value.timeZone);
    },
  });
  const wrapper = mount(J3Provider, {
    props: { locale: "es", timeZone: "America/Lima", motion: "reduce", icons: { save: Save }, selectable: false },
    slots: { default: () => h(J3Provider, { selectable: true }, () => [
      h(Reader), h(J3Icon, { name: "save" }), h(J3Icon, { name: "credit", selectable: "all" }),
    ]) },
  });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Provider");
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.get("output").text()).toBe("es America/Lima");
  expect(wrapper.get(".j3-provider .j3-provider").attributes("data-j3-motion")).toBe("reduce");
  expect(wrapper.get("[data-source]").attributes("data-source")).toBe("provider");
  expect(wrapper.findAll(".j3-icon").map(icon => icon.attributes("data-j3-selectable"))).toEqual(["true", "all"]);
  await wrapper.setProps({ icons: {}, timeZone: "Asia/Shanghai" });
  expect(wrapper.find("[data-source]").exists()).toBe(false);
  expect(wrapper.get("path").attributes("d")).toBeTruthy();
  expect(wrapper.get("output").text()).toBe("es Asia/Shanghai");
  wrapper.unmount();
});

it("keeps role defaults unless a selection preference is supplied", () => {
  const Reader = defineComponent({
    setup() {
      const content = useSelectable();
      const chrome = useSelectable("chrome");
      return () => h("p", String(content.value) + "/" + String(chrome.value));
    },
  });
  const unscoped = mount(Reader, { global: { plugins: [[UI, { locale: "es" }]] } });
  expect(unscoped.text()).toBe("true/false");
  unscoped.unmount();
  const scoped = mount(Reader, { global: { plugins: [[UI, { selectable: "all" }]] } });
  expect(scoped.text()).toBe("all/all");
  scoped.unmount();
});

it("updates directive selection on a live element", async () => {
  const value = ref(false);
  const wrapper = mount(defineComponent({
    setup() {
      const mode = computed(() => value.value ? "all" as const : false);
      return () => withDirectives(h("code"), [[vJ3Selectable, mode.value]]);
    },
  }));
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  value.value = true;
  await wrapper.vm.$nextTick();
  expect(wrapper.attributes("data-j3-selectable")).toBe("all");
  wrapper.unmount();
});

it("scopes a bare selection directive without replacing the consumer class", () => {
  const wrapper = mount(defineComponent({
    setup: () => () => withDirectives(h("code", { class: "example" }), [[vJ3Selectable]]),
  }));
  expect(wrapper.classes()).toEqual(["example", "j3-selectable"]);
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  wrapper.unmount();
});

it("emits the same selection class and attribute as server rendering", () => {
  const wrapper = mount(defineComponent({
    setup: () => () => withDirectives(h("code", "123"), [[vJ3Selectable, "all"]]),
  }));
  expect(wrapper.element.outerHTML).toBe('<code class="j3-selectable" data-j3-selectable="all">123</code>');
  wrapper.unmount();
});

// Every name in v1.38's second icon table (ui.js art), fixed here so a lost name fails (#656, A270).
const V138_ART = (
  "agents attach auto box cal card cert chat china clock close closed contact copy delivered down file github globe hand " +
  "image inbox kbd key layers lock map merge merged more pback phome phone play plus precents prev refresh screen search " +
  "send sharp steps stop sys term up usage voice work zoom " +
  "rm-diamond rm-grid rm-lens rm-lines rm-pencil rm-star rm-target rm-tools " +
  "sg-absent sg-danger sg-fallback sg-info sg-loading sg-neutral sg-ok sg-queued sg-review sg-silent sg-unknown sg-warn sg-working"
).split(" ");

const withMarks = { global: { plugins: [UI] } };
const draws = (name: string) => {
  const wrapper = mount(J3Icon, { props: { name }, ...withMarks });
  const drawn = wrapper.find("path, circle, rect, img, use").exists();
  wrapper.unmount();
  return drawn;
};

it("draws every icon name of v1.38's second table", () => {
  expect(new Set(V138_ART).size).toBe(72);
  expect(V138_ART.filter(name => !draws(name))).toEqual([]);
});

it("draws each v1.38 family in its own box and paint", () => {
  const svg = (name: string) => {
    const wrapper = mount(J3Icon, { props: { name }, ...withMarks });
    const node = wrapper.get("svg");
    expect(wrapper.classes()).toEqual(["j3-icon"]);
    // .j3-icon-glyph sets the kit's 1.8 stroke, which would replace these icons' own.
    expect(node.classes()).toEqual([]);
    return node;
  };
  const line = svg("globe");
  expect(line.attributes()).toMatchObject({
    viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.35", "stroke-linecap": "round", "stroke-linejoin": "round",
  });
  expect(line.get("circle").attributes()).toEqual({ cx: "8", cy: "8", r: "5.5" });
  expect(svg("layers").get("g").attributes("transform")).toBe("translate(0 -0.5)");
  expect(svg("agents").findAll("rect")).toHaveLength(3);
  expect(svg("agents").findAll("path")).toHaveLength(1);
  expect(svg("term").get("rect").attributes()).toEqual({ x: "2", y: "3", width: "12", height: "10" });
  expect(svg("merged").findAll('circle[fill="currentColor"]')).toHaveLength(3);
  expect(svg("rm-star").attributes()).toMatchObject({ viewBox: "0 0 10 11", fill: "currentColor", stroke: "none" });
  expect(svg("sg-fallback").attributes()).toMatchObject({ viewBox: "0 0 10 10", fill: "currentColor", stroke: "none" });
  const working = svg("sg-working").get("path");
  expect(working.attributes()).toEqual({ d: STATUS_GLYPHS.working.d, "fill-rule": "evenodd" });
});

it("keeps the kit's drawing for a name in both tables, and an app's own icon before either", () => {
  const kit = mount(J3Icon, { props: { name: "close" }, ...withMarks });
  expect(kit.get("svg").attributes("viewBox")).toBe("0 0 24 24");
  const own = mount(J3Icon, {
    props: { name: "globe" },
    global: { plugins: [[UI, { icons: { globe: () => h("svg", { "data-source": "app" }) } }]] },
  });
  expect(own.get("svg").attributes("data-source")).toBe("app");
  for (const name of ["rm-", "sg-", "rm-constructor", "sg-toString", "sg-nothing"]) {
    expect(mount(J3Icon, { props: { name }, ...withMarks }).find(".j3-icon").exists(), name).toBe(false);
  }
});

it("draws every icon name written in the kit's components, examples and page text", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
  // icon="…", icon: "…" and J3Icon's name, also inside JSON strings.
  const literal = /(?<![\w:.-])(?:"icon"|'icon'|icon)\s*[:=]\s*\\?["']([^"'\\]+)|<J3Icon\b[^>]*?\sname=\\?["']([^"'\\]+)|h\(J3Icon,\s*\{[^}]*?\bname:\s*["']([^"']+)/g;
  const files = globSync(["packages/ui/src/**/*.{vue,ts,json}", "packages/ui/examples/**/*.vue"], { cwd: root })
    // J3QuickActions draws its own finance icons ("add", "request"), not J3Icon's. In api-notes.json "icon" is a prop's
    // name and its value the sentence that describes it.
    .filter(file => !/\/(?:balance-hero\.ts|api-notes\.json)$/.test(file));
  const used = files.flatMap(file => [...readFileSync(path.join(root, file), "utf8").matchAll(literal)]
    .map(match => ({ file, name: (match[1] ?? match[2] ?? match[3])! })));
  expect(used.length).toBeGreaterThan(50);
  // J3FileBrowser draws its tabs and pinned places from its own small set, so its example may also use those names.
  const explorer = readFileSync(path.join(root, "packages/ui/src/components/J3FileBrowser.vue"), "utf8");
  const inExplorer = (file: string, name: string) => file.endsWith("examples/J3FileBrowser.vue") && explorer.includes(`\n  ${name}: "M`);
  expect(used.filter(({ file, name }) => !draws(name) && !inExplorer(file, name))).toEqual([]);
});

/** The source from start to the end of one expression: its closing quote, or a comma, semicolon or bracket outside it. */
function expressionAt(source: string, start: number): string {
  const first = source[start]!;
  let depth = 0;
  let quote = "";
  for (let i = start; i < source.length; i += 1) {
    const char = source[i]!;
    if (quote) {
      if (char === "\\") i += 1;
      else if (char === quote) {
        quote = "";
        if (first === char && !depth) return source.slice(start, i + 1);
      }
    } else if (/["'`]/.test(char)) quote = char;
    else if (/[([{]/.test(char)) depth += 1;
    else if (/[)\]}]/.test(char) && --depth < 0) return source.slice(start, i);
    else if (/[,;]/.test(char) && !depth) return source.slice(start, i);
  }
  return source.slice(start);
}
/** Every string an expression for an icon can give: bindings, ternaries, fallbacks, maps, defaults and functions. */
function iconStrings(source: string): string[] {
  const starts = [
    // A space before the colon is a ternary (a ? icon : b) or the next bound attribute, which has its own match.
    ...source.matchAll(/(?:(["'])[\w$]*icon[\w$]*\1|(?<![\w$.-])[\w$]*icon[\w$]*(?!["']))(?:\??:|\s*=(?![=>]))\s*/gi),
    ...source.matchAll(/\bfunction\s+[\w$]*icon[\w$]*\s*\([^)]*\)[^{]*(?=\{)/gi),
    ...source.matchAll(/<J3Icon\b(?:"[^"]*"|'[^']*'|[^"'>])*?\s(?::|v-bind:)?name=/g),
    ...source.matchAll(/\bh\(J3Icon,\s*(?=\{)/g),
  ];
  return starts.flatMap((match) => {
    const expression = expressionAt(source, match.index + match[0].length)
      // What an expression only compares with is no icon.
      .replace(/[!=]==?\s*(["'`])[^"'`]*\1/g, "").replace(/(["'`])[^"'`]*\1\s*[!=]==?/g, "");
    return [...expression.matchAll(/(?<=["'`])[\w-]+(?=["'`])/g)].map(([name]) => name);
  });
}

it("names no icon of the full set inside the kit, because a component imported alone does not carry it (A278)", () => {
  const alone = (name: string) => mount(J3Icon, { props: { name }, global: { config: { warnHandler() {} } } }).find("svg, img").exists();
  const full = (name: string) => draws(name) && !alone(name);
  for (const source of [
    '<J3Button icon="inbox" />',
    `<J3Button :icon="open ? 'inbox' : undefined" />`,
    `<J3Button :icon="icon || 'inbox'" />`,
    '<J3Icon v-if="n > 0" name="inbox" :size="14" />',
    `<J3Icon v-bind:name="name ?? 'inbox'" />`,
    'h(J3Icon, { size: 14, name: open ? "close" : "inbox" })',
    'h(J3Button, { icon: open\n  ? "close"\n  : "inbox" })',
    'icon: { required: false, default: "inbox" },',
    'const ICONS = { ok: "check", mail: "inbox" };',
    'const icon = computed(() => (props.open ? "close" : "inbox"));',
    'function iconOf(open: boolean): string {\n  return open ? "close" : "inbox";\n}',
  ]) expect(iconStrings(source).filter(full), source).toEqual(["inbox"]);
  expect(iconStrings(`<J3Button :icon="kind === 'inbox' ? 'close' : 'check'" label="inbox" />`).filter(full)).toEqual([]);

  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
  const named = globSync("**/*.{vue,ts}", { cwd: root }).filter(file => !/^icons[\\/]/.test(file))
    .flatMap(file => iconStrings(readFileSync(path.join(root, file), "utf8")).map(name => ({ file, name })));
  expect(named.length).toBeGreaterThan(50);
  expect(named.filter(({ name }) => full(name))).toEqual([]);
});

it("draws the full set only in an app that uses the kit, the same on server and client, and warns once per name otherwise", async () => {
  const App = defineComponent({ render: () => h("div", [h(J3Icon, { name: "inbox" }), h(J3Icon, { name: "inbox" })]) });
  const app = (kit: boolean, warnings: string[]) => {
    const created = createSSRApp(App);
    created.config.warnHandler = message => warnings.push(message);
    return kit ? created.use(UI) : created;
  };
  const expected = 'J3Icon: nothing to draw for "inbox". The full icon set needs app.use(UI); your own icons go in its icons option.';
  // With, without, with again: neither app changes the other.
  for (const kit of [true, false, true]) {
    const server: string[] = [];
    const client: string[] = [];
    const html = await renderToString(app(kit, server));
    expect(html.includes("<svg")).toBe(kit);
    const host = document.createElement("div");
    host.innerHTML = html;
    const mounted = app(kit, client);
    mounted.mount(host);
    await nextTick();
    expect(host.innerHTML).toBe(html);
    expect(client).toEqual(kit ? [] : [expected]);
    expect(server.filter(message => message !== expected)).toEqual([]);
    mounted.unmount();
  }
});

it("draws gear, coin, home and both-ways with token-only colours on coin (D-105)", () => {
  for (const name of ["gear", "home", "both-ways"]) {
    const wrapper = mount(J3Icon, { props: { name, size: 16 }, ...withMarks });
    expect(wrapper.get("svg").attributes("viewBox")).toBe("0 0 16 16");
    expect(wrapper.get("path").attributes("d")).toBeTruthy();
    wrapper.unmount();
  }
  const coin = mount(J3Icon, { props: { name: "coin", size: 20 }, ...withMarks });
  const svg = coin.get("svg");
  expect(svg.attributes("viewBox")).toBe("0 0 16 16");
  expect(svg.find("circle").exists()).toBe(true);
  const dollar = svg.find('path[stroke="var(--color-v5-money-in)"]');
  expect(dollar.exists()).toBe(true);
  expect(svg.html()).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  coin.unmount();
});

it("draws all seven generic role icons on the 24x24, 1.8 stroke grid and keeps existing icon keys working (#1199)", () => {
  const roles = ["director", "lead", "orchestrator", "reviewer", "scout", "analyst", "challenger"] as const;
  const drawnPaths = new Set<string>();
  for (const name of roles) {
    // Imported alone (no app.use(UI)) so standalone J3NodeChip and J3Icon carry every role icon.
    const wrapper = mount(J3Icon, { props: { name, size: 16 } });
    const svg = wrapper.get("svg");
    const pathEl = wrapper.get("path");
    const d = pathEl.attributes("d")!;
    expect(svg.attributes("viewBox"), name).toBe("0 0 24 24");
    expect(svg.attributes("stroke"), name).toBe("currentColor");
    expect(svg.attributes("stroke-width"), name).toBe("1.8");
    expect(d, name).toBe(paths[name]);
    expect(d, `${name} must not draw sol`).not.toBe(paths.sol);
    expect(d, `${name} must not draw fallback grid`).not.toBe(paths.grid);
    expect(pathEl.attributes("fill"), name).toBe(name === "director" ? "currentColor" : undefined);
    drawnPaths.add(d);
    wrapper.unmount();
  }
  expect(drawnPaths.size).toBe(7);

  // Existing icon keys keep working unchanged for other users.
  for (const key of ["shield", "sol", "split", "compare", "eye", "search", "inspection", "reset"] as const) {
    const wrapper = mount(J3Icon, { props: { name: key } });
    expect(wrapper.get("path").attributes("d"), key).toBe(paths[key]);
    expect(wrapper.get("path").attributes("fill"), key).toBeUndefined();
    wrapper.unmount();
  }
  expect(draws("agents")).toBe(true);

  // Generic refresh icon renders standalone on the 24x24, 1.8 stroke grid alongside reset.
  const refresh = mount(J3Icon, { props: { name: "refresh", size: 16 } });
  expect(refresh.get("svg").attributes("viewBox")).toBe("0 0 24 24");
  expect(refresh.get("svg").attributes("stroke-width")).toBe("1.8");
  expect(refresh.get("path").attributes("d")).toBe(paths.refresh);
  expect(refresh.get("path").attributes("d")).not.toBe(paths.reset);
  expect(refresh.get("path").attributes("fill")).toBeUndefined();
  refresh.unmount();
});
