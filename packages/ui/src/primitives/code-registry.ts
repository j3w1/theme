import { shallowRef, type InjectionKey, type Ref } from "vue";

// Lightweight code-highlighter registry (A40-style, for J3DiffView and C6-01 J3Code / @j3w1/ui/code).
// Keeps core @j3w1/ui and single-component builds Shiki-free and single-chunk while letting
// @j3w1/ui/code or J3Code register highlightCode in browser apps without dead bare-specifier dynamic imports.

/** Internal gate so collapsed containers (such as J3ExampleFrame) can defer syntax highlighting until shown. */
export const CODE_HIGHLIGHT_ACTIVE_KEY: InjectionKey<Readonly<Ref<boolean>>> = Symbol("j3-code-highlight-active");

export interface CodeHighlightResult {
  html: string;
  lang: string;
  fallback: boolean;
}

export type CodeHighlighter = (code: string, lang?: string) => Promise<CodeHighlightResult>;
export type CodeHighlighterLoader = () => Promise<CodeHighlighter | null>;

const codeHighlighterLoader = /*#__PURE__*/ shallowRef<CodeHighlighterLoader | null>(null);

export function registerCodeHighlighter(highlighter: CodeHighlighter | null): void {
  codeHighlighterLoader.value = highlighter ? async () => highlighter : null;
}

export function registerCodeHighlighterLoader(loader: CodeHighlighterLoader | null): void {
  codeHighlighterLoader.value = loader;
}

export function getCodeHighlighterLoader(): CodeHighlighterLoader | null {
  return codeHighlighterLoader.value;
}
