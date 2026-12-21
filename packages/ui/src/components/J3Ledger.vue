<script setup lang="ts">
import { computed, h, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  groupLedgerItems,
  ledgerInitials,
  resolveLedgerStatus,
  type J3LedgerEvents,
  type J3LedgerItem,
  type J3LedgerProps,
} from "../metadata/ledger";
import type { J3MoneyKind } from "../metadata/money";
import { finIcon } from "../primitives/money";
import { linkAttrs, type J3LinkAttrs } from "../primitives/row-url";
import J3ErrorState from "./J3ErrorState.vue";
import J3Icon from "./J3Icon.vue";
import J3Money from "./J3Money.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Status from "./J3Status.vue";

export type {
  J3LedgerEvents,
  J3LedgerItem,
  J3LedgerProps,
  J3LedgerStatus,
} from "../metadata/ledger";

const props = withDefaults(defineProps<J3LedgerProps>(), {
  items: undefined,
  currency: "USD",
  grouped: true,
  label: "Ledger movements",
  height: undefined,
  loading: false,
  error: undefined,
  empty: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3LedgerEvents>();
const selectable = useSelectable("content", () => props.selectable);

const rows = computed(() => props.items ?? []);
const useGroups = computed(() => props.grouped && rows.value.some((row) => Boolean(row.day)));
const dayGroups = computed(() => (useGroups.value ? groupLedgerItems(rows.value, props.currency) : []));
const hasHeight = computed(() => typeof props.height === "number" && Number.isFinite(props.height) && props.height > 0);
const scrollStyle = computed(() => (hasHeight.value ? { height: `${props.height}px` } : undefined));

function isRowMuted(row: J3LedgerItem): boolean {
  return row.status === "pending" || row.status === "declined";
}

function rowMoneyKind(row: J3LedgerItem): J3MoneyKind {
  if (isRowMuted(row)) return "neutral";
  if (row.kind === "in" || row.kind === "out") return row.kind;
  return row.amount < 0 ? "out" : "in";
}

function resolveEvidenceLink(row: J3LedgerItem): J3LinkAttrs | null {
  if (row.evidenceHref === undefined || row.evidenceHref === "") {
    return linkAttrs("#j3documentviewer");
  }
  return linkAttrs(row.evidenceHref);
}

function onEvidenceClick(event: MouseEvent, row: J3LedgerItem): void {
  event.preventDefault();
  event.stopPropagation();
  emit("evidence", row);
}

function onRowKeydown(event: KeyboardEvent, row: J3LedgerItem): void {
  if (event.key !== "Enter" && event.key !== " ") return;
  const target = event.target as HTMLElement | null;
  if (target && target !== event.currentTarget && target.closest("a, button")) return;
  event.preventDefault();
  emit("select", row);
}

function renderEvidence(row: J3LedgerItem): VNode | null {
  if (!row.evidence) return null;
  const link = resolveEvidenceLink(row);
  const children = [
    h(J3Icon, { name: "file", size: 12 }),
    h("span", { class: "j3-link-ink" }, row.evidence),
  ];
  if (link) {
    return h(
      "a",
      {
        class: "j3-ledger-ev",
        href: link.href,
        target: link.target,
        rel: link.rel,
        onClick: (event: MouseEvent) => onEvidenceClick(event, row),
      },
      children,
    );
  }
  return h(
    "button",
    {
      type: "button",
      class: "j3-ledger-ev",
      onClick: (event: MouseEvent) => {
        event.stopPropagation();
        emit("evidence", row);
      },
    },
    children,
  );
}

function renderRow(row: J3LedgerItem, rowIndex: number): VNode {
  const muted = isRowMuted(row);
  const [stState, stDefaultLabel] = resolveLedgerStatus(row.status);
  const leading = row.initials || row.avatar
    ? h(
        "span",
        {
          class: "j3-fin-icon j3-fin-icon--neutral j3-fin-icon--initials",
          style: { width: "32px", height: "32px" },
          "aria-hidden": "true",
        },
        row.initials || ledgerInitials(row.counterparty || row.title),
      )
    : finIcon(row.kind || "transfer", 32, muted ? "neutral" : undefined);

  return h(
    "div",
    {
      key: row.id ?? `${row.title}-${rowIndex}`,
      class: ["j3-ledger-row", { "j3-ledger-row--muted": muted, "j3-ledger-row--clickable": Boolean(row.id) }],
      role: "listitem",
      tabindex: 0,
      onClick: () => emit("select", row),
      onKeydown: (event: KeyboardEvent) => onRowKeydown(event, row),
    },
    [
      leading,
      h("div", { class: "j3-ledger-body" }, [
        h("div", { class: "j3-ledger-line1" }, [
          h("strong", { class: "j3-ledger-title" }, row.title),
          renderEvidence(row),
        ]),
        h("div", { class: "j3-ledger-meta" }, [
          h("span", row.counterparty || ""),
          row.time ? h("span", { class: "j3-ledger-dot", "aria-hidden": "true" }, "·") : null,
          row.time ? h("span", row.time) : null,
        ]),
      ]),
      h("div", { class: "j3-ledger-end" }, [
        h(J3Money, {
          amount: row.amount,
          currency: row.currency || props.currency,
          size: "list",
          kind: rowMoneyKind(row),
          signed: !muted,
          code: Boolean(row.showCode),
          disabled: row.status === "declined",
          selectable: selectable.value,
        }),
        h(J3Status, {
          state: stState,
          label: row.statusLabel || stDefaultLabel,
          selectable: selectable.value,
        }),
      ]),
    ],
  );
}

const listNode = computed<VNode>(() => {
  if (useGroups.value) {
    return h(
      "div",
      { class: "j3-ledger-groups", role: "list", "aria-label": props.label },
      dayGroups.value.map((group) =>
        h("div", { key: group.day, class: "j3-ledger-day-group" }, [
          h("div", { class: "j3-ledger-day-head" }, [
            h("span", { class: "j3-ledger-day-label" }, group.day),
            h(J3Money, {
              amount: group.net,
              currency: group.cur,
              size: "row",
              kind: group.net > 0 ? "in" : group.net < 0 ? "out" : "neutral",
              signed: true,
              selectable: selectable.value,
            }),
          ]),
          ...group.rows.map((row, idx) => renderRow(row, idx)),
        ]),
      ),
    );
  }
  return h(
    "div",
    { class: "j3-ledger-list", role: "list", "aria-label": props.label },
    rows.value.map((row, idx) => renderRow(row, idx)),
  );
});

const RenderNode = (p: { node: VNode }) => p.node;
</script>

<template>
  <section
    v-if="loading"
    class="j3-ledger j3-ledger--loading"
    aria-busy="true"
    data-j3-cmp="J3Ledger"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="2" avatar label="Loading" :selectable="selectable" />
    <J3Skeleton :lines="2" avatar label="Loading" :selectable="selectable" />
    <J3Skeleton :lines="2" avatar label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    class="j3-ledger j3-ledger--error"
    data-j3-cmp="J3Ledger"
    :data-j3-selectable="String(selectable)"
  >
    <J3ErrorState
      title="Could not load movements"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else-if="!rows.length"
    class="j3-ledger j3-ledger--empty"
    data-j3-cmp="J3Ledger"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">{{ empty || "No movements yet" }}</span>
      <small class="j3-fin-empty-cap">Transfers, fees and settlements appear here.</small>
    </div>
  </section>
  <section
    v-else
    class="j3-ledger"
    data-j3-cmp="J3Ledger"
    :data-j3-selectable="String(selectable)"
  >
    <J3ScrollArea v-if="hasHeight" :label="label" :style="scrollStyle" :selectable="selectable">
      <RenderNode :node="listNode" />
    </J3ScrollArea>
    <RenderNode v-else :node="listNode" />
  </section>
</template>
