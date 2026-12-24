import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { mount, type VueWrapper } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { expect, it, vi } from "vitest";
import { J3Button, J3Field, J3Fieldset, J3FileInput } from "../src/index";
import { readUiStyles } from "./helpers/styles";

const fileInputStyles = () =>
  readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/components/j3fileinput.css"), "utf8");

const file = (name: string, type = "text/plain", size = 1) => new File(["x".repeat(size)], name, { type });
const first = file("one.MD"), second = file("two.txt");
async function pick(wrapper: VueWrapper, ...files: File[]) {
  const input = wrapper.get("input");
  Object.defineProperty(input.element, "files", { value: files, writable: true, configurable: true });
  await input.trigger("change");
}
const drop = (wrapper: VueWrapper, ...files: File[]) =>
  wrapper.get(".j3-file-input-drop").trigger("drop", { dataTransfer: { files } });

it("names a standalone native picker and forwards its attributes, description and selection policy", () => {
  const w = mount(J3FileInput, { props: { label: "Attachment", error: "Try again", required: true, selectable: "all" },
    attrs: { id: "attach", name: "files", "aria-describedby": "types" } });
  expect(w.attributes("data-j3-selectable")).toBe("all");
  expect(w.get("label").attributes("for")).toBe("attach");
  expect(w.get("input").attributes()).toMatchObject({ id: "attach", type: "file", name: "files",
    "aria-invalid": "true", "aria-describedby": "attach-error types" });
  expect(w.get("input").element.required).toBe(true);
  expect(w.get('[role="alert"]').attributes("id")).toBe("attach-error");
  expect(w.getComponent(J3Button).text()).toBe("Browse");
  expect(w.get("strong").text()).toBe("Drop a file or browse");
});

it("takes a single label, id, hint, error, required and disabled from J3Field", async () => {
  const error = ref(""), disabled = ref(false);
  const w = mount(() => h(J3Fieldset, { legend: "Files", disabled: disabled.value }, () =>
    h(J3Field, { label: "Report", hint: "PDF", required: true, error: error.value },
      () => h(J3FileInput, { label: "Duplicate", id: "ignored" }))));
  expect(w.findAll("label").map(l => l.text())).toEqual(["Report *"]);
  const input = w.get("input"), id = input.element.id;
  expect(id).not.toBe("ignored");
  expect(w.get("label").attributes("for")).toBe(id);
  expect(input.element.required).toBe(true);
  expect(input.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(input.attributes("aria-invalid")).toBeUndefined();
  error.value = "Missing";
  disabled.value = true;
  await nextTick();
  expect(input.attributes("aria-invalid")).toBe("true");
  expect(input.element.disabled).toBe(true);
  expect(w.get("button").element.disabled).toBe(true);
  await drop(w, first);
  expect(w.getComponent(J3FileInput).emitted("update:modelValue")).toBeUndefined();
});

it("appends picks, drops and pasted files to v-model and removes just the requested file", async () => {
  const files = ref<File[]>([]);
  const w = mount(J3FileInput, { props: { label: "Notes", multiple: true, modelValue: files.value,
    "onUpdate:modelValue": (next: File[]) => { files.value = next; void w.setProps({ modelValue: next }); } } });
  await pick(w, first);
  await drop(w, second);
  const third = file("three");
  await w.trigger("paste", { clipboardData: { files: [third] } });
  expect(files.value).toEqual([first, second, third]);
  expect(w.findAll('[role="listitem"]')).toHaveLength(3);
  await w.get('[aria-label="Remove two.txt"]').trigger("click");
  expect(files.value).toEqual([first, third]);
  expect(w.emitted("remove")).toEqual([[second]]);
});

it("filters by extension, MIME and wildcard and reports every size, format and count rejection", async () => {
  const w = mount(J3FileInput, { props: { label: "Notes", accept: ".md, text/plain, image/*", multiple: true,
    maxFiles: 3, maxBytes: 1024, modelValue: [file("old")], "onUpdate:modelValue": vi.fn() } });
  expect(w.get("input").element.accept).toBe(".md, text/plain, image/*");
  expect(w.get("input").element.multiple).toBe(true);
  expect(w.get("small").text()).toBe("MD TEXT/PLAIN IMAGE · 3 files · 1 KB each");
  const large = file("big.txt", "text/plain", 1025), bad = file("bad.pdf", "application/pdf");
  const md = file("notes.MD", ""), image = file("image.jpg", "image/jpeg", 1024);
  await drop(w, large, bad, md, image, second);
  expect(w.emitted("reject")).toEqual([[large], [bad], [second]]);
  expect(w.emitted("update:modelValue")?.[0][0]).toEqual([w.props("modelValue")![0], md, image]);
  expect(w.findAll('[role="alert"]').map(a => a.text())).toEqual([
    expect.stringMatching(/big.txt.*size/), expect.stringMatching(/bad.pdf.*format/), expect.stringMatching(/two.txt.*3 files/),
  ]);
  await pick(w, second);
  expect(w.find('[role="alert"]').exists()).toBe(false);
  expect(w.emitted("update:modelValue")?.at(-1)?.[0]).toEqual([w.props("modelValue")![0], second]);
});

it("replaces the previous file in single mode and clears the compact row", async () => {
  const w = mount(J3FileInput, { props: { label: "Note", compact: true, hint: "One note" } });
  expect(w.getComponent(J3Button).text()).toBe("Choose file");
  expect(w.text()).toContain("One note");
  await pick(w, first);
  await drop(w, second, first);
  expect(w.emitted("update:modelValue")).toEqual([[[first]], [[second]]]);
  const row = w.get(".j3-file-input-drop").text();
  expect(row).toContain("two.txt");
  expect(row).not.toContain("one.MD");
  expect(w.get('[role="status"]').text()).toBe("Selected two.txt");
  expect(w.findAll('[role="alert"]').map(a => a.text())).toEqual(["× one.MD was not added: this field takes one file."]);
  await w.get('[aria-label="Remove two.txt"]').trigger("click");
  expect(w.emitted("remove")).toEqual([[second]]);
  expect(w.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
});

it.each([false, true])("keeps the first valid file in single mode and says that the others were not added (compact: %s)", async compact => {
  const w = mount(J3FileInput, { props: { label: "Note", compact } });
  const alerts = () => w.findAll('[role="alert"]').map(a => a.text());
  const third = file("three.txt");
  await drop(w, first, second, third);
  expect(w.emitted("update:modelValue")).toEqual([[[first]]]);
  expect(w.emitted("reject")).toEqual([[second], [third]]);
  expect(alerts()).toEqual([
    "× two.txt was not added: this field takes one file.", "× three.txt was not added: this field takes one file.",
  ]);
  // The next single file replaces the first one and clears the messages.
  await drop(w, second);
  expect(w.emitted("update:modelValue")?.at(-1)).toEqual([[second]]);
  expect(alerts()).toEqual([]);
  await w.trigger("paste", { clipboardData: { files: [first, third] } });
  expect(w.emitted("update:modelValue")?.at(-1)).toEqual([[first]]);
  expect(alerts()).toEqual(["× three.txt was not added: this field takes one file."]);
});

it("keeps the one valid file among invalid ones in single mode, each with its own reason", async () => {
  const w = mount(J3FileInput, { props: { label: "Note", accept: ".txt", maxBytes: 10 } });
  const bad = file("bad.pdf", "application/pdf"), large = file("big.txt", "text/plain", 11);
  await drop(w, bad, second, large);
  expect(w.emitted("update:modelValue")).toEqual([[[second]]]);
  expect(w.emitted("reject")).toEqual([[bad], [large]]);
  const alerts = w.findAll('[role="alert"]').map(a => a.text());
  expect(alerts).toEqual([expect.stringMatching(/bad.pdf.*format/), expect.stringMatching(/big.txt.*size/)]);
  expect(alerts.join(" ")).not.toContain("takes one file");
});

it("ignores text drags and keeps normal files from a mixed directory drop", async () => {
  const w = mount(J3FileInput, { props: { label: "Files", multiple: true } });
  const area = w.get(".j3-file-input-drop");
  await area.trigger("dragover", { dataTransfer: { types: ["text/plain"] } });
  expect.soft(w.get("strong").text()).toBe("Drop files or browse");
  const folder = file("folder");
  await area.trigger("drop", { dataTransfer: {
    files: [folder, first], items: [
      { kind: "string" },
      { kind: "file", webkitGetAsEntry: () => ({ isDirectory: true }), getAsFile: () => folder },
      { kind: "file", getAsFile: () => first },
    ],
  } });
  expect(w.emitted("reject")).toEqual([[folder]]);
  expect(w.emitted("update:modelValue")).toEqual([[[first]]]);
  expect(w.get('[role="alert"]').text()).toMatch(/folder.*directory/i);
});

it("enforces and describes a zero file count", async () => {
  const w = mount(J3FileInput, { props: { label: "Files", maxFiles: 0 } });
  await drop(w, first);
  expect(w.emitted("reject")).toEqual([[first]]);
  expect(w.emitted("update:modelValue")).toBeUndefined();
  expect(w.get("small").text()).toBe("0 files");
  expect(w.get('[role="alert"]').text()).toContain("0 files");
});

it("writes a size below one KB with the comma of every other number", () => {
  const w = mount(J3FileInput, { props: { label: "Files", maxBytes: 1000 } });
  expect(w.get("small").text()).toContain("1,000 B");
});

it("accepts only empty files at a zero byte limit", async () => {
  const w = mount(J3FileInput, { props: { label: "Files", maxBytes: 0, multiple: true } });
  const empty = file("empty", "text/plain", 0);
  await drop(w, first, empty);
  expect(w.emitted("reject")).toEqual([[first]]);
  expect(w.emitted("update:modelValue")).toEqual([[[empty]]]);
  expect(w.get("small").text()).toBe("0 B each");
  expect(w.get('[role="alert"]').text()).toContain("0 B");
});

it("announces accepted picks, drops and pastes in one persistent polite status", async () => {
  const w = mount(J3FileInput, { props: { label: "Files" } });
  const status = w.get('[role="status"]');
  expect(status.attributes("aria-live")).toBe("polite");
  expect(status.text()).toBe("");
  await pick(w, first);
  expect(status.text()).toContain(first.name);
  await drop(w, second);
  expect(status.text()).toContain(second.name);
  await w.trigger("paste", { clipboardData: { files: [first] } });
  expect(status.text()).toContain(first.name);
  expect(w.get('[role="status"]').element).toBe(status.element);
});

it.each(["disabled", "readonly"])("ignores pick, drop, paste and held drag while %s", async key => {
  const w = mount(J3FileInput, { props: { label: "Files", [key]: true, dragging: true, modelValue: [first] } });
  expect(w.get("strong").text()).toBe("Uploads disabled");
  expect(w.get("input").element.disabled).toBe(key === "disabled");
  expect(w.findAll("button").every(b => b.element.disabled)).toBe(true);
  await pick(w, second);
  await drop(w, second);
  await w.trigger("paste", { clipboardData: { files: [second] } });
  expect(w.emitted("update:modelValue")).toBeUndefined();
  expect(w.text()).not.toContain("two.txt");
});

it("renders the file's progress before the parallel progress array, completion and per-file errors", () => {
  const w = mount(J3FileInput, { props: { label: "Files", dragging: true, modelValue: [
    Object.assign(file("draft"), { progress: 33 }), second, Object.assign(file("bad"), { error: "Failed" }),
  ], progress: [40, 100, 90] } });
  expect(w.get("strong").text()).toBe("Drop to upload");
  expect(w.findAll('[role="progressbar"]')).toHaveLength(1);
  expect(w.get('[role="progressbar"]').attributes()).toMatchObject({ "aria-valuenow": "33", "aria-label": "draft" });
  expect(w.get('[aria-label="Uploaded"]').text()).toBe("✓");
  expect(w.get('[role="alert"]').text()).toContain("Failed");
  const rows = w.findAll('[role="listitem"]');
  expect.soft(rows.map(row => row.attributes("aria-label"))).toEqual(["draft", second.name, "bad"]);
  expect.soft(w.get('[aria-label="Uploaded"]').attributes("role")).toBe("img");
  const errorId = rows[2].get('[role="alert"]').attributes("id");
  expect(errorId).toBeTruthy();
  expect(rows[2].attributes("aria-describedby")).toBe(errorId);
});

it("hydrates stable standalone and nested label associations without mismatch", async () => {
  const tree = () => h("div", [h(J3FileInput, { label: "One", modelValue: [first] }),
    h(J3Field, { label: "Two", error: "Missing" }, () => h(J3FileInput))]);
  const host = document.createElement("div");
  host.innerHTML = await renderToString(createSSRApp(tree));
  const ids = () => [...host.querySelectorAll("input")].map(el => el.id);
  const before = ids();
  expect(new Set(before).size).toBe(2);
  const warn = vi.spyOn(console, "warn"), error = vi.spyOn(console, "error");
  const app = createSSRApp(tree);
  try {
    app.mount(host);
    expect(ids()).toEqual(before);
    expect([...host.querySelectorAll("label")].map(el => el.htmlFor)).toEqual(before);
    expect([...warn.mock.calls, ...error.mock.calls].flat().join(" ")).not.toMatch(/hydration|mismatch/i);
  } finally { app.unmount(); warn.mockRestore(); error.mockRestore(); }
});

it("keeps file selection styles in the component block and uses the matching spacing tokens", () => {
  const css = readUiStyles();
  const block = fileInputStyles();
  expect.soft(css.replace(block, "")).not.toContain(".j3-file-input");
  expect(block).not.toMatch(/(?:padding|margin[\w-]*|gap):[^;]*\b(?:2|4|8|12)px/);
});

it("uses no px text sizes or line heights in file input rules (A16, D-061)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/[^{}]*\.j3-file-input[^{}]*\{([^}]*)\}/g)];
  const text = rules.flatMap(rule => rule[1].match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration).not.toMatch(/\dpx/);
});

// a2.8: J3FileInput's styles live in their own layer block and take every spacing length and the progress track height
// from size tokens. Equal literals would render the same today, so this reads the source rather than the computed style.
// A60: the block is the @layer in the component's own stylesheet; the rest of the cascade carries no J3FileInput selector.
const FILE_INPUT = /j3-file-input|data-j3-cmp\s*[~|^$*]?=\s*["']?J3FileInput/g;
const LENGTH = /(?<![\w.-])[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?(?:[a-z]+|%)/gi;
const CSS_LENGTH = /^[-+.\de]+?(?:px|r?em|r?ex|r?cap|r?ch|r?ic|r?lh|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|cm|mm|q|in|pc|pt)$/i;
const SPACING = /^(?:padding|margin|gap|row-gap|column-gap|inset)(?:-[a-z-]+)?$/;
/** The selector with the commas and combinators inside brackets, parentheses and strings blanked out, so what is left splits it. */
function flatten(selector: string): string {
  const mask = (part: string) => part.replace(/[\s>+~,()]/g, "!");
  let flat = selector.replace(/"[^"]*"|'[^']*'/g, mask), before;
  // What :not() and :has() name is not the element being styled.
  do { before = flat; flat = flat.replace(/(:not|:has)?\([^()]*\)/g, (part, other) => other ? "" : mask(part)); } while (flat !== before);
  return flat.replace(/\[[^\]]*\]/g, mask);
}
function fileInputStyleProblems(own: string, rest: string): string[] {
  const blank = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, " "));
  const problems: string[] = [];
  const outside = (css: string, where: string) => {
    for (const match of css.matchAll(FILE_INPUT))
      problems.push(`${where}, line ${css.slice(0, match.index).split("\n").length}: J3FileInput selector outside its layer block`);
  };
  outside(blank(rest), "the other styles");
  const source = blank(own);
  const open = source.indexOf("{", source.indexOf("@layer j3.components"));
  let depth = 0, close = -1;
  for (let at = open; at >= 0 && at < source.length; at++) {
    if (source[at] === "{") depth++;
    else if (source[at] === "}" && --depth === 0) { close = at; break; }
  }
  if (!source.includes("@layer j3.components") || close < 0) return [...problems, "no J3FileInput layer block"];
  // Blank the layer block, so what is left keeps its line numbers.
  outside(source.slice(0, open) + source.slice(open, close).replace(/[^\n]/g, " ") + source.slice(close), "j3fileinput.css");
  let tracks = 0;
  // Read every declaration with its full selector, also beside or inside a nested rule.
  const selectors: string[] = [];
  let text = "";
  const declaration = () => {
    const colon = text.indexOf(":");
    const name = text.slice(0, colon).trim().toLowerCase(), value = text.slice(colon + 1).trim();
    const selector = selectors.at(-1) ?? "";
    text = "";
    if (colon < 0) return;
    if (SPACING.test(name) || name.startsWith("--")) {
      // A custom property may hold a time or a share; only a length can be a hidden spacing.
      const literals = (value.match(LENGTH) ?? []).filter(length => parseFloat(length) !== 0 && (!name.startsWith("--") || CSS_LENGTH.test(length)));
      if (literals.length) problems.push(`${selector} { ${name}: ${value} }: literal ${literals.join(", ")}`);
    }
    // The bar itself is styled: its class is in the last compound of any selector in the list.
    const bar = flatten(selector).split(",").some(part => /\.j3-file-input-bar(?![\w-])[^\s>+~]*$/.test(part.trim()));
    if (bar && /^(?:(?:min|max)-)?(?:height|block-size)$/.test(name)) {
      tracks++;
      if (name !== "height" || value !== "var(--v5-size-progress-height)") problems.push(`${selector} { ${name}: ${value} }: not the progress token`);
    }
  };
  for (const char of source.slice(open + 1, close)) {
    if (char === "{") {
      const prelude = text.trim(), parent = selectors.at(-1) ?? "";
      selectors.push(prelude.startsWith("@") || !parent ? (prelude.startsWith("@") ? parent : prelude)
        : prelude.includes("&") ? prelude.replaceAll("&", parent) : `${parent} ${prelude}`);
      text = "";
    } else if (char === ";") declaration();
    else if (char === "}") { declaration(); selectors.pop(); }
    else text += char;
  }
  if (!tracks) problems.push("no progress track height");
  return problems;
}

it("keeps every J3FileInput rule in its block and its spacing on size tokens", () => {
  const css = readUiStyles(), own = fileInputStyles();
  expect(css).toContain(own);
  expect(fileInputStyleProblems(own, css.replace(own, () => ""))).toEqual([]);
});

it("the J3FileInput style guard rejects each known bypass (#362)", () => {
  const own = fileInputStyles();
  const indent = "calc(2 * var(--v5-size-space-8) + var(--v5-size-space-16) + var(--v5-size-space-12))";
  const track = "height: var(--v5-size-progress-height);";
  const row = ".j3-file-input-row { gap: var(--v5-size-space-4); }";
  const marker = '[data-j3-cmp="J3FileInput"] { gap: var(--v5-size-space-4); }';
  // Each bypass, with the reason the guard must give for it.
  const bypasses: [name: string, own: string, rest: string, reason: RegExp][] = [
    ["a rule after the layer", `${own}\n${row}`, "", /^j3fileinput\.css.*outside its layer block/],
    ["the component marker after the layer", `${own}\n${marker}`, "", /^j3fileinput\.css.*outside its layer block/],
    ["the component marker in another stylesheet", own, marker, /^the other styles.*outside its layer block/],
    ["a rem indent", own.replace(indent, "2.75rem"), "", /literal 2\.75rem/],
    ["a var() fallback", own.replace(indent, "var(--row-indent, 44px)"), "", /literal 44px/],
    ["a literal beside a nested rule", own.replace(indent, "8px 0; i { color: inherit; }"), "", /literal 8px/],
    ["a literal in a custom property", own.replace(track, `--indent: 44px; ${track}`), "", /--indent: 44px.*literal 44px/],
    ["a track height on a state", own.replace(track, `${track} &:hover { height: 3px; }`), "", /bar:hover \{ height: 3px.*not the progress token/],
    ...[":is(:hover, :focus-within)", ":not(:is(.a, .b) > i)", ":has(> i)", ":nth-child(2n + 1)", '[data-x="a > b"]'].map((state): [string, string, string, RegExp] =>
      [`a track height on ${state}`, own.replace(track, `${track} &${state} { height: 3px; }`), "", /height: 3px.*not the progress token/]),
    ["a track height through :is()", own.replace(/\n\}\s*$/, "\n  .j3-file-input :is(.j3-file-input-line, .j3-file-input-bar) { height: 3px; }\n}\n"), "", /height: 3px.*not the progress token/],
    ["a track height in a selector list", own.replace(/\n\}\s*$/, "\n  .j3-file-input .j3-file-input-bar, .j3-file-input .j3-file-input-line { height: 3px; }\n}\n"), "", /height: 3px.*not the progress token/],
    ["a second track height", own.replace(track, `${track}\n    height: 3px;`), "", /height: 3px.*not the progress token/],
  ];
  // Times, shares, the bar's own children and a row that holds a bar are not findings.
  expect(fileInputStyleProblems(own.replace(track, `--delay: 200ms; --fill: 100%; ${track} & > i { height: 3px; }`)
    .replace(/\n\}\s*$/, "\n  .j3-file-input-row:has(> .j3-file-input-bar) { height: 3px; }\n}\n"), "")).toEqual([]);
  for (const [name, css, rest, reason] of bypasses) {
    expect(css + rest, name).not.toBe(own);
    const problems = fileInputStyleProblems(css, rest);
    expect(problems, name).toHaveLength(1);
    expect(problems[0], name).toMatch(reason);
  }
});

it("J3FileInput: marks its dimmed parts as disabled, and only then", async () => {
  const w = mount(J3FileInput, { props: { label: "Attachment", disabled: true } });
  expect(w.get(".j3-file-input").attributes("aria-disabled")).toBe("true");
  await w.setProps({ disabled: false });
  expect(w.get(".j3-file-input").attributes("aria-disabled")).toBeUndefined();
});
