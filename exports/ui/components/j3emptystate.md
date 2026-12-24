# @j3w1/ui 5.0.0-alpha.0 — J3EmptyState

Theme 5.0.0-alpha.0 · Feedback > States

[Documentation](https://j3w1.github.io/theme/components/j3emptystate/)

Explain what belongs in a collection that has no records.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3EmptyState } from "@j3w1/ui";

const requested = ref(false);
</script>

<template>
  <J3EmptyState title="No documents yet" message="Documents you add appear here.">
    <template #actions>
      <J3Button variant="primary" @click="requested = true">Add documents</J3Button>
    </template>
  </J3EmptyState>
  <small v-if="requested" role="status">Document picker requested</small>
</template>
```

## Usage

An empty result is a successful response. Give the reader a way to change the filter or add the first item.

### Do and don't

- Do: Say what will appear and give one immediate next action.
- Don't: Don’t leave an empty table blank with no message or reset button.

### On phones

On narrow screens the recovery action moves below the message.

### Anatomy

1. **Heading** explains why there are no rows.
2. **Action** offers a useful next step when one exists.

## States

- Standard (28 / 16 px)
- Compact inline

## Keyboard

Standard empty states add no tab stops of their own; controls placed in the actions slot keep their own keyboard behaviour and focus order. In the inline form, the optional details toggle draws a 1 px solid v5 focus ring 1 px inside its edge (Highlight under forced colours) and optional Retry and Dismiss buttons are native J3Button tab stops.

## Accessibility

Exposed with role status (or alert when an inline empty state carries a danger state). The standard form (inline false) uses title, message or the default slot, actions slot and selectable to render v1.38's three-track action card (32 px decorative file icon hidden from assistive technology and tight-cropped on mount, bold heading title at 13 / 16 px, supporting caption or default slot at 11 / 16 px, and an actions slot in the trailing column that moves under the copy at 479 px and narrower) on the v5 canvas with a 1 px v5 line frame, 12 px padding and square corners; hovering brightens the frame to v5 structure and lifts the icon in v5 active unless reduced motion is set. The compact inline form (inline true) additionally applies state, details (private inline disclosure swapped for J3Disclosure when C2-10 lands), retry and closable on a frameless 56 px row with 4 / 8 px padding showing a wrapping J3Status chip, optional message, details disclosure, Retry button and Dismiss button. Selection follows the provider and defaults to on for content.

## Focus ring

- The inline details toggle button: 1 px solid v5 focus red, 1 px inside its edge.
- The inline Retry button: J3Button's ring.
- The inline Dismiss button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"idle"` | Current interaction or workflow state. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-24`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
