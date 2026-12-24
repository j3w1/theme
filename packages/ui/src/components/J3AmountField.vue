<script setup lang="ts">
import { computed, nextTick, onBeforeUpdate, onUpdated, ref, useModel, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  amountFieldDefaults,
  DEFAULT_AMOUNT_CURRENCIES,
  parseCleanAmount,
  type J3AmountFieldEvents,
  type J3AmountFieldMethods,
  type J3AmountFieldProps,
} from "../metadata/balance-hero";
import { groupDraft } from "../metadata/number-field";
import { currencyMarks, pasteFormat, pasteHint, readPastedAmount } from "../primitives/amount-paste";
import { provideField } from "../primitives/field";
import { useControlAttrs, useFieldControl } from "../primitives/field-control";
import { numberText } from "../primitives/money";
import J3Button from "./J3Button.vue";
import J3CurrencyCoin from "./J3CurrencyCoin.vue";
import J3Select from "./J3Select.vue";
import J3Skeleton from "./J3Skeleton.vue";

export type { J3AmountFieldEvents, J3AmountFieldMethods, J3AmountFieldProps } from "../metadata/balance-hero";

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<J3AmountFieldProps>(), amountFieldDefaults);
defineEmits<J3AmountFieldEvents>();

const selectable = useSelectable("content", () => props.selectable);
const attrs = useControlAttrs();
const input = useTemplateRef<HTMLInputElement>("input");
const root = useTemplateRef<HTMLElement>("root");

const amountModel = useModel(props, "modelValue");
const curModel = useModel(props, "currency");

const safeModelValue = computed(() =>
  typeof amountModel.value === "number" && Number.isFinite(amountModel.value) ? Math.max(0, amountModel.value) : 0,
);
const requestedCurrency = computed(() => String(curModel.value || "USD").toUpperCase());
const currencyList = computed(() => {
  const source = props.currencies ?? DEFAULT_AMOUNT_CURRENCIES;
  const list = source.map(code => String(code || "").toUpperCase()).filter(Boolean);
  return list.length ? list : [requestedCurrency.value];
});
const normalizedCurrency = computed(() => currencyList.value.includes(requestedCurrency.value)
  ? requestedCurrency.value : currencyList.value[0]!);
watch([requestedCurrency, normalizedCurrency], ([requested, allowed]) => {
  if (requested !== allowed) curModel.value = allowed;
}, { immediate: true });

const formatGrouped = (num: number): string => numberText(num, 2);

const quickList = computed(() => {
  const amounts = (props.quickAmounts ?? []).filter(v => Number.isFinite(v) && v >= 0);
  // Keep the focused button attached to its amount even when another preset is removed.
  const occurrences = new Map<number, number>();
  return amounts.flatMap(raw => {
    const value = parseCleanAmount(formatGrouped(raw));
    if (value === null) return [];
    const occurrence = occurrences.get(raw) ?? 0;
    occurrences.set(raw, occurrence + 1);
    return { value, key: [normalizedCurrency.value, raw, occurrence].join(":") };
  });
});

// A control that goes away while it has focus hands focus to the amount instead of dropping it on the page.
let focusedBefore: Element | null = null;
onBeforeUpdate(() => {
  // One flush can render twice; the second time focus is already on the page, so keep the control from the first.
  const active = document.activeElement;
  if (active && root.value?.contains(active)) focusedBefore = active;
});
onUpdated(async () => {
  const control = focusedBefore;
  focusedBefore = null;
  if (!control || control.isConnected) return;
  // An open currency list moves focus to a remaining option in its own nextTick, which runs first.
  await nextTick();
  if (document.activeElement === document.body) input.value?.focus();
});

const hasMax = computed(() => typeof props.max === "number" && Number.isFinite(props.max) && props.max >= 0);
// Truncate positive limits to whole cents without multiplying binary fractions.
const limit = computed(() => {
  if (!hasMax.value || props.max! < 0.01) return 0;
  return Number(String(props.max!).replace(/(\.\d{2})\d+$/, "$1"));
});
const usableLimit = computed(() => parseCleanAmount(formatGrouped(limit.value)) === limit.value);
const overMax = computed(() => hasMax.value && safeModelValue.value > props.max!);
const limitLabel = computed(() => limit.value === props.max ? formatGrouped(limit.value) : String(props.max));
const pasteInvalid = ref(false);
const pasteSource = computed(() => pasteFormat(props.pasteLocale));
const errText = computed(() =>
  pasteInvalid.value ? pasteHint(pasteSource.value) : props.error || (overMax.value ? `Exceeds limit of ${limitLabel.value} ${normalizedCurrency.value}` : ""),
);

const wiring = useFieldControl(
  {
    get label() { return props.label; },
    get disabled() { return props.disabled; },
    get required() { return props.required; },
    get error() { return errText.value || undefined; },
  },
  "J3AmountField",
);
// Keep the nested currency J3Select independent of any enclosing J3Field wiring.
provideField(null);

const locked = computed(() => wiring.value.disabled || props.readonly);
const hintId = computed(() => `${wiring.value.id}-hint`);
const showHint = computed(() => !errText.value && Boolean(props.hint) && !wiring.value.inField);
const describedBy = computed(
  () => [wiring.value.describedBy, showHint.value ? hintId.value : undefined].filter(Boolean).join(" ") || undefined,
);
const symbols = computed(() => currencyMarks(normalizedCurrency.value));
const showTopRow = computed(() => (!wiring.value.inField && Boolean(props.label)) || hasMax.value);

const focused = ref(false);
const rawText = ref("");
watch(
  safeModelValue,
  next => {
    if (focused.value && parseCleanAmount(rawText.value) === next) {
      // A lone point counts as 0, so a reset to 0 looks like an echo but still ends the refused paste.
      if (rawText.value === ".") pasteInvalid.value = false;
      return;
    }
    pasteInvalid.value = false;
    rawText.value = next ? formatGrouped(next) : "";
  },
  { immediate: true },
);

let before: string | undefined;
let eraseBack = false;
let erasing = false;
let typed: string | undefined;
let selection: [number, number] = [0, 0];

function onBeforeinput(event: InputEvent): void {
  const target = event.target as HTMLInputElement;
  before = target.value;
  selection = [target.selectionStart ?? 0, target.selectionEnd ?? 0];
  // Undo can erase digits too.
  erasing = /^(?:delete|history)/.test(event.inputType ?? "");
  typed = event.data ?? undefined;
  eraseBack = event.inputType === "deleteContentBackward" && target.selectionStart === target.selectionEnd;
}

function onInput(event: Event): void {
  const target = event.target as HTMLInputElement;
  const previous = before;
  const backspace = eraseBack;
  const erased = erasing;
  const text = typed;
  before = undefined;
  eraseBack = false;
  erasing = false;
  typed = undefined;
  // Typing without a digit or a point changes nothing, even over selected digits; the field sets its own commas.
  const refused = Boolean(text) && !/[\d.]/.test(text!);
  if (locked.value || refused || /\..*\./.test(target.value) || (pasteInvalid.value && /[^\d.,]/.test(target.value))) {
    target.value = rawText.value;
    if (previous !== undefined) target.setSelectionRange(...selection);
    return;
  }
  if (/[^\d.,]/.test(target.value)) {
    const pos = target.value.slice(0, target.selectionStart ?? 0).replace(/[^\d.,]/g, "").length;
    target.value = target.value.replace(/[^\d.,]/g, "");
    target.setSelectionRange(pos, pos);
  }
  // Separators alone are not an amount: a comma is refused and a typed point waits for its digits.
  if (target.value && !/[\d.]/.test(target.value)) {
    target.value = rawText.value;
    if (previous !== undefined) target.setSelectionRange(...selection);
    return;
  }
  const draft = groupDraft(target, previous, backspace, 2);
  if (draft === rawText.value) return;
  // An edit that erases all but the point erased the amount, so it commits 0 below.
  if (draft === "." && !erased) {
    rawText.value = draft;
    return;
  }
  const parsed = parseCleanAmount(draft);
  if (parsed === null) {
    target.value = rawText.value;
    if (previous !== undefined) target.setSelectionRange(...selection);
    pasteInvalid.value = true;
    return;
  }
  rawText.value = draft;
  pasteInvalid.value = false;
  amountModel.value = parsed;
}

function onPaste(event: ClipboardEvent): void {
  event.preventDefault();
  if (locked.value) return;
  replaceAmount(event.clipboardData?.getData("text") ?? "");
}

const draggingOwnText = ref(false);

function onDrop(event: DragEvent): void {
  const text = event.dataTransfer?.getData("text");
  if (locked.value || !text) return;
  event.preventDefault();
  // Part of the amount dropped back into the field must not become the whole amount.
  if (draggingOwnText.value) return;
  input.value?.focus();
  replaceAmount(text);
}

// Pasted and dropped text replaces the whole amount or, when it is not an amount, changes nothing.
function replaceAmount(clip: string): void {
  const digits = readPastedAmount(clip, symbols.value, pasteSource.value);
  // A negative amount is a number this field cannot hold, so it gives 0.
  const value = digits && parseCleanAmount(digits.replace("-", ""));
  const parsed = typeof value !== "number" ? null : digits!.startsWith("-") ? 0 : value;
  pasteInvalid.value = parsed === null;
  if (parsed === null) return;
  rawText.value = formatGrouped(parsed);
  if (input.value) input.value.value = rawText.value;
  amountModel.value = parsed;
}

function onFocus(): void {
  focused.value = true;
  if (!safeModelValue.value) rawText.value = "";
}

function onBlur(): void {
  focused.value = false;
  rawText.value = safeModelValue.value ? formatGrouped(safeModelValue.value) : "";
  if (input.value) input.value.value = rawText.value;
}

function onPickAmount(val: number): void {
  if (locked.value || parseCleanAmount(formatGrouped(val)) !== val) return;
  pasteInvalid.value = false;
  rawText.value = formatGrouped(val);
  if (input.value) input.value.value = rawText.value;
  amountModel.value = val;
}

function onSelectCurrency(val: string | number): void {
  if (locked.value) return;
  curModel.value = String(val).toUpperCase();
}

function formatChipLabel(val: number): string {
  return `${symbols.value[0]}${formatGrouped(val).replace(/\.00$/, "")}`;
}

defineExpose<J3AmountFieldMethods>({
  focus: () => input.value?.focus(),
});
</script>

<template>
  <div
    v-if="loading"
    class="j3-amount-field j3-amount-field--loading"
    aria-busy="true"
    data-j3-cmp="J3AmountField"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <J3Skeleton :lines="2" label="Loading" :selectable="selectable" />
  </div>
  <div
    v-else
    ref="root"
    :class="[
      'j3-amount-field',
      {
        'j3-amount-field--invalid': wiring.invalid,
        'j3-amount-field--disabled': wiring.disabled,
      },
    ]"
    data-j3-cmp="J3AmountField"
    :data-j3-selectable="String(selectable)"
    v-bind="attrs.root.value"
  >
    <div v-if="showTopRow" class="j3-amount-field-top">
      <label v-if="!wiring.inField && label" class="j3-amount-field-label" :for="wiring.id">{{ label }}</label>
      <J3Button
        v-if="hasMax"
        type="button"
        variant="tertiary"
        class="j3-amount-field-max"
        :disabled="locked || !usableLimit"
        :selectable="selectable"
        @click="onPickAmount(limit)"
      >
        Max {{ formatGrouped(limit) }}
      </J3Button>
    </div>
    <div :class="['j3-amount-field-box', { 'j3-amount-field-box--focused': focused }]">
      <span class="j3-amount-field-sym" aria-hidden="true">{{ symbols[0] }}</span>
      <input
        ref="input"
        class="j3-amount-field-input"
        v-bind="attrs.control.value"
        :id="wiring.id"
        type="text"
        inputmode="decimal"
        autocomplete="off"
        size="1"
        placeholder="0.00"
        :value="rawText"
        :disabled="wiring.disabled"
        :readonly="readonly"
        :required="wiring.required || undefined"
        :aria-invalid="wiring.invalid ? 'true' : undefined"
        :aria-describedby="describedBy"
        @beforeinput="onBeforeinput"
        @input="onInput"
        @paste="onPaste"
        @dragstart="draggingOwnText = true"
        @dragend="draggingOwnText = false"
        @drop="onDrop"
        @focus="onFocus"
        @blur="onBlur"
      />
      <J3Select
        v-if="currencyList.length > 1"
        class="j3-amount-field-cur"
        label="Currency"
        :model-value="normalizedCurrency"
        :options="currencyList"
        :disabled="locked"
        :selectable="selectable"
        @update:model-value="onSelectCurrency"
      />
      <span v-else class="j3-amount-field-cur-fixed">
        <J3CurrencyCoin :code="normalizedCurrency" :size="24" :selectable="selectable" />
        <span>{{ normalizedCurrency }}</span>
      </span>
    </div>
    <div v-if="quickList.length" class="j3-amount-field-quick">
      <J3Button
        v-for="{ value: val, key } in quickList"
        :key="key"
        type="button"
        variant="secondary"
        class="j3-amount-field-chip"
        :aria-pressed="String(val === safeModelValue)"
        :disabled="locked"
        :selectable="selectable"
        @click="onPickAmount(val)"
      >
        {{ formatChipLabel(val) }}
      </J3Button>
    </div>
    <small v-if="errText" :id="wiring.errorId" class="j3-amount-field-err" role="alert">
      <span aria-hidden="true">✕ </span>{{ errText }}
    </small>
    <small v-else-if="showHint" :id="hintId" class="j3-amount-field-hint">{{ hint }}</small>
  </div>
</template>
