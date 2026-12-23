<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, provide, ref, useTemplateRef, watch } from "vue";
import { selectionKey, useSelectable } from "../config";
import {
  COMPOSER_STATE_LABELS,
  composerDefaults,
  type J3ComposerEvents,
  type J3ComposerProps,
  type J3ComposerSlots,
} from "../metadata/composer";
import { embeddedScroll } from "../primitives/scroll-bar";
import { useTextModel } from "../primitives/text-model";
import J3Button from "./J3Button.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

export type {
  J3ComposerEvents,
  J3ComposerMethods,
  J3ComposerProps,
  J3ComposerSlots,
  J3ComposerState,
} from "../metadata/composer";

const props = withDefaults(defineProps<J3ComposerProps>(), composerDefaults);
const emit = defineEmits<J3ComposerEvents>();
defineSlots<J3ComposerSlots>();

const selectable = useSelectable("content", () => props.selectable);
provide(selectionKey, selectable);
provide(embeddedScroll, true);

const area = useTemplateRef<HTMLTextAreaElement>("area");
const { model, value, onInput, onChange, resetDraft, normalize } = useTextModel(props);

const resolvedLabel = computed(() => props.label || "Message");
const resolvedPlaceholder = computed(() => props.placeholder || "Message");
const stateLabel = computed(() =>
  props.state && Object.hasOwn(COMPOSER_STATE_LABELS, props.state) ? COMPOSER_STATE_LABELS[props.state] : props.state ?? "",
);

const isTyping = computed(() => Boolean(value.value.trim()) || props.loading);
const showMic = computed(() => Boolean(props.voice && !isTyping.value));
const isLocked = computed(() => Boolean(props.disabled || props.readonly));

const voiceIcon = () =>
  h(
    "svg",
    {
      class: "j3-composer-mic-glyph",
      width: "20",
      height: "20",
      viewBox: "0 0 16 16",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.35",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false",
    },
    [
      h("path", { d: "M8 2.5a1.75 1.75 0 0 1 1.75 1.75v3.5a1.75 1.75 0 0 1-3.5 0v-3.5A1.75 1.75 0 0 1 8 2.5z" }),
      h("path", { d: "M4.5 7.5a3.5 3.5 0 0 0 7 0M8 11v2.5M6 13.5h4" }),
    ],
  );

function supportsFieldSizing(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("field-sizing", "content");
}

function syncHeight(): void {
  const el = area.value;
  if (!el || supportsFieldSizing()) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

watch(value, () => {
  void nextTick(syncHeight);
});
let resize: ResizeObserver | undefined;
onMounted(() => {
  syncHeight();
  if (!area.value || supportsFieldSizing() || typeof ResizeObserver === "undefined") return;
  let width = -1;
  resize = new ResizeObserver(([entry]) => {
    if (!entry || entry.contentRect.width === width) return;
    width = entry.contentRect.width;
    syncHeight();
  });
  resize.observe(area.value);
});
onBeforeUnmount(() => resize?.disconnect());

const composing = ref(false);
const submitted = ref<string>();
let submitting = false;
// An edit under a lazy model that no change event has committed yet.
let uncommitted = false;
// The model value that edit started from: a draft never overwrites a value the app has set since.
let editBase: string | undefined;
// While sending, the built-in actions turn inert instead of disabled: v1.38 keeps them at full strength.
const lockedActions = computed(() => isLocked.value || props.loading);
const sendingAttrs = computed<Record<string, unknown>>(() => (props.loading ? { inert: true } : {}));
watch(model, next => {
  uncommitted = false;
  if (next !== submitted.value) submitted.value = undefined;
});

function edit(event: Event): void {
  if (lockedActions.value) return;
  submitted.value = undefined;
  if (!uncommitted) editBase = model.value;
  uncommitted = Boolean(props.modelModifiers?.lazy);
  onInput(event);
}

function commit(event: Event): void {
  if (lockedActions.value) return;
  uncommitted = false;
  onChange(event);
}

function commitDraft(): void {
  // The lock watcher can run before the model's own watchers, so compare the value itself.
  if (uncommitted && model.value === editBase) model.value = normalize(value.value);
  uncommitted = false;
}

// A lock commits typed text at once: held back, it could surface in, and be sent to, the next chat.
watch(lockedActions, locked => {
  if (locked) commitDraft();
});

function leave(): void {
  commitDraft();
  resetDraft();
}

function send(): void {
  const current = normalize(value.value);
  if (submitting || !current.trim() || composing.value || lockedActions.value || submitted.value === current) return;
  // Commit lazy edits before notifying the caller, even if it clears back to the original value.
  submitting = true;
  submitted.value = current;
  if (props.modelModifiers?.lazy) model.value = current;
  uncommitted = false;
  resetDraft();
  emit("send", current);
  void nextTick(() => {
    submitting = false;
    // A caller that clears a lazy draft at once leaves the model unchanged, so its watcher never runs.
    if (normalize(value.value) !== current) submitted.value = undefined;
  });
}

function onPrimaryClick(): void {
  if (lockedActions.value || composing.value) return;
  if (showMic.value) {
    emit("record");
  } else {
    send();
  }
}

function onKeydown(event: KeyboardEvent): void {
  // Jobs ruling 3 / VALUE-CENSUS row 5: Enter sends on every device (phones too) unless IME-composing or Shift is held.
  if (composing.value || event.isComposing || event.keyCode === 229) return;
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    if (!event.repeat) send();
  }
}

/** A held Enter sends once: its repeats would press the record button that replaces Send. */
function onPrimaryKeydown(event: KeyboardEvent): void {
  if (event.repeat && event.key === "Enter") event.preventDefault();
}
const primaryListeners = { onKeydown: onPrimaryKeydown };

const stateAttr = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  if (props.state) out["data-state"] = props.state;
  return out;
});

defineExpose({ focus: () => area.value?.focus() });
</script>

<template>
  <div
    v-bind="stateAttr"
    :class="['j3-composer', { 'j3-composer--disabled': disabled }]"
    data-j3-cmp="J3Composer"
    :data-j3-selectable="String(selectable)"
  >
    <small v-if="state" class="j3-composer-state">{{ stateLabel }}</small>
    <div class="j3-composer-row">
      <div class="j3-composer-pill">
        <J3Button
          v-if="emoji"
          variant="tertiary"
          icon="emoji"
          class="j3-composer-pill-btn j3-composer-emoji"
          :disabled="isLocked"
          v-bind="sendingAttrs"
          aria-label="Emoji"
          @click="emit('emoji')"
        />
        <J3ScrollArea :label="resolvedLabel" class="j3-composer-input" :selectable="selectable">
          <textarea
            ref="area"
            class="j3-composer-textarea"
            rows="1"
            enterkeyhint="send"
            :lang="lang"
            :value="value"
            :aria-label="resolvedLabel"
            :placeholder="resolvedPlaceholder"
            :disabled="disabled"
            :readonly="readonly || loading"
            @input="edit"
            @compositionstart="composing = true"
            @compositionend="composing = false"
            @change="commit"
            @blur="leave"
            @keydown="onKeydown"
          />
        </J3ScrollArea>
        <!-- A disabled fieldset also stops a slotted submit button from taking a form's implicit Enter. -->
        <fieldset v-if="$slots.actions" class="j3-composer-actions" role="presentation" :disabled="lockedActions" :inert="lockedActions || undefined">
          <slot name="actions" />
        </fieldset>
        <J3Button
          v-if="attach"
          variant="tertiary"
          icon="paperclip"
          class="j3-composer-pill-btn j3-composer-attach"
          :disabled="isLocked"
          v-bind="sendingAttrs"
          aria-label="Attach file"
          @click="emit('attach')"
        />
        <J3Button
          v-if="camera && !isTyping"
          variant="tertiary"
          icon="camera"
          class="j3-composer-pill-btn j3-composer-camera"
          :disabled="isLocked"
          v-bind="sendingAttrs"
          aria-label="Camera"
          @click="emit('camera')"
        />
      </div>

      <J3Button
        variant="primary"
        :class="['j3-composer-send', { 'j3-composer-send--mic': showMic }]"
        :icon="showMic ? undefined : 'send'"
        :aria-label="showMic ? 'Record voice message' : 'Send'"
        :loading="loading"
        :disabled="isLocked || (!voice && !isTyping) || (!loading && !showMic && submitted === normalize(value))"
        @click="onPrimaryClick"
        v-bind="primaryListeners"
      >
        <template v-if="showMic" #icon><component :is="voiceIcon" /></template>
      </J3Button>
    </div>
  </div>
</template>
