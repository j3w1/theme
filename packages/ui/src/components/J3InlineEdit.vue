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
// While editing, its J3TextField is the field's control, so the two share one claim (#224).
const wiring = useFieldControl(props, "J3InlineEdit", { share: true });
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
let outsideTargets: Array<Document | ShadowRoot> = [];

function ancestorRoots(node: Element | null): Array<Document | ShadowRoot> {
  const roots = new Set<Document | ShadowRoot>();
  let current: Element | null = node;
  while (current) {
    const rootNode = current.getRootNode();
    if (rootNode && "activeElement" in rootNode) {
      roots.add(rootNode as Document | ShadowRoot);
    }
    const shadow = rootNode && rootNode.nodeType === 11 && "host" in rootNode
      ? (rootNode as ShadowRoot)
      : null;
    current = current.assignedSlot ?? current.parentElement ?? shadow?.host ?? null;
  }
  const doc = node?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
  if (doc) roots.add(doc);
  return [...roots];
}

function deepestActiveElement(): Element | null {
  const node = root.value;
  const doc = node?.ownerDocument ?? (typeof document !== "undefined" ? document : null);
  let active: Element | null = doc?.activeElement ?? null;
  const rootNode = node?.getRootNode();
  if (rootNode && "activeElement" in rootNode) {
    const localActive = (rootNode as Document | ShadowRoot).activeElement;
    if (localActive) active = localActive;
  }
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

function isFocusInside(): boolean {
  const active = deepestActiveElement();
  return Boolean(root.value && active && root.value.contains(active));
}

function isFocusOutside(): boolean {
  const node = root.value;
  if (!node) return false;
  const active = deepestActiveElement();
  const doc = node.ownerDocument ?? (typeof document !== "undefined" ? document : null);
  return Boolean(active && active !== doc?.body && active !== doc?.documentElement && !node.contains(active));
}

function isEventInsideRoot(event: Event): boolean {
  if (!root.value) return false;
  if (typeof event.composedPath === "function") {
    const path = event.composedPath();
    if (path.length) return path.includes(root.value);
  }
  return typeof Node !== "undefined" && event.target instanceof Node && root.value.contains(event.target);
}

function onOutsideInteraction(event: Event) {
  if (!isEventInsideRoot(event)) {
    clearPendingFocus();
    pendingRenderFocus = null;
  }
}

function stopListeningOutside() {
  for (const target of outsideTargets) {
    target.removeEventListener("focusin", onOutsideInteraction, true);
    target.removeEventListener("pointerdown", onOutsideInteraction, true);
  }
  outsideTargets = [];
}

function listenOutside() {
  stopListeningOutside();
  outsideTargets = ancestorRoots(root.value);
  for (const target of outsideTargets) {
    target.addEventListener("focusin", onOutsideInteraction, true);
    target.addEventListener("pointerdown", onOutsideInteraction, true);
  }
}

function clearPendingFocus() {
  pendingFocus = null;
  stopListeningOutside();
}

function armPendingFocus(target: "input" | "opener") {
  pendingFocus = target;
  listenOutside();
}

onBeforeUnmount(() => {
  pendingRenderFocus = null;
  clearPendingFocus();
});

watch(isEditing, active => {
  if (active) draft.value = currentValue.value;
  const target = active ? "input" : "opener";
  // Before Vue unmounts the old branch, capture whether focus was inside (including shadow roots) or armed by an action.
  const shouldMove = isFocusInside() || (pendingFocus === target && !isFocusOutside());
  pendingFocus = null;
  pendingRenderFocus = shouldMove ? target : null;
  if (shouldMove) listenOutside();
  else stopListeningOutside();
}, { flush: "pre" });

watch(isEditing, active => {
  const target = pendingRenderFocus;
  pendingRenderFocus = null;
  stopListeningOutside();
  // Recheck outside focus after the patch so a same-update sibling focus handoff is never overridden.
  if (!target || isFocusOutside()) return;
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
          enterkeyhint: 'done',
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
