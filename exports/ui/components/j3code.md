# @j3w1/ui 5.0.0-alpha.0 — J3Code

Theme 5.0.0-alpha.0 · Developer tools > Code

[Documentation](https://j3w1.github.io/theme/components/j3code/)

Present a readable, copyable source example in the Ember palette.

## Example

```vue
<script setup lang="ts">
import { onMounted } from "vue";
import { J3Code, J3Link, J3Stack, type J3CodeTab } from "@j3w1/ui";

// Optional lazy syntax highlighting when the `shiki` peer is installed.
onMounted(() => {
  void import("@j3w1/ui/code");
});

const tabs: J3CodeTab[] = [
  {
    label: "Script",
    lang: "ts",
    text: `import { ref } from 'vue'
import { J3Status } from '@j3w1/ui'

// Count parcels ready for pickup
const count = ref(18)
function collect(boxes: number) {
  count.value -= boxes
}`,
    highlights: [5, 6],
  },
  {
    label: "Template",
    lang: "vue",
    text: `<section class="pickup">
  <J3Status state="ok" label="Ready" :count="count"/>
  <button @click="collect(1)" :disabled="!count">Collect</button>
</section>`,
  },
  {
    label: "Style",
    lang: "css",
    text: `.pickup {
  display: flex;
  align-items: center;
  gap: var(--gap);
}`,
  },
];
const order = '{ "order": "R22", "boxes": [4, 8] }';
const stops: [string, number][] = [
  ["Arequipa", 18], ["Lima", 6], ["Cusco", 25], ["Piura", 12], ["Tacna", 4], ["Iquitos", 16], ["Trujillo", 9], ["Chiclayo", 21],
];
const routes = `export const routes = [\n${
  stops.map(([city, boxes], index) => `  {\n    id: 'R${14 + index}', city: '${city}', boxes: ${boxes}\n  }`).join(",\n")
}\n]`;
</script>

<template>
  <J3Stack :gap="16">
    <J3Code lang="vue" language="Vue" label="Pickup.vue" :tabs="tabs" line-numbers />
    <div class="links">
      <p>Copy <J3Code lang="ts" inline text="count" /> or select a range of lines.</p>
      <J3Link href="https://github.com/j3w1/theme/releases" label="GitHub releases" />
    </div>
    <p>Call <J3Code lang="ts" inline text="collect(1)" /> to update the count.</p>
    <J3Code lang="json" language="JSON" label="pickup.json" :text="order" />
    <J3Code lang="ts" language="TypeScript" label="routes.ts" :text="routes" line-numbers :highlights="[3, 6]" />
  </J3Stack>
</template>

<style scoped>
.links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--v5-size-space-12) var(--v5-size-space-16);
}
p {
  margin: 0;
  font-size: var(--v5-type-font-reading);
  line-height: 1.6;
}
</style>
```

## Usage

Set lang on every example. Use text for prompts and output, or md for Markdown. Missing and unknown languages stay plain. Copy always includes the full source.

### Do and don't

- Do: Set lang on every example. Use text for prompts and output, or md for Markdown. Missing and unknown languages stay plain. Copy always includes the full source.
- Don't: Keep the current state and keyboard focus visible.

### On phones

Lines stay whole, so swipe sideways or turn on wrapping. Copy stays available in the header.

### Anatomy

1. **Header** groups the file name, tabs and actions.
2. **Body** highlights syntax and marks selected lines with a wine tint.
3. **Line numbers** stay outside the copied text.

## States

- The component has one state; the examples above show it.

## Keyboard

In block mode, Tab moves through the active header tab (when tabs are provided; ArrowLeft, ArrowRight, Home and End switch tabs with roving tabindex), the header action buttons (wrap, expand/collapse or fullscreen, and copy), the scrolling viewport when lines overflow (or the tabbed pre panel itself with tabindex 0 and an inset 3 px focus ring when tabbed source does not overflow), and the footer fold button on blocks over 20 lines. Inside the header strip, tabs and icon buttons draw a 1 px solid v5 focus ring 3 px inside their edge; Escape closes the fullscreen dialog, before any dialog, drawer or popover around the block, and restores focus to the fullscreen toggle. In inline mode, a copyable chip is one tab stop (Enter and Space copy it; a mouse click never shows a focus ring) drawing a 1 px solid v5 focus ring 2 px outside its edge.

## Accessibility

Renders either a framed code block (default) or a compact inline copyable code chip (inline true). Block mode sits on v5 code-surface in a 1 px v5 line frame with a v5 strip header bearing an inset 1-device-pixel v5 title-line rule, language prefix and label in v5 subtle, optional default slot content, optional tablist with aria-controls linking each tab to the role tabpanel pre element via aria-labelledby, optional 3 ch non-selectable line numbers in v5 hint, highlighted lines on v5 selected, wrap toggle (aria-pressed), fold/expand toggle (aria-expanded), native fullscreen dialog toggle (showModal with Escape cancel, native close sync, and focus restore), J3CopyButton forwarding copy and error events, and J3ScrollArea scrolling (horizontal normally, both axes in fullscreen). Blocks over 20 lines fold to 16 lines (328 px, overflow clip) with a fade gradient over the last line only when wrapped and a secondary button toggling Show all N lines and Show less. Inline mode renders a code chip on v5 code-surface with a 1 px v5 inline-frame hairline, 2 px radius, 0.1 em / 0.3 em padding and wbr break opportunities after /, ., _ and -; clicking or pressing Enter or Space copies (preserving drag selection and suppressing copy inside links, buttons or beside an adjacent J3CopyButton), announces Copied or Copy failed in the shared polite status region, and displays a top-layer confirmation popup held for 1.2 s that hides on scroll and fades without moving under reduced motion. Syntax highlighting is loaded lazily through @j3w1/ui/code mapped onto approved v5 syntax roles (with approved general-purpose sky, green, danger and gold roles for Shiki link and diff scopes; never bundling Shiki into the main entry); text, omitted or unknown languages, SSR and environments without Shiki render plain text immediately without flashing stale tokens. Selection follows the provider and defaults to on for content.

## Focus ring

- The active header tab (when tabs are provided): 1 px solid v5 focus red, 3 px inside its edge.
- The wrap toggle button in the header strip: 1 px solid v5 focus red, 3 px inside its edge.
- The fullscreen toggle and exit button in the header strip (when not folded): 1 px solid v5 focus red, 3 px inside its edge.
- The expand or collapse button in the header strip (when over 20 lines): 1 px solid v5 focus red, 3 px inside its edge.
- The copy button in the header strip: 1 px solid v5 focus red, 3 px inside its edge.
- Its scroll area's viewport when lines overflow, or the active tab panel (pre[role="tabpanel"][tabindex="0"]) when short and non-scrolling (both use a 3 px inset ring): J3ScrollArea's ring.
- The footer fold toggle button (when over 20 lines): J3Button's ring.
- An inline copyable code chip: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Text to display. |
| `lang` | `string` | No | — | Explicit grammar. Use text for prose or md for Markdown. Each tab can override lang. |
| `language` | `string` | No | — | Display language and fallback for lang. Labels never choose a grammar. |
| `label` | `string` | No | `"Example"` | Visible or accessible name of the control. |
| `lineNumbers` | `boolean` | No | `false` | Show line numbers beside the content. |
| `highlights` | `readonly number[]` | No | — | List the line numbers to highlight. |
| `tabs` | `readonly J3CodeTab[]` | No | — | Provide a label and text for each section. |
| `inline` | `boolean` | No | `false` | Render a short literal in a sentence. |
| `copyable` | `boolean` | No | `true` | Set false to turn off copying. |
| `wrap` | `boolean` | No | `false` | Allow content to continue on another line. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Extra header content between the label and the tabs or actions. |

| Event | Payload | Description |
| --- | --- | --- |
| `copy` | `value: string` | Emits the copied text when an inline value or the code block is copied. |
| `error` | `error: unknown` | Emits the error returned by the operation. |

## Tokens

- `--color-v5-active`
- `--color-v5-backdrop`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-code-surface`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-hint`
- `--color-v5-hover`
- `--color-v5-inline-frame`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-selected`
- `--color-v5-sky`
- `--color-v5-strip`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-syntax-bracket`
- `--color-v5-syntax-comment`
- `--color-v5-syntax-function`
- `--color-v5-syntax-keyword`
- `--color-v5-syntax-number`
- `--color-v5-syntax-operator`
- `--color-v5-syntax-plain`
- `--color-v5-syntax-property`
- `--color-v5-syntax-punctuation`
- `--color-v5-syntax-string`
- `--color-v5-syntax-tag`
- `--color-v5-syntax-type`
- `--color-v5-terminal-text`
- `--color-v5-text`
- `--color-v5-title-line`
- `--font-weight-regular`
- `--j3-code-foreground`
- `--j3-code-token-changed`
- `--j3-code-token-constant`
- `--j3-code-token-deleted`
- `--j3-code-token-function`
- `--j3-code-token-inserted`
- `--j3-code-token-keyword`
- `--j3-code-token-link`
- `--j3-code-token-operator`
- `--j3-code-token-parameter`
- `--j3-code-token-property`
- `--j3-code-token-punctuation`
- `--j3-code-token-string`
- `--j3-code-token-string-expression`
- `--j3-code-token-tag`
- `--j3-code-token-type`
- `--v5-motion-copy-hold`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-inline`
- `--v5-type-font-lead`
- `--v5-type-font-ui`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
