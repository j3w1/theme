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

export interface ShikiHighlighterLike {
  codeToHtml: (code: string, options: { lang: string; theme: string; transformers?: unknown[] }) => string;
  loadLanguage?: (...langs: string[]) => Promise<void>;
  getLoadedLanguages?: () => string[];
  dispose?: () => void;
}

export interface ShikiLike {
  createCssVariablesTheme?: (options: { name: string; variablePrefix: string }) => unknown;
  createHighlighter: (options: { themes: unknown[]; langs: string[] }) => Promise<ShikiHighlighterLike>;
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
        "punctuation.separator",
        "punctuation.terminator",
        "punctuation.accessor",
        "punctuation.definition.markdown",
      ],
      settings: { foreground: "var(--j3-code-token-operator)" },
    },
    {
      scope: [
        // Every name the grammars give ( ) [ ] { } and tag brackets (rule code.punctuation).
        "meta.brace",
        "punctuation.bracket",
        "punctuation.brackets",
        "punctuation.curlybrace",
        "punctuation.parenthesis",
        "punctuation.section",
        "punctuation.squarebracket",
        "punctuation.definition.annotation-arguments",
        "punctuation.definition.arguments",
        "punctuation.definition.array",
        "punctuation.definition.begin",
        "punctuation.definition.binding-pattern",
        "punctuation.definition.block",
        "punctuation.definition.bracket",
        "punctuation.definition.condition",
        "punctuation.definition.dict",
        "punctuation.definition.dictionary",
        "punctuation.definition.end",
        "punctuation.definition.entity.begin.bracket",
        "punctuation.definition.entity.end.bracket",
        "punctuation.definition.function.begin",
        "punctuation.definition.function.end",
        "punctuation.definition.group.shell",
        "punctuation.definition.imports",
        "punctuation.definition.inheritance",
        "punctuation.definition.inline-table",
        "punctuation.definition.interpolation",
        "punctuation.definition.list",
        "punctuation.definition.logical-expression",
        "punctuation.definition.map",
        "punctuation.definition.mapping",
        "punctuation.definition.media-query",
        "punctuation.definition.parameters",
        "punctuation.definition.pseudo-class",
        "punctuation.definition.sequence",
        "punctuation.definition.subshell",
        "punctuation.definition.tag",
        "punctuation.definition.template-expression",
        "punctuation.section.bracket.curly.variable punctuation.definition.variable",
      ],
      settings: { foreground: "var(--j3-code-token-bracket)" },
    },
    {
      scope: [
        "punctuation",
        // Not brackets, although their names start like one above: Python colons, generics, Ruby quotes, Markdown marks.
        "punctuation.section.class.begin.python",
        "punctuation.section.function.begin.python",
        "punctuation.section.function.lambda.begin.python",
        "punctuation.bracket.angle",
        "punctuation.brackets.angle",
        "punctuation.section.angle-brackets",
        "punctuation.section.regexp",
        "punctuation.section.symbol",
        "punctuation.definition.begin.frontmatter",
        "punctuation.definition.end.frontmatter",
        "punctuation.definition.list.begin.markdown",
      ],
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
        "meta.function-call",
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
        "meta.object-literal.key",
        "meta.property-name",
      ],
      settings: { foreground: "var(--j3-code-token-property)" },
    },
    {
      scope: ["markup.heading", "markup.heading.markdown", "entity.name.section.markdown"],
      settings: { foreground: "var(--j3-code-token-type)", fontStyle: "bold" },
    },
    {
      scope: ["markup.bold", "markup.bold.markdown", "strong"],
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
      scope: ["beginning.punctuation.definition.list.markdown"],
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

/** Languages whose grammar gives some brackets no bracket name of their own, and those brackets. */
const UNNAMED_BRACKETS: Record<string, RegExp> = {
  kotlin: /([()[\]{}]+)/,
  kt: /([()[\]{}]+)/,
  kts: /([()[\]{}]+)/,
  php: /([{}]+)/,
  sql: /([()[\]]+)/,
  vue: /(\{\{|\}\})/,
};
const UNNAMED_COLORS = new Set(["var(--j3-code-foreground)", "var(--j3-code-token-punctuation)"]);

/** Cuts those brackets out of plain and punctuation tokens and gives them the bracket colour; strings and comments keep theirs. */
function highlightOptions(lang: string): { lang: string; theme: string; transformers?: unknown[] } {
  const brackets = UNNAMED_BRACKETS[lang];
  if (!brackets) return { lang, theme: THEME_NAME };
  const tokens = (lines: ShikiToken[][]): ShikiToken[][] => lines.map((line) => line.flatMap((token) => {
    if (!UNNAMED_COLORS.has(token.color ?? "") || !brackets.test(token.content)) return [token];
    let offset = token.offset;
    return token.content.split(brackets).flatMap((content, index) => {
      if (!content) return [];
      const part = { ...token, content, offset, color: index % 2 ? "var(--j3-code-token-bracket)" : token.color };
      offset += content.length;
      return [part];
    });
  }));
  return { lang, theme: THEME_NAME, transformers: [{ name: "j3w1-brackets", tokens }] };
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
          pending = highlighter
            .loadLanguage(normalized)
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
      const html = highlighter.codeToHtml(code, highlightOptions(normalized));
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
      langs: [normalized],
    });
    const html = highlighter.codeToHtml(code, highlightOptions(normalized));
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
