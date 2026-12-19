<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useSelectable } from "../config";
import { thumbnailDefaults, thumbnailLabel, thumbnailView, type J3ThumbnailEvents, type J3ThumbnailProps } from "../metadata/thumbnail";

export type { J3ThumbnailFit, J3ThumbnailProps, J3ThumbnailState } from "../metadata/thumbnail";

const props = withDefaults(defineProps<J3ThumbnailProps>(), thumbnailDefaults);
const emit = defineEmits<J3ThumbnailEvents>();
// The thumbnail is a control: copying a sentence skips it unless the app opts in.
const selectable = useSelectable("chrome", () => props.selectable);
// A load error shows the fallback until the src changes.
const failed = ref(false);
watch(() => props.src, () => { failed.value = false; });
const view = computed(() => thumbnailView(props, failed.value));

function zoom(src: string) {
  if (!props.disabled) emit("zoom", src);
}

function fail() {
  failed.value = true;
  emit("error");
}

// A server-rendered image can fail before the app hydrates, so its error event is gone. A finished
// image with no width either failed or is 0 wide (an SVG); only a failed one will not decode. The
// verdict belongs to the src it was checked for: a src changed meanwhile loads and reports on its own.
// Waiting a tick lets a change the parent has already made, but Vue has not yet rendered, arrive first.
const image = ref<HTMLImageElement>();
onMounted(() => {
  const img = image.value;
  if (!img?.complete || img.naturalWidth > 0) return;
  const src = props.src;
  img.decode().catch(async () => {
    await nextTick();
    if (image.value === img && props.src === src && !failed.value) fail();
  });
});
</script>

<template>
  <button
    v-if="view.kind === 'image'"
    type="button"
    :class="['j3-thumbnail', { 'j3-thumbnail--contain': fit === 'contain' }]"
    data-j3-cmp="J3Thumbnail"
    :data-j3-selectable="String(selectable)"
    :disabled="disabled"
    :aria-label="thumbnailLabel(alt)"
    @click="zoom(view.src)"
  ><img ref="image" class="j3-thumbnail-image" :src="view.src" :alt="alt || ''" @error="fail" /></button>
  <span
    v-else
    :class="['j3-thumbnail', 'j3-thumbnail--fallback', 'j3-thumbnail--' + view.reason]"
    data-j3-cmp="J3Thumbnail"
    :data-j3-selectable="String(selectable)"
    :aria-busy="view.reason === 'loading' ? 'true' : undefined"
  >{{ view.text }}</span>
</template>
