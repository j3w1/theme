<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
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

export type {
  J3StatChangeTone,
  J3StatProps,
  J3StatResolvedTone,
  J3StatSlots,
  J3StatTone,
} from "../metadata/stats";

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
const resolvedChangeTone = computed(() => props.changeTone ?? resolveStatDetailKind(props.change) ?? "neutral");
const loadingLabel = computed(() => (props.label ? `Loading ${props.label}` : "Loading"));

const rollingText = ref<string | null>(null);
let rafId = 0;
const stopRoll = () => { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } };

const parseNum = (v: string | number | undefined) => {
  const s = typeof v === "number" ? (Number.isFinite(v) ? String(v) : "") : typeof v === "string" ? v : "";
  const m = s.match(/^([^0-9−-]*)([−-]?\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const raw = m[2].replace(/,/g, "").replace("−", "-");
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const dot = raw.indexOf(".");
  return { pre: m[1], n, dec: dot >= 0 ? raw.length - dot - 1 : 0, suf: m[3] };
};

watch(() => props.value, (next, prev) => {
  stopRoll();
  if (
    !props.animate || isMoneyValue.value || prev === undefined || next === prev ||
    typeof window === "undefined" || typeof requestAnimationFrame !== "function" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
    rootEl.value?.closest('.j3-provider[data-j3-motion="reduce"]')
  ) {
    rollingText.value = null;
    return;
  }
  const a = parseNum(prev), b = parseNum(next);
  if (!a || !b || a.pre !== b.pre || a.suf !== b.suf || a.n === b.n) { rollingText.value = null; return; }
  const t0 = performance.now();
  const fmt = (v: number) => `${b.pre}${numberText(Number(v.toFixed(b.dec)))}${b.suf}`;
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / 240);
    if (p >= 1) { rollingText.value = null; rafId = 0; return; }
    rollingText.value = fmt(a.n + (b.n - a.n) * (1 - (1 - p) ** 3));
    rafId = requestAnimationFrame(step);
  };
  rollingText.value = fmt(a.n);
  rafId = requestAnimationFrame(step);
});

onBeforeUnmount(stopRoll);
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
      <template v-else>{{ rollingText ?? formattedValue }}</template>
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
