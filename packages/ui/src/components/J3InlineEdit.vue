<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, useModel, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  inlineEditDefaults,
  type J3InlineEditEvents,
  type J3InlineEditProps,
} from "../metadata/inline-edit";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import J3Button from "./J3Button.vue";
import J3Chip from "./J3Chip.vue";
import J3TextField from "./J3TextField.vue";
import J3Tooltip from "./J3Tooltip.vue";

export type { J3InlineEditEvents, J3InlineEditMethods, J3InlineEditProps } from "../metadata/inline-edit";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3InlineEditProps>(), inlineEditDefaults);
const emit = defineEmits<J3InlineEditEvents>();

const selectable = useSelectable("content", () => props.selectable);
// One control per J3Field (#211), sharing field-control.ts wiring with J3TextField.
const wiring = useFieldControl(props, "J3InlineEdit");
const attrs = useControlAttrs();
const rawAttrs = useAttrs();
const externalDescribedBy = computed(() =>
  typeof rawAttrs["aria-describedby"] === "string" ? rawAttrs["aria-describedby"] : undefined);
const model = useModel(props, "modelValue");
const currentValue = computed(() => model.value ?? "");
const locked = computed(() => wiring.value.disabled || props.readonly);

const ownEditing = ref(false);
const isEditing = computed(() => !locked.value && (props.editing ?? ownEditing.value));
const draft = ref(currentValue.value);

const root = useTemplateRef<HTMLElement>("root");
const opener = useTemplateRef<{ focus(): void }>("opener");
const input = useTemplateRef<{ focus(): void }>("input");
let pendingFocus: "input" | "opener" | null = null;
let pendingRenderFocus: "input" | "opener" | null = null;

function isFocusInside(): boolean {
  if (typeof document === "undefined" || !root.value || !document.activeElement) return false;
  return root.value.contains(document.activeElement);
}

function isFocusOutside(): boolean {
  if (typeof document === "undefined" || !root.value) return false;
  const active = document.activeElement;
  return Boolean(active && active !== document.body && active !== document.documentElement && !root.value.contains(active));
}

function onOutsideInteraction(event: Event) {
  const target = event.target;
  if (!(target instanceof Node) || !root.value?.contains(target)) {
    clearPendingFocus();
  }
}

function clearPendingFocus() {
  pendingFocus = null;
  if (typeof document !== "undefined") {
    document.removeEventListener("focusin", onOutsideInteraction, true);
    document.removeEventListener("pointerdown", onOutsideInteraction, true);
  }
}

function armPendingFocus(target: "input" | "opener") {
  pendingFocus = target;
  if (typeof document !== "undefined") {
    document.addEventListener("focusin", onOutsideInteraction, true);
    document.addEventListener("pointerdown", onOutsideInteraction, true);
  }
}

onBeforeUnmount(clearPendingFocus);

watch(isEditing, active => {
  if (active) draft.value = currentValue.value;
  const target = active ? "input" : "opener";
  // Before Vue unmounts the old branch, preserve focus if it was inside or armed by an action without moving outside.
  pendingRenderFocus = isFocusInside() || (pendingFocus === target && !isFocusOutside()) ? target : null;
  clearPendingFocus();
}, { flush: "pre" });

watch(isEditing, active => {
  const target = pendingRenderFocus;
  pendingRenderFocus = null;
  if (active && target === "input") input.value?.focus();
  else if (!active && target === "opener" && !locked.value) opener.value?.focus();
}, { flush: "post" });

watch(locked, isLocked => {
  if (!isLocked) return;
  if (ownEditing.value || props.editing) {
    ownEditing.value = false;
    emit("update:editing", false);
  }
});

const problem = computed(() => {
  if (wiring.value.required && !draft.value.trim()) return "Enter a value.";
  if (props.maxLength != null && draft.value.length > props.maxLength) {
    return `Use at most ${props.maxLength} ${props.maxLength === 1 ? "character" : "characters"}.`;
  }
  return "";
});

function startEdit() {
  if (locked.value) return;
  draft.value = currentValue.value;
  armPendingFocus("input");
  ownEditing.value = true;
  emit("update:editing", true);
}

function finish(save: boolean) {
  if (save && problem.value) return;
  if (save) {
    model.value = draft.value;
    emit("save", draft.value);
  } else {
    emit("cancel");
  }
  armPendingFocus("opener");
  ownEditing.value = false;
  emit("update:editing", false);
}

function invokeAttrHandler<E extends Event>(handler: unknown, event: E) {
  if (typeof handler === "function") handler(event);
  else if (Array.isArray(handler)) {
    for (const fn of handler) if (typeof fn === "function") fn(event);
  }
}

function onInputKeydown(event: KeyboardEvent) {
  invokeAttrHandler(attrs.control.value.onKeydown, event);
  if (event.defaultPrevented || event.isComposing) return;
  if (event.key === "Enter") {
    event.preventDefault();
    event.stopPropagation();
    finish(true);
  }
}

function onRootKeydown(event: KeyboardEvent) {
  if (!isEditing.value || event.defaultPrevented || event.isComposing) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    finish(false);
  }
}

defineExpose({
  focus: () => (isEditing.value ? input.value?.focus() : opener.value?.focus()),
});
</script>

<template>
  <div
    ref="root"
    :class="['j3-inline-edit', {
      'j3-inline-edit--editing': isEditing,
      'j3-inline-edit--invalid': !isEditing && wiring.invalid,
    }]"
    data-j3-cmp="J3InlineEdit"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
    @keydown="onRootKeydown"
  >
    <J3Tooltip v-if="origin" class="j3-inline-edit-origin-tip" :text="origin">
      <J3Chip class="j3-inline-edit-origin"><span class="j3-inline-edit-origin-text">{{ origin }}</span></J3Chip>
    </J3Tooltip>
    <template v-if="isEditing">
      <J3TextField
        ref="input"
        class="j3-inline-edit-field"
        v-model="draft"
        v-bind="{
          ...attrs.control.value,
          id: wiring.inField ? undefined : wiring.id,
          lang,
          'aria-describedby': externalDescribedBy,
          onKeydown: onInputKeydown,
        }"
        :label="wiring.inField ? undefined : (label || origin || 'Value')"
        :placeholder="placeholder"
        :error="problem || error"
        :required="wiring.required"
        :name="name"
        :autocomplete="autocomplete"
        :selectable="selectable"
      />
      <div class="j3-inline-edit-actions">
        <J3Button
          class="j3-inline-edit-save"
          variant="primary"
          :disabled="Boolean(problem)"
          @click="finish(true)"
        >Save</J3Button>
        <J3Button
          class="j3-inline-edit-cancel"
          variant="secondary"
          @click="finish(false)"
        >Cancel</J3Button>
      </div>
    </template>
    <template v-else>
      <J3Button
        ref="opener"
        class="j3-inline-edit-trigger"
        variant="tertiary"
        icon="edit"
        :selectable="selectable"
        v-bind="{
          ...attrs.control.value,
          id: wiring.id,
          lang,
          'aria-invalid': wiring.invalid || undefined,
          'aria-describedby': wiring.describedBy,
        }"
        :disabled="locked"
        @click="startEdit"
      ><span class="j3-inline-edit-value">{{ currentValue || placeholder || "Edit" }}</span></J3Button>
      <span
        v-if="error"
        :id="wiring.errorId"
        class="j3-inline-edit-error"
        role="alert"
      ><span aria-hidden="true">× </span>{{ error }}</span>
    </template>
  </div>
</template>
