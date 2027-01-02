<script setup lang="ts">
/* v1.38's labelled States grid, shared by the component pages (#376 to #380).
   Write each state inside it as:
     <div class="docs-state-unit">
       <small>Label</small>
       <div class="docs-state-render">the component</div>
     </div>
   Add docs-state-render--hug where the component keeps its own width, such as a button or a link.
   A picture cannot hold a pointer or the keyboard focus, so docs-state-render--hover, --focus and --pressed paint
   that look on the component at rest (ruling A286). Every other state uses the component's real props.
   The grid draws the section's box itself, so a heading before it or a HeldNote after it stands outside the box. */
withDefaults(defineProps<{
  /** Narrowest column in pixels: 214, or 310 for v1.38's wide grids. */
  min?: number;
  /** Keep empty columns, so that a few units do not stretch over the whole row. */
  fill?: boolean;
  /** One unit in each row. */
  single?: boolean;
  /** v1.38's quieter state captions, on the pages of its i6States list (html:6811). */
  subtle?: boolean;
}>(), { min: 214, fill: false, single: false, subtle: false });
</script>

<template>
  <div
    :class="['docs-state-grid', { 'docs-state-grid--subtle': subtle }]"
    :style="{ gridTemplateColumns: single
      ? 'minmax(0, 1fr)'
      : `repeat(${fill ? 'auto-fill' : 'auto-fit'}, minmax(min(${min}px, 100%), 1fr))` }"
  >
    <slot />
  </div>
</template>

<style>
.docs-case--states:has(> .docs-state-grid) {
  padding: 0;
  border: 0;
}

.docs-state-grid {
  display: grid;
  gap: var(--v5-size-space-16);
  min-width: 0;
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

.docs-state-unit {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-6);
  align-content: start;
  min-width: 0;
}

.docs-state-unit > small {
  line-height: calc(1.230769rem * 0.8125);
  color: var(--color-v5-muted);
}

.docs-state-grid--subtle > .docs-state-unit > small {
  color: var(--color-v5-subtle);
}

.docs-state-render {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-8);
  align-items: start;
  min-width: 0;
  max-width: 100%;
  min-height: 24px;
  font-size: var(--v5-type-font-panel);
}

.docs-state-render--hug {
  justify-items: start;
}

/* These parts keep their own width in a state cell, as in v1.38. */
.docs-state-render > :is(
  .j3-button, .j3-chip, .j3-select, .j3-menu, .j3-segmented, .j3-tooltip, .j3-avatar, .j3-popover, .j3-copy-button,
  .j3-kbd, .j3-link, .j3-thumbnail, .j3-status
) {
  justify-self: start;
  max-width: 100%;
}

/* v1.38 draws an open dialog or drawer at most 300 px wide here, and the command palette at most 420 px. */
.docs-state-render > .docs-stage {
  grid-template-columns: minmax(0, 300px);
}

.docs-state-render > .docs-stage--wide {
  grid-template-columns: minmax(0, 420px);
}

/* Held looks. Each rule repeats, with tokens, what the component's own stylesheet does for :hover, :focus-visible or
   :active. The "held looks" test in tests/browser/docs-shell.spec.js compares every held cell with the real thing. */

/* Hover */
.docs-state-render--hover .j3-button:not(.j3-button--primary, :disabled) {
  background-color: var(--color-v5-hover);
}

.docs-state-render--hover .j3-button--primary:not(:disabled) {
  background-color: var(--color-v5-primary-hover);
}

.docs-state-render--hover .j3-button--danger:not(:disabled) {
  color: var(--color-v5-heading);
}

.docs-state-render--hover .j3-copy-button:not(.j3-copy-button--result) > .j3-button--icon-only {
  border: 0;
  border-color: var(--color-v5-active);
}

.docs-state-render--hover .j3-split-button :is(.j3-split-button-main, .j3-split-button-trigger):not(:disabled) {
  background-color: var(--_split-light);
}

.docs-state-render--hover .j3-link[href] {
  --_j3-link-ink: var(--color-v5-link);
}

.docs-state-render--hover button.j3-thumbnail {
  border-color: var(--color-v5-active);
}

.docs-state-render--hover .j3-text-field > .j3-text-field-box {
  border-color: var(--color-v5-control);
}

.docs-state-render--hover .j3-tree .j3-tree-option:not(:disabled) {
  background-color: var(--color-v5-hover);
  color: var(--color-v5-heading);
}

.docs-state-render--hover .j3-sidebar-nav > .j3-sidebar-nav-item:not(:disabled) {
  color: var(--color-v5-heading);
}

.docs-state-render--hover .j3-menu .j3-menu-item:not(:disabled, [aria-disabled="true"]) {
  background-color: var(--color-v5-hover);
  color: var(--color-v5-heading);
}

.docs-state-render--hover a.j3-card {
  border-color: var(--color-v5-edge);
}

.docs-state-render--hover .j3-list-row.j3-row-has-action:not([aria-disabled="true"]) {
  color: var(--color-v5-heading);
}

.docs-state-render--hover .j3-list-row.j3-row-has-action:not([aria-disabled="true"]) > .j3-row-content > strong {
  color: var(--color-v5-heading);
}

.docs-state-render--hover .j3-data-table .j3-table > tbody > tr:not([aria-selected="true"]) > td {
  background-color: var(--color-v5-hover);
  color: var(--color-v5-heading);
}

/* Keyboard focus. :where() keeps these two lists weaker than the rules for one component below them. */
.docs-state-render--focus :where(
  .j3-button,
  .j3-link[href],
  button.j3-thumbnail,
  button.j3-chip,
  a.j3-card,
  .j3-skip-link,
  .j3-splitter-handle,
  .j3-breadcrumbs li:first-child .j3-breadcrumbs-link
) {
  outline: var(--v5-size-hair) solid var(--color-v5-focus);
  outline-offset: 2px;
}

.docs-state-render--focus :where(
  .j3-range-thumb,
  .j3-checkbox-control,
  .j3-radio:first-of-type
) {
  outline: var(--v5-size-hair) solid var(--color-v5-focus);
  outline-offset: 1px;
}

.docs-state-render--focus .j3-button--primary {
  outline-offset: 1px;
  border-color: transparent;
}

.docs-state-render--focus .j3-split-button :is(.j3-split-button-main, .j3-split-button-trigger) {
  z-index: 4;
  outline-offset: -1px;
}

.docs-state-render--focus .j3-link[href] {
  --_j3-link-ink: var(--color-v5-link);
}

.docs-state-render--focus .j3-breadcrumbs li:first-child .j3-breadcrumbs-link {
  --_j3-breadcrumbs-ink: var(--color-v5-link);
}

.docs-state-render--focus .j3-range-thumb {
  border-color: transparent;
  box-shadow: none;
}

.docs-state-render--focus :is(.j3-text-field-box, .j3-textarea-box) {
  border-color: var(--color-v5-active);
}

/* Shown in the flow of the page: a real one sits over the top corner of its page. */
.docs-state-render--focus .j3-skip-link {
  position: relative;
  inset: auto;
  clip-path: none;
  pointer-events: auto;
  border: var(--v5-size-hair) solid var(--color-v5-control);
  background-color: var(--color-v5-primary);
}

/* Pressed, with the pointer still on the button */
.docs-state-render--pressed .j3-button--primary {
  background-color: var(--color-v5-primary-hover);
}

.docs-state-render--pressed .j3-button--secondary,
.docs-state-render--pressed .j3-icon-button.j3-button--tertiary {
  background-color: var(--color-v5-hover);
}

.docs-state-render--pressed .j3-icon-button.j3-button--tertiary[aria-pressed="true"] {
  color: var(--color-v5-rose);
}

.docs-state-render--pressed .j3-button--tertiary:not(.j3-icon-button),
.docs-state-render--pressed .j3-button--danger {
  background-color: var(--color-v5-select);
}

.docs-state-render--pressed .j3-button--danger {
  color: var(--color-v5-heading);
}

.docs-state-render--pressed .j3-split-button .j3-split-button-main {
  background-color: var(--_split-light);
}

.docs-state-render--pressed .j3-split-button .j3-split-button-trigger {
  background-color: var(--color-v5-select);
}

@media (forced-colors: active) {
  .docs-state-render--focus :is(.j3-button, .j3-link, .j3-range-thumb, .j3-radio) {
    outline-color: Highlight;
  }
}
</style>
