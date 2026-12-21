<script setup lang="ts">
import { computed, h, nextTick, onMounted, provide, useTemplateRef, watch } from "vue";
import { selectionKey, useSelectable } from "../config";
import {
  COMPOSER_STATE_LABELS,
  composerDefaults,
  type J3ComposerEvents,
  type J3ComposerProps,
  type J3ComposerSlots,
} from "../metadata/composer";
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

const area = useTemplateRef<HTMLTextAreaElement>("area");
const { value, onInput, onChange, resetDraft, normalize } = useTextModel(props);

const resolvedLabel = computed(() => props.label || "Message");
const resolvedPlaceholder = computed(() => props.placeholder || "Message");
const stateLabel = computed(() =>
  props.state ? COMPOSER_STATE_LABELS[props.state] ?? props.state : "",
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
onMounted(syncHeight);

function send(): void {
  const current = normalize(value.value);
  if (current.trim() && !props.disabled && !props.loading && !props.readonly) {
    emit("send", current);
  }
}

function onPrimaryClick(): void {
  if (props.disabled || props.readonly) return;
  if (showMic.value) {
    emit("record");
  } else {
    send();
  }
}

function onKeydown(event: KeyboardEvent): void {
  // Jobs ruling 3 / VALUE-CENSUS row 5: Enter sends on every device (phones too) unless IME-composing or Shift is held.
  if (event.key === "Enter" && !event.isComposing && !event.shiftKey) {
    event.preventDefault();
    send();
  }
}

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
            @input="onInput"
            @change="onChange"
            @blur="resetDraft"
            @keydown="onKeydown"
          />
        </J3ScrollArea>
        <slot name="actions" />
        <J3Button
          v-if="attach"
          variant="tertiary"
          icon="paperclip"
          class="j3-composer-pill-btn j3-composer-attach"
          :disabled="isLocked"
          aria-label="Attach file"
          @click="emit('attach')"
        />
        <J3Button
          v-if="camera && !isTyping"
          variant="tertiary"
          icon="camera"
          class="j3-composer-pill-btn j3-composer-camera"
          :disabled="isLocked"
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
        :disabled="isLocked || (!voice && !isTyping)"
        @click="onPrimaryClick"
      >
        <template v-if="showMic" #icon><component :is="voiceIcon" /></template>
      </J3Button>
    </div>
  </div>
</template>
