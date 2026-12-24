# @j3w1/ui 5.0.0-alpha.0 — J3Alert

Theme 5.0.0-alpha.0 · Feedback > Messages

[Documentation](https://j3w1.github.io/theme/components/j3alert/)

Explain a local problem or success beside the affected task.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Alert, J3Button, J3Stack } from "@j3w1/ui";

const showNote = ref(true);
const status = ref("");
</script>

<template>
  <J3Stack>
    <J3Alert
      v-if="showNote"
      title="Note."
      state="info"
      closable
      message="Fonts ship inside the package. No external CDN requests are made."
      @close="showNote = false"
    />
    <J3Alert
      title="Unsaved changes."
      state="warning"
      message="Draft stays local until you publish."
    />
    <J3Alert
      title="Release check failed."
      state="error"
      message="Fix 1 banned native control before merging."
    >
      <template #actions>
        <J3Button variant="tertiary" @click="status = 'Replace the native select with J3Select.'">Inspect</J3Button>
      </template>
    </J3Alert>
    <small v-if="status" role="status">{{ status }}</small>
  </J3Stack>
</template>
```

## Usage

Use the close event to dismiss a notice. Leave blocking errors visible until corrected.

### Do and don't

- Do: Keep alerts to 1–2 sentences with one clear next action.
- Don't: Don’t stack 5 persistent alerts at the top of a form; use a single Error summary.

### On phones

The message wraps and its action remains a separate tap target.

### Anatomy

1. **Symbol** identifies the outcome.
2. **Title** summarises it and the body explains what to do next.

## States

- Info
- Success
- Warning
- Danger (warning triangle)

## Keyboard

Adds no tab stop when rendered without actions, retry, closable or details. Optional details toggle, Retry, actions-slot controls and Dismiss buttons follow source order in Tab and activate with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

## Accessibility

Exposes role status by default and role alert when state resolves to a danger tone (error, failed, fail, down, busy or danger). Each notice derives its 8 % tinted fill, 1 px 30 % frame, bold title and decorative 14 px leading J3Icon (aria-hidden; note for info/quiet, check for ok/success, warning triangle for warning/warn, close cross for danger/error) from its own hue over v5 canvas (v5 sky, v5 green, v5 gold or v5 danger), with v5 rose supporting copy (or default slot) at 12 / 18 px and 6 / 9 px padding (4 / 8 px when inline). Optional technical details render through a private internal inline toggle (not exported) matching the disclosure layout until J3Disclosure ships. Optional Retry and Dismiss buttons use J3Button with Dismiss labelled "Dismiss". Selection follows the provider, defaults to on for content, and forwards to composed icon and button children.

## Focus ring

- The details toggle button: 1 px solid v5 focus red, 1 px inside its edge.
- The Retry button: J3Button's ring.
- The Dismiss button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` | Current interaction or workflow state. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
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

- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-sky`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-24`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
