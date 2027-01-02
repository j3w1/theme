<script setup lang="ts">
import { computed, h, onMounted, onUpdated, ref, watch, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  groupLedgerSections,
  isLedgerGap,
  ledgerInitials,
  normalizeCurrency,
  resolveLedgerStatus,
  type J3LedgerDayTotal,
  type J3LedgerEvents,
  type J3LedgerGap,
  type J3LedgerItem,
  type J3LedgerProps,
} from "../metadata/ledger";
import type { J3MoneyKind } from "../metadata/money";
import { finIcon } from "../primitives/money";
import { externalLinkChildren } from "../primitives/external-link";
import { isPlainClick } from "../primitives/route-link";
import { useHasActivateListener } from "../primitives/row";
import { linkAttrs } from "../primitives/row-url";
import J3ErrorState from "./J3ErrorState.vue";
import J3Icon from "./J3Icon.vue";
import J3Money from "./J3Money.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3Status from "./J3Status.vue";

export type {
  J3LedgerEntry,
  J3LedgerEvents,
  J3LedgerGap,
  J3LedgerGapTone,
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
const EXTERNAL_CLASSES = { arrow: "j3-ledger-ev-out", srOnly: "j3-ledger-ev-sr" };
const hasEvidence = useHasActivateListener("onEvidence");
const selectable = useSelectable("content", () => props.selectable);

const rows = computed(() => props.items ?? []);
const useGroups = computed(() => props.grouped && rows.value.some((row) => !isLedgerGap(row) && Boolean(row.day)));
const sections = computed(() => (useGroups.value ? groupLedgerSections(rows.value, props.currency) : []));
const hasHeight = computed(() => typeof props.height === "number" && Number.isFinite(props.height) && props.height > 0);
const scrollStyle = computed(() => (hasHeight.value ? { height: `${props.height}px` } : undefined));
const rootEl = ref<HTMLElement | null>(null);

// Match v1.38's start link-icon treatment (docs-site-v1.38.html:3259 + id()): tight-crop the file glyph to its
// ink bounds plus half stroke so the 1em icon matches v1.38 across every text scale.
function cropEvidenceIcons(): void {
  const root = rootEl.value;
  if (!root) return;
  for (const svg of root.querySelectorAll<SVGSVGElement>(".j3-ledger-ev-icon svg")) {
    if (typeof svg.getBBox !== "function") continue;
    const box = svg.getBBox();
    if (!box.width || !box.height) continue;
    const style = getComputedStyle(svg);
    const pad = style.stroke === "none" ? 0 : (parseFloat(style.strokeWidth) || 0) / 2 || 0.9;
    const viewBox = `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`;
    if (svg.getAttribute("viewBox") !== viewBox) svg.setAttribute("viewBox", viewBox);
    if (svg.getAttribute("preserveAspectRatio") !== "xMaxYMid meet") {
      svg.setAttribute("preserveAspectRatio", "xMaxYMid meet");
    }
  }
}

onMounted(cropEvidenceIcons);
onUpdated(cropEvidenceIcons);
// With a height the rows render in J3ScrollArea's slot, so a listener added or removed does not update this component.
watch(hasEvidence, cropEvidenceIcons, { flush: "post" });

function rowSelectLabel(row: J3LedgerItem): string {
  return [row.title, row.counterparty].filter(Boolean).join(" — ") || "Inspect movement";
}

function isRowMuted(row: J3LedgerItem): boolean {
  return row.status === "pending" || row.status === "declined";
}

function rowMoneyKind(row: J3LedgerItem): J3MoneyKind {
  if (isRowMuted(row)) return "neutral";
  if (row.kind === "in" || row.kind === "out") return row.kind;
  return row.amount < 0 ? "out" : "in";
}

// Evidence (A401): with an `evidence` listener a plain click sends the event, on a link when the row has an address and
// on a button when it has none; without a listener an address is an ordinary link, and no address is plain text.
function renderEvidence(row: J3LedgerItem): VNode | null {
  if (!row.evidence) return null;
  const link = linkAttrs(row.evidenceHref);
  const listens = hasEvidence.value;
  // The label is the flex item, so the ink stays inline and a wrapped label is underlined on each line (as in J3Link).
  const label = h("span", { class: "j3-ledger-ev-label" }, [h("span", { class: "j3-link-ink" }, row.evidence)]);
  const children = [
    h(J3Icon, { name: "file", class: "j3-ledger-ev-icon" }),
    ...externalLinkChildren(label, !listens && Boolean(link?.external), EXTERNAL_CLASSES),
  ];
  if (!link && !listens) return h("span", { class: "j3-ledger-ev" }, children);
  const onClick = listens
    ? (event: MouseEvent) => {
        // A link opened in a new tab or window stays native and sends nothing.
        if (link && !isPlainClick(event)) return;
        event.preventDefault();
        event.stopPropagation();
        emit("evidence", row);
      }
    : undefined;
  return link
    ? h("a", { class: "j3-ledger-ev", href: link.href, target: link.target, rel: link.rel, onClick }, children)
    : h("button", { type: "button", class: "j3-ledger-ev", onClick }, children);
}

function renderRow(row: J3LedgerItem, rowIndex: number): VNode {
  const muted = isRowMuted(row);
  const status = resolveLedgerStatus(row.status);
  const statusLabel = row.statusLabel || status?.[1];
  const leading = row.initials || row.avatar
    ? h(
        "span",
        {
          class: "j3-fin-icon j3-fin-icon--neutral j3-fin-icon--initials",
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
    },
    [
      h("button", {
        type: "button",
        class: "j3-ledger-select",
        "aria-label": rowSelectLabel(row),
        onClick: () => emit("select", row),
      }),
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
          currency: normalizeCurrency(row.currency, props.currency),
          size: "list",
          kind: rowMoneyKind(row),
          signed: !muted,
          code: Boolean(row.showCode),
          disabled: row.status === "declined",
          selectable: selectable.value,
        }),
        statusLabel
          ? h(J3Status, { state: status?.[0] ?? "queued", label: statusLabel, selectable: selectable.value })
          : null,
      ]),
    ],
  );
}

function renderGap(gap: J3LedgerGap, index: number): VNode {
  const label = typeof gap.label === "string" ? gap.label.trim() : "";
  const warn = gap.tone === "warn";
  const content: VNode[] = [];
  if (warn) {
    content.push(h(J3Icon, { name: "warning", size: 13, class: "j3-ledger-gap-icon", selectable: false }));
  }
  if (label) {
    content.push(h("span", { class: "j3-ledger-gap-label" }, label));
  }
  return h(
    "div",
    {
      key: gap.id ?? `gap-${index}`,
      class: ["j3-ledger-gap", { "j3-ledger-gap--warn": warn }],
      role: "listitem",
    },
    content.length ? [h("span", { class: "j3-ledger-gap-content" }, content)] : [],
  );
}

function renderDayTotal(total: J3LedgerDayTotal, showCode: boolean): VNode {
  return h(J3Money, {
    key: total.currency,
    amount: total.net,
    currency: total.currency,
    size: "row",
    kind: total.net > 0 ? "in" : total.net < 0 ? "out" : "neutral",
    signed: true,
    code: showCode,
    selectable: selectable.value,
  });
}

const listNode = computed<VNode>(() => {
  if (useGroups.value) {
    return h(
      "div",
      { class: "j3-ledger-groups", role: "list", "aria-label": props.label },
      sections.value.map((section, idx) =>
        section.type === "gap"
          ? renderGap(section.gap, idx)
          : h("div", { key: `${section.group.day}-${idx}`, class: "j3-ledger-day-group" }, [
              section.group.day
                ? h("div", { class: "j3-ledger-day-head" }, [
                    h("span", { class: "j3-ledger-day-label" }, section.group.day),
                    section.group.totals.length === 1
                      ? renderDayTotal(section.group.totals[0]!, false)
                      : h(
                          "div",
                          { class: "j3-ledger-day-totals" },
                          section.group.totals.map((total) => renderDayTotal(total, true)),
                        ),
                  ])
                : null,
              ...section.group.rows.map((row, rowIdx) => renderRow(row, rowIdx)),
            ]),
      ),
    );
  }
  return h(
    "div",
    { class: "j3-ledger-list", role: "list", "aria-label": props.label },
    rows.value.map((entry, idx) => (isLedgerGap(entry) ? renderGap(entry, idx) : renderRow(entry, idx))),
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
    ref="rootEl"
    class="j3-ledger"
    data-j3-cmp="J3Ledger"
    :data-j3-selectable="String(selectable)"
  >
    <J3ScrollArea v-if="hasHeight" class="j3-ledger-scroll" :label="label" :style="scrollStyle" :selectable="selectable">
      <RenderNode :node="listNode" />
    </J3ScrollArea>
    <RenderNode v-else :node="listNode" />
  </section>
</template>
