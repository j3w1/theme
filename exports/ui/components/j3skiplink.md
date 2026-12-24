# @j3w1/ui 5.0.0-alpha.0 — J3SkipLink

Theme 5.0.0-alpha.0 · Navigation > App shell

[Documentation](https://j3w1.github.io/theme/components/j3skiplink/)

Let keyboard users bypass repeated navigation.

## Example

```vue
<script setup lang="ts">
import { J3SkipLink } from "@j3w1/ui";
</script>

<template>
  <!-- In an app it comes first in the page, before the app bar. Here it shows at the top right of this box. -->
  <div class="box">
    <J3SkipLink class="link" href="#usage" label="Skip to content" />
    <p>Shown focused above (24 px, dark red fill, one solid 1 px ring). Hidden until keyboard focus — press Tab to see it.</p>
  </div>
</template>

<style scoped>
.box {
  position: relative;
  max-width: 560px;
  padding: 40px var(--v5-size-space-12) var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
}

.link {
  inset: var(--v5-size-space-8) var(--v5-size-space-12) auto auto;
}

p {
  margin: 0;
  line-height: calc(20 / 13);
}
</style>
```

## Usage

Tab to reveal the link. Activate it to reach the Components index. Keep the first skip link early in the page.

### Do and don't

- Do: Put the link first in the keyboard order.
- Don't: Keep it available when the reader uses Tab.

### On phones

The shortcut stays available for hardware keyboards and switch navigation.

### Anatomy

1. **Target** names a main region.
2. **Keyboard focus** reveals the link above the content.

## States

- At rest
- Focused (first Tab)

## Keyboard

The link is a tab stop: place J3SkipLink first in the page, before the app bar, so the first Tab reaches it. Enter follows it: focus moves to the target and the next Tab continues from there unless a click handler calls preventDefault().

## Accessibility

A link, hidden until it has keyboard focus: at rest it is clipped to nothing and takes no pointer events, but stays in the tab order and the accessibility tree, so never hide it with display none or visibility hidden. href defaults to "#main" and label to "Skip to content". Following it emits click, scrolls to the target, puts the fragment in the address and moves focus to the target; if a click listener on the link or an ancestor cancels navigation (for example @click.prevent), focus stays where it is. A target that takes no focus of its own (a main or a section) gets tabindex -1 until it loses focus again, and shows no ring. External http or https destinations open in a new tab with rel="noopener noreferrer", append the shared inline aria-hidden 1em arrow spaced by v5.size.link-icon-gap (0.25em), and include visually hidden " (opens in a new tab)" text inside the anchor. A destination the link rule refuses (javascript:, data: and the like) renders the label as text without a link. The look is v1.38's final computed cascade, measured in Chromium at 1440 x 900 with a real Tab: absolute at 4 px from the top-left of its positioned ancestor, above the page (z-index 20), a 24 px box with 0 / 10 px padding and 12 px / 18 px bold v5 heading text in the mono face, its colours easing over v5.motion-quick (0.1 s); at rest clip-path inset(50%) on the v5 message-own fill with no frame (v1.38: 125 x 24 px for "Skip to results"); focused, unclipped, a 1 px v5 control frame on the v5 primary fill, 2 px wider (127 x 24 px), with the link ring outside: 1 px solid v5 focus at a 2 px offset. On phones it stays available for hardware keyboards and switch access. The link is chrome, so selection is off unless selectable turns it on.

## Focus ring

- The link, shown while it has focus: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `href` | `string` | No | `"#main"` | Destination opened on activation. |
| `label` | `string` | No | `"Skip to content"` | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

## Tokens

- `--color-v5-control`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-message-own`
- `--color-v5-primary`
- `--font-weight-bold`
- `--radius-none`
- `--v5-motion-quick`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-space-10`
- `--v5-size-space-4`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
