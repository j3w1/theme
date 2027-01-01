<script setup lang="ts">
/* v1.38's Stage: shows an open dialog, drawer, command palette, menu or picker in place, as a picture that takes no
   input. J3Dialog, J3CommandPalette and J3Popover read the j3-specimen key and draw inline. Add docs-stage--panel to
   show a menu's or picker's panel without its button, and docs-stage--date for a calendar alone, as v1.38 does (A357).
   In a still/ file, docs-stage--flush removes the gap above and docs-stage--desktop hides it on phones;
   docs-stage--beside puts it to the right of the main example, and docs-stage--above puts it over it. */
import { provide } from "vue";

provide("j3-specimen", true);
</script>

<template>
  <div class="docs-stage" inert aria-hidden="true">
    <slot />
  </div>
</template>

<style>
.docs-stage {
  display: grid;
  gap: var(--v5-size-space-16);
  justify-items: start;
  justify-self: stretch;
  min-width: 0;
  max-width: 100%;
}

:is(.docs-stage--panel, .docs-stage--date) .j3-popover--inline > .j3-popover-trigger,
.docs-stage--date :is(.j3-text-field-label, .j3-text-field-input, .j3-text-field-clear),
.docs-stage--date-range :is(.j3-date-range-picker-label, .j3-date-range-picker-input, .j3-date-range-picker-sep, .j3-date-range-picker-clear) {
  display: none;
}

:is(.docs-stage--panel, .docs-stage--date) .j3-popover--inline > .j3-popover-panel {
  margin: 0;
}

.docs-stage--date .j3-text-field > .j3-text-field-box,
.docs-stage--date-range .j3-date-range-picker-box {
  min-height: 0;
  border: 0;
}

.docs-stage--date .j3-popover-panel {
  width: 230px;
}

/* Beside the main example, inside its frame. */
.docs-example > .docs-stage {
  margin: var(--v5-size-space-8) var(--v5-size-space-12) var(--v5-size-space-12);
}

.docs-example > .docs-example-live + .docs-stage {
  margin-top: calc(-1 * var(--v5-size-space-4));
}

.docs-example > .docs-example-live + .docs-stage--flush {
  margin-top: calc(-1 * var(--v5-size-space-12));
}

/* While the live example is open, its picture would show the same panel twice. It keeps its room, so nothing moves. A
   picture beside the live example is a second field and stays (A520). */
.docs-example:has(> .docs-example-live [aria-expanded="true"]) > .docs-stage:not(.docs-stage--beside) {
  visibility: hidden;
}

/* v1.38 draws J3TimePicker's open list to the right of the live field (its .time-examples grid). */
@media (min-width: 601px) {
  .docs-example:has(> .docs-stage--beside) {
    display: grid;
    grid-template-columns: minmax(200px, max-content) minmax(0, 1fr);
  }

  /* What follows the picture, the "Show code" bar, spans both columns. Not .docs-example:has(…) > :not(…): all samples
     share one style file, and that selector makes the browser restyle every element of every page (#941). */
  .docs-example > .docs-stage--beside ~ * {
    grid-column: 1 / -1;
  }

  .docs-example > .docs-example-live + .docs-stage--beside {
    margin: var(--v5-size-space-12) var(--v5-size-space-12) var(--v5-size-space-12) var(--v5-size-space-4);
  }
}

/* v1.38 draws J3Drawer's and J3ShortcutsDialog's picture over the button, 8 px apart. */
.docs-example:has(> .docs-stage--above) {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.docs-example > .docs-example-live + .docs-stage--above {
  order: -1;
  margin: var(--v5-size-space-12) var(--v5-size-space-12) calc(-1 * var(--v5-size-space-4));
}

@media (max-width: 600px) and (not (pointer: coarse)) {
  .docs-example > .docs-example-live + .docs-stage--above {
    margin: var(--v5-size-space-8) var(--v5-size-space-8) 0;
  }
}

@media (max-width: 600px), (pointer: coarse) {
  .docs-stage--desktop {
    display: none;
  }
}
</style>
