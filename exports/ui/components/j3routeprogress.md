# @j3w1/ui 5.0.0-alpha.0 — J3RouteProgress

Theme 4.0.0 · Feedback > Progress

[Documentation](https://j3w1.github.io/theme/components/j3routeprogress/)

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3RouteProgress, J3Stack, type J3RouteProgressState } from "@j3w1/ui";

const routeState = ref<J3RouteProgressState>("idle");
</script>

<template>
  <J3Stack :gap="12">
    <div style="position: relative; height: 36px; border-bottom: 1px solid var(--color-v5-line)">
      <J3RouteProgress inline :state="routeState" :loading="routeState === 'loading'" label="Opening route" />
    </div>
    <J3Cluster :gap="8">
      <J3Button @click="routeState = 'loading'">Start route</J3Button>
      <J3Button @click="routeState = 'finish'">Finish (100%)</J3Button>
      <J3Button variant="danger" @click="routeState = 'error'">Error</J3Button>
      <J3Button variant="tertiary" @click="routeState = 'idle'">Reset</J3Button>
    </J3Cluster>
  </J3Stack>
</template>
```

## Keyboard

The progress bar adds no tab stop and takes no pointer events.

## Accessibility

Draws a 2 px line in color.v5.accent pinned at top 40 px under the app bar (or inline at bottom 0 of a positioned host) with zero layout shift, exposed as role progressbar with aria-label (default "Page loading"), aria-valuemin 0 and aria-valuemax 100; while idle it sets aria-hidden true and omits aria-valuenow. Starting via loading or state "loading" trickles from 14 % toward 90 % every 180 ms (or holds explicit progress) and sets aria-busy true on main[data-page] when not inline. Finishing fills to 100 %, clears aria-busy, announces "Loaded" in a polite live region, and fades in place over 200 ms; state "error" turns the fill color.v5.danger, clears aria-busy, announces "Navigation failed", and fades in place. Under prefers-reduced-motion or a provider with motion reduce, trickle stops at a static 48 % and transitions disable. All timers and aria-busy clean up on unmount and no timers start on the server. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `loading` | `boolean` | No | `false` |
| `state` | `"idle" \| "loading" \| "finish" \| "error"` | No | — |
| `label` | `string` | No | `"Page loading"` |
| `inline` | `boolean` | No | `false` |
| `progress` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## Tokens

- `--color-v5-accent`
- `--color-v5-danger`
- `--v5-motion-collapse-time`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
