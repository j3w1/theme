# @j3w1/ui 5.0.0-alpha.0 — J3Text

Theme 5.0.0-alpha.0 · Text and content > Text

[Documentation](https://j3w1.github.io/theme/components/j3text/)

Give a short line the right typography and semantic weight.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Text kind="h2" text="Shipment 4471" />
    <J3Cluster><J3Text text="Standard" /><J3Text tone="bright" text="Bright" /><J3Text tone="violet" text="Violet" /></J3Cluster>
    <J3Cluster><J3Text tone="ok" text="✓ Packed" /><J3Text kind="small" tone="quiet" :text="1280" /><J3Text kind="code" text="release/R14" selectable="all" /></J3Cluster>
  </J3Stack>
</template>
```

## Usage

Choose a semantic heading for sections. Use code for an identifier and selectable all for one-click selection.

### Do and don't

- Do: Choose a semantic tone for each piece of information.
- Don't: Avoid a second frame around an already bordered region.

### On phones

Long text wraps within its column as the reading size increases.

### Anatomy

1. **Kind** selects the text role.
2. **Tone** gives a value its semantic colour.

## States

- The component has one state; the examples above show it.

## Keyboard

The text adds no tab stop.

## Accessibility

Renders the text in the element its kind names: h1 to h4 for headings, p, strong, small, code, pre or em, else a span, so assistive technology gets the real heading level and emphasis; pick the kind for its meaning, not its size. The default slot replaces text; a number text is shown with grouped digits in the provider locale and a true minus sign, and with neither the text is a dash. It sets no margin. Headings are bold at 1.3 line height: h1 22 px, h2 18 px, h3 15 px, h4 13 px; small is the 11 px caption on a 16 px line; strong is bold, em italic, code and pre use the mono face and pre keeps its spaces and line breaks. Other kinds take their size and line height from where they sit. The normal tone is the rest body in v5 text rose, except that a normal heading (h1 to h4) takes v5 heading, the same ink as bright; violet is v5 violet, and the status tones colour any kind: ok v5 green, warn v5 gold, danger v5 danger, info v5 sky, quiet v5 muted. A J3Status state as the tone takes that state's tone (failed is danger, waiting is warn). Colour adds emphasis only: say a status in the words too. truncate keeps the text on one line and ends it with an ellipsis where its box is narrower, so give it a block or a flex or grid cell to fill, and keep the whole text reachable some other way (a tooltip or a details view). lang marks text in another language. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string \| number` | No | — | Text to display. |
| `kind` | `"span" \| "h1" \| "h2" \| "h3" \| "h4" \| "p" \| "strong" \| "small" \| "code" \| "pre" \| "em"` | No | `"span"` | Select the presentation for this content. |
| `tone` | `"normal" \| "bright" \| "violet" \| "ok" \| "warn" \| "danger" \| "info" \| "quiet" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | `"normal"` | Choose violet or bright for emphasis, or use a semantic status tone. |
| `truncate` | `boolean` | No | `false` | Shorten long text to one line. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## Tokens

- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-muted`
- `--color-v5-sky`
- `--color-v5-text`
- `--color-v5-violet`
- `--v5-type-font-caption`
- `--v5-type-font-h1`
- `--v5-type-font-h2`
- `--v5-type-font-h3`
- `--v5-type-font-h4`
- `--v5-type-leading-heading`
- `--v5-type-mono`

## Related

- [J3Prose](https://j3w1.github.io/theme/components/j3prose/)
- [J3Kbd](https://j3w1.github.io/theme/components/j3kbd/)
- [J3Match](https://j3w1.github.io/theme/components/j3match/)
- [J3RelativeTime](https://j3w1.github.io/theme/components/j3relativetime/)
- [J3Icon](https://j3w1.github.io/theme/components/j3icon/)
- [J3PlatformMark](https://j3w1.github.io/theme/components/j3platformmark/)
