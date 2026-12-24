# @j3w1/ui 5.0.0-alpha.0 — J3PlatformMark

Theme 5.0.0-alpha.0 · Text and content > Icons and marks

[Documentation](https://j3w1.github.io/theme/components/j3platformmark/)

Identify the source platform while keeping its approved brand colour.

## Example

```vue
<script setup lang="ts">
import { J3Chip, J3Cluster, J3PlatformMark, J3Text, registerMarks } from "@j3w1/ui";

registerMarks({
  north: { svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>', color: "#ffa2a7" },
  east: { svg: '<svg viewBox="0 0 16 16"><path d="M3 1 15 8 3 15V10L8 8 3 6Z"/></svg>', color: "#07c160" },
  studio: { svg: '<svg viewBox="0 0 16 16"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>', color: "#d9a6ff" },
});
</script>

<template>
  <J3Cluster>
    <J3Chip v-for="name in ['north', 'east', 'studio']" :key="name"><J3PlatformMark :platform="name" />{{ name }}</J3Chip>
    <J3Text kind="small" text="Local example marks registered by the docs" />
  </J3Cluster>
</template>
```

## Usage

Pair the mark with a text name when several platforms share one list. Register artwork in the app with registerMarks. The examples use neutral marks supplied by this site.

### Do and don't

- Do: Reserve the brand colour for the symbol itself.
- Don't: Keep missing content distinct from a connection failure.

### On phones

The mark scales with its surrounding control and keeps the accessible name.

### Anatomy

1. The app registers a named SVG and colour. The mark uses that colour even inside an action or a toned chip.

## States

- The component has one state; the examples above show it.

## Keyboard

The platform mark adds no tab stop.

## Accessibility

Identifies a source platform or payment brand while preserving its approved brand colour. Pair the mark with a visible text name when several platforms share one list. Renders a 16 px square inline-grid (customisable via size) with isolation isolate, role img, and aria-label set to the non-empty caller aria-label or the platform/name prop (or aria-hidden true when unnamed and no caller aria-label or aria-labelledby is supplied). App-registered marks added via registerMarks({ name: { svg, color } }) validate complete well-formed SVG markup, inject the SVG namespace on the root element when absent, and render as centred contain CSS masks isolated from surrounding text tone; aliwangwang is pre-registered in color.v5.aliwangwang. Built-in brand marks render inline SVG with SSR-safe gradient and mask IDs scoped by mark key and useId(); when multiple independent Vue apps render the same mark into one document, configure a distinct app.config.idPrefix per app root. With brand true (default), built-in and registered marks render in their real brand colours; with brand false, marks switch to currentColor (monochrome variants where provided) while black-and-white marks (tiktok, apple, x, github, ios, apple-pay) stay white and j3w1 retains its active-red dots. Unknown or missing marks fall back to J3Icon grid. Artwork provenance, versions, licences and the Android CC BY 3.0 attribution are recorded in docs/brand-sources.md and packages/ui/README.md. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `platform` | `string` | No | — | Platform key of a built-in or registered mark. It takes priority over name. |
| `name` | `string` | No | — | Alternate registry key when platform is omitted. |
| `size` | `number` | No | `16` | Size variant or display dimension. |
| `brand` | `boolean` | No | `true` | Use the real brand colours. Set false for one theme colour. Black-and-white marks stay white. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-1688-brand`
- `--color-v5-active`
- `--color-v5-aliwangwang`
- `--color-v5-facebook`
- `--color-v5-instagram`
- `--color-v5-jd`
- `--color-v5-pinduoduo`
- `--color-v5-taobao`
- `--color-v5-telegram`
- `--color-v5-wechat`
- `--color-v5-whatsapp`
- `--color-v5-xiaohongshu`
- `--v5-size-space-16`
- `--v5-type-mono`

## Related

- [J3Text](https://j3w1.github.io/theme/components/j3text/)
- [J3Prose](https://j3w1.github.io/theme/components/j3prose/)
- [J3Kbd](https://j3w1.github.io/theme/components/j3kbd/)
- [J3Match](https://j3w1.github.io/theme/components/j3match/)
- [J3RelativeTime](https://j3w1.github.io/theme/components/j3relativetime/)
- [J3Icon](https://j3w1.github.io/theme/components/j3icon/)
