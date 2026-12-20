<script setup lang="ts">
import { computed, useModel, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import { numberText } from "../metadata/number-field";
import { searchFieldDefaults, type J3SearchFieldEvents, type J3SearchFieldProps } from "../metadata/search-field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import J3Icon from "./J3Icon.vue";

export type { J3SearchFieldProps } from "../metadata/search-field";

// v1.38 draws J3SearchField as its J3TextField with search and count (fields.js, ui.js). The kit does the same: the root
// is also a .j3-text-field and every part takes J3TextField's class, so J3TextField's look applies as it is, and the
// .j3-search-field block adds only what v1.38's search field draws differently (the lens, the count, the hidden label,
// the 34 px box at rest and its hover frame).
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3SearchFieldProps>(), searchFieldDefaults);
const emit = defineEmits<J3SearchFieldEvents>();
defineSlots<Record<never, never>>();
const selectable = useSelectable("content", () => props.selectable);
const wiring = useFieldControl(props, "J3SearchField");
const attrs = useControlAttrs();
const input = useTemplateRef<HTMLInputElement>("input");

// v-model as defineModel does it: a bound value follows the parent, an unbound one keeps its own.
const model = useModel(props, "modelValue");
const value = computed(() => model.value ?? "");
const clearable = computed(() => Boolean(value.value) && !props.readonly && !wiring.value.disabled);
const counted = computed(() => props.count != null && Number.isFinite(props.count));
const plural = new Intl.PluralRules("en");
const countWords = computed(() => `${numberText(props.count!)} ${plural.select(props.count!) === "one" ? "result" : "results"}`);

function update(next: string) {
  model.value = next;
}
function clear() {
  update("");
  input.value?.focus();
}
// Enter asks for the query (v1.38). Escape empties a query that can change and stops there, so a first Escape inside a
// dialog clears the search and only a second one closes the dialog; with nothing to clear it passes on.
function key(event: KeyboardEvent) {
  if (event.isComposing) return;
  if (event.key === "Enter") emit("search", value.value);
  else if (event.key === "Escape" && clearable.value) {
    event.preventDefault();
    event.stopPropagation();
    update("");
  }
}

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <div
    class="j3-text-field j3-search-field"
    data-j3-cmp="J3SearchField"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <label v-if="!wiring.inField && label" class="j3-text-field-label j3-search-field-label" :for="wiring.id">{{ label }}</label>
    <div
      :class="['j3-text-field-box', 'j3-text-field-box--action', {
        'j3-text-field-box--invalid': wiring.invalid,
        'j3-text-field-box--readonly': readonly,
        'j3-text-field-box--disabled': wiring.disabled,
      }]"
      :aria-busy="loading || undefined"
    >
      <J3Icon class="j3-search-field-lens" name="search" :size="18" />
      <input
        ref="input"
        class="j3-text-field-input"
        inputmode="search"
        enterkeyhint="search"
        v-bind="attrs.control.value"
        :id="wiring.id"
        type="text"
        :value="value"
        :placeholder="placeholder"
        :readonly="readonly"
        :disabled="wiring.disabled"
        :required="wiring.required || undefined"
        :aria-invalid="wiring.invalid || undefined"
        :aria-describedby="wiring.describedBy"
        @input="update(($event.target as HTMLInputElement).value)"
        @keydown="key"
      />
      <span v-if="loading" class="j3-text-field-busy" role="status" aria-label="Checking"></span>
      <span v-if="counted" class="j3-search-field-count"><span aria-hidden="true">{{ numberText(count!) }}</span><span class="j3-search-field-hidden">{{ countWords }}</span></span>
      <button
        v-if="clearable"
        type="button"
        class="j3-text-field-clear"
        :id="`${wiring.id}-clear`"
        :aria-label="wiring.labelId ? 'Clear' : `Clear ${label ?? ''}`.trim()"
        :aria-labelledby="wiring.labelId ? `${wiring.id}-clear ${wiring.labelId}` : undefined"
        @click="clear"
      >
        <J3Icon class="j3-search-field-glyph" name="close" :size="18" />
      </button>
    </div>
    <span v-if="error" :id="wiring.errorId" class="j3-text-field-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
