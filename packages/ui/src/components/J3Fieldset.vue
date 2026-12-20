<script setup lang="ts">
import { useSelectable } from "../config";
import { fieldsetDefaults, type J3FieldsetProps } from "../metadata/field";
import { provideFieldset } from "../primitives/field";

export type { J3FieldsetProps } from "../metadata/field";

const props = withDefaults(defineProps<J3FieldsetProps>(), fieldsetDefaults);
defineSlots<{ default?(): unknown }>();
const selectable = useSelectable("content", () => props.selectable);
// The native disabled attribute disables every form control inside; the J3Fields inside learn it from here.
provideFieldset(() => props.disabled);
</script>

<template>
  <fieldset class="j3-fieldset" data-j3-cmp="J3Fieldset" :data-j3-selectable="String(selectable)" :disabled="disabled">
    <legend class="j3-fieldset-legend">{{ legend }}</legend>
    <slot />
  </fieldset>
</template>
