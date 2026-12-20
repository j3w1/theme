/* Emits CSS custom properties from resolved profiles.

   The default profile fills :root; every other profile emits only the roles
   whose resolved value differs, under [data-profile="<id>"]. Primitives are
   emitted too so the site's inspector can show the alias chain, but consumers
   should use roles. */

import { cssVar, toCss } from "./tokens.mjs";

const HEADER = `/* Generated from tokens/ by scripts/generate.mjs. Do not edit.
   Roles are the contract; primitives (--color-primitive-*) are exposed for
   inspection only. */`;

const declarations = (resolved, filter = () => true, indent = "    ") => {
  const lines = [];
  for (const [path, token] of resolved) {
    if (!filter(path, token)) continue;
    lines.push(`${indent}${cssVar(path)}: ${toCss(token.type, token.resolved)};`);
  }
  return lines;
};

/* Additive Theme 5.0 custom properties (--wine-*, --canvas, --raised,
   --font-ui, --motion-fast, etc.) derived directly from the v5 DTCG tokens. */
const v5Declarations = (resolved, indent = "    ") => {
  const emitted = new Set([...resolved.keys()].map(cssVar));
  const lines = [];
  const push = (name, value) => {
    if (emitted.has(name)) return;
    emitted.add(name);
    lines.push(`${indent}${name}: ${value};`);
  };
  for (const [path, token] of resolved) {
    if (path.startsWith("color.primitive.ramp.")) {
      push(`--${path.slice("color.primitive.ramp.".length)}`, toCss(token.type, token.resolved));
    }
  }
  for (const [path, token] of resolved) {
    if (path.startsWith("color.v5.")) {
      const name = `--${path.slice("color.v5.".length)}`;
      if (token.aliasOf?.startsWith("color.primitive.ramp.")) {
        push(name, `var(--${token.aliasOf.slice("color.primitive.ramp.".length)})`);
      } else {
        push(name, toCss(token.type, token.resolved));
      }
    }
  }
  for (const [path, token] of resolved) {
    if (path.startsWith("v5.size.")) {
      const key = path.slice("v5.size.".length);
      if (key === "link-underline-width") {
        push("--link-underline-width", "var(--hair)");
      } else {
        push(`--${key}`, toCss(token.type, token.resolved));
      }
    }
  }
  for (const [path, token] of resolved) {
    if (path.startsWith("v5.type.")) {
      const key = path.slice("v5.type.".length);
      if (key === "font-sans") {
        push("--font-sans", '"Inter", var(--font-cjk), "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif');
      } else if (key === "mono") {
        push("--mono", "var(--font-mono), var(--font-cjk), monospace");
      } else {
        push(`--${key}`, toCss(token.type, token.resolved));
      }
    }
  }
  for (const [path, token] of resolved) {
    if (path.startsWith("v5.motion.")) {
      const key = path.slice("v5.motion.".length);
      if (token.aliasOf?.startsWith("v5.motion.")) {
        push(`--${key}`, `var(--${token.aliasOf.slice("v5.motion.".length)})`);
      } else {
        push(`--${key}`, toCss(token.type, token.resolved));
      }
    }
  }
  for (const [path, token] of resolved) {
    if (path.startsWith("v5.state.")) {
      push(`--${path.slice("v5.state.".length)}`, toCss(token.type, token.resolved));
    }
  }
  return lines;
};

export const buildCss = ({ profiles, defaultId }) => {
  const base = profiles.get(defaultId);
  const out = [
    HEADER,
    "",
    "@layer j3.tokens {",
    "  :root {",
    ...declarations(base),
    ...v5Declarations(base),
    "  }",
  ];
  if (base.has("v5.type.measure")) {
    // The frozen reading rule widens the CSS measure on large viewports.
    out.push(
      "",
      "  @media (width > 1440px) {",
      "    :root {",
      "      --measure: 80ch;",
      "    }",
      "  }",
    );
  }
  if (base.has("v5.size.hair")) {
    out.push(
      "",
      "  @media (min-resolution: 1.25dppx) {",
      "    :root {",
      "      --hair: calc(1px / 1.25);",
      "    }",
      "  }",
      "",
      "  @media (min-resolution: 1.5dppx) {",
      "    :root {",
      "      --hair: calc(1px / 1.5);",
      "    }",
      "  }",
      "",
      "  @media (min-resolution: 1.75dppx) {",
      "    :root {",
      "      --hair: calc(1px / 1.75);",
      "    }",
      "  }",
      "",
      "  @media (min-resolution: 2dppx) {",
      "    :root {",
      "      --hair: calc(1px / 2);",
      "    }",
      "  }",
      "",
      "  @media (min-resolution: 3dppx) {",
      "    :root {",
      "      --hair: calc(1px / 3);",
      "    }",
      "  }",
    );
  }
  for (const [id, resolved] of profiles) {
    if (id === defaultId) continue;
    const changed = declarations(resolved, (path, token) => {
      const baseToken = base.get(path);
      return !baseToken || toCss(baseToken.type, baseToken.resolved) !== toCss(token.type, token.resolved);
    });
    out.push("", `  [data-profile="${id}"] {`, ...changed, "  }");
  }
  out.push("}");
  return `${out.join("\n")}\n`;
};

/* Density and profile attribute hooks the site relies on. */
export const buildDensityCss = (resolved) => {
  const lines = ["@layer j3.tokens {"];
  for (const mode of ["compact", "comfortable"]) {
    // compact is the default density: it also applies where no data-density is set (D-038).
    lines.push(mode === "compact" ? `  :root, [data-density="compact"] {` : `  [data-density="${mode}"] {`);
    for (const key of ["control-height", "row-height", "control-padding-x", "icon", "gap"]) {
      const token = resolved.get(`density.${mode}.${key}`);
      lines.push(`    --density-${key}: ${toCss(token.type, token.resolved)};`);
    }
    lines.push("  }");
  }
  lines.push("}");
  return `${lines.join("\n")}\n`;
};
