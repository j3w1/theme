# @j3w1/ui 5.0.0-alpha.0 — J3AppBar

Theme 5.0.0-alpha.0 · Navigation > App shell

[Documentation](https://j3w1.github.io/theme/components/j3appbar/)

Keep identity, workspace context and global actions in one header.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3AppBar, J3Button, J3Provider, J3RouteProgress, J3Tabs, J3Text } from "@j3w1/ui";

const selected = ref<string | number>("Overview");
const loading = ref(true);
</script>

<template>
  <J3Provider>
    <J3AppBar brand="j3w1 / app">
      <J3Tabs v-model="selected" label="App sections" :items="['Overview', 'Releases', 'Settings']" />
      <template #actions>
        <J3Text tone="ok" text="✓ 5.0.0" />
        <J3Button variant="tertiary" icon="search" aria-label="Search" />
      </template>
      <template #route>
        <J3RouteProgress inline :loading="loading" label="Opening route" />
      </template>
    </J3AppBar>
  </J3Provider>
</template>
```

## Usage

Put local actions on a page header. The place and tabs slots keep navigation readable as tools wrap.

### Styling hooks

As the bar narrows it squeezes its controls only through their own density hooks: every step below full hides J3Select labels, dense and fallback-dense narrow J3Select triggers to 44–72 px, dense hides J3Switch labels, and fallback-dense draws J3Tabs tabs with 6 px side padding. Hidden labels still name their controls, and controls inside a popover or dialog opened from the bar keep their shipped look. A bar holding a J3Select or J3Multiselect that draws its own label gets 6 px above and below at every step. A page whose bar is its own top edge sets `--j3-app-bar-border-width`, the width of the bar's frame (1 px on all four sides when unset), for example to keep only the bottom line, and `--j3-app-bar-padding-x`, its side padding (10 px, or 4 px once tight, when unset).

### Do and don't

- Do: Keep the workspace and main actions on one line.
- Don't: Avoid long destination labels.

### On phones

Enable the bottom tab option to keep frequent destinations within thumb reach.

### Anatomy

1. **Brand** identifies the workspace.
2. **Navigation and** actions share one line.
3. **Version** shortens when space is tight. The full value stays accessible.

## States

- Idle (no route bar)
- Route navigating (2 px top progress)

## Keyboard

Tab moves through slotted controls and the version stamp (tabindex 0) in source order. Focusing the version stamp opens its J3Tooltip with the full version string immediately; Escape dismisses the tooltip and leaves focus on the stamp. On keyboard focus the stamp draws a 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press. When the bar overflows with no inline menu, the stamp moves into the fallback More J3Popover whose tertiary icon-only J3Button trigger draws J3Button's 2 px outside focus ring and opens the popover on Enter or Space.

## Accessibility

Renders a header element framed on v5 canvas by a 1 px v5 line border (v1.38 html:1226-1228), at least 36 px tall (34 px inner row on v5 canvas) with 0 10 px side padding (narrowing to 4 px from tight down), 8 px column gaps and 13 / 18 px mono text (D-061 rem products). The leading brand renders in bold v5 heading ink unless replaced by the brand slot; the default slot holds inline navigation such as J3Tabs (shrinking to 88 px before wrapping onto a full-width second row when overflowing or clipped). The trailing end group pairs the 11 / 16 px v5 muted version stamp (always derived from the kit's package version, with appVersion or legacy version app segments appended after a middle dot and always exposed via aria-label and J3Tooltip; setting stamp to false leaves out the stamp, its tooltip, its tab stop and the More popover, and the bar still tightens and wraps) with the agents slot (or actions when no agents slot is given; when agents is present, actions sit before the end group). As horizontal room narrows on fine pointers in either LTR or RTL, data-fit steps through full, compact (10 / 16 px short stamp), tight (4 px side padding), more or fallback (moving the full version note into an inline menu via J3_APP_BAR_VERSION_KEY or the fallback More popover), and dense or fallback-dense; if content still overflows at the final step, data-wrap lets inline tabs and control groups wrap cleanly onto additional rows, at the roomiest step that keeps the end group on one row (the densest step if none does), and on coarse pointers the full version stamp wraps inside the row without overflowing while retaining full aria-label and tooltip access. Optional place and tabs slots render below the primary row; setting bottomTabs wraps the tabs slot in a nav landmark named Main destinations that sticks to the bottom edge on coarse-pointer phones. Pass an inline J3RouteProgress through the route slot to anchor the 2 px route bar immediately below the header's bottom border without covering it. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The version stamp (tabindex 0, while shown inline): 1 px solid v5 focus red, 2 px outside its edge.
- The fallback More popover trigger (when the bar overflows with no inline menu): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `brand` | `string` | No | — | Workspace or app name at the start of the bar. The #brand slot replaces it. |
| `bottomTabs` | `boolean` | No | `false` | Place slotted tabs above the bottom safe area on phones. |
| `version` | `string` | No | — | Older way to pass an app version. Only its app part is added after the theme version. Use appVersion instead. |
| `appVersion` | `string` | No | — | The app version keeps its own version numbers. Outer spaces are trimmed and a blank version adds no suffix. |
| `stamp` | `boolean` | No | `true` | Shows the version stamp. Set it to false to leave out the stamp, its tooltip and its More menu, for example when the page shows the version itself. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `brand` | — | Replace the brand name with your own content. |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |
| `place` | — | Provide custom place content. |
| `tabs` | — | Destinations shown in the tab strip. |
| `agents` | — | Provide custom agents content. |
| `route` | — | Place for an inline J3RouteProgress. It draws a 2 px line right under the bar, takes no clicks and is no row for other content. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-text`
- `--j3-app-bar-border-width`
- `--j3-app-bar-padding-x`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
