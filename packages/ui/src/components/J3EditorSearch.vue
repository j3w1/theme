<script setup lang="ts">
import { computed, ref, useId, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  EDITOR_SEARCH_MODES,
  editorSearchDefaults,
  formatSearchCount,
  normalizeSearchModes,
  type J3EditorSearchEvents,
  type J3EditorSearchMethods,
  type J3EditorSearchMode,
  type J3EditorSearchProps,
  type J3EditorSearchSlots,
} from "../metadata/editor-search";
import J3Button from "./J3Button.vue";
import J3TextField from "./J3TextField.vue";

defineOptions({ name: "J3EditorSearch" });

export type {
  J3EditorSearchEvents,
  J3EditorSearchMethods,
  J3EditorSearchMode,
  J3EditorSearchProps,
  J3EditorSearchSlots,
} from "../metadata/editor-search";

const props = withDefaults(defineProps<J3EditorSearchProps>(), editorSearchDefaults);
const emit = defineEmits<J3EditorSearchEvents>();
defineSlots<J3EditorSearchSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const replaceRowId = useId();
const findField = useTemplateRef<InstanceType<typeof J3TextField>>("findField");

const localModes = ref<J3EditorSearchMode[]>(normalizeSearchModes(props.modes));
const openLocal = ref<boolean>(Boolean(props.replaceOpen));
const replaceLocal = ref<string>(props.replaceText ?? "");

watch(() => props.modes, (next) => {
  localModes.value = normalizeSearchModes(next);
});
watch(() => props.replaceOpen, (next) => {
  openLocal.value = Boolean(next);
});
watch(() => props.replaceText, (next) => {
  replaceLocal.value = next ?? "";
});

const summary = computed(() => formatSearchCount(props.modelValue, props.count, props.index, Boolean(props.incomplete)));

function toggleReplace(): void {
  const next = !openLocal.value;
  openLocal.value = next;
  emit("update:replaceOpen", next);
}

function onQueryUpdate(value: string): void {
  emit("update:modelValue", value);
}

function onReplaceUpdate(value: string): void {
  replaceLocal.value = value;
  emit("update:replaceText", value);
}

function toggleMode(mode: J3EditorSearchMode): void {
  const next = localModes.value.includes(mode)
    ? localModes.value.filter((item) => item !== mode)
    : [...localModes.value, mode];
  localModes.value = next;
  emit("options", next);
}

function onFindKeydown(event: KeyboardEvent): void {
  if (event.isComposing) return;
  if (event.key === "Escape") {
    event.stopPropagation();
    emit("close");
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    if (event.shiftKey) emit("previous");
    else emit("next");
  }
}

function onReplaceKeydown(event: KeyboardEvent): void {
  if (event.isComposing) return;
  if (event.key === "Escape") {
    event.stopPropagation();
    emit("close");
    return;
  }
  if (event.key === "Enter" && !props.readonly && summary.value.total > 0) {
    event.preventDefault();
    emit("replace", replaceLocal.value);
  }
}

// Forward native keydown listeners and the Enter key's label to J3TextField's <input> under vue-tsc strictTemplates.
const findKeyAttrs: Record<string, unknown> = { enterkeyhint: "search", onKeydown: onFindKeydown };
const replaceKeyAttrs: Record<string, unknown> = { enterkeyhint: "done", onKeydown: onReplaceKeydown };

defineExpose<J3EditorSearchMethods>({
  focus: () => findField.value?.focus(),
});
</script>

<template>
  <div
    :class="['j3-editor-search', {
      'j3-editor-search--open': openLocal,
      'j3-editor-search--empty': summary.none,
    }]"
    data-j3-cmp="J3EditorSearch"
    :data-j3-selectable="String(selectable)"
  >
    <button
      type="button"
      class="j3-editor-search-toggle"
      :aria-expanded="openLocal"
      :aria-controls="openLocal ? replaceRowId : undefined"
      :aria-label="openLocal ? 'Hide replace' : 'Show replace'"
      @click="toggleReplace"
    >{{ openLocal ? "▼" : "▶" }}</button>
    <div class="j3-editor-search-rows">
      <div class="j3-editor-search-row">
        <J3TextField
          ref="findField"
          class="j3-editor-search-field"
          label="Find"
          placeholder="Find"
          :model-value="modelValue"
          v-bind="findKeyAttrs"
          @update:model-value="onQueryUpdate"
        />
        <J3Button
          v-for="mode in EDITOR_SEARCH_MODES"
          :key="mode.id"
          variant="tertiary"
          class="j3-editor-search-mode"
          :aria-label="mode.label"
          :aria-pressed="localModes.includes(mode.id)"
          :selectable="false"
          @click="toggleMode(mode.id)"
        >{{ mode.id }}</J3Button>
        <small
          :class="['j3-editor-search-count', { 'j3-editor-search-count--none': summary.none }]"
          aria-live="polite"
        >{{ summary.text }}</small>
        <J3Button
          variant="tertiary"
          class="j3-editor-search-nav"
          aria-label="Previous match"
          :disabled="!summary.total"
          :selectable="false"
          @click="emit('previous')"
        >↑</J3Button>
        <J3Button
          variant="tertiary"
          class="j3-editor-search-nav"
          aria-label="Next match"
          :disabled="!summary.total"
          :selectable="false"
          @click="emit('next')"
        >↓</J3Button>
        <J3Button
          variant="tertiary"
          icon="close"
          class="j3-editor-search-close"
          aria-label="Close search"
          :selectable="false"
          @click="emit('close')"
        />
      </div>
      <div
        v-if="openLocal"
        :id="replaceRowId"
        class="j3-editor-search-row j3-editor-search-replace-row"
      >
        <J3TextField
          class="j3-editor-search-field"
          label="Replace"
          placeholder="Replace"
          :model-value="replaceLocal"
          :readonly="readonly"
          v-bind="replaceKeyAttrs"
          @update:model-value="onReplaceUpdate"
        />
        <J3Button
          variant="tertiary"
          class="j3-editor-search-action j3-editor-search-replace"
          :disabled="readonly || !summary.total"
          :selectable="false"
          @click="emit('replace', replaceLocal)"
        >Replace</J3Button>
        <J3Button
          variant="tertiary"
          class="j3-editor-search-action j3-editor-search-replace-all"
          :disabled="readonly || !summary.total || incomplete"
          :selectable="false"
          @click="emit('replace-all', replaceLocal)"
        >All</J3Button>
      </div>
    </div>
  </div>
</template>
