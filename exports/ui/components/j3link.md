# @j3w1/ui 5.8.0 — J3Link

Theme 5.8.0 · Actions > Links

[Documentation](https://j3w1.github.io/theme/components/j3link/)

Take the reader to a destination with a descriptive label.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3Icon, J3Link } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="16">
    <span class="with-icon"><J3Icon name="file" :size="12" /><J3Link href="#main" label="Read the changelog" /></span>
    <J3Link href="https://github.com/j3w1/theme/releases" label="GitHub releases" external />
  </J3Cluster>
</template>

<style scoped>
/* The icon stands beside the link, so the underline stops at the text. */
.with-icon {
  display: inline-flex;
  align-items: center;
  gap: var(--v5-size-link-icon-gap);
  color: var(--color-v5-link);
  font-size: var(--v5-type-font-ui);
}
</style>
```

## Usage

Use Enter to follow the link. Use variant="navigation" with aria-current="page" for menu and navigation links without an underline. Use a button for a change that stays on the current page.

### Do and don't

- Do: Put the link on descriptive destination words.
- Do: Use variant="navigation" with aria-current="page" for horizontal navigation links.
- Don't: Don’t link bare verbs like “click here”.

### On phones

Follow links by tapping their labels. Long destinations wrap inside the page.

### Anatomy

1. **Label** describes the destination.
2. **Underline** gains colour on hover and keyboard focus (omitted on `variant="navigation"`).
3. **External arrow** follows the label when another tab opens.

## States

- Default
- Hover
- Focus-visible
- External
- Disabled (38%)
- Navigation
- Navigation (current)

## Keyboard

Tab to the link and press Enter to follow it. A disabled link has no destination and is skipped. The ring shows on keyboard focus only, never after a mouse press: 1 px solid v5 focus red 2 px outside the link.

## Accessibility

A native link named by its text (the default slot, else label). The look: the v5 link colour (#f73f35) at 12 px on an 18 px line in the mono face, with no text decoration but a CSS-only hairline one screen pixel thick (--hair, exact calc steps at 1.25, 1.5, 1.75, 2 and 3 dppx) under the text only, the link colour at 60 % at rest and full on hover and focus; the colour itself stays the link colour (spec link.text). With variant navigation, the link renders in plain v5 rose (#e99499) with no underline in any state, turning v5 heading (#f4eeee) when hovered, pressed or marked current with aria-current="page", while keeping the keyboard focus ring and all destination, external, download and disabled behaviour. While pressed it shows at 80 %. Absolute http and https destinations, or external, default to a new tab. A non-null target overrides that default. New-tab links default to noopener noreferrer unless the caller supplies rel, end in a ↗ drawn at 70 % of a 1em box 0.25em after the text in the label colour (keeping its stroked SVG in forced colours), hidden from assistive technology, and add a hidden "(opens in a new tab)" to the name. When aria-label or aria-labelledby supplies the name, the note joins the accessible description instead. Forced colours restore native underline on default link text (navigation links keep no underline) and use Highlight for the focus ring. Reduced motion disables transitions even outside J3Provider. Allowed destinations: http and https with a host, mailto, #anchor, ?query and relative paths; any other value (javascript:, data:, a network path) renders the text without a link. to accepts a vue-router location without importing vue-router (route-link.ts, shared with J3Breadcrumbs): when $router is installed on the app, href comes from router.resolve(to).href and a plain unmodified left click emits click and calls router.push(to) unless prevented, while modified clicks, non-self targets and the external rel token stay native; href wins when both href and to are given; without a router, a safe string to renders a plain anchor and an object to falls back to plain text with a development warning. disabled keeps the link in place at 38 % opacity with a not-allowed cursor and no destination, so it takes no focus and no click, and exposes role link with aria-disabled true. A download attribute, named or empty, on a relative or routed destination makes a native download: no router call, target, arrow or new-tab note, even with external. On an absolute address browsers ignore download for another origin, so J3Link leaves it out, warns once in development and stays an ordinary link. A disabled or refused link carries no download. A leading icon prop is intentionally omitted (place a leading J3Icon beside J3Link per spec/rules/actions.md link.icons so the underline stops at the text). Selection follows the provider and defaults to on for content.

## Focus ring

- The link (a disabled link has no destination and takes no focus): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `href` | `string` | No | — | Destination opened on activation. |
| `to` | `J3RouteLocation` | No | — | Destination of the action. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `variant` | `"default" \| "navigation"` | No | `"default"` | Visual role: default underlined prose link, or navigation link in rose without an underline. |
| `external` | `boolean` | No | `false` | Open the destination in a new tab. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

## Tokens

- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-link`
- `--color-v5-text`
- `--hair`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-space-4`
- `--v5-state-disabled-opacity`
- `--v5-type-mono`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- [J3IconButton](https://j3w1.github.io/theme/components/j3iconbutton/)
- [J3SplitButton](https://j3w1.github.io/theme/components/j3splitbutton/)
- [J3ToggleButton](https://j3w1.github.io/theme/components/j3togglebutton/)
- [J3ButtonGroup](https://j3w1.github.io/theme/components/j3buttongroup/)
- [J3CopyButton](https://j3w1.github.io/theme/components/j3copybutton/)
