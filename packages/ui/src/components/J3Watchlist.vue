<script setup lang="ts">
import { computed, onBeforeUpdate, onUpdated, ref, useAttrs, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  DEFAULT_WATCHLIST_TABS,
  type J3AssetRowSelectPayload,
  type J3WatchlistEvents,
  type J3WatchlistItem,
  type J3WatchlistProps,
  type J3WatchlistSummaryTile,
  type J3WatchlistTab,
} from "../metadata/markets";
import { changePill, numberText } from "../primitives/money";
import type { J3ChoiceValue } from "../primitives/options";
import J3AssetRow from "./J3AssetRow.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Tabs from "./J3Tabs.vue";

defineOptions({ name: "J3Watchlist", inheritAttrs: false });

export type {
  J3WatchlistEvents,
  J3WatchlistItem,
  J3WatchlistProps,
  J3WatchlistSlots,
  J3WatchlistSummaryTile,
  J3WatchlistTab,
} from "../metadata/markets";

function isWatchlistTab(value: unknown): value is J3WatchlistTab {
  return value === "Watchlist" || value === "Gainers" || value === "Losers" || value === "All";
}

function resolveTab(value: unknown): J3WatchlistTab {
  return isWatchlistTab(value) ? value : "Watchlist";
}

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
    case "role":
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
      if (lower.startsWith("aria-")) return lower !== "aria-busy";
      return /^on[A-Z]/.test(key) && key !== "onRetry" && key !== "onSelect" && !key.includes(":");
  }
}

const props = withDefaults(defineProps<J3WatchlistProps>(), {
  items: undefined,
  summary: undefined,
  tab: "Watchlist",
  asOf: "14:02",
  source: "Delayed 10 min",
  stale: false,
  loading: false,
  error: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3WatchlistEvents>();
const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);

const curTab = ref<J3WatchlistTab>(resolveTab(props.tab));
watch(
  () => props.tab,
  (next) => {
    curTab.value = resolveTab(next);
  },
);

const cleanItems = computed<readonly J3WatchlistItem[]>(() => {
  const raw = props.items;
  if (!Array.isArray(raw)) return [];
  const out: J3WatchlistItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (i in raw && raw[i] != null && typeof raw[i] === "object") {
      out.push(raw[i]!);
    }
  }
  return out;
});

const summaryTiles = computed<readonly {
  readonly key: string;
  readonly label: string;
  readonly valueText: string;
  readonly pill: VNode | null;
}[]>(() => {
  const raw = props.summary;
  if (!Array.isArray(raw)) return [];
  const out: Array<{
    readonly key: string;
    readonly label: string;
    readonly valueText: string;
    readonly pill: VNode | null;
  }> = [];
  for (let i = 0; i < raw.length && out.length < 3; i++) {
    if (!(i in raw) || raw[i] == null || typeof raw[i] !== "object") continue;
    const tile = raw[i] as J3WatchlistSummaryTile;
    const label = String(tile.label ?? "");
    const valueText = typeof tile.value === "number" && !Number.isFinite(tile.value) ? "—" : numberText(tile.value);
    const pct = typeof tile.changePct === "number" && Number.isFinite(tile.changePct) ? tile.changePct : undefined;
    out.push({
      key: `${label}-${out.length}`,
      label,
      valueText,
      pill: pct !== undefined ? changePill({ pct }) : null,
    });
  }
  return out;
});

const visibleItems = computed<readonly J3WatchlistItem[]>(() => {
  const arr = cleanItems.value;
  if (curTab.value === "Watchlist") {
    return arr.filter((x) => x.watched !== false);
  }
  if (curTab.value === "Gainers") {
    return arr
      .filter((x) => typeof x.changePct === "number" && Number.isFinite(x.changePct) && x.changePct > 0)
      .slice()
      .sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0));
  }
  if (curTab.value === "Losers") {
    return arr
      .filter((x) => typeof x.changePct === "number" && Number.isFinite(x.changePct) && x.changePct < 0)
      .slice()
      .sort((a, b) => (a.changePct ?? 0) - (b.changePct ?? 0));
  }
  return arr;
});

const freshText = computed(() =>
  props.stale ? `⚠ Stale · as of ${props.asOf}` : `As of ${props.asOf} · ${props.source}`,
);

const emptyTitle = computed(() => `No ${curTab.value.toLowerCase()} items`);

function getFilterLabel(): string {
  for (const [k, v] of Object.entries(attrs)) {
    if (k.toLowerCase() === "aria-label" && typeof v === "string" && v.trim()) {
      return `${v.trim()} filter`;
    }
  }
  return "Market filter";
}

function onTabChange(value: J3ChoiceValue): void {
  if (!isWatchlistTab(value)) return;
  curTab.value = value;
  emit("update:tab", value);
}

function onRowSelect(payload: J3AssetRowSelectPayload): void {
  emit("select", payload);
}

function accountKey(item: J3WatchlistItem): string {
  return item.id ? `id:${item.id}` : JSON.stringify([item.code, item.name, item.subtitle, item.currency, item.initials]);
}

const rows = computed(() => {
  // Count before filtering. A different account can enter the same slot on the next quote.
  const counts: Record<string, number> = Object.create(null);
  for (const item of cleanItems.value) {
    const key = accountKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return visibleItems.value.map((item) => {
    const key = accountKey(item);
    return { item, key: counts[key] === 1 ? key : Symbol() };
  });
});

// Moving a keyed DOM node during sorting can blur it. Only restore the surviving
// button, and leave focus alone if it moved to another control during the patch.
const rowsEl = ref<HTMLElement | null>(null);
let focusedRow: HTMLElement | null = null;
onBeforeUpdate(() => {
  const active = rowsEl.value?.ownerDocument.activeElement;
  focusedRow = active instanceof HTMLElement && active.parentElement === rowsEl.value ? active : null;
});
onUpdated(() => {
  const button = focusedRow;
  focusedRow = null;
  if (button && rowsEl.value?.contains(button) && button.ownerDocument.activeElement === button.ownerDocument.body) {
    button.focus({ preventScroll: true });
  }
});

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
  out["data-j3-cmp"] = "J3Watchlist";
  out["data-j3-selectable"] = String(selectable.value);
  return out;
}

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <section
    v-if="loading"
    v-bind="getRootAttrs('j3-watchlist j3-watchlist--loading', { 'aria-busy': 'true' })"
  >
    <J3Skeleton :lines="3" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    v-bind="getRootAttrs('j3-watchlist j3-watchlist--error')"
  >
    <J3ErrorState
      title="Market data unavailable"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else
    v-bind="getRootAttrs(['j3-watchlist', { 'j3-watchlist--stale': stale }])"
  >
    <div v-if="summaryTiles.length" class="j3-watchlist-summary">
      <div v-for="tile in summaryTiles" :key="tile.key" class="j3-watchlist-tile">
        <span class="j3-watchlist-tile-label">{{ tile.label }}</span>
        <strong class="j3-watchlist-tile-val">{{ tile.valueText }}</strong>
        <RenderNode v-if="tile.pill" :node="tile.pill" />
      </div>
    </div>
    <div class="j3-watchlist-bar">
      <J3Tabs
        :label="getFilterLabel()"
        :items="DEFAULT_WATCHLIST_TABS"
        :model-value="curTab"
        :selectable="selectable"
        @update:model-value="onTabChange"
      />
      <span :class="['j3-watchlist-fresh', { 'j3-watchlist-fresh--stale': stale }]">{{ freshText }}</span>
    </div>
    <div v-if="rows.length" ref="rowsEl" class="j3-watchlist-rows">
      <J3AssetRow
        v-for="{ item, key } in rows"
        :key="key"
        :code="item.code"
        :name="item.name"
        :subtitle="item.subtitle"
        :amount="item.amount"
        :currency="item.currency"
        :change-pct="item.changePct"
        :sparkline="item.sparkline"
        :initials="item.initials"
        :interactive="item.interactive ?? true"
        :selected="item.selected ?? false"
        :selectable="selectable"
        @select="onRowSelect"
      />
    </div>
    <div v-else class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">{{ emptyTitle }}</span>
      <small class="j3-fin-empty-cap">Adjust the market tab or add an instrument.</small>
    </div>
  </section>
</template>
