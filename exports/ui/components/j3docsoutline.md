# @j3w1/ui 5.0.0-alpha.0 — J3DocsOutline

Theme 5.0.0-alpha.0 · Docs kit > Navigation

[Documentation](https://j3w1.github.io/theme/components/j3docsoutline/)

Link to sections in a long article.

## Example

```vue
<script setup lang="ts">
import { J3DocsOutline } from "@j3w1/ui/docs";

const items = [
  { id: "usage", text: "Usage" },
  { id: "examples", text: "Examples" },
  { id: "api", text: "API" },
];
</script>

<template>
  <J3DocsOutline :items="items" active="usage" />
</template>
```

## Usage

Use stable section ids and expose the active heading.

### Do and don't

- Do: Use stable section ids and expose the active heading.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

The Contents menu lists article sections in a bottom sheet.

### Anatomy

Each link points to a section id. The active location follows the reading position.

## States

- Active section

## Keyboard

Tab moves across the section links in document order. Enter follows the section anchor and emits navigate with the section id. Each link draws a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Wraps a named <nav aria-label="On this page"> inside J3ScrollArea (label "Section navigation") with an "On this page" heading (11 px caption in v5 rose), a left-bordered section list (1 px v5 line), an optional finite-geometry active-section marker bar (2 px v5 active red, still under reduced motion), and an optional extra slot separated by a 1 px v5 line. Section links are v5 link red with a one-screen-pixel underline at 60 % that turns full red on hover and focus. The active link carries data-active="true" and aria-current="location" and looks like the others, so pass marker to show the active section. Every id links to a "#" anchor on the page; an id that is empty or holds a control character, or a javascript:, data: or vbscript: prefix, renders without a link. Under forced colours the marker uses Highlight and the underlines use LinkText. Selection follows the provider and defaults to on for content.

## Focus ring

- The current section link: 1 px solid v5 focus red, 2 px outside its edge.
- Other section links: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DocsOutlineItem[]` | No | — | Headings with stable ids and text. |
| `active` | `string` | No | — | Current section id. |
| `marker` | `J3DocsOutlineMarker` | No | — | Position of the reference mark. |
| `prefix` | `string` | No | — | Host route before each section id. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `extra` | — | Supporting links below the outline. |

| Event | Payload | Description |
| --- | --- | --- |
| `navigate` | `id: string` | Fires when the user requests navigate. |

## Tokens

- `--color-v5-active`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-link`
- `--color-v5-rose`
- `--link-underline-width`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-20`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3PageActions](https://j3w1.github.io/theme/components/j3pageactions/)
- [J3ExampleFrame](https://j3w1.github.io/theme/components/j3exampleframe/)
- [J3ApiTable](https://j3w1.github.io/theme/components/j3apitable/)
- [J3DosAndDonts](https://j3w1.github.io/theme/components/j3dosanddonts/)
