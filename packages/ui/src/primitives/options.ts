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

/** The enabled index that holds the one tab stop: the chosen item, else the first enabled one. */
export function rovingStop(enabled: readonly J3ChoiceItem[], modelValue: J3ChoiceValue | undefined): number {
  return Math.max(0, enabled.findIndex(item => optionValue(item) === modelValue));
}
