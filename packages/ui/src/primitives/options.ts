import { computed, nextTick, ref, watch, type InjectionKey, type Ref } from "vue";

/** Internal injection key so wrapper components delegating to J3Segmented preserve their own data-j3-cmp identity. */
export const SEGMENTED_CMP_KEY: InjectionKey<string> = Symbol("j3-segmented-cmp");

// The option list a one-of-several choice draws (J3RadioGroup and J3Segmented), read the way the frozen v1.38 kit reads it
// (parts.js label, key and navigation): an item is a string, a number or an object, and one tab stop moves through the
// enabled items with the arrow keys.

export type J3ChoiceValue = string | number;

/** One choice as an object. The text is label, else title, else name; the value is value, else id, else key, else the text. */
export interface J3ChoiceOption {
  label?: string;
  title?: string;
  name?: string;
  value?: J3ChoiceValue;
  id?: J3ChoiceValue;
  key?: J3ChoiceValue;
  /** Draws the option at 38 % and skips it: it cannot be pressed, focused or reached by the arrow keys. */
  disabled?: boolean;
}

/** A choice: its own text and value when a string or a number, else an object. */
export type J3ChoiceItem<Option extends J3ChoiceOption = J3ChoiceOption> = J3ChoiceValue | Option;

const asOption = (item: J3ChoiceItem): J3ChoiceOption | undefined => (typeof item === "object" && item !== null ? item : undefined);

/** The text an item shows. */
export function optionText(item: J3ChoiceItem): string {
  const option = asOption(item);
  return option ? option.label ?? option.title ?? option.name ?? "" : String(item ?? "");
}

/** The value v-model takes when the item is chosen. */
export function optionValue(item: J3ChoiceItem): J3ChoiceValue {
  const option = asOption(item);
  return option ? option.value ?? option.id ?? option.key ?? optionText(option) : typeof item === "number" ? item : String(item ?? "");
}

export const optionDisabled = (item: J3ChoiceItem): boolean => Boolean(asOption(item)?.disabled);

// v1.38's arrow keys: Down and Right go to the next enabled item, Up and Left to the previous one, wrapping at either end;
// Home and End go to the first and last.
const steps: Record<string, (index: number, count: number) => number> = {
  ArrowDown: index => index + 1,
  ArrowRight: index => index + 1,
  ArrowUp: index => index - 1,
  ArrowLeft: index => index - 1,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/** The enabled index a key moves to from index among count enabled items, or null when the key is not a move. */
export function rovingTarget(key: string, index: number, count: number): number | null {
  const step = steps[key];
  if (!count || !step) return null;
  return (step(index, count) + count) % count;
}

/** Keep the focused choice as the sole stop until focus leaves, even when the parent changes the model. */
export function useChoiceFocus<T extends J3ChoiceItem>(
  group: Ref<HTMLElement | undefined>,
  items: Ref<readonly T[]>,
  isOff: (item: T) => boolean,
  model: () => J3ChoiceValue | undefined,
  choose: (item: T) => void,
) {
  const focused = ref<J3ChoiceValue>();
  const enabled = computed(() => items.value.filter(item => !isOff(item)));
  const stop = computed(() => enabled.value.find(item => optionValue(item) === focused.value)
    ?? enabled.value.find(item => optionValue(item) === model()) ?? enabled.value[0]);

  function focusItem(item: T) {
    group.value?.querySelectorAll<HTMLElement>(":scope > button")[items.value.indexOf(item)]?.focus();
  }

  // Focus sits on the document fallback, or on a button inside the group that just became disabled; any other live
  // focus was assigned on purpose. A body the page focused itself (tabindex -1) matches :focus; the fallback does not.
  function lost(root: HTMLElement) {
    const { activeElement, body, defaultView } = root.ownerDocument;
    const disabledHere =
      activeElement instanceof HTMLButtonElement && activeElement.disabled && root.contains(activeElement);
    if (activeElement && activeElement !== body && !disabledHere) return false;
    // A page can remove its body between the patch and this check; then there is nothing to recover.
    if (!body || body.matches(":focus")) return false;
    // Focusing inside a frame would pull focus out of the page around it, unless the frame has it.
    return defaultView === defaultView?.top || root.ownerDocument.hasFocus();
  }

  // Vue can blur a keyed button when moving it as well as when replacing it.
  // Read the keys before patching so in-place value changes are tracked too.
  let displaced: J3ChoiceValue | undefined;
  const keys = () => enabled.value.map(optionValue);
  watch(keys, now => {
    displaced = focused.value;
    if (displaced !== undefined && !now.includes(displaced)) focused.value = undefined;
  });
  // Look right after the patch, before the page's own callbacks: a blur they make is theirs to keep. Recover after them.
  watch(keys, () => {
    const key = displaced;
    displaced = undefined;
    if (key === undefined || !group.value || !lost(group.value)) return;
    void nextTick(() => {
      if (!group.value || !lost(group.value)) return;
      const target = enabled.value.find(item => optionValue(item) === key) ?? stop.value;
      if (target !== undefined) focusItem(target);
    });
  }, { flush: "post" });

  function onKeydown(event: KeyboardEvent, item: T) {
    const options = enabled.value;
    const target = rovingTarget(event.key, options.indexOf(item), options.length);
    if (target === null) return;
    event.preventDefault();
    event.stopPropagation();
    choose(options[target]);
    focusItem(options[target]);
  }

  return { focused, stop, onKeydown };
}
