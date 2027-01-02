# @j3w1/ui 5.8.1 — J3FileBrowser

Theme 5.8.1 · Documents and media > Files

[Documentation](https://j3w1.github.io/theme/components/j3filebrowser/)

Browse nested files beside a detail pane.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3FileBrowser, J3TextField, type J3FileBrowserRow } from "@j3w1/ui";

const folders = ["Apps", "Attachments", "Audiobooks", "Desktop", "Documents", "Music", "Pictures", "Settings", "Videos"];
const tree = [{
  id: "personal",
  label: "Personal",
  children: folders.map((label) => ({
    id: label.toLowerCase(), label, children: [{ id: `${label.toLowerCase()}-archive`, label: "Archive" }],
  })),
}];
const file = (
  name: string, date: string, time: number, type: string, size: string, bytes: number, group: string,
  kind: J3FileBrowserRow["kind"] = "file",
): J3FileBrowserRow => ({ id: name, name, date, time, timeUnit: "mmdd", type, size, bytes, group, kind });

const rows = ref<J3FileBrowserRow[]>([
  file("release-notes-5.0.md", "Dec 12, 06:55", 1212.0655, "MD File", "341 KB", 349184, "Today"),
  file("theme-renovation-prompt.md", "Dec 12, 05:08", 1212.0508, "MD File", "15.0 KB", 15360, "Today"),
  file("j3w1 theme 5.0 docs.html", "Dec 12, 04:55", 1212.0455, "HTML Document", "2.74 MB", 2873098, "Today"),
  file("handoff-2026-12-12.md", "Dec 12, 04:41", 1212.0441, "MD File", "42.7 KB", 43725, "Today"),
  file("carton-marks.zip", "Dec 12, 03:35", 1212.0335, "Compressed (zipped) Folder", "286 KB", 292864, "Today", "zip"),
  file("Screenshot 2026-12-09 102647.png", "Dec 9, 10:27", 1209.1027, "PNG File", "525 KB", 537600, "Earlier this week", "image"),
  file("label-sheet-preview.png", "Dec 9, 10:26", 1209.1026, "PNG File", "259 KB", 265216, "Earlier this week", "image"),
  file("actions-bolt.png", "Dec 5, 17:31", 1205.1731, "PNG File", "4.54 KB", 4649, "Last week", "image"),
  file("setup_x64.exe", "Dec 5, 11:50", 1205.115, "Application", "35.7 MB", 37434163, "Last week"),
  file("carton-front.jpg", "Dec 4, 16:43", 1204.1643, "JPG File", "187 KB", 191488, "Last week", "image"),
  file("carton-side.jpg", "Dec 4, 16:42", 1204.1642, "JPG File", "736 KB", 753664, "Last week", "image"),
  file("pallet-label.jpg", "Dec 4, 16:42", 1204.16421, "JPG File", "183 KB", 187392, "Last week", "image"),
  file("customs-form.jpg", "Dec 4, 16:41", 1204.1641, "JPG File", "116 KB", 118784, "Last week", "image"),
  file("Shipment photos", "Dec 4, 23:51", 1204.2351, "File folder", "", 0, "Last week", "folder"),
  file("Supplier invoices", "Dec 3, 09:35", 1203.0935, "File folder", "", 0, "Last week", "folder"),
]);
const folder = ref<string | number>("personal");
const expanded = ref<(string | number)[]>(["personal"]);
const selected = ref<string | number>("handoff-2026-12-12.md");
const clipboard = ref<J3FileBrowserRow | null>(null);
const renaming = ref(false);
const newName = ref("");
const note = ref("");
const current = computed(() => rows.value.find((row) => row.id === selected.value));

function add(pattern: string, type: string, size: string, bytes: number, kind: J3FileBrowserRow["kind"]): void {
  let number = 1;
  while (rows.value.some((row) => row.id === pattern.replace("#", String(number)))) number += 1;
  const name = pattern.replace("#", String(number));
  rows.value.unshift(file(name, "Dec 12, 19:02", 1212.1902, type, size, bytes, "Today", kind));
  selected.value = name;
}

function run(command: string): void {
  const row = current.value;
  const copied = clipboard.value;
  if (command === "New Folder") add("New folder (#)", "File folder", "", 0, "folder");
  else if (command === "New Markdown file") add("Untitled-#.md", "MD File", "0 KB", 0, "file");
  else if (command === "New Text document") add("Untitled-#.txt", "Text Document", "0 KB", 0, "file");
  else if (command === "Paste" && copied) {
    add(copied.name.replace(/(\.[^.]+)?$/, " - Copy (#)$1"), copied.type ?? "", copied.size ?? "", copied.bytes ?? 0, copied.kind);
  } else if (row) {
    if (command === "Copy" || command === "Cut") clipboard.value = row;
    if (command === "Cut" || command === "Delete") {
      rows.value = rows.value.filter((item) => item !== row);
      selected.value = "";
    }
    if (command === "Rename") {
      newName.value = row.name;
      renaming.value = true;
    }
  }
  note.value = `${command} · local preview`;
}

function rename(): void {
  const name = newName.value.trim();
  const from = selected.value;
  if (!name || rows.value.some((row) => row.id === name && row.id !== from)) return;
  rows.value = rows.value.map((row) => (row.id === from ? { ...row, id: name, name } : row));
  selected.value = name;
  renaming.value = false;
}
</script>

<template>
  <J3FileBrowser
    v-model="folder"
    v-model:expanded="expanded"
    v-model:selected="selected"
    explorer
    :tabs="[{ label: 'Downloads', icon: 'download' }]"
    :path="['Downloads']"
    :items="tree"
    :rows="rows"
    :pinned="[{ label: 'Desktop', icon: 'pc' }, { label: 'Downloads', icon: 'download' }]"
    :total="531 + rows.length"
    :clipboard="clipboard !== null"
    @command="run"
  />
  <form v-if="renaming" @submit.prevent="rename">
    <J3Cluster>
      <J3TextField v-model="newName" label="New name" />
      <J3Button variant="primary" type="submit">Rename</J3Button>
      <J3Button @click="renaming = false">Cancel</J3Button>
    </J3Cluster>
  </form>
  <p v-if="note" role="status">{{ note }}</p>
</template>
```

## Usage

Arrow keys expand folders. The parent decides what to show for the selected item, and the splitter stacks on narrow screens.

### Do and don't

- Do: Keep Details view as default for scannable sizes and timestamps; keep breadcrumbs clickable.
- Don't: Don’t hide file sizes or omit keyboard Backspace navigation to parent folders.

### On phones

Folders and pins sit in separate groups. Long names wrap instead of losing the extension.

### Anatomy

1. **Address bar** tracks the current folder.
2. **Commands** act on the selection.
3. **Details view** shows sortable file metadata.

## States

- Selected row
- Empty folder

## Keyboard

In classic mode, Tab moves through any pinned place buttons, the J3Tree folder stop (arrow keys navigate and expand/collapse branches, Enter opens), and the J3Splitter divider. In explorer mode, Tab moves through window tabs (ArrowLeft/ArrowRight/Home/End switch tabs; Close buttons sit beside each tab outside role tab), Back/Forward/Up/Refresh buttons, scrollable clickable breadcrumb segments, the Commands toolbar (roving tabindex with ArrowLeft/ArrowRight/Home/End across enabled commands and J3Menu triggers), navigation pane places and folders, sortable column headers and keyboard-operable column resize separators (ArrowLeft/ArrowRight resize, Home resets, Escape cancels pointer drag), collapsible date groups, and the active file row (roving tabindex with ArrowUp/ArrowDown/Home/End across visible rows, Space selects, Enter selects and opens); pressing Backspace navigates up when parent navigation is available.

## Accessibility

Supports two layouts: classic tree-and-detail view inside J3Splitter (30 % initial split, stacking on narrow screens, optional Pinned places list, treeLabel, bar slot, detail slot with J3EmptyState fallback, and polite status footer) and Windows 11-style Explorer mode (explorer true) with a tablist linked by aria-controls to its tabpanel plus sibling Close and New tab buttons, Back/Forward/Up/Refresh controls governed by canBack/canForward/canUp with themed J3Tooltip hints (no native title attributes), horizontally scrollable Address breadcrumbs (aria-current="location" on the current segment), a composite role toolbar with tertiary J3Menu triggers (New, Sort, View) and selection/clipboard-gated actions (Cut, Copy, Paste, Rename, Share, Delete), a responsive Navigation pane hidden at 720 px and below (Locations with a bold color.v5.hover current highlight, Folders J3Tree, and Pinned items), a role grid details view with sortable aria-sort columns (deterministic locale sorting for dates and sizes), pointer-capture and keyboard-operable column separators (Escape cancels pointer drag), collapsible date groups inside valid role row/rowheader wrappers with live aria-rowcount and aria-rowindex, selected rows (color.v5.explorer-selected fill and color.v5.explorer-selected-border frame, with forced-colours Highlight/HighlightText mapping), and a status bar. Container queries hide the navigation pane at 720 px and hide the Type column and resize handles at 480 px while preserving usable Name track width at 200 % text scaling. Pass multiSelect (off by default) with v-model:selectedIds for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements. Selection follows the provider and defaults to on for content.

## Focus ring

- Each pinned place button (when places is set in classic mode): 1 px solid v5 focus red, 1 px inside its edge.
- The folder tree's one tab stop: the focused or first enabled tree item: 1 px solid v5 focus red, 3 px inside its edge.
- The pane splitter handle (classic mode): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3TreeItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `expanded` | `readonly (string \| number)[]` | No | — | Parent value for expanded. |
| `places` | `readonly J3FileBrowserPlace[]` | No | — | Navigation destinations. |
| `treeLabel` | `string` | No | — | Heading above the tree in the classic layout. |
| `footer` | `string` | No | — | Content below the main body. |
| `explorer` | `boolean` | No | `false` | The Explorer layout includes tabs, Back / Forward / Up / Refresh, breadcrumb, command bar, navigation pane, details columns with date groups, status bar. |
| `tabs` | `readonly J3FileBrowserTab[]` | No | — | Destinations shown in the tab strip. |
| `path` | `readonly J3FileBrowserPathSegment[]` | No | — | Current location in the hierarchy. |
| `rows` | `readonly J3FileBrowserRow[]` | No | — | Items for the details view: name, date, time (orders Date modified), type, size, bytes, group (Today, Earlier this week, Last week) and kind (file, folder, image, zip). |
| `selected` | `string \| number` | No | — | Current selection. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selectedIds` | `readonly (string \| number)[]` | No | — | Selected item ids when multiSelect is enabled. |
| `pinned` | `readonly J3FileBrowserPlace[]` | No | — | Pinned folders listed in the Explorer navigation pane. |
| `total` | `number` | No | — | Total number of items or units. |
| `clipboard` | `boolean` | No | `false` | Enable the Explorer Paste command. |
| `canBack` | `boolean` | No | `true` | Enable the Explorer Back button. The default is true. |
| `canForward` | `boolean` | No | `false` | Enable the Explorer Forward button. The default is false. |
| `canUp` | `boolean` | No | — | Enable Up and Backspace to the parent folder. By default this follows the path length. |
| `currentPlace` | `string` | No | — | Label or id of the place marked as current in the Explorer navigation pane. |
| `stack` | `boolean` | No | `true` | Stack the classic tree and detail panes on narrow screens. The default is true. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `detail` | `scope: { id: string \| number \| undefined }` | Detail pane beside the classic tree. Receives the selected id. |
| `bar` | — | Provide custom bar content. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `update:expanded` | `keys: Array<string \| number>` | Write the new value to expanded. |
| `open` | `item: J3TreeItem \| J3FileBrowserRow` | Fires when the user requests open. |
| `place` | `place: J3FileBrowserPlace` | Fires when the user requests place. |
| `update:selected` | `id: string \| number` | Write the new value to selected. |
| `update:selectedIds` | `ids: Array<string \| number>` | — |
| `command` | `name: string` | Fires when the user requests command. |
| `navigate` | `target: J3FileBrowserPathSegment` | Fires when the user requests navigate. |
| `tab` | `tab: J3FileBrowserTab` | Fires when the user requests tab. |
| `close-tab` | `tab: J3FileBrowserTab` | Emits the Explorer tab whose Close button was pressed. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-explorer-selected`
- `--color-v5-explorer-selected-border`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
