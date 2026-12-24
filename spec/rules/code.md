# Code and developer tools

## code.syntax-roles

**Rule:** Syntax roles: plain code #d8bbbe; keywords #ff5e73; brackets #f73f35; operators #d4868b; properties,
keys and attributes #ffa2a7; functions #82b4ff; types, classes and components #d9a6ff; strings #7ee3a8;
numbers, booleans and constants #f2c672; tag names #f07178; comments #b06f73 italic. Quotes take the colour of
their string or key; built-in type names take the type colour. Each ≥ 4.5:1 on the code surface.

**Why:** warm reds for structure and cool accents for names and values read well together.

**Do / Don't:** Do map every language onto these roles. Don't add a per-language colour.

**Check:** `ui/code.test.ts`, `tests/contrast.test.js`.

## code.punctuation

**Rule:** Punctuation has two tiers on every code surface: brackets ( ) [ ] { } and tag brackets in bracket
red, kept apart from tags and keywords; operators and separators in #d4868b. Errors are marked by squiggle,
gutter mark and line tint, never by text colour alone.

**Why:** structure must read at a glance without dimming it to grey.

**Do / Don't:** Do colour brackets red. Don't grey them out.

**Check:** `ui/code.test.ts`.

## code.diff-terminal

**Rule:** Diff tints: added #0f2a17, removed #3a1110, changed #2a2210; removed text #ff9d99; word highlights
#1f5a32 (added) and #7a1f1c (removed). Terminal text is #f6c1c3. Terminal bright white is #f4eeee; the 16 ANSI
slots stay, toned to the palette.

**Why:** diffs and terminals share the same scheme as the editor.

**Do / Don't:** Do keep ANSI 7 and 15 distinct. Don't reuse one colour for both whites.

**Check:** `browser/diff-terminal.spec.mjs`, `ui/diff-terminal.test.ts`.

## code.highlighting

**Rule:** Code is highlighted with Shiki (TextMate grammars) themed by the syntax roles, through the optional
`@j3w1/ui/code` entry. Without Shiki the same code shows as plain text. Every code block names its language.
"text" (prompts, rules, output) and unknown languages get no syntax colour; Markdown uses the Markdown
grammar. Never guess a language.

**Why:** a real grammar per language avoids colouring prose as code.

**Do / Don't:** Do mark shell output as `text`. Don't auto-detect.

**Check:** `ui/code.test.ts`; docs-lint in `scripts/site-check.mjs`.

## code.block

**Rule:** One frame per block (#482b2b on #070303). Code text is 12 px / 20 px, each line at least 20 px with
12 px side padding. The header strip is 28 px on every width, one tone up (#0d0707) with an inset hairline,
padding 4 px 4 px 4 px 12 px: language and file name in caption tone on the left, icon-only actions (copy,
wrap, expand) as 20 px icon buttons on the right, which may wrap. Code tabs are 20 px; the selected tab has
the selected fill, light text and a red line under it. Optional line numbers in hint tone; highlighted lines
on a wine tint. Code does not wrap by default (also in the editor); J3TextViewer, a reading viewer, wraps by
default with a Wrap toggle (W). A long block folds or scrolls, never both: over 20 lines it folds to 16 with a
short fade over the last line and "Show all N lines"; expanded = full height, no fade, "Show less". A fade
only while content is cut off, never over a scroll area. A docs example's code is one block with tabs (script,
template, style).

**Why:** code reads best unwrapped, framed once, with quiet actions.

**Do / Don't:** Do fold long blocks. Don't fade a block that scrolls.

**Check:** `browser/code.spec.mjs`.

## code.tools

**Rule:** Editor and tool surfaces (J3CodeEditor, J3EditorSearch, J3DiffView, J3Terminal, J3LogViewer,
J3JsonViewer, J3Diagnostics, J3SettingsPanel) use the code colour roles on black, with #0d0707 for the current
line, tool strips framed in #1f1212, red only for the cursor, selection, errors and the active tab.
J3EditorSearch is one row: find field, Aa, ab, .*, "3 of 12", ↑, ↓, × (an invalid pattern simply finds
nothing), with a toggle that opens a replace row. Diff word highlights are #1f5a32 (added) and #7a1f1c
(removed), with +/− and a 2 px left marker in the gutter. J3Terminal's docs session uses every ANSI colour and
every text style (bold, dim, italic, underline, inverse, strikethrough). J3JsonViewer copies a path or a
value; J3LogViewer filters by level, follows the tail until the user scrolls up, and renders only the lines
near the view.

**Why:** developer tools share one scheme with code blocks.

**Do / Don't:** Do reuse the syntax roles. Don't add an editor-only palette.

**Check:** `browser/code-editor.spec.mjs`, `browser/diff-terminal.spec.mjs`, `browser/runtime-tools.spec.mjs`.

## code.editor-pages

**Rule:** The Editor and terminal pattern pages run in this order: colour scheme, syntax, chrome, diff,
terminal, exports; then the components.

**Why:** each page builds on the one before.

**Do / Don't:** Do keep the order in the sidebar. Don't split the scheme across pages.

**Check:** anchor-check in `scripts/site-check.mjs`.
