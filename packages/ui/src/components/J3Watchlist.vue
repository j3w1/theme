<script setup lang="ts">
import { computed, onBeforeUpdate, onUpdated, ref, toRaw, useAttrs, watch, type VNode } from "vue";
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

interface AccountRow {
  item: J3WatchlistItem;
  id?: string;
  display: string;
  quote: readonly unknown[];
  key: symbol;
}

function accountIdentity(row: AccountRow) {
  return row.id ? `id:${row.id}` : row.display;
}

// Group before filtering. Even a hidden row can make an ID or object ambiguous.
function indexRows(rows: AccountRow[]) {
  // A null value marks an ambiguous key. Missing keys return undefined.
  const identities = new Map<string, AccountRow | null>();
  const objects = new Map<J3WatchlistItem, AccountRow | null>();
  for (const row of rows) {
    const identity = accountIdentity(row);
    const raw = toRaw(row.item);
    identities.set(identity, identities.has(identity) ? null : row);
    objects.set(raw, objects.has(raw) ? null : row);
  }
  return { identities, objects };
}

const accounts = computed<AccountRow[]>((previous = []) => {
  const next = cleanItems.value.map((item) => {
    // Match J3AssetRow defaults. Badge initials and selection are presentation.
    const code = item.code ?? "USD";
    const name = item.name ?? "US Dollar Reserve";
    const currency = String(item.currency || "USD").trim().toUpperCase() || "USD";
    return {
      item,
      id: item.id || undefined,
      display: JSON.stringify([code, name, item.subtitle || code, currency]),
      // Snapshot values so a cloned array matches, but changed points do not.
      quote: item.id ? [] : [
        item.amount ?? 0, item.changePct, item.watched ?? true, item.interactive ?? true,
        ...(Array.isArray(item.sparkline) ? item.sparkline.filter(Number.isFinite) : []),
      ],
      key: Symbol(),
    };
  });
  if (!previous.length) return next;
  const before = indexRows(previous);
  const after = indexRows(next);
  for (const row of next) {
    const identity = accountIdentity(row);
    const match = after.identities.get(identity) && before.identities.get(identity);
    if (match && row.id) {
      row.key = match.key;
      continue;
    }
    // An object can be edited in place to represent a different account.
    const raw = toRaw(row.item);
    const survivor = before.objects.get(raw);
    if (survivor !== undefined) {
      if (
        survivor && after.objects.get(raw) &&
        survivor.id === row.id && survivor.display === row.display
      ) {
        row.key = survivor.key;
      }
      continue;
    }
    // A parent may clone the selected row. Selection alone is presentation.
    if (match && !after.objects.has(toRaw(match.item)) &&
        match.quote.length === row.quote.length && match.quote.every((value, i) => Object.is(value, row.quote[i]))) {
      row.key = match.key;
    }
  }
  return next;
});

const rows = computed(() => {
  const arr = accounts.value;
  if (curTab.value === "Watchlist") {
    return arr.filter(({ item }) => item.watched !== false);
  }
  if (curTab.value === "Gainers") {
    return arr
      .filter(({ item }) => typeof item.changePct === "number" && Number.isFinite(item.changePct) && item.changePct > 0)
      .sort((a, b) => (b.item.changePct ?? 0) - (a.item.changePct ?? 0));
  }
  if (curTab.value === "Losers") {
    return arr
      .filter(({ item }) => typeof item.changePct === "number" && Number.isFinite(item.changePct) && item.changePct < 0)
      .sort((a, b) => (a.item.changePct ?? 0) - (b.item.changePct ?? 0));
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

// Moving a keyed DOM node during sorting can blur it. Only restore the surviving
// button, and leave focus alone if it moved to another control during the patch.
const rowsEl = ref<HTMLElement | null>(null);
let focusedRow: HTMLElement | null = null;
onBeforeUpdate(() => {
  const root = rowsEl.value?.getRootNode() as Document | ShadowRoot | undefined;
  const active = root?.activeElement;
  focusedRow = active?.localName === "button" && active.parentElement === rowsEl.value ? active as HTMLElement : null;
});
onUpdated(() => {
  const button = focusedRow;
  focusedRow = null;
  if (!button || !rowsEl.value?.contains(button)) return;
  const root = button.getRootNode() as Document | ShadowRoot;
  const doc = button.ownerDocument;
  if (doc.activeElement !== doc.body || (root !== doc && root.activeElement)) return;
  button.focus({ preventScroll: true });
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
