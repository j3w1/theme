/* Optional code-colouring subpath (@j3w1/ui/code) used by J3Code, J3CodeEditor
   and J3DiffView. Shiki is an optional peer dependency: core @j3w1/ui never
   imports this module, and callers without Shiki (or with lang="text" / unknown
   languages) receive deterministic plain-text output. */

import { registerCodeHighlighter } from "./primitives/code-registry";

export { registerCodeHighlighter } from "./primitives/code-registry";

export interface CodeHighlightOptions {
  /** Override loader for tests or custom bundlers. */
  loadShiki?: () => Promise<ShikiLike | null>;
}

export interface CodeHighlightResult {
  html: string;
  lang: string;
  usedShiki: boolean;
  fallback: boolean;
}

interface CodeToHtmlOptions {
  lang: string;
  theme: string;
  transformers?: unknown[];
  grammarContextCode?: string;
}

export interface ShikiHighlighterLike {
  codeToHtml: (code: string, options: CodeToHtmlOptions) => string;
  loadLanguage?(...langs: unknown[]): Promise<void>;
  getLoadedLanguages?: () => string[];
  dispose?: () => void;
}

export interface ShikiLike {
  createCssVariablesTheme?: (options: { name: string; variablePrefix: string }) => unknown;
  createHighlighter(options: { themes: unknown[]; langs: unknown[] }): Promise<ShikiHighlighterLike>;
  bundledLanguages?: Record<string, unknown>;
}

const PLAIN_LANGS = new Set(["", "text", "txt", "plain", "plaintext"]);
const THEME_NAME = "j3w1-css-vars";

/**
 * Role-mapped TextMate CSS-variables theme for the j3w1 syntax palette.
 * Emits only `--j3-code-*` CSS custom properties bound to approved `--color-v5-syntax-*` roles
 * in component stylesheets; zero literal colours live here.
 */
const J3W1_CSS_VARIABLES_THEME = {
  name: THEME_NAME,
  type: "dark",
  fg: "var(--j3-code-foreground)",
  bg: "var(--j3-code-background)",
  settings: [
    {
      settings: {
        foreground: "var(--j3-code-foreground)",
        background: "var(--j3-code-background)",
      },
    },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "var(--j3-code-token-comment)", fontStyle: "italic" },
    },
    {
      scope: [
        "keyword",
        "storage.type",
        "storage.modifier",
        "storage.control",
        "keyword.control",
      ],
      settings: { foreground: "var(--j3-code-token-keyword)" },
    },
    {
      scope: [
        "keyword.operator",
        "storage.type.function.arrow",
        "punctuation.separator",
        "punctuation.terminator",
        "punctuation.accessor",
        "punctuation.definition.markdown",
      ],
      settings: { foreground: "var(--j3-code-token-operator)" },
    },
    {
      scope: [
        "meta.brace",
        "punctuation.definition.block",
        "punctuation.definition.parameters",
        "punctuation.definition.arguments",
        "punctuation.definition.dictionary",
        "punctuation.definition.array",
        "punctuation.section.brackets",
        "punctuation.section.embedded",
        "punctuation.definition.tag",
      ],
      settings: { foreground: "var(--j3-code-token-bracket)" },
    },
    {
      scope: ["punctuation", "punctuation.definition.block.sequence.item.yaml"],
      settings: { foreground: "var(--j3-code-token-punctuation)" },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.regexp",
        "string.interpolated",
        "string.template",
        "string.unquoted.plain.out.yaml",
        "punctuation.definition.string",
        "punctuation.definition.string.begin",
        "punctuation.definition.string.end",
        "markup.fenced_code",
        "markup.inline.raw",
        "markup.raw",
      ],
      settings: { foreground: "var(--j3-code-token-string)" },
    },
    {
      // The code inside a template string is not part of the string.
      scope: ["meta.template.expression"],
      settings: { foreground: "var(--j3-code-foreground)" },
    },
    {
      scope: [
        "string.quoted.docstring.multi",
        "string.quoted.docstring.multi punctuation.definition.string",
        "string.quoted.docstring.multi punctuation.definition.string.begin",
        "string.quoted.docstring.multi punctuation.definition.string.end",
      ],
      settings: { foreground: "var(--j3-code-token-comment)", fontStyle: "italic" },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.other.placeholder",
        "constant.character.format.placeholder",
      ],
      settings: { foreground: "var(--j3-code-token-constant)" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "meta.function-call.generic",
        // These grammars give the name of a function no other scope.
        "meta.function-call.twig",
        "meta.function-call.other.twig",
        "meta.function-call.object.php",
        "meta.function-call.static.php",
        "variable.function.gnuplot",
        "meta.instance.constructor",
      ],
      settings: { foreground: "var(--j3-code-token-function)" },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "entity.other.inherited-class",
        "support.type",
        "support.class",
        "entity.other.attribute-name.class.css",
        "entity.other.attribute-name.id.css",
        "entity.other.attribute-name.class.less",
        "entity.other.attribute-name.id.less",
      ],
      settings: { foreground: "var(--j3-code-token-type)" },
    },
    {
      scope: ["entity.name.tag", "entity.name.tag.yaml"],
      settings: { foreground: "var(--j3-code-token-tag)" },
    },
    {
      scope: [
        "entity.other.attribute-name",
        "support.type.property-name",
        "support.type.property-name.json",
        "punctuation.support.type.property-name",
        "punctuation.support.type.property-name.begin",
        "punctuation.support.type.property-name.end",
        "variable.other.property",
        "variable.object.property",
        "variable.argument.css",
        "meta.object-literal.key",
        "meta.property-name",
      ],
      settings: { foreground: "var(--j3-code-token-property)" },
    },
    {
      scope: ["markup.heading", "markup.heading.markdown", "entity.name.section.markdown", "punctuation.definition.heading.markdown"],
      settings: { foreground: "var(--j3-code-token-type)", fontStyle: "bold" },
    },
    {
      scope: ["markup.bold", "markup.bold.markdown", "punctuation.definition.bold.markdown", "strong"],
      settings: { foreground: "var(--j3-code-token-property)", fontStyle: "bold" },
    },
    {
      scope: ["markup.italic", "markup.italic.markdown", "emphasis"],
      settings: { foreground: "var(--j3-code-foreground)", fontStyle: "italic" },
    },
    {
      scope: ["markup.underline.link", "meta.link.inline.markdown"],
      settings: { foreground: "var(--j3-code-token-link)" },
    },
    {
      scope: ["punctuation.definition.list.begin.markdown"],
      settings: { foreground: "var(--j3-code-token-keyword)" },
    },
    {
      scope: ["markup.inserted", "meta.diff.header.to-file", "punctuation.definition.inserted"],
      settings: { foreground: "var(--j3-code-token-inserted)" },
    },
    {
      scope: ["markup.deleted", "meta.diff.header.from-file", "punctuation.definition.deleted"],
      settings: { foreground: "var(--j3-code-token-deleted)" },
    },
    {
      scope: ["markup.changed", "punctuation.definition.changed"],
      settings: { foreground: "var(--j3-code-token-changed)" },
    },
  ],
};

interface ShikiToken {
  content: string;
  offset: number;
  color?: string;
}

/** Text in these languages is prose unless it stands between {{ and }}; their grammars name the brackets of their code. */
const PROSE_LANGS = new Set(
  ("angular-html angular-ts asciidoc adoc astro blade diff edge erb git-commit haml handlebars hbs html html-derivative http ini "
    + "javascript jinja js jsx latex liquid log markdown marko md mdc mdx properties pug razor rst svelte tex ts tsx twig typescript "
    + "typst vue vue-html wikitext xml xsl").split(" "),
);
/** Brackets in these colours belong to a comment, text, value or key and keep them. */
const KEPT_COLORS = new Set(
  ["comment", "string", "constant", "property", "link"].map((role) => `var(--j3-code-token-${role})`),
);
const PUNCTUATION = "var(--j3-code-token-punctuation)";
const BRACKET = "var(--j3-code-token-bracket)";

/**
 * CSS declarations shown without a rule around them, such as `color: red;`, a comment before them allowed. The grammar
 * takes them for a selector unless it starts inside a rule. `@import "a.css";` starts with an at sign and `a::before`
 * has two colons, so neither counts.
 */
const BARE_DECLARATIONS = /^\s*(?:\/\*(?:(?!\*\/)[^])*\*\/\s*)*[-\w]+\s*:(?!:)/;

/**
 * A block that starts a line of a whole Vue file. Without one, the grammar reads the outer tag as a block of raw text.
 * `<template #name>` fills a slot, so it is no block.
 */
const VUE_BLOCK = /^<(?:script|style|template(?![^>]*\s(?:#|v-slot)))[\s>]/m;

/**
 * Gives every ( ) [ ] { } the bracket colour (rule code.punctuation). Each grammar names its brackets differently and some
 * name none, so this works on the coloured tokens instead of a list of scope names.
 */
function highlightOptions(code: string, lang: string): CodeToHtmlOptions {
  const prose = PROSE_LANGS.has(lang);
  const tokens = (lines: ShikiToken[][]): ShikiToken[][] => {
    let interpolation = false;
    return lines.map((line) => line.flatMap((token) => {
      if (token.color === BRACKET || KEPT_COLORS.has(token.color ?? "") || !/[()[\]{}]/.test(token.content)) return [token];
      const textOnly = prose && token.color !== PUNCTUATION;
      let offset = token.offset;
      return token.content.split(/(\{\{|\}\}|[()[\]{}])/).flatMap((content, index) => {
        if (!content) return [];
        if (textOnly && content === "{{") interpolation = true;
        const red = index % 2 === 1 && (!textOnly || interpolation);
        if (textOnly && content === "}}") interpolation = false;
        const part = { ...token, content, offset, color: red ? BRACKET : token.color };
        offset += content.length;
        return [part];
      });
    }));
  };
  const options: CodeToHtmlOptions = { lang, theme: THEME_NAME, transformers: [{ name: "j3w1-brackets", tokens }] };
  // Shiki reads the context before the code and draws only the code.
  if (lang === "css" && !code.includes("{") && BARE_DECLARATIONS.test(code)) options.grammarContextCode = "a{";
  if (lang === "vue" && !VUE_BLOCK.test(code)) options.grammarContextCode = "<template>\n";
  return options;
}

const escapeHtml = (input: string): string =>
  input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const plainResult = (code: string, lang: string): CodeHighlightResult => ({
  html: `<pre class="j3-code" data-lang="${escapeHtml(lang || "text")}"><code>${escapeHtml(code)}</code></pre>`,
  lang: lang || "text",
  usedShiki: false,
  fallback: true,
});

const defaultLoadShiki = async (): Promise<ShikiLike | null> => {
  try {
    const mod = await import("shiki");
    return mod as unknown as ShikiLike;
  } catch {
    return null;
  }
};

/**
 * The grammars Shiki loads for a language. Its grammars for {{ }} in Vue name `source.vue` as their host, but the Vue
 * grammar is called `text.html.vue`, so the code between the braces stays plain. This can go once Shiki names the host.
 */
async function grammarsOf(shiki: ShikiLike, lang: string): Promise<unknown[]> {
  const load = shiki.bundledLanguages?.[lang];
  if (lang !== "vue" || typeof load !== "function") return [lang];
  const grammars = ((await load()) as { default?: { injectTo?: string[] }[] }).default;
  if (!Array.isArray(grammars)) return [lang];
  return grammars.map((grammar) =>
    grammar.injectTo?.includes("source.vue") ? { ...grammar, injectTo: [...grammar.injectTo, "text.html.vue"] } : grammar);
}

let cachedShiki: Promise<ShikiLike | null> | null = null;
let cachedHighlighter: Promise<ShikiHighlighterLike | null> | null = null;
const loadingLangs = new Map<string, Promise<void>>();
const loadedLangAliases = new Set<string>();

async function getDefaultHighlighter(): Promise<{ shiki: ShikiLike; highlighter: ShikiHighlighterLike } | null> {
  cachedShiki ??= defaultLoadShiki();
  const shiki = await cachedShiki;
  if (!shiki) return null;
  cachedHighlighter ??= shiki
    .createHighlighter({ themes: [J3W1_CSS_VARIABLES_THEME], langs: [] })
    .catch(() => {
      cachedHighlighter = null;
      return null;
    });
  const highlighter = await cachedHighlighter;
  return highlighter ? { shiki, highlighter } : null;
}

export async function isShikiAvailable(options?: CodeHighlightOptions): Promise<boolean> {
  const loader = options?.loadShiki ?? defaultLoadShiki;
  return (await loader()) !== null;
}

export async function highlightCode(
  code: string,
  lang = "text",
  options?: CodeHighlightOptions,
): Promise<CodeHighlightResult> {
  const normalized = (lang ?? "").trim().toLowerCase();
  if (PLAIN_LANGS.has(normalized)) {
    return plainResult(code, "text");
  }

  if (!options?.loadShiki) {
    const ready = await getDefaultHighlighter();
    if (!ready) return plainResult(code, normalized);
    const { shiki, highlighter } = ready;
    if (shiki.bundledLanguages && !(normalized in shiki.bundledLanguages)) {
      return plainResult(code, normalized);
    }
    try {
      const loaded = highlighter.getLoadedLanguages?.() ?? [];
      if (!loadedLangAliases.has(normalized) && !loaded.includes(normalized) && highlighter.loadLanguage) {
        let pending = loadingLangs.get(normalized);
        if (!pending) {
          pending = grammarsOf(shiki, normalized)
            .then((grammars) => highlighter.loadLanguage!(...grammars))
            .then(() => {
              loadedLangAliases.add(normalized);
            })
            .finally(() => {
              loadingLangs.delete(normalized);
            });
          loadingLangs.set(normalized, pending);
        }
        await pending;
      }
      const html = highlighter.codeToHtml(code, highlightOptions(code, normalized));
      return {
        html,
        lang: normalized,
        usedShiki: true,
        fallback: false,
      };
    } catch {
      return plainResult(code, normalized);
    }
  }

  const shiki = await options.loadShiki();
  if (!shiki) {
    return plainResult(code, normalized);
  }

  if (shiki.bundledLanguages && !(normalized in shiki.bundledLanguages)) {
    return plainResult(code, normalized);
  }

  let highlighter: ShikiHighlighterLike | undefined;
  try {
    const theme = shiki.createCssVariablesTheme
      ? J3W1_CSS_VARIABLES_THEME
      : THEME_NAME;
    highlighter = await shiki.createHighlighter({
      themes: [theme],
      langs: await grammarsOf(shiki, normalized),
    });
    const html = highlighter.codeToHtml(code, highlightOptions(code, normalized));
    return {
      html,
      lang: normalized,
      usedShiki: true,
      fallback: false,
    };
  } catch {
    return plainResult(code, normalized);
  } finally {
    highlighter?.dispose?.();
  }
}

// Register lazily with the shared code-registry so J3Code and J3DiffView
// highlight automatically once @j3w1/ui/code is loaded.
registerCodeHighlighter(highlightCode);
