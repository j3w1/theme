# @j3w1/ui 5.0.0-alpha.0 — J3PageActions

Theme 5.0.0-alpha.0 · Docs kit > Page content

[Documentation](https://j3w1.github.io/theme/components/j3pageactions/)

Copy a page, read its Markdown or propose an edit.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3PageActions } from "@j3w1/ui/docs";

const markdown = ref(false);
const text = "# Track parcels\n\nChoose an open shipment.";
</script>

<template>
  <J3PageActions
    :text="text"
    :markdown="markdown"
    edit-href="https://github.com/j3w1/theme/edit/v5/README.md"
    playground="#main"
    @toggle="(next) => { markdown = next; }"
  />
</template>
```

## Usage

Offer edit and playground links only when they have a destination.

### Styling hooks

A page header sets `--j3-page-actions-font-size`, the text size of the copy button and the links (11 px when unset).

### Do and don't

- Do: Offer edit and playground links only when they have a destination.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

Copy and Read stay visible. In a narrow header, the edit and Playground links move into the More menu.

### Anatomy

A single row groups the Markdown copy, reading mode, edit and playground actions.

## States

- Read only
- Markdown open

## Keyboard

Tab reaches Copy page as Markdown, View as Markdown (or View page), and when present Edit on GitHub and Open in Playground in source order. Inside a narrow page-actions container (540 px or narrower), Edit on GitHub and Open in Playground move into the More page actions J3Menu button, which opens with Enter, Space, ArrowDown or ArrowUp and closes with Escape. Buttons draw J3Button's 1 px solid v5 focus ring 2 px outside their edge and links draw a 1 px solid v5 focus ring 2 px outside their edge, on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Composes J3CopyButton (24 px framed chip with show-label), a secondary J3Button toggle carrying aria-pressed for Markdown view (emitting toggle with the next boolean state and syncing with the markdown prop), an optional Edit on GitHub anchor and an optional Open in Playground anchor both validated against raw C0/C1 control characters, network paths and the shared safe URL allowlist (omitted when refused; external http(s) destinations open in a new tab with rel="noopener noreferrer" and visually hidden " (opens in a new tab)" text in both wide and narrow layouts, with the external arrow), and a 24 x 24 px More page actions J3Menu revealed under @container page-actions (max-width: 540px). On coarse pointers (pointer: coarse), labels shorten to "Copy Markdown", "Read Markdown" and "Playground" while keeping Copy and Read visible. Reduced motion suppresses chip colour and border transitions. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The Copy page as Markdown button: J3Button's ring.
- The View as Markdown / View page toggle button: J3Button's ring.
- The Edit on GitHub link (when editHref is set): 1 px solid v5 focus red, 2 px outside its edge.
- The Open in Playground link (when playground is set): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Markdown for this page. |
| `markdown` | `boolean` | No | `false` | Current reading mode. |
| `editHref` | `string` | No | — | Edit destination. |
| `playground` | `string` | No | — | Local playground hash. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `toggle` | `markdown: boolean` | Fires when the user requests toggle. |
| `copy` | `text: string` | Emits the page text after it is copied as Markdown. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-text`
- `--font-weight-regular`
- `--j3-page-actions-font-size`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-icon-gap`
- `--v5-size-hair`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3ExampleFrame](https://j3w1.github.io/theme/components/j3exampleframe/)
- [J3ApiTable](https://j3w1.github.io/theme/components/j3apitable/)
- [J3DosAndDonts](https://j3w1.github.io/theme/components/j3dosanddonts/)
