# @j3w1/ui 5.0.0-alpha.0 — J3Dialog

Theme 5.0.0-alpha.0 · Overlays > Dialogs

[Documentation](https://j3w1.github.io/theme/components/j3dialog/)

Pause a workflow for one decision. Keep short corrections next to the field that needs attention.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Dialog, J3Status, type J3StatusState } from "@j3w1/ui";

const visible = ref(false);
const short = ref(true);
const confirmed = ref(false);

const dispatches: { id: string; city: string; state: J3StatusState; boxes: number }[] = [
  { id: "R14", city: "Arequipa", state: "working", boxes: 18 },
  { id: "R15", city: "Lima", state: "review", boxes: 6 },
  { id: "R16", city: "Cusco", state: "failed", boxes: 25 },
  { id: "R17", city: "Piura", state: "ok", boxes: 12 },
  { id: "R18", city: "Tacna", state: "queued", boxes: 4 },
  { id: "R19", city: "Iquitos", state: "idle", boxes: 16 },
  { id: "R20", city: "Trujillo", state: "working", boxes: 9 },
  { id: "R21", city: "Chiclayo", state: "ok", boxes: 21 },
];

function open(confirmation: boolean): void {
  short.value = confirmation;
  visible.value = true;
}
function confirm(): void {
  confirmed.value = true;
  visible.value = false;
}
</script>

<template>
  <div class="sample">
    <J3Cluster>
      <J3Button @click="open(true)">Open confirmation</J3Button>
      <J3Button @click="open(false)">Review dispatches</J3Button>
      <J3Status v-if="confirmed" state="ok" label="Confirmed" />
    </J3Cluster>
    <J3Dialog v-model:open="visible" :title="short ? 'Print labels?' : 'Review dispatches'">
      <template v-if="short">Send 18 shipping labels to the warehouse printer.</template>
      <div v-else class="list">
        <div v-for="row in dispatches" :key="row.id">
          <strong>{{ row.city }}</strong>
          <J3Status :state="row.state" size="sm" />
          <small>{{ row.id }} · {{ row.boxes }} boxes</small>
        </div>
      </div>
      <template #footer>
        <J3Button @click="visible = false">Cancel</J3Button>
        <J3Button variant="primary" @click="confirm">{{ short ? "Print labels" : "Confirm" }}</J3Button>
      </template>
    </J3Dialog>
    <p>Scroll through the dispatches. The footer line fades when the last row comes into view.</p>
  </div>
</template>

<style scoped>
.sample {
  display: grid;
  gap: var(--v5-size-space-16);
}

.list {
  display: grid;
  gap: var(--v5-size-space-16);
}

.list > div {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--v5-size-space-4);
}

.list small {
  grid-column: 1 / -1;
  color: var(--color-v5-subtle);
}

p {
  margin: 0;
  font-size: var(--v5-type-font-reading);
  line-height: 1.6;
}
</style>
```

## Usage

Explain the consequence clearly in the body, place the safe action first in the footer and the consequential action last, and return focus to the opener on close. A long body scrolls by itself once the dialog reaches 85% of the window height.

### Do and don't

- Do: Keep dialogs focused on one decision (400 px default) with verb-specific confirm buttons.
- Don't: Don’t open a dialog from inside another dialog or use vague “OK / Cancel” buttons for destructive actions.

### On phones

Forms use the full viewport with a scrolling body and persistent action footer.

### Anatomy

1. **Backdrop** keeps the focus inside the dialog.
2. **Header** separates the title from the body with an inset line.
3. **Footer** keeps actions visible as the content scrolls.

## States

- Standard (400 px)
- Submitting (busy)

## Keyboard

While closed, the dialog adds no tab stop; open it from your own trigger via v-model:open (the exposed open() and close() methods request a parent-owned update:open change). Opening shows a modal dialog in the top layer, locks background scroll without horizontal layout shift, and moves focus to the first enabled [data-initial], footer button, or visible input in document order, else the first focusable control. Tab and Shift+Tab cycle across all sequential tab stops (including contenteditable, summary, audio[controls], and tabindex>=0) without leaving the dialog. The focus trap includes tab stops inside open shadow roots; a closed shadow root cannot be read, so its stops are not counted. Escape gives any topmost open popup (such as J3Popover) first refusal and closes the dialog on the next press unless persistent or busy (via the busy prop or any descendant aria-busy="true" action); backdrop presses, the header Close button, the slot close callbacks, and native <form method="dialog"> submissions obey the same busy guard. When idle, native <form method="dialog"> submissions and native close events sync update:open to false and release the scroll lock; KeepAlive deactivation releases the lock and reactivation re-opens and re-locks while open remains true. Closing restores background scroll (preserving prior inline values and priorities) and returns focus to the element that was focused before opening.

## Accessibility

Renders a native modal dialog opened with showModal() (role dialog, aria-modal true, named by its heading through aria-labelledby when title is set, or via label / aria-label / aria-labelledby when title is omitted without rendering an empty heading, falling back to aria-label="Dialog" with a development warning if no explicit name is given) inside the provider tree so reduced motion, locale and selection inherit natively, on v5 canvas with a 1 px v5 control frame over color.v5.backdrop (D-055) and square corners with no shadow. Setting busy=true sets aria-busy="true" on the dialog content and announces a polite status message in a sibling live region inside the modal boundary outside the busy subtree. Width defaults to sm (400 px, less 28 px margin on narrow viewports), with md (560 px) and lg (720 px) presets, and at most 85 dvh tall. The header (min-height 40 px) shows the bold 13 / 18 px (D-061 rem products) v5 heading title (wrapping without clipping at high text scale), optional header-actions slot, and a tertiary icon-only J3Button Close action (32 px square with an 18 px close icon and J3Button's 1 px solid v5 focus ring 2 px outside its edge), drawn with no frame and no pressed fill, its button colour bright and v5 text under the pointer while its J3Icon glyph keeps the v5 icon colour (beside a control in header-actions it takes J3Button's row colours instead), over a one-device-pixel v5 title-line rule (D-058, scaled at every A29 resolution step). The body scrolls inside J3ScrollArea at 12 / 18 px v5 text with 16 px padding (12 px at 600 px and below) and overscroll containment; an overflowing body draws J3ScrollArea's 1 px solid v5 focus ring 3 px inside its viewport and reveals the scroll-aware footer divider over v5.motion-regular while content sits below the fold. Through J3Button's tone hooks, a secondary footer button keeps its bright label at rest beside other buttons, and a danger footer button is filled with v5 canvas and keeps its v5 danger label under the pointer. Footer actions align to the end with an 8 px gap and wrap cleanly when constrained, with 8 px above and below (4 px on coarse-pointer phones); busy J3Button actions preserve their width with a 12 px arc and block dismissal while submitting. On coarse-pointer phones, dialogs fit the visual viewport and form dialogs (or fullscreenMobile) take the full viewport with safe-area padding and a sticky footer. Under forced colours, the frame and rules use CanvasText, focus rings use Highlight and the Close button keeps J3Button's frame. Selection follows the provider and defaults to on for content.

## Focus ring

- The close button (when open): J3Button's ring.
- The body scroll area viewport, when the content scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Set the same model programmatically. |
| `title` | `string` | No | — | Names the dialog through aria-labelledby. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Use 400, 560 or 720 px within the available viewport. |
| `persistent` | `boolean` | No | `false` | Keep the dialog open on Escape and on a press outside it. The Close button still works. |
| `busy` | `boolean` | No | `false` | Set it while an action runs. The person cannot close the dialog until it ends; open and close() still work. |
| `fullscreenMobile` | `boolean` | No | `false` | Use the full visible viewport on phones, including for non-form content. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Explain the effect on the current work. |
| `header-actions` | `scope: { close: () => void }` | Provide custom header actions content. |
| `footer` | `scope: { close: () => void }` | Put the safe action first and the consequential action last. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Set the same model programmatically. |
| `close` | — | `void` | Set the same model programmatically. |

## Tokens

- `--color-v5-backdrop`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-danger-fill`
- `--color-v5-danger-fill-border`
- `--color-v5-danger-fill-hover`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-text`
- `--color-v5-title-line`
- `--v5-motion-motion`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- [J3ConfirmDialog](https://j3w1.github.io/theme/components/j3confirmdialog/)
- [J3Drawer](https://j3w1.github.io/theme/components/j3drawer/)
- [J3ShortcutsDialog](https://j3w1.github.io/theme/components/j3shortcutsdialog/)
- [J3Tooltip](https://j3w1.github.io/theme/components/j3tooltip/)
- [J3Popover](https://j3w1.github.io/theme/components/j3popover/)
- [J3HoverCard](https://j3w1.github.io/theme/components/j3hovercard/)
- [Scrollbars](https://j3w1.github.io/theme/scrollbar/)
