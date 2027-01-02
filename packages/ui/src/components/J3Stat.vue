<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useSelectable } from "../config";
import {
  formatStatNumeric,
  parseStatNumeric,
  resolveStatChangeTone,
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

export type {
  J3StatChangeTone,
  J3StatProps,
  J3StatResolvedTone,
  J3StatSlots,
  J3StatTone,
} from "../metadata/stats";

const ROLL_MS = 240;

const props = withDefaults(defineProps<J3StatProps>(), statDefaults);
defineSlots<J3StatSlots>();

const rootEl = ref<HTMLElement | null>(null);
const selectable = useSelectable("content", () => props.selectable);

const resolvedStatus = computed(() => resolveStatStatus(props.status));
const statusTone = computed(() => (resolvedStatus.value ? resolveStatTone(resolvedStatus.value, "quiet") : null));
const valueTone = computed(() => resolveStatTone(props.tone, "normal"));
const isMoneyValue = computed(() => Boolean(props.currency) && typeof props.value === "number" && Number.isFinite(props.value));
const formattedValue = computed(() => numberText(props.value));
const detailKind = computed(() => resolveStatDetailKind(props.detail));
const resolvedChangeTone = computed(() => resolveStatChangeTone(props.change, props.changeTone));
const loadingLabel = computed(() => (props.label ? `Loading ${props.label}` : "Loading"));

const rollingText = ref<string | null>(null);
let rafId: number | null = null;

function stopRoll() {
  if (rafId !== null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(rafId);
  }
  rafId = null;
}

function reducedMotionActive(): boolean {
  if (typeof window === "undefined" || typeof requestAnimationFrame !== "function") return true;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
  return Boolean(rootEl.value?.closest('.j3-provider[data-j3-motion="reduce"]'));
}

watch(
  () => props.value,
  (next, prev) => {
    stopRoll();
    if (!props.animate || isMoneyValue.value || prev === undefined || next === prev || reducedMotionActive()) {
      rollingText.value = null;
      return;
    }
    const from = parseStatNumeric(prev);
    const to = parseStatNumeric(next);
    if (!from || !to || from.prefix !== to.prefix || from.suffix !== to.suffix || from.num === to.num) {
      rollingText.value = null;
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / ROLL_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      if (progress >= 1) {
        rollingText.value = null;
        rafId = null;
        return;
      }
      rollingText.value = formatStatNumeric(to, from.num + (to.num - from.num) * eased);
      rafId = requestAnimationFrame(step);
    };
    rollingText.value = formatStatNumeric(to, from.num);
    rafId = requestAnimationFrame(step);
  },
);

onBeforeUnmount(stopRoll);

const displayValue = computed(() => rollingText.value ?? formattedValue.value);
</script>

<template>
  <div
    v-if="loading"
    ref="rootEl"
    :class="['j3-stat', 'j3-stat--loading', { 'j3-stat--framed': framed }]"
    aria-busy="true"
    data-j3-cmp="J3Stat"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="2" :label="loadingLabel" :selectable="selectable" />
  </div>
  <div
    v-else-if="error"
    ref="rootEl"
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
    ref="rootEl"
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
      <template v-else>{{ displayValue }}</template>
    </strong>
    <div v-if="change || comparison" class="j3-stat-change-row">
      <span v-if="change" :class="['j3-stat-change', `j3-stat-change--${resolvedChangeTone}`]">{{ change }}</span>
      <small v-if="comparison" class="j3-stat-comparison">{{ comparison }}</small>
    </div>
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
    <div v-if="$slots.footer" class="j3-stat-footer"><slot name="footer" /></div>
  </div>
</template>
