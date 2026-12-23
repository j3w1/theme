import postcss, { type AtRule, type Container, type Rule } from "postcss";

/** Pointer and keyboard states a rule can ask for; happy-dom cannot put an element in them, so the resolver does. */
export type ButtonState = "hover" | "active" | "focus-visible";

export interface ButtonLook {
  color: string;
  background: string;
  borderWidth: string;
  borderStyle: string;
  borderColor: string;
}

type Specificity = [number, number, number];

const add = (a: Specificity, b: Specificity): Specificity => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const compare = (a: Specificity, b: Specificity) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** Index just past the bracket that closes the one opened at `open`. */
function closing(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === "(") depth += 1;
    else if (text[i] === ")" && (depth -= 1) === 0) return i + 1;
  }
  throw new Error(`unbalanced: ${text}`);
}

function specificity(selector: string): Specificity {
  let total: Specificity = [0, 0, 0];
  let rest = selector;
  for (let at = rest.search(/:(?:is|not|has|where)\(/); at !== -1; at = rest.search(/:(?:is|not|has|where)\(/)) {
    const open = rest.indexOf("(", at);
    const end = closing(rest, open);
    if (!rest.startsWith(":where", at)) {
      total = add(total, postcss.list.comma(rest.slice(open + 1, end - 1)).map(specificity).sort(compare).at(-1)!);
    }
    rest = rest.slice(0, at) + rest.slice(end);
  }
  const count = (pattern: RegExp) => {
    const found = rest.match(pattern)?.length ?? 0;
    rest = rest.replace(pattern, "");
    return found;
  };
  const classes = count(/\[[^\]]*\]/g) + count(/\.[\w-]+/g) + count(/:[\w-]+/g);
  return add(total, [count(/#[\w-]+/g), classes, count(/[a-z][\w-]*/gi)]);
}

function applies(rule: Rule, forcedColors: boolean): boolean {
  for (let parent = rule.parent as Container | undefined; parent && parent.type !== "root"; parent = parent.parent as Container) {
    const { name, params } = parent as AtRule;
    if (name === "layer") continue;
    if (name !== "media") return false;
    if (/hover: hover/.test(params)) continue;
    if (!(forcedColors && /forced-colors: active/.test(params))) return false;
  }
  return true;
}

interface Candidate { selector: string; weight: Specificity; rule: Rule }
const parsed = new Map<string, Candidate[]>();

function readRules(css: string, forcedColors: boolean): Candidate[] {
  const key = `${forcedColors}${css}`;
  const known = parsed.get(key);
  if (known) return known;
  const rules: Candidate[] = [];
  postcss.parse(css).walkRules((rule) => {
    if (!/j3-(?:button|dialog|drawer)/.test(rule.selector) || !applies(rule, forcedColors)) return;
    for (const selector of rule.selectors) {
      if (!selector.includes("::")) rules.push({ selector, weight: specificity(selector), rule });
    }
  });
  parsed.set(key, rules);
  return rules;
}

const STATE = /:(hover|active|focus-visible)\b/g;

/** Outside brackets an absent state rules the selector out; inside :is() or :not() it becomes a plain attribute test. */
function matches(target: Element, selector: string, active: ButtonState[]): boolean {
  let plain = "";
  for (let at = 0; at < selector.length;) {
    const open = selector.indexOf("(", at);
    const outside = selector.slice(at, open === -1 ? undefined : open);
    for (const [, state] of outside.matchAll(STATE)) if (!active.includes(state as ButtonState)) return false;
    plain += outside.replace(STATE, "");
    if (open === -1) break;
    at = closing(selector, open);
    plain += selector.slice(open, at).replace(STATE, (_, state: ButtonState) => (active.includes(state) ? "[class]" : "[data-never]"));
  }
  return target.matches(plain);
}

/**
 * Resolves a J3Button's colours, fill and frame from the source stylesheets through the cascade (specificity, order,
 * inherited --j3-button-* hooks and their fallbacks). Token references stay as written.
 */
export function buttonLook(css: string, el: Element, states: ButtonState[] = [], forcedColors = false): ButtonLook {
  const rules = readRules(css, forcedColors);

  const declared = (target: Element, wanted: (prop: string) => boolean, active: ButtonState[]) => {
    const hits = rules
      .filter(({ selector }) => matches(target, selector, active))
      .map((hit, order) => ({ ...hit, order }))
      .sort((a, b) => compare(a.weight, b.weight) || a.order - b.order);
    const values: Array<[string, string]> = [];
    for (const { rule } of hits) rule.walkDecls((decl) => { if (wanted(decl.prop)) values.push([decl.prop, decl.value]); });
    return values;
  };

  const hook = (name: string): string | undefined => {
    for (let node: Element | null = el; node; node = node.parentElement) {
      const value = declared(node, prop => prop === name, node === el ? states : []).at(-1)?.[1];
      if (value) return value === "initial" ? undefined : value;
    }
    return undefined;
  };
  const resolve = (value: string): string => {
    const at = value.indexOf("var(--j3-button-");
    if (at === -1) return value;
    const end = closing(value, at + 3);
    const [name, ...fallback] = postcss.list.comma(value.slice(at + 4, end - 1));
    return resolve(value.slice(0, at) + (hook(name) ?? fallback.join(", ")) + value.slice(end));
  };

  const look: ButtonLook = { color: "", background: "", borderWidth: "", borderStyle: "", borderColor: "" };
  for (const [prop, raw] of declared(el, prop => ["color", "background-color", "border", "border-color"].includes(prop), states)) {
    const value = resolve(raw);
    if (prop === "color") look.color = value;
    else if (prop === "background-color") look.background = value;
    else if (prop === "border-color") look.borderColor = value;
    else if (value === "none") Object.assign(look, { borderWidth: "0", borderStyle: "none", borderColor: "currentColor" });
    else [look.borderWidth, look.borderStyle, look.borderColor] = postcss.list.space(value);
  }
  return look;
}
