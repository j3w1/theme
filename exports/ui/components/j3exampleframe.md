# @j3w1/ui 5.0.0-alpha.0 — J3ExampleFrame

Theme 5.0.0-alpha.0 · Docs kit > Page content

[Documentation](https://j3w1.github.io/theme/components/j3exampleframe/)

Pair a live result with its source and a playground link.

## Example

```vue
<script setup lang="ts">
import { J3Status } from "@j3w1/ui";
import { J3ExampleFrame } from "@j3w1/ui/docs";

const code = '<J3Status state="ok" label="Delivered" />';
</script>

<template>
  <J3ExampleFrame :code="code" playground="#usage">
    <J3Status state="ok" label="Delivered" />
  </J3ExampleFrame>
</template>
```

## Usage

Start with the working component. Keep its code close to the result.

### Do and don't

- Do: Start with the working component. Keep its code close to the result.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

Toggle the code below the live preview. Long lines scroll in the code frame.

### Anatomy

The result comes first. A source toggle and optional playground link remain in one action bar.

## States

- Source open

## Keyboard

Tab reaches the Show code / Hide code toggle button and, when playground is set, the Open in Playground anchor in source order. Enter and Space toggle the collapsible source panel and update aria-expanded; while expanded, Tab continues into the source panel's J3Code controls. The toggle draws J3Button's 1 px solid v5 focus ring 2 px outside its edge and the Playground link draws a 1 px solid v5 focus ring 2 px outside its edge, on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components (shared styles.css remains a single stylesheet). Pairs a live example in the default slot (falling back to a "Live example" span; a block div stage child takes 12 px padding) on the v5 canvas inside a 1 px v5 line frame with an action bar (32 px minimum height that grows cleanly when wrapped at large text sizes, 0 12 px padding, 8 px gap, top 1 px v5 line border) and a collapsible source panel (8 px padding, 8 px grid gap, top 1 px v5 line border, hidden via display: none when collapsed so server and client DOM match). The tertiary J3Button with code icon toggles Show code / Hide code, exposes aria-expanded and aria-controls linked to the panel id, and emits toggle with the next boolean state while syncing reactively with the expanded prop (closing any open fullscreen J3Code modal and restoring focus to the toggle button when collapse hides the focused control). When playground is set, an anchor links to a local # hash/slug, root-relative (/…), dot-relative (./…, ../…), or http(s):// destination (rejecting unsafe non-HTTP(S) schemes) with 11 / 24 px caption typography (D-061 rem products) in v5 rose (v5 heading on hover, focus-visible and active) and an arrow J3Icon that shifts 2 px right on hover over v5.motion-fast (still under prefers-reduced-motion or provider motion reduce). The source slot overrides the default J3Code (lang="vue") block. Content selection follows the provider, defaults to on, and forwards the frame's resolved preference to the default J3Code source; action bar chrome stays non-selectable.

## Focus ring

- The Show code / Hide code toggle button: J3Button's ring.
- The Open in Playground link (when playground is set): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `playground` | `string` | No | — | Local route to the interactive example. |
| `code` | `string` | No | — | Plain Vue source. |
| `lang` | `string` | No | `"vue"` | Grammar of the source block. The default is vue. |
| `tabs` | `readonly J3CodeTab[]` | No | — | Source sections, such as Script and Template, each with a label and text. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `lineNumbers` | `boolean` | No | `false` | Show line numbers beside the content. |
| `highlights` | `readonly number[]` | No | — | Line numbers to highlight in the source, starting at 1. |
| `copyable` | `boolean` | No | `true` | Set false to remove the copy button from the source. |
| `wrap` | `boolean` | No | `false` | Allow content to continue on another line. |
| `expanded` | `boolean` | No | `false` | Show the code initially. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Live component. |
| `source` | — | Optional custom source tabs. |

| Event | Payload | Description |
| --- | --- | --- |
| `toggle` | `shown: boolean` | Fires when the user requests toggle. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-rose`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-panel-padding`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3PageActions](https://j3w1.github.io/theme/components/j3pageactions/)
- [J3ApiTable](https://j3w1.github.io/theme/components/j3apitable/)
- [J3DosAndDonts](https://j3w1.github.io/theme/components/j3dosanddonts/)
