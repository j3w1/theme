<script setup lang="ts">
import { computed, ref, watch } from "vue";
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
const selectable = useSelectable("content", () => props.selectable);

const failed = ref(false);
watch(() => props.src, () => {
  failed.value = false;
});

const showImage = computed(() => Boolean(props.src) && !failed.value);
const initials = computed(() => avatarInitials(props.name));
const label = computed(() => avatarLabel(props.name, props.presence));
const dimension = computed(() => avatarSize(props.size));
</script>

<template>
  <span
    :class="['j3-avatar', { 'j3-avatar--presence': Boolean(presence) }]"
    role="img"
    :aria-label="label"
    :style="{ width: dimension, height: dimension }"
    data-j3-cmp="J3Avatar"
    :data-j3-selectable="String(selectable)"
  ><img
      v-if="showImage"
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
