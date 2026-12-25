<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  statListDefaults,
  type J3StatListItem,
  type J3StatListProps,
} from "../metadata/stats";
import { numberText } from "../primitives/money";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";

export type { J3StatListItem, J3StatListProps, J3StatListTone } from "../metadata/stats";

const props = withDefaults(defineProps<J3StatListProps>(), statListDefaults);
const selectable = useSelectable("content", () => props.selectable);

const rows = computed(() => props.items ?? []);
const loadingLabel = computed(() => (props.title ? `Loading ${props.title}` : "Loading"));

function isMoneyRow(item: J3StatListItem): boolean {
  return Boolean(item.money) || typeof item.amount === "number";
}

function moneyAmount(item: J3StatListItem): number {
  if (typeof item.amount === "number" && Number.isFinite(item.amount)) return item.amount;
  if (typeof item.value === "number" && Number.isFinite(item.value)) return item.value;
  const parsed = Number(item.value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isGroupBreak(index: number): boolean {
  if (index <= 0) return false;
  const curr = rows.value[index];
  const prev = rows.value[index - 1];
  return Boolean(curr?.group && prev?.group && curr.group !== prev.group);
}
</script>

<template>
  <section
    v-if="loading"
    class="j3-stat-list j3-stat-list--loading"
    aria-busy="true"
    data-j3-cmp="J3StatList"
    :data-j3-selectable="String(selectable)"
  >
    <J3Skeleton :lines="3" :label="loadingLabel" :selectable="selectable" />
  </section>
  <section
    v-else-if="!rows.length"
    class="j3-stat-list j3-stat-list--empty"
    data-j3-cmp="J3StatList"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">{{ empty || "No figures yet" }}</span>
      <small class="j3-fin-empty-cap">Key-value statistics appear here.</small>
    </div>
  </section>
  <section
    v-else
    class="j3-stat-list"
    data-j3-cmp="J3StatList"
    :data-j3-selectable="String(selectable)"
  >
    <header v-if="title" class="j3-stat-list-head">
      <div>
        <h2 class="j3-stat-list-heading">{{ title }}</h2>
      </div>
    </header>
    <div class="j3-sl-dl" role="list">
      <div
        v-for="(item, index) in rows"
        :key="`${item.label}-${index}`"
        :class="['j3-sl-row', { 'j3-sl-row--group-break': isGroupBreak(index) }]"
        role="listitem"
      >
        <span class="j3-sl-k">
          <span>{{ item.label }}</span>
          <small v-if="item.detail">{{ item.detail }}</small>
        </span>
        <span class="j3-sl-v">
          <J3Money
            v-if="isMoneyRow(item)"
            :amount="moneyAmount(item)"
            :currency="item.currency || 'USD'"
            size="row"
            :kind="item.kind || 'neutral'"
            :signed="Boolean(item.signed)"
            :code="Boolean(item.code)"
            :selectable="selectable"
          />
          <span v-else :class="item.tone ? `j3-sl-tone-${item.tone}` : undefined">{{ numberText(item.value) }}</span>
        </span>
      </div>
    </div>
  </section>
</template>
