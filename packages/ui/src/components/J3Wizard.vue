<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { wizardDefaults, type J3WizardEvents, type J3WizardProps, type J3WizardSlots, type J3WizardStep } from "../metadata/wizard";
import J3Button from "./J3Button.vue";

export type { J3WizardProps, J3WizardStep } from "../metadata/wizard";

const props = withDefaults(defineProps<J3WizardProps>(), wizardDefaults);
const emit = defineEmits<J3WizardEvents>();
defineSlots<J3WizardSlots>();
const selectable = useSelectable("content", () => props.selectable);
const current = computed(() => props.steps[props.modelValue]);
const hasNext = computed(() => props.modelValue + 1 < props.steps.length);
const forwardLabel = computed(() => hasNext.value ? props.nextLabel : props.finishLabel);

function label(step: J3WizardStep) {
  return typeof step === "object" ? step.label ?? step.title ?? step.name ?? String(step) : String(step);
}

// The parent can validate a proposed index before updating the model. Keep the same button focused on step changes.
function forward() {
  if (hasNext.value) emit("update:modelValue", props.modelValue + 1);
  else emit("finish");
}
</script>

<template>
  <section class="j3-wizard" data-j3-cmp="J3Wizard" :data-j3-selectable="String(selectable)">
    <ol class="j3-wizard-steps">
      <template v-for="(step, index) in steps" :key="index">
        <li v-if="index" class="j3-wizard-line" aria-hidden="true" />
        <li class="j3-wizard-step" :class="{ 'j3-wizard-step--done': index < modelValue }" :aria-current="index === modelValue ? 'step' : undefined">
          <span class="j3-wizard-mark" aria-hidden="true">{{ index < modelValue ? '✓' : index === modelValue ? '●' : '○' }}</span>
          <span>{{ index + 1 }}. {{ label(step) }}</span>
          <span v-if="index < modelValue" class="j3-wizard-sr"> (done)</span>
        </li>
      </template>
    </ol>
    <!-- v1.38 marks the current item but has no live announcement. Announce just the active step and busy action. -->
    <span class="j3-wizard-sr" aria-live="polite" aria-atomic="true">
      <template v-if="current !== undefined">Step {{ modelValue + 1 }} of {{ steps.length }}: {{ label(current) }}</template>
      <template v-if="busy && !disabled"> {{ forwardLabel }} in progress</template>
    </span>
    <div class="j3-wizard-body"><slot :index="modelValue" :step="current" /></div>
    <div class="j3-wizard-actions">
      <J3Button variant="tertiary" :disabled="!modelValue || busy" @click="emit('update:modelValue', modelValue - 1)">{{ backLabel }}</J3Button>
      <span class="j3-wizard-gap" />
      <slot name="actions" />
      <J3Button variant="primary" :disabled="disabled" :loading="busy" @click="forward">{{ forwardLabel }}</J3Button>
    </div>
  </section>
</template>
