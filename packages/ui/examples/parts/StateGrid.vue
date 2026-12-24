<script setup lang="ts">
/* v1.38's labelled States grid, shared by the component pages (#376 to #380).
   Write each state inside it as:
     <div class="docs-state-unit">
       <small>Label</small>
       <div class="docs-state-render">the component</div>
     </div>
   Add docs-state-render--hug where the component keeps its own width, such as a button or a link. */
withDefaults(defineProps<{
  /** Narrowest column in pixels: 214, or 310 for v1.38's wide grids. */
  min?: number;
  /** Keep empty columns, so that a few units do not stretch over the whole row. */
  fill?: boolean;
  /** One unit in each row. */
  single?: boolean;
}>(), { min: 214, fill: false, single: false });
</script>

<template>
  <div
    class="docs-state-grid"
    :style="{ gridTemplateColumns: single
      ? 'minmax(0, 1fr)'
      : `repeat(${fill ? 'auto-fill' : 'auto-fit'}, minmax(min(${min}px, 100%), 1fr))` }"
  >
    <slot />
  </div>
</template>

<style>
.docs-state-grid {
  display: grid;
  gap: var(--v5-size-space-16);
  min-width: 0;
}

.docs-state-unit {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-8);
  align-content: start;
  min-width: 0;
}

.docs-state-unit > small {
  line-height: 16px;
  color: var(--color-v5-muted);
}

.docs-state-render {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-6);
  align-items: start;
  min-width: 0;
  max-width: 100%;
  min-height: 24px;
  font-size: var(--v5-type-font-panel);
}

.docs-state-render--hug {
  justify-items: start;
}
</style>
