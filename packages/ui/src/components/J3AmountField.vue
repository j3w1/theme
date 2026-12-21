<script setup lang="ts">
import { computed, ref, useModel, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  amountFieldDefaults,
  DEFAULT_AMOUNT_CURRENCIES,
  parseCleanAmount,
  type J3AmountFieldEvents,
  type J3AmountFieldMethods,
  type J3AmountFieldProps,
} from "../metadata/balance-hero";
import { CURRENCY_COIN_META, DEFAULT_CURRENCY_COIN } from "../metadata/money";
import { groupDraft } from "../metadata/number-field";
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

const amountModel = useModel(props, "modelValue");
const curModel = useModel(props, "currency");

const safeModelValue = computed(() =>
  typeof amountModel.value === "number" && Number.isFinite(amountModel.value) ? Math.max(0, amountModel.value) : 0,
);
const normalizedCurrency = computed(() => String(curModel.value || "USD").toUpperCase());
const currencyList = computed(() => {
  const source = props.currencies ?? DEFAULT_AMOUNT_CURRENCIES;
  const list = source.map(code => String(code || "").toUpperCase()).filter(Boolean);
  return list.length ? list : [normalizedCurrency.value];
});
const quickList = computed(() =>
  (props.quickAmounts ?? []).filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0),
);

const formatGrouped = (num: number): string => numberText(num, 2);
const hasMax = computed(() => typeof props.max === "number" && Number.isFinite(props.max) && props.max >= 0);
const overMax = computed(() => hasMax.value && safeModelValue.value > props.max!);
const errText = computed(() =>
  props.error || (overMax.value ? `Exceeds limit of ${formatGrouped(props.max!)} ${normalizedCurrency.value}` : ""),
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
const coinMeta = computed(() => CURRENCY_COIN_META[normalizedCurrency.value] ?? DEFAULT_CURRENCY_COIN);
const showTopRow = computed(() => (!wiring.value.inField && Boolean(props.label)) || hasMax.value);

const focused = ref(false);
const rawText = ref("");
watch(
  safeModelValue,
  next => {
    if (!focused.value) rawText.value = next ? formatGrouped(next) : "";
  },
  { immediate: true },
);

let before: string | undefined;
let eraseBack = false;

function onBeforeinput(event: InputEvent): void {
  const target = event.target as HTMLInputElement;
  before = target.value;
  eraseBack = event.inputType === "deleteContentBackward" && target.selectionStart === target.selectionEnd;
}

function onInput(event: Event): void {
  const target = event.target as HTMLInputElement;
  if (locked.value) {
    target.value = rawText.value;
    return;
  }
  if (/[^\d.,]|\..*\./.test(target.value)) {
    target.value = target.value.replace(/[^\d.,]/g, "").replace(/(\..*)\./g, "$1");
  }
  rawText.value = groupDraft(target, before, eraseBack, 2);
  before = undefined;
  eraseBack = false;
  amountModel.value = parseCleanAmount(rawText.value);
}

function onPaste(event: ClipboardEvent): void {
  if (locked.value) {
    event.preventDefault();
    return;
  }
  const clip = event.clipboardData?.getData("text");
  if (clip == null) return;
  event.preventDefault();
  const parsed = parseCleanAmount(clip);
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
  const parsed = parseCleanAmount(rawText.value);
  rawText.value = parsed ? formatGrouped(parsed) : "";
  if (input.value) input.value.value = rawText.value;
  amountModel.value = parsed;
}

function onPickAmount(val: number): void {
  if (locked.value) return;
  rawText.value = formatGrouped(val);
  if (input.value) input.value.value = rawText.value;
  amountModel.value = val;
}

function onSelectCurrency(val: string | number): void {
  if (locked.value) return;
  curModel.value = String(val).toUpperCase();
}

function formatChipLabel(val: number): string {
  return `${coinMeta.value.sym}${formatGrouped(val).replace(/\.00$/, "")}`;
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
        :disabled="locked"
        :selectable="selectable"
        @click="onPickAmount(max!)"
      >
        Max {{ formatGrouped(max!) }}
      </J3Button>
    </div>
    <div :class="['j3-amount-field-box', { 'j3-amount-field-box--focused': focused }]">
      <span class="j3-amount-field-sym" aria-hidden="true">{{ coinMeta.sym }}</span>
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
        v-for="val in quickList"
        :key="val"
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
