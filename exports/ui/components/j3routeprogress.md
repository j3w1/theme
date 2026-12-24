# @j3w1/ui 5.0.0-alpha.0 — J3RouteProgress

Theme 5.0.0-alpha.0 · Feedback > Progress

[Documentation](https://j3w1.github.io/theme/components/j3routeprogress/)

Signal that a page transition is pending with a solid line at the top.

## Example

```vue
<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { J3Button, J3Cluster, J3RouteProgress, J3Stack, type J3RouteProgressState } from "@j3w1/ui";

const loading = ref(false);
const routeState = ref<J3RouteProgressState | undefined>("idle");

// Wire into router navigation hooks (for example vue-router beforeEach / afterEach / onError):
function onBeforeNavigate() {
  routeState.value = "loading";
  loading.value = true;
}
function onAfterNavigate(aborted = false) {
  loading.value = false;
  routeState.value = aborted ? "idle" : "finish";
}
function onNavigateError() {
  loading.value = false;
  routeState.value = "error";
}

onBeforeUnmount(() => {
  loading.value = false;
  routeState.value = "idle";
});
</script>

<template>
  <J3Stack :gap="12">
    <div style="position: relative; height: 36px; border-bottom: 1px solid var(--color-v5-line)">
      <J3RouteProgress inline :loading="loading" :state="routeState" label="Opening route" />
    </div>
    <J3Cluster :gap="8">
      <J3Button @click="onBeforeNavigate">Start (beforeEach)</J3Button>
      <J3Button @click="onAfterNavigate(false)">Finish (afterEach)</J3Button>
      <J3Button variant="danger" @click="onNavigateError">Error (onError)</J3Button>
      <J3Button variant="tertiary" @click="onAfterNavigate(true)">Cancel (aborted)</J3Button>
    </J3Cluster>
  </J3Stack>
</template>
```

## Usage

Drive loading from the actual navigation lifecycle and always clear it on failure or cancellation.

### Do and don't

- Do: Mount once at the top of J3AppBar and delay 120 ms so cached routes stay calm.
- Don't: Don’t add white leading-edge glows or drop shadows to the 2 px route bar.

### On phones

The indicator stays on the edge of the application bar without shifting content.

### Anatomy

1. **Thin bar** sits along the top of the view.
2. **Progress** follows navigation and clears when loading finishes.

## States

- In progress (2 px solid #f73f35)
- Indeterminate (30% red)
- Idle (hidden)

## Keyboard

The progress bar adds no tab stop and takes no pointer events.

## Accessibility

Draws a 2 px line in color.v5.accent pinned at top 40 px under the app bar (or inline at bottom 0 of a positioned host) with zero layout shift. The inner bar exposes role progressbar with aria-label (default "Page loading"), aria-valuemin 0 and aria-valuemax 100, setting aria-hidden true on the bar alone and omitting aria-valuenow while idle; a sibling role status polite live region stays outside the progressbar and remains exposed to assistive technology in every phase. Starting via loading, state "loading" or positive progress trickles from 14 % to 90 % every 180 ms (or holds explicit progress) and acquires reference-counted aria-busy true on the containing main or main[data-page] when not inline only if the host has not already set aria-busy, releasing only its own mark. Finishing fills to 100 %, releases aria-busy, announces "Loaded" in the live region, and fades in place over 200 ms; state "error" turns the fill color.v5.danger through the fade, releases aria-busy, and announces "Navigation failed". Under prefers-reduced-motion or a provider with motion reduce (including mid-route changes), trickle stops at a static 48 % and transitions disable. All timers, media listeners and aria-busy clean up on unmount and no timers start on the server. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `state` | `"idle" \| "loading" \| "finish" \| "error"` | No | — | Current interaction or workflow state. |
| `label` | `string` | No | `"Page loading"` | Visible or accessible name of the control. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `progress` | `number` | No | — | Current completion value. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-accent`
- `--color-v5-danger`
- `--v5-motion-collapse-time`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
