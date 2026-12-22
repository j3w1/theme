<script setup lang="ts">
import { computed, ref, useAttrs, useTemplateRef, watch } from "vue";
import {
  lightboxDefaults,
  type J3LightboxEvents,
  type J3LightboxProps,
  type J3LightboxSlots,
} from "../metadata/lightbox";
import { numberText } from "../primitives/money";
import { MEDIA, STAGE, useImagePreload, useStageFocus, useViewerImage } from "../primitives/viewer-image";
import { useViewerMotion } from "../primitives/viewer-motion";
import J3Button from "./J3Button.vue";
import J3Dialog from "./J3Dialog.vue";

export type { J3LightboxEvents, J3LightboxProps, J3LightboxSlots } from "../metadata/lightbox";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<J3LightboxProps>(), lightboxDefaults);
const emit = defineEmits<J3LightboxEvents>();
const slots = defineSlots<J3LightboxSlots>();

const attrs = useAttrs();
const forwardedAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const count = (value: unknown) => Math.max(0, Math.trunc(Number(value)) || 0);
const total = computed(() => (Number.isFinite(props.total) ? count(props.total) : 0));
const index = computed(() => Math.min(count(props.index), Math.max(0, total.value - 1)));
const heading = computed(() => props.title || "Image preview");
const name = computed(() => props.alt || props.title || "Image");
const { src, fail } = useViewerImage(() => props.src);

// The dialog focuses the part with this mark when it opens.
const FIRST = { "data-initial": "" };
const view = useTemplateRef<HTMLDivElement>("view");
const zoom = ref(props.zoomed ? 2 : 1);
const pan = ref({ x: 0, y: 0 });
const upright = ref(0);
const motion = useViewerMotion(view, pan, zoom, upright, false, step);
const isZoomed = computed(() => zoom.value > 1);

// Every opening starts from the zoomed prop, and another image always starts at fit.
watch(() => props.open, () => {
  motion.reset();
  zoom.value = props.zoomed ? 2 : 1;
});
watch(() => props.src, () => {
  motion.reset();
  zoom.value = 1;
});
watch(() => props.zoomed, (on) => { if (Boolean(on) !== isZoomed.value) motion.scale(on ? 2 : 1); });
watch(isZoomed, (on) => { if (on !== Boolean(props.zoomed)) emit("update:zoomed", on); });
useStageFocus(view, view, () => [index.value, total.value]);
useImagePreload(() => (props.open && Array.isArray(props.preload) ? props.preload : []));

/** Only what works here: a persistent lightbox ignores Escape, and a caller's own content does not zoom. */
const sentence = (parts: readonly (string | false)[]) => {
  const text = parts.filter(Boolean).join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const keyHint = computed(() => sentence([
  !props.persistent && "esc closes",
  total.value > 0 && "← / → switch",
  !slots.default && "double-click zooms",
]));
const touchHint = computed(() => sentence([!slots.default && "double-tap zooms", total.value > 0 && "‹ › switch"]));

function step(direction: number): void {
  if (direction < 0 && index.value > 0) emit("previous");
  if (direction > 0 && index.value < total.value - 1) emit("next");
}

/** A button that turns off at the end of the set would drop keyboard focus, so the view takes it. */
function stepFromButton(direction: number): void {
  const next = index.value + direction;
  if (next <= 0 || next >= total.value - 1) view.value?.focus({ preventScroll: true });
  step(direction);
}

const zoomKeys: Record<string, () => void> = {
  "+": () => motion.scale(zoom.value + 0.5),
  "=": () => motion.scale(zoom.value + 0.5),
  "-": () => motion.scale(Math.max(1, zoom.value - 0.5)),
  "0": () => motion.scale(1),
  "1": () => motion.toggle(),
};

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  // A caller's own content keeps its keys while focus is inside it.
  if (slots.default && event.target !== view.value && !(event.target as Element).closest?.(".j3-lightbox-step")) return;
  const run = event.key === "ArrowLeft" ? () => step(-1)
    : event.key === "ArrowRight" ? () => step(1)
      : slots.default ? undefined : zoomKeys[event.key];
  if (!run) return;
  event.preventDefault();
  run();
}
</script>

<template>
  <J3Dialog
    v-bind="forwardedAttrs"
    :class="['j3-lightbox', attrs.class]"
    data-j3-cmp="J3Lightbox"
    :open="open"
    :title="heading"
    :width="width"
    :persistent="persistent"
    :selectable="selectable"
    @update:open="emit('update:open', $event)"
  >
    <div ref="view" class="j3-lightbox-view" v-bind="FIRST" tabindex="0" role="group" :aria-label="name" @keydown="onKeydown">
      <J3Button
        v-if="total"
        class="j3-lightbox-step j3-lightbox-step--previous"
        variant="tertiary"
        icon="left"
        aria-label="Previous image"
        :disabled="index <= 0"
        @click="stepFromButton(-1)"
      />
      <div v-if="slots.default" class="j3-lightbox-slot"><slot /></div>
      <div
        v-else
        :class="['j3-lightbox-stage', { 'j3-lightbox-stage--zoomed': isZoomed }]"
        v-bind="STAGE"
        @wheel="motion.wheel"
        @dblclick="motion.toggle"
        @pointerdown="motion.down"
      >
        <Transition name="j3-lightbox-switch">
          <img
            v-if="src"
            :key="src"
            class="j3-lightbox-image"
            v-bind="MEDIA"
            :src="src"
            :alt="alt || title || ''"
            draggable="false"
            :style="{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }"
            @error="fail"
          />
          <span v-else class="j3-lightbox-missing">Preview unavailable</span>
        </Transition>
      </div>
      <J3Button
        v-if="total"
        class="j3-lightbox-step j3-lightbox-step--next"
        variant="tertiary"
        icon="right"
        aria-label="Next image"
        :disabled="index >= total - 1"
        @click="stepFromButton(1)"
      />
    </div>
    <template #footer>
      <span class="j3-lightbox-caption" aria-live="polite">
        <strong class="j3-lightbox-name">{{ name }}</strong>
        <template v-if="total"> · {{ numberText(index + 1) }} / {{ numberText(total) }}</template>
        <template v-if="!slots.default"> · {{ zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%` }}</template>
      </span>
      <small v-if="keyHint" class="j3-lightbox-hint j3-lightbox-hint--keys">{{ keyHint }}</small>
      <small v-if="touchHint" class="j3-lightbox-hint j3-lightbox-hint--touch">{{ touchHint }}</small>
    </template>
  </J3Dialog>
</template>
