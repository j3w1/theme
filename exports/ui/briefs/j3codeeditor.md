# @j3w1/ui 5.0.0-alpha.0 — J3CodeEditor brief

Theme 5.0.0-alpha.0 · Developer tools > Code

Import `J3CodeEditor` from `@j3w1/ui`.

Tab moves through toolbar actions (any toolbar slot controls, Find, Copy source), the scrolling viewport when lines overflow, and the editable textarea. Pressing Find toggles the inline J3EditorSearch bar and moves focus to the Find input; inside search, Enter jumps to the next match and selects it in the textarea, Shift+Enter jumps to the previous match, and Escape or Close closes the bar and restores focus to the textarea (or the Find button when disabled). Control or Command plus S inside the textarea prevents browser save and emits save with the current source string.

Pairs an aria-hidden painted code overlay with a native spellcheck-off textarea inside J3ScrollArea named by label (default "Source"). Uses approved v5 roles on true-black canvas with a 1 px v5 edge border that turns v5 active red on focus (no outline, no resize grip), tabular 12 / 20 px mono rows (D-061 rem products scaled together so caret and overlay align across text scales), active-line lift on v5 hover, 36 px gutter line numbers with severity markers (× error in danger, ! warning in gold, i info in sky, ▾ block-open fold mark) paired with wavy or dotted line underlines, and quiet leading-space indent guides in v5 line colour. Read-only mode shows the Read-only lock tag, keeps syntax colours and copy, and passes readonly to the embedded search bar so replace actions are disabled; disabled mode fades the editor view to 38 % with the disabled border and not-allowed cursor. Syntax highlighting loads lazily through the @j3w1/ui/code registry without bundling Shiki into the main entry, rendering plain text immediately on SSR and fallback. Selection defaults to on for editor content while toolbar chrome stays non-selectable.

[Example and API](../components/j3codeeditor.md) · [JSON contract](../contracts/j3codeeditor.json) · [Documentation](https://j3w1.github.io/theme/components/j3codeeditor/)
