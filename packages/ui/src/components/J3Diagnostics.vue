<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import {
  diagnosticGlyph,
  diagnosticLocation,
  diagnosticMessage,
  diagnosticsDefaults,
  diagnosticSummary,
  resolveDiagnosticState,
  type J3DiagnosticsEvents,
  type J3DiagnosticsProps,
  type J3DiagnosticsSlots,
} from "../metadata/diagnostics";

defineOptions({ name: "J3Diagnostics" });

export type {
  J3DiagnosticItem,
  J3DiagnosticsEvents,
  J3DiagnosticsProps,
  J3DiagnosticsSlots,
  J3DiagnosticState,
} from "../metadata/diagnostics";

const props = withDefaults(defineProps<J3DiagnosticsProps>(), diagnosticsDefaults);
const emit = defineEmits<J3DiagnosticsEvents>();
const slots = defineSlots<J3DiagnosticsSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const list = computed(() => props.items ?? []);
const summary = computed(() => diagnosticSummary(list.value));
</script>

<template>
  <section
    class="j3-diagnostics"
    data-j3-cmp="J3Diagnostics"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <header class="j3-diagnostics-header">
      Problems<small class="j3-diagnostics-summary">{{ summary }}</small>
    </header>
    <div v-if="list.length" class="j3-diagnostics-rows" role="list">
      <template v-for="(item, index) in list" :key="item.id ?? index">
        <slot v-if="slots.item" name="item" :item="item" :index="index" />
        <button
          v-else
          type="button"
          role="listitem"
          :class="['j3-diagnostics-row', `j3-diagnostics-row--${resolveDiagnosticState(item.state)}`]"
          @click="emit('select', item)"
        >
          <span class="j3-diagnostics-glyph" aria-hidden="true">{{ diagnosticGlyph(item.state) }}</span>
          <span class="j3-diagnostics-msg"><b v-if="resolveDiagnosticState(item.state) === 'warning'">warning </b>{{ diagnosticMessage(item) }}</span>
          <span class="j3-diagnostics-file">{{ diagnosticLocation(item) }}</span>
        </button>
      </template>
    </div>
    <div v-else class="j3-diagnostics-clean" role="status" aria-live="polite">
      <span class="j3-diagnostics-glyph j3-diagnostics-glyph--ok" aria-hidden="true">✓</span>0 problems
    </div>
  </section>
</template>
