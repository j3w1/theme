<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  descriptionListDefaults,
  normalizeDescriptionItems,
  type J3DescriptionListProps,
  type J3DescriptionListSlots,
} from "../metadata/stats";
import { numberText } from "../primitives/money";
import J3Skeleton from "./J3Skeleton.vue";

export type {
  J3DescriptionListItem,
  J3DescriptionListItems,
  J3DescriptionListNormalizedItem,
  J3DescriptionListProps,
  J3DescriptionListSlots,
} from "../metadata/stats";

const props = withDefaults(defineProps<J3DescriptionListProps>(), descriptionListDefaults);
defineSlots<J3DescriptionListSlots>();

const selectable = useSelectable("content", () => props.selectable);
const entries = computed(() => normalizeDescriptionItems(props.items));
</script>

<template>
  <div
    v-if="loading"
    class="j3-description-list j3-description-list--loading"
    aria-busy="true"
    data-j3-cmp="J3DescriptionList"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="3" :selectable="selectable" />
  </div>
  <dl
    v-else
    class="j3-description-list j3-facts"
    data-j3-cmp="J3DescriptionList"
    :data-j3-selectable="String(selectable)"
  >
    <template v-for="(item, index) in entries" :key="`${item.label}-${index}`">
      <dt
        :class="{
          'j3-description-list__label--violet': item.labelTone === 'violet',
          'j3-description-list__label--sky': item.labelTone === 'sky',
          'j3-description-list__label--link': item.labelTone === 'link',
        }"
      >{{ item.label }}</dt>
      <dd>
        <slot name="value" :item="item">{{ numberText(item.value) }}</slot>
      </dd>
    </template>
  </dl>
</template>
