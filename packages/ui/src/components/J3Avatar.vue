<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useAttrs, watch } from "vue";
import { useSelectable } from "../config";
import {
  avatarDefaults,
  avatarInitials,
  avatarLabel,
  avatarSize,
  type J3AvatarProps,
} from "../metadata/labels";

export type { J3AvatarPresence, J3AvatarProps } from "../metadata/labels";

const props = withDefaults(defineProps<J3AvatarProps>(), avatarDefaults);
const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);

const imageEl = ref<HTMLImageElement | null>(null);
const failed = ref(false);

function checkBrokenImage(): void {
  const img = imageEl.value;
  if (img && img.complete && img.naturalWidth === 0) failed.value = true;
}

onMounted(checkBrokenImage);

watch(() => props.src, () => {
  failed.value = false;
  void nextTick(checkBrokenImage);
});

const showImage = computed(() => Boolean(props.src) && !failed.value);
const initials = computed(() => avatarInitials(props.name));
const label = computed(() => avatarLabel(props.name, props.presence));
const hasCallerName = computed(() => {
  const al = attrs["aria-label"] ?? attrs["ariaLabel"];
  const alb = attrs["aria-labelledby"] ?? attrs["ariaLabelledby"];
  return Boolean(
    (typeof al === "string" ? al.trim() : al)
    || (typeof alb === "string" ? alb.trim() : alb),
  );
});
const isNamed = computed(() => Boolean(label.value) || hasCallerName.value);
const dimension = computed(() => avatarSize(props.size));
</script>

<template>
  <span
    :class="['j3-avatar', { 'j3-avatar--presence': Boolean(presence) }]"
    :role="isNamed ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="isNamed ? undefined : 'true'"
    :style="{ width: dimension, height: dimension }"
    data-j3-cmp="J3Avatar"
    :data-j3-selectable="String(selectable)"
  ><img
      v-if="showImage"
      ref="imageEl"
      class="j3-avatar-image"
      :src="src"
      alt=""
      @error="failed = true"
    /><template v-else>{{ initials }}</template><i
      v-if="presence"
      :class="['j3-avatar-presence', `j3-avatar-presence--${presence}`]"
      aria-hidden="true"
    /></span>
</template>
