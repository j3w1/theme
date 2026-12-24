<script setup lang="ts">
import { computed, nextTick, provide, ref, useModel, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import { matches } from "../metadata/display";
import {
  tagInputDefaults,
  type J3TagInputEvents,
  type J3TagInputProps,
} from "../metadata/tag-input";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { usePopup } from "../primitives/popup";
import { embeddedScroll } from "../primitives/scroll-bar";
import J3Chip from "./J3Chip.vue";
import J3Icon from "./J3Icon.vue";
import J3Match from "./J3Match.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

export type { J3TagInputEvents, J3TagInputMethods, J3TagInputProps } from "../metadata/tag-input";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<J3TagInputProps>(), tagInputDefaults);
defineEmits<J3TagInputEvents>();

const selectable = useSelectable("content", () => props.selectable);
// Exclude the suggestions popup's J3ScrollArea viewport from the combobox Tab sequence.
provide(embeddedScroll, true);
// One control per J3Field (#211), sharing field-control.ts wiring with J3TextField.
const wiring = useFieldControl(props, "J3TagInput");
const attrs = useControlAttrs();
const formAttr = computed(() => (typeof attrs.control.value.form === "string" ? attrs.control.value.form : undefined));
const model = useModel(props, "modelValue");
const tags = computed(() => model.value ?? []);
const locked = computed(() => wiring.value.disabled || props.readonly);

const root = useTemplateRef<HTMLElement>("root");
const box = useTemplateRef<HTMLElement>("box");
const input = useTemplateRef<HTMLInputElement>("input");
const panel = useTemplateRef<HTMLElement>("panel");

const text = ref("");
const open = ref(false);
const active = ref(-1);

const hasSuggestions = computed(() => Boolean(props.suggestions?.length));
const options = computed(() => {
  const remaining = (props.suggestions ?? []).filter(item => !tags.value.includes(item));
  const query = text.value.trim();
  if (!query) return remaining;
  const direct = remaining.filter(item => matches(item, query));
  return direct.length ? direct : remaining.filter(item => matches(item, query, true));
});
const listId = computed(() => `${wiring.value.id}-suggestions`);

function closeSuggestions() {
  open.value = false;
  active.value = -1;
}

function closeAndFocus() {
  closeSuggestions();
  input.value?.focus({ preventScroll: true });
}

// Native constraint validation reflects committed tags rather than the transient draft input.
function syncNative(el: HTMLInputElement | null = input.value) {
  if (!el) return;
  el.setCustomValidity(wiring.value.required && !tags.value.length ? "Add at least one tag." : "");
}
watch([input, () => wiring.value.required, () => tags.value.length], () => syncNative(), { flush: "sync" });

// Anchors suggestions to the tag box while keeping focus on the typing input (focus = false).
usePopup(open, box, panel, closeSuggestions, false, box);

watch(locked, isLocked => {
  if (isLocked) closeSuggestions();
});

watch(options, next => {
  if (open.value && !next.length) closeSuggestions();
  else if (active.value >= next.length) active.value = next.length - 1;
});

function add(raw: string) {
  if (locked.value) return;
  const value = raw.trim();
  if (value && !tags.value.includes(value)) {
    model.value = [...tags.value, value];
  }
  text.value = "";
  closeSuggestions();
}

function remove(index: number, fromChip = false) {
  if (locked.value || index < 0 || index >= tags.value.length) return;
  const next = tags.value.filter((_, i) => i !== index);
  model.value = next;
  if (fromChip) {
    void nextTick(() => {
      const buttons = box.value?.querySelectorAll<HTMLButtonElement>(".j3-chip-remove");
      const target = buttons?.[Math.min(index, (buttons?.length ?? 0) - 1)];
      (target ?? input.value)?.focus();
    });
  }
}

function onInput(event: Event) {
  text.value = (event.target as HTMLInputElement).value;
  active.value = -1;
  open.value = Boolean(!locked.value && text.value && options.value.length);
}

function onKeydown(event: KeyboardEvent) {
  if (locked.value || event.isComposing) return;
  if ((event.key === "ArrowDown" || event.key === "ArrowUp") && options.value.length) {
    event.preventDefault();
    open.value = true;
    const count = options.value.length;
    active.value = event.key === "ArrowDown"
      ? (active.value + 1) % count
      : active.value <= 0 ? count - 1 : active.value - 1;
    void nextTick(() => {
      panel.value?.querySelectorAll<HTMLElement>('[role="option"]')[active.value]?.scrollIntoView({ block: "nearest" });
    });
  } else if (event.key === "Enter" || event.key === ",") {
    event.preventDefault();
    const candidate = open.value && active.value >= 0 ? (options.value[active.value] ?? "") : text.value;
    add(candidate);
  } else if (event.key === "Backspace" && !text.value) {
    remove(tags.value.length - 1);
  } else if (event.key === "Escape" && open.value) {
    event.preventDefault();
    event.stopPropagation();
    closeSuggestions();
  }
}

function onBoxClick(event: MouseEvent) {
  if (!wiring.value.disabled && event.target === box.value) {
    input.value?.focus();
  }
}

function onFocusout(event: FocusEvent) {
  if (!open.value) return;
  const next = event.relatedTarget;
  if (next instanceof Node && !root.value?.contains(next) && !panel.value?.contains(next)) {
    closeSuggestions();
  }
}

// Vue's DOM types predate the popover attribute.
const manual: Record<string, string> = { popover: "manual" };
const scrim: Record<string, string> = { ...manual, "data-j3-scrim": "" };

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <div
    ref="root"
    class="j3-tag-input"
    data-j3-cmp="J3TagInput"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
    @focusout="onFocusout"
  >
    <label v-if="!wiring.inField && label" class="j3-tag-input-label" :for="wiring.id">{{ label }}</label>
    <div
      ref="box"
      :class="['j3-tag-input-box', {
        'j3-tag-input-box--invalid': wiring.invalid,
        'j3-tag-input-box--readonly': readonly,
        'j3-tag-input-box--disabled': wiring.disabled,
      }]"
      :aria-disabled="wiring.disabled || undefined"
      @click="onBoxClick"
    >
      <J3Chip
        v-for="(tag, index) in tags"
        :key="tag"
        :label="tag"
        :removable="!locked"
        :selectable="selectable"
        @remove="remove(index, true)"
      ><span class="j3-tag-input-tag-text">{{ tag }}</span></J3Chip>
      <input
        ref="input"
        class="j3-tag-input-input"
        v-bind="attrs.control.value"
        :id="wiring.id"
        :value="text"
        :placeholder="placeholder"
        :disabled="wiring.disabled"
        :readonly="readonly"
        :autocomplete="autocomplete"
        :aria-required="wiring.required || undefined"
        :aria-invalid="wiring.invalid || undefined"
        :aria-describedby="wiring.describedBy"
        :role="hasSuggestions ? 'combobox' : undefined"
        :aria-autocomplete="hasSuggestions ? 'list' : undefined"
        :aria-expanded="hasSuggestions ? open : undefined"
        :aria-controls="hasSuggestions && open ? listId : undefined"
        :aria-activedescendant="hasSuggestions && open && active >= 0 ? `${listId}-${active}` : undefined"
        inputmode="text"
        enterkeyhint="done"
        @input="onInput"
        @keydown="onKeydown"
      />
    </div>
    <template v-if="name">
      <input
        v-for="tag in tags"
        :key="tag"
        type="hidden"
        :name="name"
        :form="formAttr"
        :value="tag"
        :disabled="wiring.disabled"
      />
    </template>
    <Transition name="j3-tag-input-fly">
      <div
        v-if="open"
        ref="panel"
        v-bind="manual"
        class="j3-tag-input-suggestions"
        :data-j3-selectable="String(selectable)"
        @keydown.esc.stop.prevent="closeAndFocus"
      >
        <J3ScrollArea class="j3-tag-input-scroll" label="Suggestions" :selectable="selectable">
          <div :id="listId" role="listbox" aria-label="Tag suggestions">
            <button
              v-for="(option, index) in options"
              :id="`${listId}-${index}`"
              :key="option"
              type="button"
              role="option"
              class="j3-tag-input-option"
              tabindex="-1"
              :aria-label="option"
              :aria-selected="index === active"
              @pointerdown.prevent
              @click="add(option)"
            >
              <span class="j3-tag-input-tick" aria-hidden="true">
                <J3Icon v-if="index === active" name="check" :size="14" />
              </span>
              <J3Match class="j3-tag-input-option-text" :text="option" :query="text" :selectable="selectable" />
            </button>
          </div>
        </J3ScrollArea>
        <div v-bind="scrim" class="j3-tag-input-scrim" aria-hidden="true" />
      </div>
    </Transition>
    <span v-if="error" :id="wiring.errorId" class="j3-tag-input-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
