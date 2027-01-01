<script setup lang="ts">
import { computed, inject, provide } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import { apiTableDefaults, type J3ApiTableProps, type J3ApiTableRow } from "../metadata/docs-kit";
import J3Code from "./J3Code.vue";
import J3Prose from "./J3Prose.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

defineOptions({ name: "J3ApiTable" });

export type { J3ApiTableProps, J3ApiTableRow } from "../metadata/docs-kit";

const props = withDefaults(defineProps<J3ApiTableProps>(), apiTableDefaults);

const parentConfig = useJ3Config();
const parentSelection = inject(selectionKey, null);
const scopedSelection = computed<J3Selectable | undefined>(() => props.selectable ?? parentSelection?.value);
provide(selectionKey, scopedSelection);
provide(
  J3_CONFIG_KEY,
  computed(() =>
    props.selectable === undefined
      ? parentConfig.value
      : resolveConfig(parentConfig.value, { selectable: props.selectable }),
  ),
);
const resolvedSelectable = useSelectable("content", () => props.selectable);

const tableLabel = computed(() => {
  const base = props.name ?? "";
  if (props.contract) return base || "Interface";
  return base ? `${base} API` : "API";
});

const safeRows = computed<readonly J3ApiTableRow[]>(() => (Array.isArray(props.rows) ? props.rows : []));

const tableDataAttrs = computed<Record<string, unknown>>(() => ({
  "data-api": props.contract ? undefined : props.name,
  "data-api-interface": props.contract ? props.name : undefined,
}));

const noteCellAttrs: Record<string, unknown> = { role: "cell" };
</script>

<template>
  <J3ScrollArea
    horizontal
    class="j3-api-table-rail"
    :label="tableLabel"
    data-j3-cmp="J3ApiTable"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
  >
    <div
      class="j3-api-table"
      role="table"
      :aria-label="tableLabel"
      v-bind="tableDataAttrs"
    >
      <header class="j3-api-table-head" role="row">
        <span role="columnheader">Name</span>
        <span role="columnheader">{{ contract ? "Type" : "Type and default" }}</span>
        <span role="columnheader">Description</span>
      </header>
      <div
        v-for="(row, index) in safeRows"
        :key="`${index}:${row[0]}`"
        class="j3-api-table-row"
        role="row"
      >
        <span class="j3-api-table-name" role="cell">
          <J3Code inline :text="row[0]" :selectable="scopedSelection" />
        </span>
        <span class="j3-api-table-type" role="cell">{{ row[1] }}</span>
        <J3Prose as="div" class="j3-api-table-note" :selectable="scopedSelection" v-bind="noteCellAttrs">{{ row[2] || "" }}</J3Prose>
      </div>
    </div>
  </J3ScrollArea>
</template>
