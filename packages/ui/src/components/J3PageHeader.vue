<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { hasPageCount, headingLevel, pageHeaderDefaults, type J3PageHeaderProps, type J3PageHeaderSlots } from "../metadata/page";
import J3Badge from "./J3Badge.vue";

export type { J3PageHeaderLevel, J3PageHeaderProps } from "../metadata/page";

const props = withDefaults(defineProps<J3PageHeaderProps>(), pageHeaderDefaults);
defineSlots<J3PageHeaderSlots>();
const selectable = useSelectable("content", () => props.selectable);
const heading = computed(() => `h${headingLevel(props.level)}`);
</script>

<template>
  <header class="j3-page-header" data-j3-cmp="J3PageHeader" :data-j3-selectable="String(selectable)">
    <slot name="leading" />
    <div class="j3-page-header-text">
      <component :is="heading" class="j3-page-header-title"><slot>{{ title }}</slot></component>
      <small v-if="description" class="j3-page-header-description">{{ description }}</small>
    </div>
    <J3Badge v-if="hasPageCount(count)" :label="count" />
    <div class="j3-page-header-actions"><slot name="actions" /></div>
  </header>
</template>
