<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import { matches } from "../metadata/display";
import {
  filterBarDefaults,
  type J3FilterBarEvents,
  type J3FilterBarOption,
  type J3FilterBarProps,
  type J3FilterBarSlots,
} from "../metadata/tables";
import {
  optionDisabled,
  optionText,
  optionValue,
  type J3ChoiceItem,
  type J3ChoiceValue,
} from "../primitives/options";
import J3Button from "./J3Button.vue";
import J3Drawer from "./J3Drawer.vue";
import J3Icon from "./J3Icon.vue";
import J3SearchField from "./J3SearchField.vue";
import J3Switch from "./J3Switch.vue";
import J3Tabs from "./J3Tabs.vue";

defineOptions({ name: "J3FilterBar" });

export type {
  J3FilterBarEvents,
  J3FilterBarOption,
  J3FilterBarProps,
  J3FilterBarSlots,
  J3FilterBarValues,
} from "../metadata/tables";

const props = withDefaults(defineProps<J3FilterBarProps>(), filterBarDefaults);
const emit = defineEmits<J3FilterBarEvents>();
defineSlots<J3FilterBarSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const filterItems = computed(() => props.filters ?? []);
const optionItems = computed(() => props.options ?? []);
const searchLabel = computed(() => props.label || "Search");
const resolvedSheetTitle = computed(() => props.sheetTitle || "Filters");
const resolvedTriggerLabel = computed(() => props.sheetTriggerLabel || "Filters");

const sheetOpen = ref(false);
const drilledKey = ref<string | null>(null);
const subQuery = ref("");
const liveAnnouncement = ref("");
const sheetBodyRef = useTemplateRef<HTMLElement>("sheetBodyRef");

const optionKind = (option: J3FilterBarOption): "choice" | "toggle" =>
  option.kind ?? (option.choices && option.choices.length > 0 ? "choice" : "toggle");

function defaultFor(option: J3FilterBarOption): J3ChoiceValue | boolean | undefined {
  if (option.defaultValue !== undefined) return option.defaultValue;
  if (optionKind(option) === "toggle") return false;
  const first = option.choices?.[0];
  return first !== undefined ? optionValue(first) : undefined;
}

function currentFor(option: J3FilterBarOption): J3ChoiceValue | boolean | undefined {
  const map = props.values;
  if (map && Object.hasOwn(map, option.key) && map[option.key] !== undefined) {
    return map[option.key];
  }
  return defaultFor(option);
}

function choiceDisplay(option: J3FilterBarOption): string {
  const val = currentFor(option);
  const found = option.choices?.find((item) => optionValue(item) === val);
  return found !== undefined ? optionText(found) : val !== undefined ? String(val) : "";
}

const changedCount = computed(() => {
  let n = 0;
  for (const opt of optionItems.value) {
    if (currentFor(opt) !== defaultFor(opt)) n += 1;
  }
  return n;
});

const hasOptionChanges = computed(() => changedCount.value > 0);

const drilledOption = computed<J3FilterBarOption | null>(() => {
  if (!drilledKey.value) return null;
  return optionItems.value.find((opt) => opt.key === drilledKey.value) ?? null;
});

const showSubSearch = computed(() => {
  const opt = drilledOption.value;
  if (!opt) return false;
  if (opt.searchable === true) return true;
  if (opt.searchable === false) return false;
  return (opt.choices?.length ?? 0) >= 5;
});

const filteredChoices = computed<readonly J3ChoiceItem[]>(() => {
  const list = drilledOption.value?.choices ?? [];
  const q = subQuery.value.trim();
  if (!q) return list;
  const direct = list.filter((item) => matches(optionText(item), q, false));
  return direct.length ? direct : list.filter((item) => matches(optionText(item), q, true));
});

const activeSheetTitle = computed(() => drilledOption.value?.label ?? resolvedSheetTitle.value);

watch(sheetOpen, (open) => {
  if (!open) {
    drilledKey.value = null;
    subQuery.value = "";
  }
});

function isCoarsePointer(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
}

function setOptionValue(key: string, value: J3ChoiceValue | boolean): void {
  const next: Record<string, J3ChoiceValue | boolean> = { ...(props.values ?? {}) };
  next[key] = value;
  emit("update:values", next);
}

function openSheet(): void {
  drilledKey.value = null;
  subQuery.value = "";
  sheetOpen.value = true;
}

function closeSheet(): void {
  sheetOpen.value = false;
}

async function drillInto(option: J3FilterBarOption): Promise<void> {
  drilledKey.value = option.key;
  subQuery.value = "";
  liveAnnouncement.value = `${option.label} options`;
  await nextTick();
  const root = sheetBodyRef.value;
  if (!root) return;
  if (showSubSearch.value && !isCoarsePointer()) {
    const input = root.querySelector<HTMLElement>("input");
    if (input) {
      input.focus();
      return;
    }
  }
  const activeChoice = root.querySelector<HTMLElement>('.j3-filter-sheet-choice[aria-pressed="true"]:not(:disabled)');
  const firstChoice = root.querySelector<HTMLElement>(".j3-filter-sheet-choice:not(:disabled)");
  (activeChoice ?? firstChoice)?.focus();
}

async function goBack(): Promise<void> {
  const key = drilledKey.value;
  drilledKey.value = null;
  subQuery.value = "";
  liveAnnouncement.value = resolvedSheetTitle.value;
  await nextTick();
  if (!key || !sheetBodyRef.value) return;
  const rows = sheetBodyRef.value.querySelectorAll<HTMLElement>("[data-j3-option-key]");
  const row = [...rows].find((el) => el.getAttribute("data-j3-option-key") === key);
  row?.focus();
}

function chooseSubOption(item: J3ChoiceItem): void {
  const opt = drilledOption.value;
  if (!opt || optionDisabled(item)) return;
  setOptionValue(opt.key, optionValue(item));
  liveAnnouncement.value = `${opt.label}: ${optionText(item)}`;
  void goBack();
}

function onChoiceKeydown(event: KeyboardEvent, index: number): void {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
  const root = sheetBodyRef.value;
  if (!root) return;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>(".j3-filter-sheet-choice:not(:disabled)")];
  if (!buttons.length) return;
  event.preventDefault();
  const current = buttons.indexOf(event.currentTarget as HTMLButtonElement);
  const base = current >= 0 ? current : index;
  const nextIndex =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? buttons.length - 1
        : (base + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
  buttons[nextIndex]?.focus();
}

function onSheetKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape" && drilledKey.value) {
    event.preventDefault();
    event.stopPropagation();
    void goBack();
  }
}

function resetOptions(): void {
  const next: Record<string, J3ChoiceValue | boolean> = {};
  for (const opt of optionItems.value) {
    const def = defaultFor(opt);
    if (def !== undefined) next[opt.key] = def;
  }
  emit("update:values", next);
  emit("reset");
  liveAnnouncement.value = `${resolvedSheetTitle.value} reset`;
  if (drilledKey.value) void goBack();
}

function onClear(): void {
  emit("update:modelValue", "");
  emit("update:active", filterItems.value.length ? optionValue(filterItems.value[0]!) : undefined);
  if (optionItems.value.length) resetOptions();
  emit("clear");
}
</script>

<template>
  <div
    class="j3-filter-bar"
    data-j3-cmp="J3FilterBar"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <J3SearchField
      :model-value="modelValue ?? ''"
      :label="searchLabel"
      :placeholder="searchLabel"
      :count="count"
      :selectable="resolvedSelectable"
      @update:model-value="emit('update:modelValue', $event)"
    />
    <J3Tabs
      v-if="filterItems.length"
      :model-value="active"
      :items="filterItems"
      label="Quick filters"
      :selectable="resolvedSelectable"
      @update:model-value="emit('update:active', $event)"
    />
    <J3Button
      v-if="optionItems.length"
      variant="secondary"
      icon="filter"
      class="j3-filter-bar-trigger"
      :aria-label="changedCount > 0 ? `${resolvedTriggerLabel}, ${changedCount} active` : resolvedTriggerLabel"
      :aria-expanded="sheetOpen ? 'true' : 'false'"
      aria-haspopup="dialog"
      :selectable="resolvedSelectable"
      @click="openSheet"
    >
      <span>{{ resolvedTriggerLabel }}</span>
      <span v-if="changedCount > 0" class="j3-filter-bar-count" aria-hidden="true">{{ changedCount }}</span>
    </J3Button>
    <slot />
    <slot name="actions" />
    <J3Button
      variant="tertiary"
      class="j3-filter-bar-clear"
      :selectable="resolvedSelectable"
      @click="onClear"
    >Clear</J3Button>

    <J3Drawer
      v-if="optionItems.length"
      v-model:open="sheetOpen"
      :title="activeSheetTitle"
      :selectable="resolvedSelectable"
      class="j3-filter-sheet"
      @keydown.capture="onSheetKeydown"
    >
      <template v-if="drilledOption" #header-actions>
        <J3Button
          variant="tertiary"
          icon="back"
          class="j3-filter-sheet-back"
          :selectable="resolvedSelectable"
          @click="goBack"
        >Back</J3Button>
      </template>

      <div
        ref="sheetBodyRef"
        class="j3-filter-sheet-body"
        :data-j3-view="drilledOption ? 'sub' : 'root'"
      >
        <div v-if="!drilledOption" class="j3-filter-sheet-list" role="group" :aria-label="resolvedSheetTitle">
          <template v-for="opt in optionItems" :key="opt.key">
            <button
              v-if="optionKind(opt) === 'choice'"
              type="button"
              class="j3-filter-sheet-row"
              :data-j3-option-key="opt.key"
              @click="drillInto(opt)"
            >
              <span class="j3-filter-sheet-row-label">{{ opt.label }}</span>
              <span class="j3-filter-sheet-row-value">{{ choiceDisplay(opt) }}</span>
              <J3Icon name="right" :size="14" class="j3-filter-sheet-row-chevron" />
            </button>
            <div v-else class="j3-filter-sheet-row j3-filter-sheet-row--toggle">
              <J3Switch
                :model-value="Boolean(currentFor(opt))"
                :label="opt.label"
                :selectable="resolvedSelectable"
                @update:model-value="setOptionValue(opt.key, $event)"
              />
            </div>
          </template>
        </div>

        <div v-else class="j3-filter-sheet-sub">
          <div v-if="showSubSearch" class="j3-filter-sheet-search">
            <J3SearchField
              v-model="subQuery"
              label="Filter options"
              placeholder="Filter options"
              :count="filteredChoices.length"
              :selectable="resolvedSelectable"
            />
          </div>
          <div class="j3-filter-sheet-choices" role="group" :aria-label="drilledOption.label">
            <button
              v-for="(item, idx) in filteredChoices"
              :key="String(optionValue(item))"
              type="button"
              class="j3-filter-sheet-choice"
              :disabled="optionDisabled(item)"
              :aria-pressed="currentFor(drilledOption) === optionValue(item) ? 'true' : 'false'"
              @click="chooseSubOption(item)"
              @keydown="onChoiceKeydown($event, idx)"
            >
              <span class="j3-filter-sheet-choice-label">{{ optionText(item) }}</span>
            </button>
            <p v-if="!filteredChoices.length" role="status" class="j3-filter-sheet-empty">
              No matching options.
            </p>
          </div>
        </div>
        <span class="j3-filter-sheet-sr" aria-live="polite" aria-atomic="true">{{ liveAnnouncement }}</span>
      </div>

      <template #footer="{ close }">
        <div class="j3-filter-sheet-footer">
          <J3Button
            v-if="hasOptionChanges"
            variant="tertiary"
            class="j3-filter-sheet-reset"
            :selectable="resolvedSelectable"
            @click="resetOptions"
          >Reset</J3Button>
          <J3Button
            variant="primary"
            class="j3-filter-sheet-done"
            :selectable="resolvedSelectable"
            @click="close"
          >Done</J3Button>
        </div>
      </template>
    </J3Drawer>
  </div>
</template>
