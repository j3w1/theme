# @j3w1/ui 5.0.0-alpha.0 — J3SettingsPanel

Theme 5.0.0-alpha.0 · Developer tools > Settings

[Documentation](https://j3w1.github.io/theme/components/j3settingspanel/)

Organise settings into a two-pane searchable panel or a compact list of rows.

## Example

```vue
<script setup lang="ts">
import { reactive } from "vue";
import {
  J3NumberField, J3RadioGroup, J3Select, J3SettingsPanel, J3Switch, J3TextField, type J3ChoiceValue, type J3SettingsItem,
} from "@j3w1/ui";

const items: J3SettingsItem[] = [
  { label: "Smart gaps", help: "Collapse outer gaps for a single window." },
  { label: "Wallpaper", help: "Choose the canvas." },
  { label: "Workspaces", help: "Limit open views." },
  { label: "Colour", help: "Choose an editor palette." },
  { label: "Layout", help: "Choose the view." },
  { label: "Config", help: "Local configuration folder." },
];
const values = reactive({
  gaps: true,
  wallpaper: "Black",
  workspaces: 14,
  colour: "Ember",
  layout: "Short" as J3ChoiceValue,
  config: "~/.config/j3w1-theme",
});
// The slot also serves the two-pane panel, whose rows have a title instead of a label.
const isRow = (item: object, label: string): boolean => "label" in item && item.label === label;
</script>

<template>
  <J3SettingsPanel title="Appearance" :items="items">
    <template #control="{ item }">
      <J3Switch v-if="isRow(item, 'Smart gaps')" v-model="values.gaps" label="Smart gaps" />
      <J3Select v-else-if="isRow(item, 'Wallpaper')" v-model="values.wallpaper" label="Wallpaper" :options="['Black', 'Solid']" />
      <J3NumberField v-else-if="isRow(item, 'Workspaces')" v-model="values.workspaces" label="Count" :min="1" :max="20" />
      <J3Select v-else-if="isRow(item, 'Colour')" v-model="values.colour" label="Scheme" :options="['Ember']" />
      <J3RadioGroup
        v-else-if="isRow(item, 'Layout')"
        v-model="values.layout"
        label="Layout"
        orientation="horizontal"
        :items="['Short', 'Full', 'Hidden']"
      />
      <J3TextField v-else-if="isRow(item, 'Config')" v-model="values.config" label="Folder" />
    </template>
  </J3SettingsPanel>
</template>
```

## Usage

Pass sections for grouped navigation, cross-section search highlights, dependant rows, locked rows and plugin lists; changes apply immediately.

### Do and don't

- Do: Keep related controls together and show which change was saved.
- Don't: Avoid placing a second save action below instant settings.

### On phones

Choose a section, adjust its controls and use Back to return to navigation.

### Anatomy

1. **Search** finds settings across sections.
2. **Rows** pair each label with a control and indent dependent settings.
3. **Saved** confirms a change in place.

## States

- Clean
- Dirty (unsaved)

## Keyboard

Tab moves through the search field, the section buttons, the footer link when its destination is safe, the open section's controls in row order and, while unsaved is above 0, Reset and Save changes. Enter or Space on a section button opens that section and clears the search; Escape in the search field clears it. On a viewport of 640 px or less, opening a section moves focus to Back, and Back returns it to the open section's button. In a list section the filter field, the kind J3Segmented, the sort button and each entry's J3Menu button come first in that order, then the Included J3Disclosure. When unsaved returns to 0 while focus is on Reset or Save changes, focus moves to the panel itself (tabindex -1, no ring).

## Accessibility

With sections, a group named by title (default "Settings") holds a navigation landmark named Settings sections, whose open section button carries aria-current page, and a region named after the open section, or Search results while searching. The nav is 196 px wide on v5 canvas in a 1 px v5 line frame; the open section's button is bold v5 heading on v5 hover. Each built-in control takes the row title as its accessible name (a button row adds it after its own text) and is described by the row's help and, while locked, its locked note. A locked row's control is disabled; a dependant row's control is disabled and the row fades to 48 % while a row it depends on has the value false. Search matches titles, help, tags, meta and section labels in every section, marks the matches through J3Match, announces the number of settings found in a status, and shows a J3EmptyState when nothing matches. Values stay with the caller: change asks for a new one and the panel shows what the props say. With sections, a status in the pane header shows Saved for 1.6 seconds: with unsaved unset, once the caller has taken the new value; with unsaved set, after Save changes once unsaved reaches 0. In both forms, while unsaved is above 0, a bar shows the count in a status with Reset and Save changes, and a beforeunload handler makes the browser ask before the page is left; opening another section keeps the bar, a panel hidden by KeepAlive does not ask until it is shown again, and leaving through a router is the caller's to guard. A duration row leaves a disabled choice out unless it is the current value, and is disabled when every choice is. An unsafe footer destination is refused and its label is drawn as text; a link that opens a new tab says so to screen readers. Without sections, it is J3Panel in a 1 px v5 control frame, with the default slot or J3ListRow items. In forced colours the open section's button is Highlight and the lines and the dot are CanvasText. Selection follows the provider and defaults to on for content.

## Focus ring

- The settings search input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- Each section button: 1 px solid v5 focus red, 2 px outside its edge.
- The footer link (when its destination is safe): 1 px solid v5 focus red, 2 px outside its edge.
- A switch row's J3Switch: 1 px solid v5 focus red, 2 px outside its edge.
- A button row's J3Button: J3Button's ring.
- The Reset button (while changes are unsaved): J3Button's ring.
- The Save changes button (while changes are unsaved): 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `items` | `readonly J3SettingsItem[]` | No | — | Ordered entries to display. |
| `sections` | `readonly J3SettingsSection[]` | No | — | Groups of settings and their controls. |
| `activeSection` | `string` | No | — | Parent value for activeSection. |
| `footerLink` | `J3SettingsFooterLink` | No | — | Destination placed below the navigation. |
| `unsaved` | `number` | No | — | Number of changes waiting for Save. Above 0 a bar offers Reset and Save, and the browser warns before leaving. Omit it when changes apply at once. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `control` | `scope: { item: J3SettingsRow \| J3SettingsItem }` | Provide custom control content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:activeSection` | `id: string` | Write the new value to activeSection. |
| `change` | `change: J3SettingsChange` | Fires when the user requests change. |
| `action` | `row: J3SettingsAction` | Fires when the user requests action. |
| `save` | — | Fires when the user requests save. |
| `reset` | — | Fires when the user presses Reset. Discard the unsaved changes. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-status-ok`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-title-line`
- `--color-v5-track`
- `--v5-motion-quick`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-h3`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-heading`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3JsonViewer](https://j3w1.github.io/theme/components/j3jsonviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [Components](https://j3w1.github.io/theme/components/)
