<script setup lang="ts">
import { computed, provide, type ComponentPublicInstance } from "vue";
import { provideField } from "./field";
import { embeddedScroll } from "./scroll-bar";
import J3SearchField from "../components/J3SearchField.vue";
import { numberText } from "./money";
import type { useChooser } from "./chooser";
import type { FieldControlWiring } from "./field-control";
import type { J3SelectSlots } from "../metadata/select";
import J3Icon from "../components/J3Icon.vue";
import J3Kbd from "../components/J3Kbd.vue";
import J3Match from "../components/J3Match.vue";
import J3ScrollArea from "../components/J3ScrollArea.vue";

type Chooser = ReturnType<typeof useChooser>;
type Row = Chooser["rows"]["value"][number];
const props = defineProps<{
  chooser: Chooser;
  wiring: FieldControlWiring;
  listId: string;
  label?: string;
  labelId?: string;
  selectable: boolean | "all";
  multiple?: boolean;
  canClear?: boolean;
  clear?: () => void;
  pick: (row: Row) => void;
}>();
defineSlots<Pick<J3SelectSlots, "option">>();
// The sheet search has its own label and id, independent of the trigger's J3Field.
provideField(null);
// The options are the list's Tab stop, so its scroller is not one between the filter and them.
provide(embeddedScroll, true);
const { coarse, searchable, query, filter, rows, current, hasOptions, rowKey, chosen, highlight, optionKey, filterKey } = props.chooser;
const hasOptionIcon = computed(() => !props.multiple && rows.value.some(row => !row.divider && typeof row.item === "object" && Boolean(row.item.icon)));

function bindSheetFilter(el: Element | ComponentPublicInstance | null) {
  filter.value = el instanceof HTMLElement ? el.querySelector("input") : null;
}

function onSheetKey(event: KeyboardEvent) {
  if (event.target === filter.value) filterKey(event, props.pick);
}

function onKey(event: KeyboardEvent, row: Row) {
  // Reserve Space on a multi option for native button activation, even with a filter.
  if (props.multiple && event.key === " ") return;
  optionKey(event, row);
}
</script>

<template>
  <div v-if="searchable" class="j3-select-search">
    <div
      v-if="coarse" :ref="bindSheetFilter"
      class="j3-select-sheet-filter" @keydown="onSheetKey"
    >
      <J3SearchField
        v-model="query" label="Filter options" :aria-controls="listId" autocomplete="off"
        :placeholder="multiple ? 'Filter ' + (label || 'options').toLowerCase() : undefined"
        :count="multiple ? undefined : rows.length" :selectable="selectable"
      />
    </div>
    <div v-else class="j3-select-filter">
      <J3Icon name="search" :size="multiple ? 16 : 14" />
      <input
        ref="filter" v-model="query" type="text" :placeholder="multiple ? 'Filter ' + (label || 'options').toLowerCase() : undefined"
        aria-label="Filter options" :aria-controls="listId"
        autocomplete="off" @keydown="filterKey($event, pick)"
      />
      <span v-if="!multiple" role="status">{{ numberText(rows.length) }}</span>
      <button v-if="query" type="button" aria-label="Clear filter" @click="query = ''; filter?.focus()">
        <J3Icon name="close" :size="14" />
      </button>
    </div>
    <button v-if="multiple" type="button" class="j3-multiselect-clear" :disabled="!canClear" @click="clear">Clear</button>
  </div>
  <J3ScrollArea :label="label || 'Options'">
    <div
      v-if="multiple || hasOptions" :id="listId" :ref="chooser.list" role="listbox" :aria-multiselectable="multiple || undefined" :aria-label="label || 'Options'" :aria-labelledby="labelId"
      :aria-required="wiring.required || undefined" :aria-invalid="wiring.invalid || undefined"
    >
      <!-- A separator never stands alone in the listbox: with no option there is no row at all. -->
      <template v-for="(row, index) in hasOptions ? rows : []" :key="rowKey(row, index)">
        <div v-if="row.divider" role="separator" class="j3-select-divider"></div>
        <button
          v-else type="button" role="option" class="j3-select-option" :disabled="row.disabled"
          :aria-selected="chosen(row)" :aria-label="searchable ? row.text : undefined"
          :tabindex="row === current ? 0 : -1" @click="pick(row)" @keydown="onKey($event, row)"
        >
          <span v-if="multiple" class="j3-select-tick j3-multiselect-box" aria-hidden="true">
            <J3Icon v-if="chosen(row)" name="check" :size="14" />
          </span>
          <span v-else-if="hasOptionIcon" class="j3-select-tick" aria-hidden="true">
            <J3Icon v-if="typeof row.item === 'object' && row.item.icon" :name="row.item.icon" :size="14" />
          </span>
          <slot name="option" :option="row.item" :selected="chosen(row)" :query="query" :highlight="highlight">
            <J3Match class="j3-select-text" :text="row.text" :query="query" :selectable="selectable" />
          </slot>
          <small v-if="row.count != null">{{ numberText(row.count) }}</small>
          <span v-if="row.keys" class="j3-select-keys"><J3Kbd v-for="key in row.keys" :key="key">{{ key }}</J3Kbd></span>
        </button>
      </template>
    </div>
    <span v-if="!hasOptions" :id="multiple ? undefined : listId" role="status">No matches</span>
  </J3ScrollArea>
</template>
