<script lang="ts">
import type { ComputedRef, InjectionKey, Ref } from "vue";

interface RangeChildContext {
  active: ComputedRef<boolean>;
  primaryId: ComputedRef<string | undefined>;
  primaryToken: Ref<symbol | null>;
}

// Shared across all J3TimePicker instances so nested Start/End pickers in range mode
// do not duplicate an outer J3Field's id/labelId while Start still receives field.id.
const RANGE_CHILD_KEY: InjectionKey<RangeChildContext> = Symbol("j3-time-picker-range-child");
</script>

<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useAttrs,
  useId,
  useModel,
  watch,
} from "vue";
import { useSelectable } from "../config";
import { useField, useFieldsetDisabled } from "../primitives/field";
import J3Popover from "./J3Popover.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import {
  timePickerDefaults,
  type J3TimePickerEvents,
  type J3TimePickerOption,
  type J3TimePickerProps,
} from "../metadata/time-picker";

export type {
  J3TimePickerEvents,
  J3TimePickerMode,
  J3TimePickerOption,
  J3TimePickerOptionObject,
  J3TimePickerProps,
} from "../metadata/time-picker";

defineOptions({ name: "J3TimePicker", inheritAttrs: false });

const props = withDefaults(defineProps<J3TimePickerProps>(), timePickerDefaults);
const emit = defineEmits<J3TimePickerEvents>();
const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);

const inRange = inject(RANGE_CHILD_KEY, null);
const isRangeChild = computed(() => Boolean(inRange?.active.value));
const rangeSelf = Symbol("j3-time-picker-range-slot");
if (inRange?.active.value && inRange.primaryToken.value === null) {
  inRange.primaryToken.value = rangeSelf;
}
onBeforeUnmount(() => {
  if (inRange && inRange.primaryToken.value === rangeSelf) {
    inRange.primaryToken.value = null;
  }
});
const isRangePrimary = computed(() => Boolean(inRange?.active.value && inRange.primaryToken.value === rangeSelf));

const rawField = useField({ share: true });
const field = computed(() => (isRangeChild.value ? null : rawField?.value ?? null));
const fieldsetDisabled = useFieldsetDisabled();

const ownRangePrimary = ref<symbol | null>(null);
provide(RANGE_CHILD_KEY, {
  active: computed(() => props.mode === "range"),
  primaryId: computed(() => field.value?.id),
  primaryToken: ownRangePrimary,
});

const own = useId();
const ids = {
  label: `${own}-label`,
  val: `${own}-val`,
  listbox: `${own}-listbox`,
  error: `${own}-error`,
};

const isDisabled = computed(() => props.disabled || fieldsetDisabled.value || Boolean(field.value?.disabled));
const isInvalid = computed(() => Boolean(props.error) || Boolean(field.value?.invalid));
const isRequired = computed(() => props.required || Boolean(field.value?.required));
const triggerId = computed<string | undefined>(() =>
  field.value?.id ?? (isRangePrimary.value ? inRange?.primaryId.value : undefined),
);
const describedBy = computed(() => {
  const base = props.error ? ids.error : field.value?.describedBy;
  const caller = attrs["aria-describedby"] as string | undefined;
  return [base, caller].filter(Boolean).join(" ") || undefined;
});

function rootAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class" || key === "style" || key === "id" || key.startsWith("data-")) {
      out[key] = value;
    }
  }
  return out;
}

function controlAttrs(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key === "class" ||
      key === "style" ||
      key === "id" ||
      key.startsWith("data-") ||
      key === "aria-label" ||
      key === "aria-labelledby" ||
      key === "aria-describedby" ||
      key === "aria-invalid" ||
      key === "aria-required"
    ) {
      continue;
    }
    out[key] = value;
  }
  return out;
}

// v-model bindings (keep local state when unbound, follow parent when bound).
const model = useModel(props, "modelValue");
const startModel = useModel(props, "start");
const endModel = useModel(props, "end");
const ownDays = ref<number[]>([5]);
const activeDays = computed<readonly number[]>(() => (props.days !== undefined ? props.days : ownDays.value));

const DEFAULT_DURATIONS = ["–", "30 min", "1 h", "2 h", "3 h", "4 h", "6 h", "8 h", "10 h"] as const;
const DAY_META: readonly (readonly [string, string])[] = [
  ["S", "Sunday"],
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
];

interface ResolvedOption {
  value: string;
  label: string;
  tokens?: readonly string[];
  meridiem?: string;
  mins?: number;
}

const pad = (n: number): string => String(n).padStart(2, "0");

function parseClock(raw: string | undefined): [number, number] | null {
  if (!raw || !/^\d{1,2}:\d{2}$/.test(raw)) return null;
  const [hh, mm] = raw.split(":").map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return [hh, mm];
}

function toMinutes(raw: string | undefined): number {
  const parsed = parseClock(raw);
  return parsed ? parsed[0] * 60 + parsed[1] : 0;
}

function formatTime(hh: number, mm: number, use24h: boolean): string {
  if (use24h) return `${pad(hh)}:${pad(mm)}`;
  const h12 = hh % 12 || 12;
  return `${h12}:${pad(mm)} ${hh >= 12 ? "PM" : "AM"}`;
}

function timeMatchTokens(hh: number, mm: number): readonly string[] {
  const h24 = pad(hh);
  const m2 = pad(mm);
  const h12 = hh % 12 || 12;
  const h12p = pad(h12);
  const ap = hh >= 12 ? "pm" : "am";
  const ap1 = hh >= 12 ? "p" : "a";
  const tokens = [
    `${h24}:${m2}`,
    `${h24}${m2}`,
    `${h12}:${m2} ${ap}`,
    `${h12}:${m2}${ap}`,
    `${h12}:${m2}${ap1}`,
    `${h12}${ap}`,
    `${h12}${ap1}`,
  ];
  if (hh < 10) tokens.push(`${hh}:${m2}`);
  if (h12 < 10) {
    tokens.push(`${h12p}:${m2} ${ap}`, `${h12p}:${m2}${ap}`, `${h12p}:${m2}${ap1}`, `${h12p}${ap}`, `${h12p}${ap1}`);
  }
  return tokens;
}

const durationOptions = computed<ResolvedOption[]>(() => {
  const src: readonly J3TimePickerOption[] = props.options?.length ? props.options : DEFAULT_DURATIONS;
  return src.map((entry) => {
    if (typeof entry === "object" && entry !== null) {
      const value = entry.value ?? entry.label ?? "";
      const label = entry.label ?? String(entry.value ?? "");
      return { value, label };
    }
    const text = String(entry);
    return { value: text, label: text };
  });
});

const normalizedCurVal = computed<string>(() => {
  if (props.mode === "duration") {
    if (model.value !== undefined) {
      if (model.value !== "" || durationOptions.value.some((opt) => opt.value === "")) {
        return model.value;
      }
    }
    return "–";
  }
  const raw = model.value || "09:00";
  const parsed = parseClock(raw);
  return parsed ? `${pad(parsed[0])}:${pad(parsed[1])}` : raw;
});

const allOptions = computed<ResolvedOption[]>(() => {
  if (props.mode === "duration") return durationOptions.value;
  const rawStep = Number(props.minuteStep);
  const step = Math.max(1, Math.min(60, Number.isFinite(rawStep) && rawStep >= 1 ? Math.floor(rawStep) : 30));
  const seen = new Set<string>();
  const out: ResolvedOption[] = [];
  for (let total = 0; total < 1440; total += step) {
    const hh = Math.floor(total / 60);
    const mm = total % 60;
    const value = `${pad(hh)}:${pad(mm)}`;
    seen.add(value);
    out.push({
      value,
      label: formatTime(hh, mm, props.use24h),
      tokens: timeMatchTokens(hh, mm),
      meridiem: hh >= 12 ? "pm" : "am",
      mins: total,
    });
  }
  const parsed = parseClock(normalizedCurVal.value);
  if (parsed) {
    const [hh, mm] = parsed;
    const norm = `${pad(hh)}:${pad(mm)}`;
    if (!seen.has(norm)) {
      out.push({
        value: norm,
        label: formatTime(hh, mm, props.use24h),
        tokens: timeMatchTokens(hh, mm),
        meridiem: hh >= 12 ? "pm" : "am",
        mins: hh * 60 + mm,
      });
      out.sort((a, b) => (a.mins ?? 0) - (b.mins ?? 0));
    }
  }
  return out;
});

const query = ref("");
const hi = ref(-1);
// In the docs' specimen mode the list starts open; J3Popover draws it in place.
const open = ref(inject<boolean>("j3-specimen", false));
const popEl = ref<HTMLElement | null>(null);
const filterPointerFocus = ref(false);

const filteredOpts = computed<ResolvedOption[]>(() => {
  const q = query.value.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return allOptions.value;
  if (props.mode === "duration") {
    return allOptions.value.filter(
      (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q),
    );
  }
  if (q === "a" || q === "am" || q === "p" || q === "pm") {
    return allOptions.value.filter((opt) => opt.meridiem?.startsWith(q));
  }
  if (/^:\d{1,2}$/.test(q)) {
    return allOptions.value.filter((opt) => opt.value.includes(q));
  }
  return allOptions.value.filter(
    (opt) => opt.tokens?.some((tok) => tok.startsWith(q)) || opt.label.toLowerCase().startsWith(q),
  );
});

const rovingOptionIndex = computed<number>(() => {
  const opts = filteredOpts.value;
  if (!opts.length) return -1;
  if (hi.value >= 0 && hi.value < opts.length) return hi.value;
  const selectedIdx = opts.findIndex((opt) => opt.value === normalizedCurVal.value);
  return selectedIdx >= 0 ? selectedIdx : 0;
});

watch(filteredOpts, (opts) => {
  if (!opts.length) {
    hi.value = -1;
  } else if (hi.value >= opts.length) {
    hi.value = opts.length - 1;
  }
});

const displayValue = computed<string>(() => {
  const cur = normalizedCurVal.value;
  const match = allOptions.value.find((opt) => opt.value === cur);
  return match ? match.label : cur;
});

const triggerAriaLabel = computed<string | undefined>(() => {
  if (attrs["aria-labelledby"] || field.value) return undefined;
  if (attrs["aria-label"]) return String(attrs["aria-label"]);
  const base = props.label || (props.mode === "duration" ? "Duration" : "Time");
  return `${base} ${displayValue.value}`;
});

const triggerAriaLabelledBy = computed<string | undefined>(() => {
  if (attrs["aria-labelledby"]) return String(attrs["aria-labelledby"]);
  if (field.value) return `${field.value.labelId} ${ids.val}`;
  return undefined;
});

const crossesMidnight = computed<boolean>(() => toMinutes(endModel.value || "07:00") <= toMinutes(startModel.value || "22:00"));

function scrollSelected(): void {
  const root = popEl.value;
  const vp = root?.querySelector<HTMLElement>(".j3-time-list > .j3-scroll-area-viewport");
  const active = root?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]');
  if (!vp || !active) return;
  const target = Math.max(0, active.offsetTop - Math.floor((vp.clientHeight - active.offsetHeight) / 2));
  vp.scrollTop = target;
}

function scrollHighlighted(): void {
  if (hi.value < 0) return;
  const el = popEl.value?.querySelector<HTMLElement>(`#${CSS.escape(`${own}-opt-${hi.value}`)}`);
  el?.scrollIntoView?.({ block: "nearest" });
}

watch(
  open,
  async (shown) => {
    if (!shown) return;
    query.value = "";
    hi.value = -1;
    await nextTick();
    scrollSelected();
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(scrollSelected);
    }
  },
  { flush: "post" },
);

onMounted(() => {
  if (open.value) scrollSelected();
});

watch(
  () => model.value,
  async () => {
    if (!open.value) return;
    await nextTick();
    scrollSelected();
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(scrollSelected);
    }
  },
  { flush: "post" },
);

watch(
  () => isDisabled.value || props.readonly,
  (locked) => {
    if (locked && open.value) open.value = false;
  },
);

function setOpen(next: boolean): void {
  if (next && (isDisabled.value || props.readonly)) return;
  open.value = next;
}

function onTriggerClick(toggle: () => void): void {
  if (isDisabled.value || props.readonly) return;
  toggle();
}

function pick(value: string, close?: () => void): void {
  if (isDisabled.value || props.readonly) return;
  model.value = value;
  if (close) close();
  else open.value = false;
}

function onFilterInput(event: Event): void {
  query.value = (event.target as HTMLInputElement).value;
  const filtering = query.value.trim() !== "";
  hi.value = filtering && filteredOpts.value.length ? 0 : -1;
  // An erased filter brings the list back as it opened, at the selected time.
  if (!filtering) void nextTick(scrollSelected);
}

function onFilterKeydown(event: KeyboardEvent, close: () => void): void {
  if (event.isComposing || event.key === "Process") return;
  filterPointerFocus.value = false;
  const opts = filteredOpts.value;
  if (event.key === "Enter") {
    event.preventDefault();
    if (!opts.length) return;
    const idx = hi.value >= 0 && hi.value < opts.length ? hi.value : rovingOptionIndex.value;
    if (idx < 0 || idx >= opts.length) return;
    pick(opts[idx].value, close);
    return;
  }
  if (!opts.length) return;
  // Before the first arrow nothing is highlighted, so the arrows start from the selected time.
  const from = hi.value >= 0 ? hi.value : opts.findIndex((opt) => opt.value === normalizedCurVal.value);
  if (event.key === "ArrowDown") {
    event.preventDefault();
    hi.value = from >= opts.length - 1 ? 0 : from + 1;
    void nextTick(scrollHighlighted);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    hi.value = from <= 0 || from >= opts.length ? opts.length - 1 : from - 1;
    void nextTick(scrollHighlighted);
  }
}

function onOptionKeydown(event: KeyboardEvent, index: number): void {
  const opts = filteredOpts.value;
  if (!opts.length) return;
  let next = -1;
  if (event.key === "ArrowDown") next = (index + 1) % opts.length;
  else if (event.key === "ArrowUp") next = (index - 1 + opts.length) % opts.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = opts.length - 1;
  if (next >= 0) {
    event.preventDefault();
    hi.value = next;
    const buttons = popEl.value?.querySelectorAll<HTMLButtonElement>('[role="option"]');
    buttons?.[next]?.focus();
  }
}

function toggleDay(index: number): void {
  if (isDisabled.value || props.readonly) return;
  const current = activeDays.value;
  const next = current.includes(index)
    ? current.filter((d) => d !== index)
    : [...current, index].sort((a, b) => a - b);
  ownDays.value = next;
  emit("update:days", next);
}

function updateStart(value: string): void {
  startModel.value = value;
}

function updateEnd(value: string): void {
  endModel.value = value;
}
</script>

<template>
  <div
    v-if="mode === 'range'"
    v-bind="rootAttrs()"
    :class="['j3-time-picker', 'j3-time-picker--range', { 'j3-time-picker--invalid': isInvalid }]"
    data-j3-cmp="J3TimePicker"
    :data-j3-selectable="String(selectable)"
    role="group"
    :aria-labelledby="field ? field.labelId : (label ? ids.label : undefined)"
    :aria-describedby="describedBy"
    :aria-invalid="isInvalid ? 'true' : undefined"
  >
    <span v-if="label && !field" :id="ids.label" class="j3-time-picker-label">{{ label }}</span>
    <div v-if="showDays" class="j3-day-chips" role="group" aria-label="Active days">
      <button
        v-for="([short, full], index) in DAY_META"
        :key="full"
        type="button"
        :class="['j3-day-chip', { 'j3-day-chip--on': activeDays.includes(index), 'j3-day-chip--readonly': readonly }]"
        :aria-pressed="activeDays.includes(index) ? 'true' : 'false'"
        :aria-label="full"
        :aria-disabled="readonly ? 'true' : undefined"
        :disabled="isDisabled"
        @click="toggleDay(index)"
      >{{ short }}</button>
    </div>
    <div class="j3-time-range-row">
      <span class="j3-range-word">from</span>
      <J3TimePicker
        label="Start time"
        :model-value="startModel || '22:00'"
        :use24h="use24h"
        :minute-step="minuteStep"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="isRequired"
        :selectable="selectable"
        @update:model-value="updateStart"
      />
      <span class="j3-range-word">to</span>
      <J3TimePicker
        label="End time"
        :model-value="endModel || '07:00'"
        :use24h="use24h"
        :minute-step="minuteStep"
        :disabled="isDisabled"
        :readonly="readonly"
        :required="isRequired"
        :selectable="selectable"
        @update:model-value="updateEnd"
      />
      <small v-if="crossesMidnight" class="j3-next-day">next day</small>
    </div>
    <span v-if="error" :id="ids.error" class="j3-time-picker-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>

  <div
    v-else
    v-bind="rootAttrs()"
    :class="['j3-time-picker', { 'j3-time-picker--duration': mode === 'duration', 'j3-time-picker--invalid': isInvalid }]"
    data-j3-cmp="J3TimePicker"
    :data-j3-selectable="String(selectable)"
  >
    <span v-if="label && !field" :id="ids.label" class="j3-time-picker-label">{{ label }}</span>
    <J3Popover
      :label="label || (mode === 'duration' ? 'Duration' : 'Time')"
      :open="open"
      :disabled="isDisabled || readonly"
      :selectable="selectable"
      @update:open="setOpen"
    >
      <template #trigger="{ toggle, open: popOpen }">
        <button
          v-bind="controlAttrs()"
          :id="triggerId"
          type="button"
          role="combobox"
          class="j3-time-picker-trigger"
          :disabled="isDisabled"
          :aria-expanded="popOpen ? 'true' : 'false'"
          :aria-haspopup="'listbox'"
          :aria-controls="popOpen ? ids.listbox : undefined"
          :aria-label="triggerAriaLabel"
          :aria-labelledby="triggerAriaLabelledBy"
          :aria-describedby="describedBy"
          :aria-invalid="isInvalid ? 'true' : (attrs['aria-invalid'] as 'true' | 'false' | undefined)"
          :aria-required="isRequired ? 'true' : (attrs['aria-required'] as 'true' | 'false' | undefined)"
          :aria-readonly="readonly ? 'true' : undefined"
          @pointerdown="filterPointerFocus = true"
          @keydown="filterPointerFocus = false"
          @click="onTriggerClick(toggle)"
        >
          <span class="j3-time-picker-content">
            <span :id="ids.val" class="j3-time-val">{{ displayValue }}</span>
            <span class="j3-time-picker-end" aria-hidden="true">
              <svg
                class="j3-time-picker-chevron"
                width="8"
                height="5"
                viewBox="0 0 8 5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M.75 .75 4 4.25 7.25 .75" />
              </svg>
            </span>
          </span>
        </button>
      </template>

      <template #default="{ close }">
        <div ref="popEl" class="j3-time-pop">
          <div class="j3-time-filter-wrap">
            <input
              type="text"
              enterkeyhint="done"
              :class="['j3-time-filter', { 'j3-time-filter--pointer': filterPointerFocus }]"
              :value="query"
              :placeholder="mode === 'duration' ? 'Filter duration…' : 'Jump (22, 10p)…'"
              :aria-label="mode === 'duration' ? 'Filter duration' : 'Filter time'"
              :aria-controls="ids.listbox"
              :aria-activedescendant="hi >= 0 && hi < filteredOpts.length ? `${own}-opt-${hi}` : undefined"
              @pointerdown="filterPointerFocus = true"
              @mousedown="filterPointerFocus = true"
              @blur="filterPointerFocus = false"
              @input="onFilterInput"
              @keydown="onFilterKeydown($event, close)"
            />
          </div>
          <div class="j3-time-scroll-fade">
            <J3ScrollArea :label="label || 'Time options'" class="j3-time-list">
              <div
                :id="ids.listbox"
                role="listbox"
                :aria-label="label || (mode === 'duration' ? 'Duration options' : 'Time options')"
                class="j3-time-listbox"
              >
                <template v-if="filteredOpts.length">
                  <button
                    v-for="(opt, idx) in filteredOpts"
                    :id="`${own}-opt-${idx}`"
                    :key="opt.value"
                    type="button"
                    role="option"
                    :tabindex="idx === rovingOptionIndex ? 0 : -1"
                    :aria-selected="opt.value === normalizedCurVal ? 'true' : 'false'"
                    :class="[
                      'j3-time-opt',
                      { 'j3-time-opt--selected': opt.value === normalizedCurVal, 'j3-time-opt--hi': idx === hi },
                    ]"
                    @focus="hi = idx"
                    @click="pick(opt.value, close)"
                    @keydown="onOptionKeydown($event, idx)"
                  >
                    <span class="j3-time-opt-label">{{ opt.label }}</span>
                    <span v-if="opt.value === normalizedCurVal" class="j3-time-tick" aria-hidden="true">✓</span>
                  </button>
                </template>
                <div v-else class="j3-time-empty">No matching {{ mode === "duration" ? "duration" : "time" }}</div>
              </div>
            </J3ScrollArea>
          </div>
        </div>
      </template>
    </J3Popover>
    <span v-if="error" :id="ids.error" class="j3-time-picker-error" role="alert"><span aria-hidden="true">× </span>{{ error }}</span>
  </div>
</template>
