<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { useSelectable } from "../config";
import { textareaDefaults, textareaHeight, type J3TextareaEvents, type J3TextareaProps } from "../metadata/text-field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { useTextModel } from "../primitives/text-model";
import { vJ3Scroll } from "../scroll";

export type { J3TextareaProps } from "../metadata/text-field";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3TextareaProps>(), textareaDefaults);
const emit = defineEmits<J3TextareaEvents>();
defineSlots<Record<never, never>>();
const selectable = useSelectable("content", () => props.selectable);
const wiring = useFieldControl(props, "J3Textarea");
const attrs = useControlAttrs();
const area = useTemplateRef<HTMLTextAreaElement>("area");
// Exactly rows lines show; longer text scrolls inside the presentational viewport under the kit's own bar (v-j3-scroll).
const height = computed(() => `${textareaHeight(props.rows)}px`);

const { value, onInput, onChange, resetDraft, normalize } = useTextModel(props);
function keydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !event.isComposing) {
    emit("submit", normalize((event.currentTarget as HTMLTextAreaElement).value));
  }
}

defineExpose({ focus: () => area.value?.focus() });
</script>

<template>
  <div
    class="j3-textarea"
    data-j3-cmp="J3Textarea"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <label v-if="!wiring.inField && label" class="j3-textarea-label" :for="wiring.id">{{ label }}</label>
    <div
      :class="['j3-textarea-box', {
        'j3-textarea-box--invalid': wiring.invalid,
        'j3-textarea-box--readonly': readonly,
        'j3-textarea-box--disabled': wiring.disabled,
      }]"
      :style="{ '--j3-textarea-height': height }"
    >
      <div v-j3-scroll class="j3-textarea-viewport">
        <textarea
          ref="area"
          class="j3-textarea-input"
          v-bind="attrs.control.value"
          :id="wiring.id"
          :rows="rows"
          :value="value"
          :lang="lang"
          :maxlength="maxLength"
          :placeholder="placeholder"
          :readonly="readonly"
          :disabled="wiring.disabled"
          :required="wiring.required || undefined"
          :aria-invalid="wiring.invalid || undefined"
          :aria-describedby="wiring.describedBy"
          :autocomplete="autocomplete"
          :name="name"
          :inputmode="inputmode"
          @input="onInput"
          @change="onChange"
          @blur="resetDraft"
          @keydown="keydown"
        ></textarea>
      </div>
    </div>
    <span v-if="error" :id="wiring.errorId" class="j3-textarea-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
