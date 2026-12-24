# @j3w1/ui 5.0.0-alpha.0 — J3FileInput

Theme 5.0.0-alpha.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3fileinput/)

Choose, drop or paste local files and reject unsupported types before transfer.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3FileInput, J3Stack, J3Switch, J3Text, type J3FileInputFile } from "@j3w1/ui";

const dragging = ref(false);
// Files a server already knows can prefill the list by name and size; only picked files are submitted.
const uploads = ref([
  { name: "tokens.resolved.json", size: 49152, done: true },
  { name: "j3w1-ui-5.0.0.tgz", size: 319488, progress: 64 },
  { name: "archive-full.zip", size: 15518924, error: "Exceeds 10 MB limit. Compress or split the archive." },
] as J3FileInputFile[]);
const single = ref<J3FileInputFile[]>([]);
</script>

<template>
  <J3Stack :gap="8" style="max-width: 520px">
    <J3Cluster :gap="8" justify="space-between">
      <strong style="color: var(--color-v5-text); font-size: 0.75rem">Multiple files</strong>
      <J3Switch v-model="dragging" label="Drag preview" />
    </J3Cluster>
    <J3FileInput v-model="uploads" aria-label="Multiple files" :dragging="dragging" accept=".png,.svg,.json,.tgz" :max-bytes="10485760" :max-files="5" multiple style="max-width: none" />
    <J3Text kind="h4">Single file</J3Text>
    <J3FileInput v-model="single" aria-label="Single file" accept=".png,.svg" :max-bytes="10485760" style="max-width: none" />
  </J3Stack>
</template>
```

## Usage

The model receives File objects. The caller owns upload progress and retry. This preview never transfers a file.

### Do and don't

- Do: Show per-file 3 px solid red progress bars and clear size/type limits before drop.
- Don't: Don’t render browser-default “Choose File · No file chosen” chrome.

### On phones

Tap Browse to open the device picker. Selected names wrap inside the list.

### Anatomy

1. **Drop area** accepts files by drop, paste or browse.
2. **Rows** show each file’s name, size and transfer state.
3. **Remove** acts on one file.

## States

- Idle drop card
- Drag-over glow
- Disabled (38%)

## Keyboard

Tab reaches the visually hidden native file input. Enter or Space opens the chooser. Its keyboard ring appears on Browse or, in compact mode, Choose file. Tab also reaches a shortened name to show the full name and each Remove button. Disabled and readonly pickers are skipped. Paste files while the picker has focus.

## Accessibility

Give the input a label or place it alone in a J3Field for its label, description, error, required and disabled states. Picks, drops and pastes replace the selection or append with multiple. The model starts empty and holds native File objects, each optionally carrying progress, done and error. File progress overrides the progress array. A polite status announces each accepted selection, including replacements with the same filename. Each row has its full filename and describes any upload error. Each rejected file emits reject and has an alert explaining the directory, format, size or count restriction. Without multiple, the first valid file of a drop or paste is kept and each other file is rejected this way. A zero maxFiles allows no files. A zero maxBytes allows only empty files. The native selection is ready for submission when update:modelValue fires. Readonly keeps selected files in form data while disabled excludes them. An uncancelled reset of the owning form clears the selection and rejection messages, including when the form attribute names the owner. A form reset empties the list. To restore default files, set them after update:modelValue reports the empty list. A list that is already empty reports nothing, so set them in the reset handler then. Remove emits the removed file. Compact shows the first file and clears the selection on removal. The v1.38 card measures up to 448 px wide with 12 px padding and gaps, a 1 px line frame on canvas, a 32 px rose icon, a bold 13/16 px heading and an 11/16 px hint. Dragging changes the border to v5 structure and raises the active red icon 2 px unless motion is reduced. Disabled fades the control to 38%.

## Focus ring

- The native file input, with the ring drawn on Browse or Choose file: J3Button's ring.
- A shortened file name: 1 px solid v5 focus red, 2 px outside its edge.
- Remove file: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `J3FileInputFile[]` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `accept` | `string` | No | — | Allowed file extensions and MIME types. |
| `maxBytes` | `number` | No | — | Maximum file size in bytes. |
| `maxFiles` | `number` | No | — | Maximum number of files accepted. |
| `hint` | `string` | No | — | Help text below the control. |
| `dragging` | `boolean` | No | `false` | Show the active drop area. |
| `multiple` | `boolean` | No | `false` | Allow more than one selection. |
| `progress` | `readonly number[]` | No | — | Upload progress of each file in percent, in the order of the files. |
| `compact` | `boolean` | No | `false` | Show one Choose file button with the file name beside it, without the drop area and the file list. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `files: J3FileInputFile[]` | Write the new value to modelValue. |
| `reject` | `file: File` | Emits each file that was refused. |
| `remove` | `file: J3FileInputFile` | Fires when the user requests remove. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-progress-height`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
