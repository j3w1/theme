/* What the Playground does with an example's source: read the props its component starts with, offer a control for each
   simple one, and write a changed prop back into the source. The build also opens each example to those changes. */

/** @typedef {{ name: string, kind: "switch" | "select" | "number" | "text", options: string[], initial: string | number | boolean | undefined }} PlaygroundControl */

const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const camel = (name) => name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

/** The first tag of a component in the example's template: where it starts and its text. */
export function findTag(source, name) {
  const from = source.indexOf("\n<template>");
  const match = new RegExp(`<${name}(?=[\\s/>])(?:"[^"]*"|'[^']*'|[^"'>])*>`).exec(source.slice(Math.max(from, 0)));
  return match ? { start: Math.max(from, 0) + match.index, text: match[0] } : null;
}

/** The attributes of a tag, by prop name. A value the page cannot read, such as a variable, has `fixed` set. */
export function readAttributes(tag) {
  const found = new Map();
  for (const match of tag.matchAll(/\s([:@#\w][\w:.@-]*)(?:=(?:"([^"]*)"|'([^']*)'))?/g)) {
    const [text, raw] = match;
    const value = match[2] ?? match[3];
    if (raw.startsWith("v-model")) {
      found.set(camel(raw.split(":")[1] ?? "modelValue"), { text, fixed: true });
    } else if (raw.startsWith(":")) {
      const literal = /^(?:true|false|-?\d+(?:\.\d+)?)$/.test(value ?? "") ? JSON.parse(value) : undefined;
      found.set(camel(raw.slice(1)), { text, value: literal, fixed: literal === undefined });
    } else if (/^[a-z]/.test(raw) && !raw.startsWith("v-")) {
      found.set(camel(raw), { text, value: value ?? true });
    }
  }
  return found;
}

/** A control for each prop with a simple type, first those the example sets. */
export function buildControls(contract, source) {
  const tag = findTag(source, contract.name);
  if (!tag) return [];
  const attributes = readAttributes(tag.text);
  /** @type {PlaygroundControl[]} */
  const controls = [];
  for (const [name, { type, default: fallback }] of Object.entries(contract.props)) {
    const attribute = attributes.get(name);
    if (name === "modelValue" || attribute?.fixed) continue;
    const parts = type.split(" | ");
    const literals = parts.filter((part) => /^"[^"]*"$/.test(part)).map((part) => part.slice(1, -1));
    const initial = attribute?.value ?? (["string", "number", "boolean"].includes(typeof fallback) ? fallback : undefined);
    if (type === "boolean") controls.push({ name, kind: "switch", options: [], initial: initial ?? false });
    else if (parts.includes("string") && parts.every((part) => part === "string" || part === "number")) controls.push({ name, kind: "text", options: [], initial });
    // A number field always holds a number, so a prop without one has no control.
    else if (type === "number" && initial !== undefined) controls.push({ name, kind: "number", options: [], initial });
    else if (literals.length && parts.every((part) => part === "boolean" || /^"[^"]*"$/.test(part))) {
      controls.push({ name, kind: "select", options: [...(parts.includes("boolean") ? ["false", "true"] : []), ...literals], initial });
    }
  }
  return [...controls.filter(({ name }) => attributes.has(name)), ...controls.filter(({ name }) => !attributes.has(name))];
}

function attributeText(name, value) {
  if (value === true) return kebab(name);
  if (typeof value === "string") return `${kebab(name)}="${value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"`;
  return `:${kebab(name)}="${value}"`;
}

/** The example's source with the changed props written into the component's first tag. */
export function writeProps(source, name, changes) {
  const tag = findTag(source, name);
  if (!tag) return source;
  let text = tag.text;
  const attributes = readAttributes(text);
  for (const [prop, value] of Object.entries(changes)) {
    const old = attributes.get(prop);
    const next = attributeText(prop, value);
    if (old) {
      text = text.replace(old.text, () => old.text[0] + next);
      continue;
    }
    // A new prop goes last, on its own line where the others have one.
    const indent = /\n[ \t]+(?=\S)/.exec(text)?.[0] ?? " ";
    text = text.replace(/\s*\/?>$/, (end) => `${indent}${next}${end}`);
  }
  return source.slice(0, tag.start) + text + source.slice(tag.start + tag.text.length);
}

/** The markup inside an example's template, moved to the left margin. */
export function templateOf(source) {
  const match = /\n<template>\n([\s\S]*)\n<\/template>/.exec(source);
  return match ? match[1].replace(/^ {2}/gm, "") : source;
}

/** Vite plugin: the first tag of each example's component also takes the props in `$playground`. They are empty except
    on the Playground page, so the example is unchanged everywhere else. */
export function playgroundPlugin() {
  return {
    name: "j3w1-playground",
    enforce: /** @type {const} */ ("pre"),
    transform(code, id) {
      const name = /\/packages\/ui\/examples\/(J3\w+)\.vue$/.exec(id)?.[1];
      const tag = name && findTag(code, name);
      if (!tag) return;
      // `:=` is short for `v-bind=`. Vue refuses a second `v-bind` on a tag, and an example may have its own.
      const open = tag.text.replace(/\s*\/?>$/, (end) => ` :="$playground"${end}`);
      return { code: code.slice(0, tag.start) + open + code.slice(tag.start + tag.text.length), map: null };
    },
  };
}
