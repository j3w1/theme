/* Optional code-colouring subpath (@j3w1/ui/code) used by J3Code, J3CodeEditor
   and J3DiffView. Shiki is an optional peer dependency: core @j3w1/ui never
   imports this module, and callers without Shiki (or with lang="text" / unknown
   languages) receive deterministic plain-text output. */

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

export interface ShikiLike {
  createCssVariablesTheme?: (options: { name: string; variablePrefix: string }) => unknown;
  createHighlighter: (options: { themes: unknown[]; langs: string[] }) => Promise<{
    codeToHtml: (code: string, options: { lang: string; theme: string }) => string;
    dispose?: () => void;
  }>;
  bundledLanguages?: Record<string, unknown>;
}

const PLAIN_LANGS = new Set(["", "text", "txt", "plain", "plaintext"]);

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

  const shiki = await (options?.loadShiki ?? defaultLoadShiki)();
  if (!shiki) {
    return plainResult(code, normalized);
  }

  if (shiki.bundledLanguages && !(normalized in shiki.bundledLanguages)) {
    return plainResult(code, normalized);
  }

  let highlighter: { codeToHtml: (c: string, o: { lang: string; theme: string }) => string; dispose?: () => void } | undefined;
  try {
    const theme = shiki.createCssVariablesTheme
      ? shiki.createCssVariablesTheme({ name: "j3w1-css-vars", variablePrefix: "--j3-code-" })
      : "j3w1-css-vars";
    highlighter = await shiki.createHighlighter({
      themes: [theme],
      langs: [normalized],
    });
    const html = highlighter.codeToHtml(code, { lang: normalized, theme: "j3w1-css-vars" });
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
