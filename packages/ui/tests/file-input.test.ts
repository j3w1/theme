import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { mount, type VueWrapper } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { expect, it, vi } from "vitest";
import { J3Button, J3Field, J3Fieldset, J3FileInput } from "../src/index";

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
  expect(w.text()).toContain("two.txt");
  expect(w.text()).not.toContain("one.MD");
  await w.get('[aria-label="Remove two.txt"]').trigger("click");
  expect(w.emitted("remove")).toEqual([[second]]);
  expect(w.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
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
  const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/index.css"), "utf8");
  const block = css.slice(css.indexOf("/* J3FileInput"), css.indexOf("/* C2 components"));
  expect.soft(css.replace(block, "")).not.toContain(".j3-file-input");
  expect(block).not.toMatch(/(?:padding|margin[\w-]*|gap):[^;]*\b(?:2|4|8|12)px/);
});

it("uses no px text sizes or line heights in file input rules (A16, D-061)", () => {
  const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/index.css"), "utf8");
  const rules = [...css.matchAll(/[^{}]*\.j3-file-input[^{}]*\{([^}]*)\}/g)];
  const text = rules.flatMap(rule => rule[1].match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThan(0);
  for (const declaration of text) expect(declaration).not.toMatch(/\dpx/);
});

// a2.8: J3FileInput's styles live in their own block and take every spacing length and the progress track height from
// size tokens. Equal literals would render the same today, so this reads the source rather than the computed style.
it("keeps every J3FileInput rule in its block and its spacing on size tokens", () => {
  const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/styles/index.css"), "utf8");
  const start = css.indexOf("/* J3FileInput (C1 row 25)");
  const end = css.indexOf("\n/* ", start + 1);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const outside = [...css.matchAll(/j3-file-input/g)].map(m => m.index!).filter(at => at < start || at > end);
  expect(outside.map(at => css.slice(0, at).split("\n").length), "J3FileInput selectors outside its block").toEqual([]);

  const block = css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, "");
  const literal = (value: string) => value.replace(/var\([^()]*\)/g, "").match(/-?\d*\.?\d+px/g) ?? [];
  const spacing = [...block.matchAll(/(?:^|[;{\s])((?:padding|margin|gap|row-gap|column-gap|inset)(?:-[a-z-]+)?)\s*:\s*([^;{}]+)/g)]
    .map(([, property, value]) => ({ property, value: value.trim(), literals: literal(value) }))
    .filter(({ literals }) => literals.length);
  expect(spacing, "spacing lengths that bypass the size tokens").toEqual([]);

  const bar = block.match(/\.j3-file-input-bar\s*\{([^}]*)\}/)?.[1] ?? "";
  expect(bar).toMatch(/(?:^|;|\s)height:\s*var\(--v5-size-progress-height\)/);
});
