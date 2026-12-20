import { computed, ref, useModel, watch } from "vue";
import type { J3TextModelModifiers } from "../metadata/text-field";

/** Keep the editable text separate from the committed value while lazy or trim is active. */
export function useTextModel(props: { modelValue?: string; modelModifiers?: J3TextModelModifiers }) {
  const model = useModel(props, "modelValue");
  const draft = ref<string>();
  const value = computed(() => draft.value ?? model.value ?? "");

  function normalize(text: string) {
    return props.modelModifiers?.trim ? text.trim() : text;
  }

  function resetDraft() {
    draft.value = undefined;
  }

  watch(model, next => {
    // A trim echo must leave a trailing space available for the next word.
    if (!props.modelModifiers?.lazy && props.modelModifiers?.trim && draft.value?.trim() === next) return;
    resetDraft();
  });

  function onInput(event: Event) {
    const text = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    const modifiers = props.modelModifiers;
    draft.value = modifiers?.lazy || modifiers?.trim ? text : undefined;
    if (!modifiers?.lazy) model.value = normalize(text);
  }

  function onChange(event: Event) {
    if (props.modelModifiers?.lazy) model.value = normalize((event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }

  function clear() {
    resetDraft();
    model.value = "";
  }

  return { value, onInput, onChange, resetDraft, clear, normalize };
}
