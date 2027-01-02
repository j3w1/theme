<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { clusterDefaults, layoutStyle, type J3ClusterProps } from "../metadata/layout";

export type { J3ClusterProps } from "../metadata/layout";

const props = withDefaults(defineProps<J3ClusterProps>(), { ...clusterDefaults, selectable: undefined });
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
const style = computed(() => ({
  ...layoutStyle(props),
  flexWrap: props.wrap === false ? "nowrap" as const : undefined,
}));
</script>

<template>
  <div class="j3-cluster" data-j3-cmp="J3Cluster" :data-j3-selectable="String(selectable)" :style="style">
    <slot />
  </div>
</template>
