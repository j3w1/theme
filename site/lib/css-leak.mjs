/* Pure A61 per-component docs-CSS leak comparison library.
   Compares a component's computed styles inside its live docs site page against
   its standalone @j3w1/ui mount using P5's value-comparison semantics (no v1.38
   reference needed). No browser imports here so unit tests run directly in Node. */

export const MEASURED_STYLE_PROPERTIES = Object.freeze([
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "border-top-width",
  "border-top-style",
  "border-top-color",
  "border-right-width",
  "border-right-style",
  "border-right-color",
  "border-bottom-width",
  "border-bottom-style",
  "border-bottom-color",
  "border-left-width",
  "border-left-style",
  "border-left-color",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-right-radius",
  "border-bottom-left-radius",
  "outline-style",
  "outline-width",
  "outline-color",
  "outline-offset",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "line-height",
  "color",
  "background-color",
  "background-image",
  "box-shadow",
  "opacity",
]);

const SILENT_OUTLINE = new Set(["outline-width", "outline-color", "outline-offset"]);
const BORDER_COLOR_SIDE = /^border-(top|right|bottom|left)-color$/;
const COLOR_PROPERTIES = new Set([
  "color",
  "background-color",
  "outline-color",
  "border-top-color",
  "border-right-color",
  "border-bottom-color",
  "border-left-color",
]);

const isSilentBorderSide = (values, side) =>
  values[`border-${side}-style`] === "none" || values[`border-${side}-width`] === "0px";

/** Parse Chromium computed sRGB / rgba() / color(srgb ...) strings into numeric channels. */
export function parseCssColorToSrgb(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(s);
  if (rgb) {
    return {
      r: Number(rgb[1]) / 255,
      g: Number(rgb[2]) / 255,
      b: Number(rgb[3]) / 255,
      a: rgb[4] === undefined ? 1 : Number(rgb[4]),
    };
  }
  const srgb = /^color\(srgb\s+([\d.eE+-]+)\s+([\d.eE+-]+)\s+([\d.eE+-]+)(?:\s*\/\s*([\d.eE+-]+))?\)$/.exec(s);
  if (srgb) {
    return {
      r: Number(srgb[1]),
      g: Number(srgb[2]),
      b: Number(srgb[3]),
      a: srgb[4] === undefined ? 1 : Number(srgb[4]),
    };
  }
  return null;
}

const srgbEqual = (a, b) =>
  Math.round(a.r * 255) === Math.round(b.r * 255) &&
  Math.round(a.g * 255) === Math.round(b.g * 255) &&
  Math.round(a.b * 255) === Math.round(b.b * 255) &&
  Math.round(a.a * 1000) === Math.round(b.a * 1000);

function splitTopLevel(input, delimiter = ",") {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const ch of input) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === delimiter && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function tokenizeShadowLayer(layer) {
  const tokens = [];
  let depth = 0;
  let current = "";
  for (const ch of layer.trim()) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (/\s/.test(ch) && depth === 0) {
      if (current) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

function parseBoxShadow(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed === "none") return [{ kind: "none" }];
  const layers = splitTopLevel(trimmed, ",");
  const parsed = [];
  for (const layer of layers) {
    const tokens = tokenizeShadowLayer(layer);
    const items = [];
    let lengthCount = 0;
    for (const token of tokens) {
      if (token === "inset") {
        items.push({ kind: "keyword", value: "inset" });
      } else if (/^-?(?:\d+\.?\d*|\.\d+)(?:px)?$/.test(token)) {
        lengthCount += 1;
        items.push({ kind: "length", value: token === "0" ? "0px" : token });
      } else {
        const color = parseCssColorToSrgb(token);
        if (!color) return null;
        items.push({ kind: "color", ...color });
      }
    }
    if (lengthCount < 2 || lengthCount > 4) return null;
    parsed.push({ kind: "shadow", items });
  }
  return parsed;
}

function boxShadowEqual(a, b) {
  const pa = parseBoxShadow(a);
  const pb = parseBoxShadow(b);
  if (!pa || !pb || pa.length !== pb.length) return false;
  for (let i = 0; i < pa.length; i += 1) {
    if (pa[i].kind !== pb[i].kind) return false;
    if (pa[i].kind === "none") continue;
    const ia = pa[i].items;
    const ib = pb[i].items;
    if (ia.length !== ib.length) return false;
    for (let j = 0; j < ia.length; j += 1) {
      if (ia[j].kind !== ib[j].kind) return false;
      if (ia[j].kind === "keyword" && ia[j].value !== ib[j].value) return false;
      if (ia[j].kind === "length" && ia[j].value !== ib[j].value) return false;
      if (ia[j].kind === "color" && !srgbEqual(ia[j], ib[j])) return false;
    }
  }
  return true;
}

/** Exact equality on computed values, with numeric sRGB equality for colour properties and box-shadow. */
export function valuesEqual(property, standaloneValue, inPageValue) {
  if (standaloneValue === inPageValue) return true;
  if (typeof standaloneValue !== "string" || typeof inPageValue !== "string") return false;
  if (COLOR_PROPERTIES.has(property)) {
    const a = parseCssColorToSrgb(standaloneValue);
    const b = parseCssColorToSrgb(inPageValue);
    return a !== null && b !== null && srgbEqual(a, b);
  }
  if (property === "box-shadow") return boxShadowEqual(standaloneValue, inPageValue);
  return false;
}

/** Compare computed-style maps part by part, ignoring silent outline and border-color sides. */
export function compareComputedStyles(standalone, inPage) {
  const differences = [];
  const aParts = standalone ?? {};
  const bParts = inPage ?? {};
  for (const part of Object.keys(aParts)) {
    const a = aParts[part];
    const b = bParts[part];
    if (!b) {
      differences.push({ part, property: "present", standalone: "yes", inPage: "no" });
      continue;
    }
    const quietOutline = a["outline-style"] === "none" && b["outline-style"] === "none";
    for (const property of Object.keys(a)) {
      if (quietOutline && SILENT_OUTLINE.has(property)) continue;
      const borderSide = BORDER_COLOR_SIDE.exec(property)?.[1];
      if (borderSide && isSilentBorderSide(a, borderSide) && isSilentBorderSide(b, borderSide)) continue;
      if (!valuesEqual(property, a[property], b[property])) {
        differences.push({ part, property, standalone: a[property], inPage: b[property] });
      }
    }
  }
  for (const part of Object.keys(bParts)) {
    if (!Object.hasOwn(aParts, part)) {
      differences.push({ part, property: "present", standalone: "no", inPage: "yes" });
    }
  }
  return differences;
}

/** Affirmative A61 gate eligibility: specimen (or its opener) sits inside J3DocsLayout, <main> and J3Prose. */
export function isLeakGateEligible({ inDocsLayout = false, inMain = false, inProse = false } = {}) {
  return Boolean(inDocsLayout) && Boolean(inMain) && Boolean(inProse);
}

/** Evaluate a single component's standalone vs in-page computed styles. Fails closed on missing context or parts. */
export function evaluateComponentLeak({ component, route, standalone, inPage, context }) {
  const gateEligible = isLeakGateEligible(context);
  const standaloneCount = standalone && typeof standalone === "object" ? Object.keys(standalone).length : 0;
  const inPageCount = inPage && typeof inPage === "object" ? Object.keys(inPage).length : 0;
  const differences = compareComputedStyles(standalone, inPage);
  const reasons = [];

  if (!gateEligible) {
    reasons.push(
      `Not mounted inside J3DocsLayout + <main> + J3Prose (inDocsLayout=${Boolean(context?.inDocsLayout)}, inMain=${Boolean(context?.inMain)}, inProse=${Boolean(context?.inProse)})`,
    );
  }
  if (standaloneCount === 0) {
    reasons.push("Standalone mount measured 0 parts");
  }
  if (inPageCount === 0) {
    reasons.push("Docs page measured 0 parts");
  }
  for (const d of differences) {
    reasons.push(
      `${d.part}.${d.property}: standalone=${JSON.stringify(d.standalone)} vs in-page=${JSON.stringify(d.inPage)}`,
    );
  }

  return {
    ok: gateEligible && standaloneCount > 0 && inPageCount > 0 && differences.length === 0,
    component,
    route,
    gateEligible,
    partsChecked: Math.min(standaloneCount, inPageCount),
    differences,
    reasons,
  };
}

/** Summarize an A61 docs-CSS leak run across the full component catalogue. Fails closed on any gap or fault. */
export function summarizeCssLeakRun({ expectedComponents, results }) {
  if (!Array.isArray(expectedComponents) || expectedComponents.length === 0) {
    throw new Error("summarizeCssLeakRun requires a non-empty expectedComponents list.");
  }
  const expectedSet = new Set(expectedComponents);
  const seen = new Set();
  const duplicateComponents = [];
  const unexpectedComponents = [];
  const failedComponents = [];
  let passedCount = 0;

  for (const result of results ?? []) {
    if (seen.has(result.component)) duplicateComponents.push(result.component);
    seen.add(result.component);
    if (!expectedSet.has(result.component)) unexpectedComponents.push(result.component);
    if (result.ok && result.gateEligible && result.partsChecked > 0) {
      passedCount += 1;
    } else {
      failedComponents.push({
        component: result.component,
        route: result.route,
        gateEligible: Boolean(result.gateEligible),
        partsChecked: result.partsChecked ?? 0,
        differenceCount: result.differences?.length ?? 0,
        reasons: result.reasons ?? [],
      });
    }
  }

  const missingComponents = expectedComponents.filter((id) => !seen.has(id));
  const ok =
    missingComponents.length === 0 &&
    duplicateComponents.length === 0 &&
    unexpectedComponents.length === 0 &&
    failedComponents.length === 0 &&
    passedCount === expectedComponents.length;

  return {
    ok,
    expectedCount: expectedComponents.length,
    checkedCount: seen.size,
    passedCount,
    missingComponents,
    duplicateComponents,
    unexpectedComponents,
    failedComponents,
  };
}
