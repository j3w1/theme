<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  resolveStatDetailKind,
  resolveStatStatus,
  resolveStatTone,
  statDefaults,
  type J3StatProps,
  type J3StatSlots,
} from "../metadata/stats";
import { numberText } from "../primitives/money";
import J3Icon from "./J3Icon.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Status from "./J3Status.vue";

export type { J3StatProps, J3StatResolvedTone, J3StatSlots, J3StatTone } from "../metadata/stats";

const props = withDefaults(defineProps<J3StatProps>(), statDefaults);
defineSlots<J3StatSlots>();

const selectable = useSelectable("content", () => props.selectable);

const resolvedStatus = computed(() => resolveStatStatus(props.status));
const statusTone = computed(() => (resolvedStatus.value ? resolveStatTone(resolvedStatus.value, "quiet") : null));
const valueTone = computed(() => resolveStatTone(props.tone, "normal"));
const isMoneyValue = computed(() => Boolean(props.currency) && typeof props.value === "number" && Number.isFinite(props.value));
const formattedValue = computed(() => numberText(props.value));
const detailKind = computed(() => resolveStatDetailKind(props.detail));
const loadingLabel = computed(() => (props.label ? `Loading ${props.label}` : "Loading"));
</script>

<template>
  <div
    v-if="loading"
    :class="['j3-stat', 'j3-stat--loading', { 'j3-stat--framed': framed }]"
    aria-busy="true"
    data-j3-cmp="J3Stat"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="2" :label="loadingLabel" :selectable="selectable" />
  </div>
  <div
    v-else-if="error"
    :class="['j3-stat', 'j3-stat--error', { 'j3-stat--framed': framed }]"
    role="alert"
    data-j3-cmp="J3Stat"
    :data-j3-selectable="String(selectable)"
  >
    <small v-if="label" class="j3-stat-label">{{ label }}</small>
    <span class="j3-stat-error">
      <J3Icon name="warning" :size="14" />{{ error }}
    </span>
  </div>
  <div
    v-else
    :class="[
      'j3-stat',
      {
        'j3-stat--has-status': Boolean(resolvedStatus),
        'j3-stat--framed': framed,
      },
      statusTone ? `j3-stat--tone-${statusTone}` : undefined,
    ]"
    data-j3-cmp="J3Stat"
    :data-j3-selectable="String(selectable)"
  >
    <small class="j3-stat-label">
      <J3Status v-if="resolvedStatus" :state="resolvedStatus" :label="label" :selectable="selectable" />
      <template v-else>{{ label }}</template>
    </small>
    <strong :class="['j3-stat-value', `j3-stat-value--${valueTone}`]">
      <J3Money
        v-if="isMoneyValue"
        :amount="value as number"
        :currency="currency"
        :kind="moneyKind || 'neutral'"
        :selectable="selectable"
      />
      <template v-else>{{ formattedValue }}</template>
    </strong>
    <small
      v-if="detail"
      :class="[
        'j3-stat-detail',
        detailKind === 'gain' ? 'j3-stat-gain' : detailKind === 'loss' ? 'j3-stat-loss' : undefined,
      ]"
    >
      {{ detail }}
    </small>
    <slot />
  </div>
</template>
