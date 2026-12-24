# @j3w1/ui 5.0.0-alpha.0 — J3Prose

Theme 5.0.0-alpha.0 · Text and content > Text

[Documentation](https://j3w1.github.io/theme/components/j3prose/)

Render reading text in the j3w1 document style: guides, notes, changelogs and Markdown.

## Example

```vue
<script setup lang="ts">
import { J3Prose } from "@j3w1/ui";

const notes = [
  "## Packing notes",
  "",
  "Every carton gets **one label** and *one mark*. Read [the label guide](#main) or the [1688 seller page](https://www.1688.com/).",
  "",
  "- Print at `40 × 20 mm`",
  "- Check the code band",
  "",
  "> Labels print 1:1; never scale them.",
  "",
  "```shell",
  "pnpm add @j3w1/ui",
  "```",
  "",
  "| Size | Use |",
  "| --- | --- |",
  "| 40 × 20 | Product |",
  "| 100 × 70 | Carton |",
  "",
  "> [!warning] Before you print",
  "> Load the 40 mm roll.",
].join("\n");
</script>

<template>
  <J3Prose :markdown="notes" />
</template>
```

## Usage

Pass content in the default slot or supply Markdown. Raw HTML appears as text. Code blocks keep their own copy button.

### Do and don't

- Do: Sanitise Markdown HTML before passing to J3Prose so @j3w1/ui stays at zero runtime dependencies.
- Don't: Don’t bundle a heavy client-side Markdown parser into @j3w1/ui.

### On phones

Keep headings, list markers and body text inside the same reading column.

### Anatomy

1. **Paragraphs** follow the reading measure.
2. **Inline** values copy individually.
3. **Code** blocks keep line breaks and offer a single copy action.

## States

- Standard (68 ch)
- Compact (cards)

## Keyboard

The prose adds no tab stop of its own. Tab reaches each link, copyable inline code chip (Enter or Space copies; copyable defaults to true, chips inside links stay navigational), readonly J3Checkbox task item, fenced J3Code toolbar action (wrap, expand/fullscreen, copy), and any table or code block whose content is wider than the column in reading order; arrow keys scroll focused viewports.

## Accessibility

Renders reading text in one document style: its default slot, or the markdown prop through the kit's own reader. It styles only its own content: a component placed inside it keeps its own headings, parts and margins. The one exception is outer spacing: J3Code gets 14 px above and below, J3Callout 12 px above. Every Markdown link has a name. Slotted links stay as authored: Prose never removes a name, but it cannot give one to a link written without text, an image alternative or a label, and it logs an error for such a link in development. Prose does not take over inline code owned by a nested component, yields when the author gives a chip its own role or tab index and keeps those attributes, and leaves nothing behind on content that moves out of it. That reader knows a fixed subset (headings, paragraphs, bold, italic, inline code, links, lists, task lists, fenced code with a language label, quotes, callouts written "> [!warning] Title", tables and rules) and has no third-party parser. Raw HTML in Markdown stays text, and every piece of the input becomes a text node, never markup. A link is kept only when its destination passes the kit's link rule: http and https with a host, mailto, #anchors, ?queries and relative paths, in any letter case; anything else (javascript, data, vbscript, file and every other scheme, //host, or a control character inside the destination) renders the label as plain text. Spaces and control characters at a destination's edge are trimmed first. A destination may hold balanced parentheses up to 3 deep; unbalanced ones leave the text as written. External links open in a new tab with rel noopener noreferrer, carry a thin ↗ drawn at 70 % in a 1em box, and add "(opens in a new tab)" to their accessible name. Quotes and callouts nest at most 8 deep, the reader takes time in proportion to the input, and it never throws: on any failure it shows the text as plain paragraphs. Body text is v5 text at 13 px with a 1.6 line height, at most --measure wide (72 ch, 80 ch above 1440 px viewports); bold keeps the body colour at 700, italic is v5 bright, headings are v5 heading and bold at 22, 18, 15 and 13 px with a 1.3 line height, and H5 and H6 keep v1.38's browser sizes, 0.83 and 0.67 em, with the inherited line height; an H2 has a one-device-pixel v5 title line 8 px under its text, the full column wide, as does a rule. Paragraphs and blocks are 12 px apart, list items 6 px, and list markers are v5 subtle inside the text column. Links (Markdown links, plain slotted links, and slotted a.external[href]) are v5 link red with a one-screen-pixel underline at 60 % that turns full red on hover and focus; target="_blank" links carry the external arrow. In a slot, the spoken "(opens in a new tab)" is added to a link that holds plain text only, or that has an aria-label. A new-tab link that holds elements, such as code, bold or an image, is otherwise read exactly as you wrote it. To get the cue there, give the link an aria-label. A link named with aria-labelledby is read exactly as you wrote it. To include the cue, add the words to the element it points to; on coarse pointers or viewports up to 800 px, paragraph and list links drop their 0.2 em block padding to 0, wrap anywhere, and move the underline ink to 0.125 em calc(100% + 7px); keyboard focus draws the 1 px solid v5 focus ring 2 px outside the link, never after a mouse press. Inline code is a v5 bright chip at 12.6 px on the inline tint with a 1 px inset inline frame, sized to its text in flex and grid layouts; when copyable is true (default), standalone chips expose role button and tabindex 0, copy on click/Enter/Space (drag still selects) with the top-layer Copied / Copy failed popup and polite live status announcement, and draw the 1 px solid v5 focus ring 2 px outside on keyboard focus, while chips inside links stay navigational. Slotted pre/code blocks take the framed v1.38 wrapping block look. A quote has a 4 px v5 primary bar. Tables scroll sideways in a J3ScrollArea named "Markdown table", in 11.5 px ui text with v5 subtle 11 px headers, one 1 px v5 structure header line, one-device-pixel v5 header separators, 1 px v5 hairlines between rows of short tables and v5 zebra rows from 6 rows, the first column kept in view. On touch the table viewport contains inline overscroll and that column wraps between min(12ch, 38vw) and min(28ch, 40vw) when there are other columns. Callouts note, tip, success, warning and error tint and frame the canvas with their ink at 8 % and 30 % and set the title in it. Fenced code renders through J3Code with its language label, wrap, fullscreen and copy toolbar, horizontal scroll area and optional Shiki syntax colours when @j3w1/ui/code is loaded. A task item renders a readonly J3Checkbox (checked for [x], unchecked for [ ]) at full strength so it stays focusable and readable for assistive technology without being changeable. compact sets the root's own text to 12 / 18 px with 6 px padding for notes in cards, while paragraphs, list items and quotes keep the reading size, as in v1.38. Compact keeps v1.38’s 0.923077rem size and 1.384615rem line height, each multiplied by 0.8125 (D-061). as picks the outer element from article (default), section, div, aside and main. Selection follows the provider and defaults to on for content.

## Focus ring

- A Markdown link: 1 px solid v5 focus red, 2 px outside its edge.
- A copyable inline code chip: 1 px solid v5 focus red, 2 px outside its edge.
- A table's or code block's scroll area viewport, when its content scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `markdown` | `string` | No | — | Markdown text to render. Left unset, the default slot is shown. |
| `copyable` | `boolean` | No | `true` | Set false to disable copying inline values. |
| `compact` | `boolean` | No | `false` | Use smaller internal spacing. |
| `as` | `"article" \| "section" \| "div" \| "aside" \| "main"` | No | `"article"` | HTML element used for the outer container. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-code-line`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-inline-frame`
- `--color-v5-inline-tint`
- `--color-v5-link`
- `--color-v5-primary`
- `--color-v5-sky`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-title-line`
- `--color-v5-zebra`
- `--hair`
- `--link-underline-width`
- `--measure`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-h1`
- `--v5-type-font-h2`
- `--v5-type-font-h3`
- `--v5-type-font-h4`
- `--v5-type-font-inline`
- `--v5-type-font-reading`
- `--v5-type-font-ui`
- `--v5-type-leading-heading`
- `--v5-type-leading-reading`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Text](https://j3w1.github.io/theme/components/j3text/)
- [J3Kbd](https://j3w1.github.io/theme/components/j3kbd/)
- [J3Match](https://j3w1.github.io/theme/components/j3match/)
- [J3RelativeTime](https://j3w1.github.io/theme/components/j3relativetime/)
- [J3Icon](https://j3w1.github.io/theme/components/j3icon/)
- [J3PlatformMark](https://j3w1.github.io/theme/components/j3platformmark/)
