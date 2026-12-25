<script setup lang="ts">
import { computed, useAttrs, type VNode } from "vue";
import { useSelectable } from "../config";
import type { J3AssetRowEvents, J3AssetRowProps } from "../metadata/markets";
import { changePill, miniSparkline } from "../primitives/money";
import J3CurrencyCoin from "./J3CurrencyCoin.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";

defineOptions({ name: "J3AssetRow", inheritAttrs: false });

export type {
  J3AssetRowEvents,
  J3AssetRowProps,
  J3AssetRowSelectPayload,
  J3AssetRowSlots,
} from "../metadata/markets";

function isSafeRootAttr(key: string): boolean {
  const lower = key.toLowerCase();
  switch (lower) {
    case "id":
    case "class":
    case "style":
    case "title":
    case "dir":
    case "lang":
    case "hidden":
    case "inert":
    case "part":
    case "slot":
    case "translate":
    case "tabindex":
      return true;
    default:
      if (lower.startsWith("data-")) {
        return (
          lower !== "data-j3-cmp" &&
          lower !== "data-j3-selectable" &&
          lower !== "data-j3-state" &&
          lower !== "data-state"
        );
      }
      if (lower.startsWith("aria-")) {
        return lower !== "aria-pressed" && lower !== "aria-busy";
      }
      return /^on[A-Z]/.test(key) && key !== "onSelect" && !key.includes(":");
  }
}

const props = withDefaults(defineProps<J3AssetRowProps>(), {
  code: "USD",
  name: undefined,
  subtitle: undefined,
  amount: 0,
  currency: "USD",
  changePct: undefined,
  sparkline: undefined,
  initials: undefined,
  interactive: true,
  selected: false,
  loading: false,
  selectable: undefined,
});

const emit = defineEmits<J3AssetRowEvents>();
const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);

const normalizedCode = computed(() => String(props.code || "USD").trim().toUpperCase() || "USD");
// Without a name the row shows its code, once.
const displayName = computed(() => props.name || props.code);
const secondLine = computed(() => props.subtitle || (props.name ? props.code : ""));
const normalizedCurrency = computed(() => String(props.currency || "USD").trim().toUpperCase() || "USD");
const safeAmount = computed(() => (typeof props.amount === "number" && Number.isFinite(props.amount) ? props.amount : 0));
const initialsText = computed(() => {
  const raw = typeof props.initials === "string" ? props.initials.trim() : "";
  return raw ? raw.slice(0, 2).toUpperCase() : "";
});
const finiteChangePct = computed(() =>
  typeof props.changePct === "number" && Number.isFinite(props.changePct) ? props.changePct : undefined,
);

const finiteSparkline = computed<readonly number[]>(() => {
  const raw = props.sparkline;
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (i in raw) {
      const value = raw[i];
      if (typeof value === "number" && Number.isFinite(value)) out.push(value);
    }
  }
  return out;
});

const sparkNode = computed(() => {
  if (finiteSparkline.value.length < 2) return null;
  const tone = finiteChangePct.value !== undefined ? (finiteChangePct.value >= 0 ? "in" : "out") : undefined;
  return miniSparkline(finiteSparkline.value, { width: 68, height: 22, tone });
});

const changeNode = computed(() =>
  finiteChangePct.value !== undefined ? changePill({ pct: finiteChangePct.value }) : null,
);

function onSelect(): void {
  if (!props.interactive) return;
  emit("select", {
    code: props.code,
    name: displayName.value,
    amount: safeAmount.value,
  });
}

// Read attrs at render time (never cached in computed) so dynamic root attributes forward cleanly
// while keeping internal identity, type, and state attributes authoritative.
function getRootAttrs(baseClass: unknown, internal?: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (!isSafeRootAttr(k)) continue;
    const lower = k.toLowerCase();
    if (internal && Object.hasOwn(internal, lower)) continue;
    out[/^on[A-Z]/.test(k) ? k : lower] = v;
  }
  out.class = out.class ? [baseClass, out.class] : baseClass;
  if (internal) {
    for (const [k, v] of Object.entries(internal)) {
      out[k] = v;
    }
  }
  out["data-j3-cmp"] = "J3AssetRow";
  out["data-j3-selectable"] = String(selectable.value);
  return out;
}

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <div
    v-if="loading"
    v-bind="getRootAttrs('j3-asset-row j3-asset-row--loading', { 'aria-busy': 'true' })"
  >
    <J3Skeleton :lines="2" avatar label="Loading" :selectable="selectable" />
  </div>
  <button
    v-else-if="interactive"
    v-bind="getRootAttrs(
      ['j3-asset-row', 'j3-asset-row--interactive', { 'j3-asset-row--selected': selected }],
      { type: 'button', 'aria-pressed': String(Boolean(selected)) },
    )"
    @click="onSelect"
  >
    <span
      v-if="initialsText"
      class="j3-fin-icon j3-fin-icon--neutral j3-fin-icon--initials j3-asset-initials"
      aria-hidden="true"
    >{{ initialsText }}</span>
    <J3CurrencyCoin v-else :code="normalizedCode" :size="32" :selectable="selectable" />
    <div class="j3-asset-info">
      <strong class="j3-asset-name">{{ displayName }}</strong>
      <small v-if="secondLine" class="j3-asset-code">{{ secondLine }}</small>
    </div>
    <div v-if="sparkNode" class="j3-asset-spark">
      <RenderNode :node="sparkNode" />
    </div>
    <div class="j3-asset-val">
      <J3Money :amount="safeAmount" :currency="normalizedCurrency" size="list" kind="balance" :selectable="selectable" />
      <RenderNode v-if="changeNode" :node="changeNode" />
    </div>
  </button>
  <div
    v-else
    v-bind="getRootAttrs(['j3-asset-row', { 'j3-asset-row--selected': selected }])"
  >
    <span
      v-if="initialsText"
      class="j3-fin-icon j3-fin-icon--neutral j3-fin-icon--initials j3-asset-initials"
      aria-hidden="true"
    >{{ initialsText }}</span>
    <J3CurrencyCoin v-else :code="normalizedCode" :size="32" :selectable="selectable" />
    <div class="j3-asset-info">
      <strong class="j3-asset-name">{{ displayName }}</strong>
      <small v-if="secondLine" class="j3-asset-code">{{ secondLine }}</small>
    </div>
    <div v-if="sparkNode" class="j3-asset-spark">
      <RenderNode :node="sparkNode" />
    </div>
    <div class="j3-asset-val">
      <J3Money :amount="safeAmount" :currency="normalizedCurrency" size="list" kind="balance" :selectable="selectable" />
      <RenderNode v-if="changeNode" :node="changeNode" />
    </div>
  </div>
</template>
