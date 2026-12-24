<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  IMAGE_VIEWER_SHORTCUTS,
  imageViewerDefaults,
  type J3ImageViewerEvents,
  type J3ImageViewerItem,
  type J3ImageViewerProps,
  type J3ImageViewerSlots,
} from "../metadata/image-viewer";
import { safeThumbSrc } from "../primitives/document-surface";
import { numberText } from "../primitives/money";
import { useViewerFullscreen } from "../primitives/viewer";
import { MEDIA, STAGE, useImagePreload, useStageFocus, useViewerImage } from "../primitives/viewer-image";
import { useViewerMotion } from "../primitives/viewer-motion";
import J3Button from "./J3Button.vue";
import J3Card from "./J3Card.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Icon from "./J3Icon.vue";
import J3IconButton from "./J3IconButton.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3ShortcutsDialog from "./J3ShortcutsDialog.vue";
import J3Skeleton from "./J3Skeleton.vue";

export type {
  J3ImageViewerEvents,
  J3ImageViewerItem,
  J3ImageViewerProps,
  J3ImageViewerSlots,
} from "../metadata/image-viewer";

const props = withDefaults(defineProps<J3ImageViewerProps>(), imageViewerDefaults);
const emit = defineEmits<J3ImageViewerEvents>();
defineSlots<J3ImageViewerSlots>();

const selectable = useSelectable("content", () => props.selectable);
const card = useTemplateRef<InstanceType<typeof J3Card>>("card");
const stage = useTemplateRef<HTMLDivElement>("stage");
const root = computed<HTMLElement | null>(() => (stage.value ? card.value?.$el ?? null : null));

// An untyped caller may pass holes; they keep their place so the index still matches the caller's list.
const items = computed<J3ImageViewerItem[]>(() => (Array.isArray(props.items) ? props.items.map((item) => item ?? {}) : []));
const last = computed(() => Math.max(0, items.value.length - 1));
const within = (value: unknown) => Math.min(last.value, Math.max(0, Math.trunc(Number(value)) || 0));

const index = ref(within(props.modelValue));
watch([() => props.modelValue, last], ([value]) => { index.value = within(value); });
// The caller hears of every index it did not set itself, also when it never binds modelValue.
let known: unknown = props.modelValue;
watch(() => props.modelValue, (value) => { known = value; });
watch(index, (value) => {
  if (value === known) return;
  known = value;
  emit("update:modelValue", value);
});

const current = computed(() => items.value[index.value]);
const title = computed(() => current.value?.title || current.value?.alt || "Image");
const { src, fail } = useViewerImage(() => current.value?.src);
const details = computed(() => {
  const meta = current.value?.meta;
  return meta && typeof meta === "object" ? Object.entries(meta) : [];
});

const zoom = ref(1);
const rotation = ref(0);
const pan = ref({ x: 0, y: 0 });
const infoOpen = ref(false);
const fullscreen = ref(false);
const help = ref(false);
const motion = useViewerMotion(root, pan, zoom, rotation, false, step);

// Another image always starts at fit. This runs before the render, so the image that fades out keeps its own place.
const pictureKey = computed(() => `${index.value} ${current.value?.src}`);
watch(pictureKey, () => {
  motion.reset();
  zoom.value = 1;
  rotation.value = 0;
});
useStageFocus(stage, root, () => [pictureKey.value, items.value.length]);
useImagePreload(() => [items.value[index.value - 1]?.src, items.value[index.value + 1]?.src]);
useViewerFullscreen(fullscreen, root, () => { fullscreen.value = false; });
// The control that opened the sheet may be off or gone by now, so focus it could not take back goes to the stage.
watch(help, (open) => {
  if (open) return;
  void nextTick(() => {
    const held = (stage.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
    if (!held || held === document.body) stage.value?.focus({ preventScroll: true });
  });
}, { flush: "post" });
// Without a stage there is nothing to show full screen or to pan, and no sheet to come back later.
watch(stage, (element) => {
  if (element) return;
  fullscreen.value = false;
  help.value = false;
});

function step(direction: number): void {
  index.value = within(index.value + direction);
}

/** A button that turns off at the end of the set would drop keyboard focus, so the stage takes it. */
function stepFromButton(direction: number): void {
  step(direction);
  if (index.value === (direction < 0 ? 0 : last.value)) stage.value?.focus({ preventScroll: true });
}

function rotate(): void {
  rotation.value = (rotation.value + 90) % 360;
  void nextTick(() => { if (zoom.value > 1) motion.scale(zoom.value); });
}

const keys: Record<string, () => void> = {
  ArrowLeft: () => step(-1),
  ArrowRight: () => step(1),
  "+": () => motion.scale(zoom.value + 0.5),
  "=": () => motion.scale(zoom.value + 0.5),
  "-": () => motion.scale(zoom.value - 0.5),
  "0": () => motion.scale(1),
  "1": () => motion.toggle(),
  r: rotate,
  i: () => { if (details.value.length) infoOpen.value = !infoOpen.value; },
  f: () => { fullscreen.value = !fullscreen.value; },
  "?": () => { help.value = !help.value; },
};

function onKeydown(event: KeyboardEvent): void {
  if (!stage.value || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  const run = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
  // The sheet sits inside the viewer, so its keys arrive here too: only ? acts, and closes it.
  if (!run || (help.value && event.key !== "?")) return;
  event.preventDefault();
  if (event.key !== "?" || !event.repeat) run();
}

// J3Card passes these to its section.
const rootAttrs = computed(() => ({ tabindex: 0, "aria-label": current.value?.title || "Image viewer", onKeydown }));

/** True at the image's own size, when that differs from fit. */
const atOwnSize = () => zoom.value !== 1 && Math.abs(zoom.value - motion.actual()) < 0.01;

// The minimap shows the turned picture covering 94 x 62 px and frames the part the stage shows.
const MAP = { width: 94, height: 62 };
const map = ref<{ image: Record<string, string>; box: Record<string, string> } | null>(null);
function drawMap(): void {
  const view = stage.value;
  const picture = view?.querySelector<HTMLElement>('[data-j3-viewer-media]:not([class*="-leave-active"])');
  if (zoom.value <= 1 || !view || !picture?.offsetWidth || !picture.offsetHeight) {
    map.value = null;
    return;
  }
  const { offsetWidth: width, offsetHeight: height } = picture;
  const turned = rotation.value % 180 !== 0;
  const ratio = Math.max(MAP.width / (turned ? height : width), MAP.height / (turned ? width : height));
  const range = (size: number, visible: number, shift: number) => {
    const length = Math.min(size, (visible / zoom.value) * ratio);
    const start = (size - length) / 2 - (shift / zoom.value) * ratio;
    return [Math.min(size - length, Math.max(0, start)), length] as const;
  };
  const [left, boxWidth] = range(MAP.width, view.clientWidth, pan.value.x);
  const [top, boxHeight] = range(MAP.height, view.clientHeight, pan.value.y);
  map.value = {
    image: { width: `${width * ratio}px`, height: `${height * ratio}px`, transform: `translate(-50%, -50%) rotate(${rotation.value}deg)` },
    box: { left: `${left}px`, top: `${top}px`, width: `${boxWidth}px`, height: `${boxHeight}px` },
  };
}
watch([zoom, pan, rotation, pictureKey], drawMap, { flush: "post" });

let sizes: ResizeObserver | undefined;
onMounted(() => {
  if (typeof ResizeObserver !== "function") return;
  // A new frame size moves the pan limits and the minimap frame.
  sizes = new ResizeObserver(() => {
    if (zoom.value > 1) motion.scale(zoom.value);
    drawMap();
  });
  watch(stage, (element) => {
    sizes?.disconnect();
    if (element) sizes?.observe(element);
  }, { immediate: true, flush: "post" });
});
onBeforeUnmount(() => sizes?.disconnect());
</script>

<template>
  <J3Card
    v-if="loading || error || !current"
    class="j3-image-viewer j3-image-viewer--state"
    data-j3-cmp="J3ImageViewer"
    :selectable="selectable"
  >
    <J3Skeleton v-if="loading" :lines="2" />
    <J3ErrorState v-else-if="error" title="Image failed to load" :message="error" retry @retry="emit('retry')" />
    <J3EmptyState v-else title="No images" message="Attach an image to inspect it here." />
  </J3Card>
  <J3Card
    v-else
    ref="card"
    :class="['j3-image-viewer', { 'j3-image-viewer--fullscreen': fullscreen }]"
    data-j3-cmp="J3ImageViewer"
    :selectable="selectable"
    v-bind="rootAttrs"
  >
    <header class="j3-image-viewer-bar">
      <div class="j3-image-viewer-heading">
        <J3Icon name="image" :size="14" />
        <strong class="j3-image-viewer-title">{{ title }}</strong>
        <span class="j3-image-viewer-count" aria-live="polite">{{ numberText(index + 1) }} / {{ numberText(items.length) }}</span>
      </div>
      <div class="j3-image-viewer-tools">
        <J3IconButton icon="zoom-out" label="Zoom out" @click="motion.scale(zoom - 0.5)" />
        <span class="j3-image-viewer-zoom" aria-live="polite">{{ Math.round(zoom * 100) }}%</span>
        <J3IconButton icon="zoom-in" label="Zoom in" @click="motion.scale(zoom + 0.5)" />
        <J3Button class="j3-image-viewer-tool" variant="tertiary" :aria-pressed="atOwnSize()" @click="motion.toggle()">1:1</J3Button>
        <J3Button class="j3-image-viewer-tool" variant="tertiary" :aria-pressed="zoom === 1" @click="motion.scale(1)">Fit</J3Button>
        <J3IconButton icon="rotate" label="Rotate 90 degrees" @click="rotate" />
        <J3Button
          class="j3-image-viewer-tool"
          variant="tertiary"
          :disabled="!details.length"
          :aria-pressed="infoOpen && details.length > 0"
          @click="infoOpen = !infoOpen"
        >Info</J3Button>
        <J3Button class="j3-image-viewer-tool" variant="tertiary" aria-label="Keyboard shortcuts" aria-haspopup="dialog" aria-keyshortcuts="?" @click="help = true">?</J3Button>
        <J3Button class="j3-image-viewer-tool" variant="tertiary" :aria-pressed="fullscreen" @click="fullscreen = !fullscreen">{{ fullscreen ? "Exit" : "Full screen" }}</J3Button>
      </div>
    </header>
    <div class="j3-image-viewer-main">
      <div
        ref="stage"
        :class="['j3-image-viewer-stage', { 'j3-image-viewer-stage--zoomed': zoom > 1 }]"
        v-bind="STAGE"
        tabindex="0"
        role="group"
        aria-label="Image canvas"
        @wheel="motion.wheel"
        @dblclick="motion.toggle"
        @pointerdown="motion.down"
      >
        <J3IconButton
          v-if="items.length > 1"
          class="j3-image-viewer-nav j3-image-viewer-nav--previous"
          icon="left"
          label="Previous image"
          :disabled="index <= 0"
          @click="stepFromButton(-1)"
        />
        <Transition name="j3-image-viewer-switch">
          <img
            v-if="src"
            :key="pictureKey"
            class="j3-image-viewer-image"
            v-bind="MEDIA"
            :src="src"
            :alt="current.alt || title"
            draggable="false"
            :style="{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg)` }"
            @error="fail"
          />
          <span v-else class="j3-image-viewer-missing">Preview unavailable</span>
        </Transition>
        <J3IconButton
          v-if="items.length > 1"
          class="j3-image-viewer-nav j3-image-viewer-nav--next"
          icon="right"
          label="Next image"
          :disabled="index >= last"
          @click="stepFromButton(1)"
        />
        <div v-if="zoom > 1 && src && map" class="j3-image-viewer-map" aria-hidden="true">
          <img class="j3-image-viewer-map-image" :src="src" alt="" draggable="false" :style="map.image" />
          <i class="j3-image-viewer-map-frame" :style="map.box" />
        </div>
      </div>
      <aside v-if="infoOpen && details.length" class="j3-image-viewer-info" aria-label="Image details">
        <strong class="j3-image-viewer-info-title">Image details</strong>
        <dl class="j3-image-viewer-info-list">
          <div v-for="[name, value] in details" :key="name" class="j3-image-viewer-info-row">
            <dt class="j3-image-viewer-info-name">{{ name }}</dt>
            <dd class="j3-image-viewer-info-value">{{ value }}</dd>
          </div>
        </dl>
      </aside>
    </div>
    <J3ScrollArea v-if="items.length > 1" class="j3-image-viewer-strip" label="Image thumbnails" :selectable="selectable">
      <div class="j3-image-viewer-strip-items">
        <J3Button
          v-for="(item, at) in items"
          :key="at"
          class="j3-image-viewer-thumb"
          variant="tertiary"
          :aria-pressed="at === index"
          :aria-label="`Show ${item.title || `image ${numberText(at + 1)}`}`"
          @click="index = at"
        >
          <img v-if="safeThumbSrc(item.src)" class="j3-image-viewer-thumb-image" :src="safeThumbSrc(item.src)" alt="" loading="lazy" />
          <span class="j3-image-viewer-thumb-title">{{ item.title || `Image ${numberText(at + 1)}` }}</span>
        </J3Button>
      </div>
    </J3ScrollArea>
    <J3ShortcutsDialog v-model:open="help" :items="IMAGE_VIEWER_SHORTCUTS" :selectable="selectable" />
  </J3Card>
</template>
