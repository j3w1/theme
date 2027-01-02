<script lang="ts">
export type {
  J3HandoffEvents,
  J3HandoffItem,
  J3HandoffItemStatus,
  J3HandoffMethods,
  J3HandoffProps,
  J3HandoffSelection,
  J3HandoffSlots,
  J3HandoffStage,
  J3HandoffStageId,
  J3HandoffStep,
  J3HandoffViewMode,
} from "../metadata/handoff";
</script>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useSelectable } from "../config";
import J3Button from "./J3Button.vue";
import J3Status from "./J3Status.vue";
import {
  HANDOFF_STATUS_META,
  buildConnectorCurve,
  buildHandoffTableRows,
  formatStepCode,
  normalizeHandoffStages,
  normalizeHandoffSteps,
  summarizeHandoffs,
  type J3NormalizedHandoffStage,
  type J3NormalizedHandoffStep,
} from "../primitives/handoff";
import {
  handoffDefaults,
  type J3HandoffEvents,
  type J3HandoffMethods,
  type J3HandoffProps,
  type J3HandoffSelection,
  type J3HandoffSlots,
  type J3HandoffViewMode,
} from "../metadata/handoff";

defineOptions({ name: "J3Handoff" });

const props = withDefaults(defineProps<J3HandoffProps>(), handoffDefaults);
const emit = defineEmits<J3HandoffEvents>();
defineSlots<J3HandoffSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);

const notRecorded = computed(() => {
  const label = props.notRecordedLabel?.trim();
  return label && label.length > 0 ? label : "Not recorded";
});

const normalizedStages = computed(() => normalizeHandoffStages(props.stages, notRecorded.value));
const normalizedHandoffs = computed(() =>
  normalizeHandoffSteps(props.handoffs, normalizedStages.value, notRecorded.value),
);
const summary = computed(() => summarizeHandoffs(normalizedStages.value, normalizedHandoffs.value));
const tableRows = computed(() => buildHandoffTableRows(normalizedHandoffs.value, notRecorded.value));

const internalView = ref<J3HandoffViewMode>(props.view ?? "relay");
watch(
  () => props.view,
  (next) => {
    if (next === "relay" || next === "table") {
      internalView.value = next;
    }
  },
);
const activeView = computed<J3HandoffViewMode>(() =>
  props.view === "relay" || props.view === "table" ? props.view : internalView.value,
);

const internalSelected = ref<string | number | null>(props.modelValue ?? null);
watch(
  () => props.modelValue,
  (next) => {
    if (next !== undefined) {
      internalSelected.value = next;
    }
  },
);
const selectedId = computed<string | number | null>(() =>
  props.modelValue !== undefined ? props.modelValue : internalSelected.value,
);

const liveAnnouncement = ref("");

interface RelaySegment {
  readonly stage: J3NormalizedHandoffStage;
  readonly nextStage: J3NormalizedHandoffStage | null;
  readonly handoff: J3NormalizedHandoffStep | null;
  readonly hCurve: ReturnType<typeof buildConnectorCurve> | null;
  readonly vCurve: ReturnType<typeof buildConnectorCurve> | null;
}

const relaySegments = computed<readonly RelaySegment[]>(() => {
  const stages = normalizedStages.value;
  const handoffs = normalizedHandoffs.value;
  return stages.map((stage, index) => {
    const nextStage = index < stages.length - 1 ? stages[index + 1] : null;
    if (!nextStage) {
      return { stage, nextStage: null, handoff: null, hCurve: null, vCurve: null };
    }
    const matching =
      handoffs.find(
        (step) => String(step.from) === String(stage.id) && String(step.to) === String(nextStage.id),
      ) ?? null;
    return {
      stage,
      nextStage,
      handoff: matching,
      hCurve: buildConnectorCurve(index, "horizontal"),
      vCurve: buildConnectorCurve(index, "vertical"),
    };
  });
});

interface FocusEntry {
  readonly key: string;
  readonly kind: "stage" | "handoff";
  readonly id: string | number;
}

const focusEntries = computed<readonly FocusEntry[]>(() => {
  const list: FocusEntry[] = [];
  for (const segment of relaySegments.value) {
    list.push({ key: segment.stage.key, kind: "stage", id: segment.stage.id });
    if (segment.handoff) {
      list.push({ key: segment.handoff.key, kind: "handoff", id: segment.handoff.id });
    }
  }
  return list;
});

const activeFocusKey = ref<string | null>(null);
watch(
  [focusEntries, selectedId],
  ([entries, current]) => {
    if (entries.length === 0) {
      activeFocusKey.value = null;
      return;
    }
    if (current !== null && current !== undefined) {
      const matched = entries.find((entry) => String(entry.id) === String(current));
      if (matched) {
        activeFocusKey.value = matched.key;
        return;
      }
    }
    if (!activeFocusKey.value || !entries.some((entry) => entry.key === activeFocusKey.value)) {
      activeFocusKey.value = entries[0].key;
    }
  },
  { immediate: true },
);

const rootEl = ref<HTMLElement | null>(null);
const toggleBtnEl = ref<{ focus?: () => void } | null>(null);
const relayButtonMap = new Map<string, HTMLButtonElement>();

function setRelayButtonRef(key: string, el: unknown) {
  if (el instanceof HTMLButtonElement) {
    relayButtonMap.set(key, el);
  } else {
    relayButtonMap.delete(key);
  }
}

function isStageSelected(stage: J3NormalizedHandoffStage): boolean {
  return selectedId.value !== null && String(selectedId.value) === String(stage.id);
}

function isHandoffSelected(step: J3NormalizedHandoffStep): boolean {
  return selectedId.value !== null && String(selectedId.value) === String(step.id);
}

function isHandoffConnectedToSelection(step: J3NormalizedHandoffStep): boolean {
  if (selectedId.value === null) return false;
  const current = String(selectedId.value);
  return current === String(step.id) || current === String(step.from) || current === String(step.to);
}

function isStageConnectedToSelection(stage: J3NormalizedHandoffStage): boolean {
  if (selectedId.value === null) return false;
  const current = String(selectedId.value);
  if (current === String(stage.id)) return true;
  return normalizedHandoffs.value.some(
    (step) =>
      String(step.id) === current &&
      (String(step.from) === String(stage.id) || String(step.to) === String(stage.id)),
  );
}

function selectStage(stage: J3NormalizedHandoffStage) {
  internalSelected.value = stage.id;
  activeFocusKey.value = stage.key;
  emit("update:modelValue", stage.id);
  const selection: J3HandoffSelection = { kind: "stage", id: stage.id };
  emit("select", selection);
  liveAnnouncement.value = `Selected stage ${formatStepCode(stage.index)} ${stage.label}. Time: ${stage.time.text}.`;
}

function selectHandoff(step: J3NormalizedHandoffStep) {
  internalSelected.value = step.id;
  activeFocusKey.value = step.key;
  emit("update:modelValue", step.id);
  const selection: J3HandoffSelection = { kind: "handoff", id: step.id };
  emit("select", selection);
  liveAnnouncement.value = `Selected handoff ${step.stepCode} ${step.fromLabel} to ${step.toLabel}: ${step.passed.length} passed, ${step.dropped.length} dropped, ${step.flagged.length} flagged.`;
}

function onRelayKeydown(event: KeyboardEvent, currentKey: string) {
  const entries = focusEntries.value;
  if (entries.length === 0) return;
  const index = entries.findIndex((entry) => entry.key === currentKey);
  if (index < 0) return;

  let nextIndex = -1;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") {
    nextIndex = (index + 1) % entries.length;
  } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
    nextIndex = (index - 1 + entries.length) % entries.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = entries.length - 1;
  } else {
    return;
  }

  event.preventDefault();
  const target = entries[nextIndex];
  activeFocusKey.value = target.key;
  nextTick(() => {
    relayButtonMap.get(target.key)?.focus();
  });
}

function setView(next: J3HandoffViewMode) {
  internalView.value = next;
  emit("update:view", next);
  liveAnnouncement.value =
    next === "table"
      ? `${props.label}: table view with ${tableRows.value.length} rows.`
      : `${props.label}: relay view with ${summary.value.stageCount} stages and ${summary.value.handoffCount} handoffs.`;
}

function toggleView() {
  setView(activeView.value === "table" ? "relay" : "table");
}

function focus() {
  if (activeView.value === "relay" && activeFocusKey.value) {
    const button = relayButtonMap.get(activeFocusKey.value);
    if (button) {
      button.focus();
      return;
    }
  }
  if (toggleBtnEl.value && typeof toggleBtnEl.value.focus === "function") {
    toggleBtnEl.value.focus();
    return;
  }
  const firstButton = rootEl.value?.querySelector<HTMLElement>("button");
  firstButton?.focus();
}

function stageAriaLabel(stage: J3NormalizedHandoffStage): string {
  const parts = [`Stage ${formatStepCode(stage.index)}: ${stage.label}`];
  parts.push(`Role: ${stage.role.text}`);
  parts.push(`State: ${stage.state ?? notRecorded.value}`);
  parts.push(`Time: ${stage.time.text}`);
  return parts.join(". ");
}

function connectorAriaLabel(step: J3NormalizedHandoffStep): string {
  return `Handoff ${step.stepCode}: ${step.fromLabel} to ${step.toLabel}. ${step.passed.length} passed, ${step.dropped.length} dropped, ${step.flagged.length} flagged. Time: ${step.time.text}.`;
}

defineExpose<J3HandoffMethods>({
  focus,
  setView,
});
</script>

<template>
  <section
    ref="rootEl"
    data-j3-cmp="J3Handoff"
    :class="['j3-handoff', `j3-handoff--${activeView}`]"
    :aria-label="props.label"
    v-j3-selectable="resolvedSelectable"
  >
    <header class="j3-handoff-header">
      <div class="j3-handoff-heading">
        <h3 class="j3-handoff-title">{{ props.label }}</h3>
        <p class="j3-handoff-summary" aria-label="Handoff summary">
          <span>{{ summary.stageCount }} {{ summary.stageCount === 1 ? "stage" : "stages" }}</span>
          <span aria-hidden="true">·</span>
          <span>{{ summary.handoffCount }} {{ summary.handoffCount === 1 ? "handoff" : "handoffs" }}</span>
          <template v-if="summary.droppedCount > 0">
            <span aria-hidden="true">·</span>
            <span class="j3-handoff-count j3-handoff-count--dropped">
              <span aria-hidden="true">{{ HANDOFF_STATUS_META.dropped.glyph }}</span>
              {{ summary.droppedCount }} dropped
            </span>
          </template>
          <template v-if="summary.flaggedCount > 0">
            <span aria-hidden="true">·</span>
            <span class="j3-handoff-count j3-handoff-count--flagged">
              <span aria-hidden="true">{{ HANDOFF_STATUS_META.flagged.glyph }}</span>
              {{ summary.flaggedCount }} flagged
            </span>
          </template>
        </p>
      </div>
      <div class="j3-handoff-actions">
        <slot name="actions" />
        <J3Button
          ref="toggleBtnEl"
          class="j3-handoff-toggle"
          variant="tertiary"
          :selectable="false"
          :aria-pressed="activeView === 'table'"
          @click="toggleView"
        >{{ activeView === "table" ? "View as relay" : "View as table" }}</J3Button>
      </div>
    </header>

    <div v-if="normalizedStages.length === 0" class="j3-handoff-empty" role="status">
      <slot name="empty">{{ props.emptyMessage }}</slot>
    </div>

    <template v-else-if="activeView === 'relay'">
      <div class="j3-handoff-track-wrap">
        <div
          class="j3-handoff-track"
          role="group"
          :aria-label="`${props.label} relay stages`"
        >
          <template v-for="(segment, idx) in relaySegments" :key="segment.stage.key">
            <button
              :ref="(el) => setRelayButtonRef(segment.stage.key, el)"
              type="button"
              :class="[
                'j3-handoff-stage',
                idx % 2 === 1 ? 'j3-handoff-stage--offset' : '',
                isStageSelected(segment.stage) ? 'j3-handoff-stage--selected' : '',
                isStageConnectedToSelection(segment.stage) && !isStageSelected(segment.stage)
                  ? 'j3-handoff-stage--linked'
                  : '',
              ]"
              :tabindex="activeFocusKey === segment.stage.key ? 0 : -1"
              :aria-pressed="isStageSelected(segment.stage)"
              :aria-label="stageAriaLabel(segment.stage)"
              :data-stage-id="String(segment.stage.id)"
              @click="selectStage(segment.stage)"
              @keydown="onRelayKeydown($event, segment.stage.key)"
            >
              <span class="j3-handoff-stage-top">
                <span class="j3-handoff-step-index">{{ formatStepCode(segment.stage.index) }}</span>
                <span class="j3-handoff-stage-name">{{ segment.stage.label }}</span>
              </span>
              <span class="j3-handoff-stage-meta">
                <span
                  :class="[
                    'j3-handoff-meta-value',
                    !segment.stage.role.recorded ? 'j3-handoff-unrecorded' : '',
                  ]"
                >{{ segment.stage.role.text }}</span>
              </span>
              <span class="j3-handoff-stage-foot">
                <J3Status v-if="segment.stage.state" :state="segment.stage.state" size="sm" />
                <span v-else class="j3-handoff-unrecorded">State: {{ notRecorded }}</span>
                <span
                  :class="[
                    'j3-handoff-time',
                    !segment.stage.time.recorded ? 'j3-handoff-unrecorded' : '',
                  ]"
                >{{ segment.stage.time.text }}</span>
              </span>
              <span v-if="segment.stage.summary" class="j3-handoff-stage-summary">
                {{ segment.stage.summary }}
              </span>
            </button>

            <template v-if="segment.nextStage && segment.hCurve && segment.vCurve">
              <button
                v-if="segment.handoff"
                :ref="(el) => setRelayButtonRef(segment.handoff!.key, el)"
                type="button"
                :class="[
                  'j3-handoff-connector',
                  isHandoffSelected(segment.handoff) ? 'j3-handoff-connector--selected' : '',
                  isHandoffConnectedToSelection(segment.handoff) ? 'j3-handoff-connector--hot' : '',
                  segment.handoff.dropped.length > 0 ? 'j3-handoff-connector--has-dropped' : '',
                  segment.handoff.flagged.length > 0 ? 'j3-handoff-connector--has-flagged' : '',
                  segment.handoff.live ? 'j3-handoff-connector--live' : '',
                ]"
                :tabindex="activeFocusKey === segment.handoff.key ? 0 : -1"
                :aria-pressed="isHandoffSelected(segment.handoff)"
                :aria-label="connectorAriaLabel(segment.handoff)"
                :data-handoff-id="String(segment.handoff.id)"
                @click="selectHandoff(segment.handoff)"
                @keydown="onRelayKeydown($event, segment.handoff.key)"
              >
                <svg
                  class="j3-handoff-svg j3-handoff-svg--horizontal"
                  :viewBox="segment.hCurve.viewBox"
                  :width="segment.hCurve.width"
                  :height="segment.hCurve.height"
                  aria-hidden="true"
                >
                  <path
                    class="j3-handoff-curve"
                    :d="segment.hCurve.path"
                    fill="none"
                  />
                  <path
                    v-if="segment.handoff.live"
                    class="j3-handoff-curve-pulse"
                    :d="segment.hCurve.path"
                    fill="none"
                  />
                  <circle
                    class="j3-handoff-port"
                    :cx="segment.hCurve.start.x"
                    :cy="segment.hCurve.start.y"
                    r="3"
                  />
                  <path class="j3-handoff-arrow" :d="segment.hCurve.arrow" />
                </svg>

                <svg
                  class="j3-handoff-svg j3-handoff-svg--vertical"
                  :viewBox="segment.vCurve.viewBox"
                  :width="segment.vCurve.width"
                  :height="segment.vCurve.height"
                  aria-hidden="true"
                >
                  <path
                    class="j3-handoff-curve"
                    :d="segment.vCurve.path"
                    fill="none"
                  />
                  <path
                    v-if="segment.handoff.live"
                    class="j3-handoff-curve-pulse"
                    :d="segment.vCurve.path"
                    fill="none"
                  />
                  <circle
                    class="j3-handoff-port"
                    :cx="segment.vCurve.start.x"
                    :cy="segment.vCurve.start.y"
                    r="3"
                  />
                  <path class="j3-handoff-arrow" :d="segment.vCurve.arrow" />
                </svg>

                <span class="j3-handoff-connector-badge">
                  <span class="j3-handoff-connector-code">{{ segment.handoff.stepCode }}</span>
                  <span class="j3-handoff-connector-stat j3-handoff-connector-stat--passed">
                    <span aria-hidden="true">{{ HANDOFF_STATUS_META.passed.glyph }}</span>{{ segment.handoff.passed.length }}
                  </span>
                  <span
                    v-if="segment.handoff.dropped.length > 0"
                    class="j3-handoff-connector-stat j3-handoff-connector-stat--dropped"
                  >
                    <span aria-hidden="true">{{ HANDOFF_STATUS_META.dropped.glyph }}</span>{{ segment.handoff.dropped.length }}
                  </span>
                  <span
                    v-if="segment.handoff.flagged.length > 0"
                    class="j3-handoff-connector-stat j3-handoff-connector-stat--flagged"
                  >
                    <span aria-hidden="true">{{ HANDOFF_STATUS_META.flagged.glyph }}</span>{{ segment.handoff.flagged.length }}
                  </span>
                </span>
              </button>

              <div v-else class="j3-handoff-connector j3-handoff-connector--unrecorded" aria-label="Handoff not recorded">
                <svg
                  class="j3-handoff-svg j3-handoff-svg--horizontal"
                  :viewBox="segment.hCurve.viewBox"
                  :width="segment.hCurve.width"
                  :height="segment.hCurve.height"
                  aria-hidden="true"
                >
                  <path class="j3-handoff-curve j3-handoff-curve--unrecorded" :d="segment.hCurve.path" fill="none" />
                  <circle class="j3-handoff-port" :cx="segment.hCurve.start.x" :cy="segment.hCurve.start.y" r="3" />
                  <path class="j3-handoff-arrow" :d="segment.hCurve.arrow" />
                </svg>
                <svg
                  class="j3-handoff-svg j3-handoff-svg--vertical"
                  :viewBox="segment.vCurve.viewBox"
                  :width="segment.vCurve.width"
                  :height="segment.vCurve.height"
                  aria-hidden="true"
                >
                  <path class="j3-handoff-curve j3-handoff-curve--unrecorded" :d="segment.vCurve.path" fill="none" />
                  <circle class="j3-handoff-port" :cx="segment.vCurve.start.x" :cy="segment.vCurve.start.y" r="3" />
                  <path class="j3-handoff-arrow" :d="segment.vCurve.arrow" />
                </svg>
                <span class="j3-handoff-connector-badge j3-handoff-unrecorded">{{ notRecorded }}</span>
              </div>
            </template>
          </template>
        </div>
      </div>

      <div
        v-if="normalizedHandoffs.length > 0"
        class="j3-handoff-cards"
        aria-label="Handoff payloads"
      >
        <article
          v-for="step in normalizedHandoffs"
          :key="step.key"
          :class="[
            'j3-handoff-card',
            isHandoffSelected(step) ? 'j3-handoff-card--selected' : '',
            isHandoffConnectedToSelection(step) && !isHandoffSelected(step) ? 'j3-handoff-card--linked' : '',
          ]"
          :data-handoff-card="String(step.id)"
          @click="selectHandoff(step)"
        >
          <header class="j3-handoff-card-head">
            <div class="j3-handoff-card-route">
              <span class="j3-handoff-step-index">{{ step.stepCode }}</span>
              <span class="j3-handoff-route-text">{{ step.fromLabel }} → {{ step.toLabel }}</span>
            </div>
            <div class="j3-handoff-card-meta">
              <J3Status v-if="step.state" :state="step.state" size="sm" />
              <span
                :class="[
                  'j3-handoff-time',
                  !step.time.recorded ? 'j3-handoff-unrecorded' : '',
                ]"
              >Time: {{ step.time.text }}</span>
            </div>
          </header>

          <p v-if="step.label !== `${step.fromLabel} → ${step.toLabel}`" class="j3-handoff-card-label">
            {{ step.label }}
          </p>

          <p v-if="step.items.length === 0" class="j3-handoff-unrecorded j3-handoff-card-empty">
            No handoff items recorded.
          </p>

          <template v-else>
            <div v-if="step.passed.length > 0" class="j3-handoff-group j3-handoff-group--passed">
              <div class="j3-handoff-group-title">
                <span aria-hidden="true">{{ HANDOFF_STATUS_META.passed.glyph }}</span>
                <span>{{ HANDOFF_STATUS_META.passed.heading }} ({{ step.passed.length }})</span>
              </div>
              <ul class="j3-handoff-items">
                <li
                  v-for="item in step.passed"
                  :key="item.id"
                  class="j3-handoff-item j3-handoff-item--passed"
                >
                  <div class="j3-handoff-item-head">
                    <span class="j3-handoff-tag j3-handoff-tag--passed">
                      <span aria-hidden="true">{{ HANDOFF_STATUS_META.passed.glyph }}</span>
                      {{ HANDOFF_STATUS_META.passed.label }}
                    </span>
                    <span class="j3-handoff-item-label">{{ item.label }}</span>
                    <span v-if="item.kind" class="j3-handoff-item-kind">{{ item.kind }}</span>
                  </div>
                  <div class="j3-handoff-item-detail">
                    <span :class="!item.value.recorded ? 'j3-handoff-unrecorded' : ''">
                      {{ item.value.text }}
                    </span>
                  </div>
                </li>
              </ul>
            </div>

            <div v-if="step.dropped.length > 0" class="j3-handoff-group j3-handoff-group--dropped">
              <div class="j3-handoff-group-title">
                <span aria-hidden="true">{{ HANDOFF_STATUS_META.dropped.glyph }}</span>
                <span>{{ HANDOFF_STATUS_META.dropped.heading }} ({{ step.dropped.length }})</span>
              </div>
              <ul class="j3-handoff-items">
                <li
                  v-for="item in step.dropped"
                  :key="item.id"
                  class="j3-handoff-item j3-handoff-item--dropped"
                >
                  <div class="j3-handoff-item-head">
                    <span class="j3-handoff-tag j3-handoff-tag--dropped">
                      <span aria-hidden="true">{{ HANDOFF_STATUS_META.dropped.glyph }}</span>
                      {{ HANDOFF_STATUS_META.dropped.label }}
                    </span>
                    <span class="j3-handoff-item-label j3-handoff-item-label--dropped">{{ item.label }}</span>
                    <span v-if="item.kind" class="j3-handoff-item-kind">{{ item.kind }}</span>
                  </div>
                  <div class="j3-handoff-item-detail">
                    <span :class="!item.value.recorded ? 'j3-handoff-unrecorded' : ''">
                      Value: {{ item.value.text }}
                    </span>
                    <span :class="['j3-handoff-item-reason', !item.reason.recorded ? 'j3-handoff-unrecorded' : '']">
                      Reason: {{ item.reason.text }}
                    </span>
                  </div>
                </li>
              </ul>
            </div>

            <div v-if="step.flagged.length > 0" class="j3-handoff-group j3-handoff-group--flagged">
              <div class="j3-handoff-group-title">
                <span aria-hidden="true">{{ HANDOFF_STATUS_META.flagged.glyph }}</span>
                <span>{{ HANDOFF_STATUS_META.flagged.heading }} ({{ step.flagged.length }})</span>
              </div>
              <ul class="j3-handoff-items">
                <li
                  v-for="item in step.flagged"
                  :key="item.id"
                  class="j3-handoff-item j3-handoff-item--flagged"
                >
                  <div class="j3-handoff-item-head">
                    <span class="j3-handoff-tag j3-handoff-tag--flagged">
                      <span aria-hidden="true">{{ HANDOFF_STATUS_META.flagged.glyph }}</span>
                      {{ HANDOFF_STATUS_META.flagged.label }}
                    </span>
                    <span class="j3-handoff-item-label">{{ item.label }}</span>
                    <span v-if="item.kind" class="j3-handoff-item-kind">{{ item.kind }}</span>
                  </div>
                  <div class="j3-handoff-item-detail">
                    <span :class="!item.value.recorded ? 'j3-handoff-unrecorded' : ''">
                      Value: {{ item.value.text }}
                    </span>
                    <span :class="['j3-handoff-item-reason', !item.reason.recorded ? 'j3-handoff-unrecorded' : '']">
                      Reason: {{ item.reason.text }}
                    </span>
                  </div>
                </li>
              </ul>
            </div>
          </template>
        </article>
      </div>
    </template>

    <div v-else class="j3-handoff-table-section">
      <div class="j3-handoff-table-wrap" tabindex="0" :aria-label="`${props.label} stages table`">
        <table class="j3-handoff-table j3-handoff-table--stages">
          <caption class="j3-handoff-sr-only">{{ props.label }} stages</caption>
          <thead>
            <tr>
              <th scope="col">Stage</th>
              <th scope="col">Role</th>
              <th scope="col">State</th>
              <th scope="col">Time</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="stage in normalizedStages" :key="stage.key">
              <td class="j3-handoff-td-strong">{{ formatStepCode(stage.index) }} · {{ stage.label }}</td>
              <td :class="!stage.role.recorded ? 'j3-handoff-unrecorded' : ''">{{ stage.role.text }}</td>
              <td>
                <J3Status v-if="stage.state" :state="stage.state" size="sm" />
                <span v-else class="j3-handoff-unrecorded">{{ notRecorded }}</span>
              </td>
              <td :class="['j3-handoff-td-num', !stage.time.recorded ? 'j3-handoff-unrecorded' : '']">
                {{ stage.time.text }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="j3-handoff-table-wrap" tabindex="0" :aria-label="`${props.label} handoff items table`">
        <table class="j3-handoff-table">
          <caption class="j3-handoff-sr-only">{{ props.label }} handoff items</caption>
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Handoff</th>
              <th scope="col">Time</th>
              <th scope="col">Item</th>
              <th scope="col">Outcome</th>
              <th scope="col">Value</th>
              <th scope="col">Reason</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="tableRows.length === 0">
              <td colspan="7" class="j3-handoff-unrecorded">No handoffs recorded.</td>
            </tr>
            <tr
              v-for="row in tableRows"
              :key="row.key"
              :class="row.status !== 'empty' ? `j3-handoff-tr--${row.status}` : ''"
            >
              <td class="j3-handoff-td-num">{{ row.stepCode }}</td>
              <td class="j3-handoff-td-strong">{{ row.route }}</td>
              <td :class="['j3-handoff-td-num', !row.handoffTime.recorded ? 'j3-handoff-unrecorded' : '']">
                {{ row.handoffTime.text }}
              </td>
              <td :class="row.status === 'dropped' ? 'j3-handoff-item-label--dropped' : ''">
                {{ row.itemLabel }}
              </td>
              <td>
                <span
                  v-if="row.status !== 'empty'"
                  :class="['j3-handoff-tag', `j3-handoff-tag--${row.status}`]"
                >
                  <span aria-hidden="true">{{ row.statusGlyph }}</span>
                  {{ row.statusText }}
                </span>
                <span v-else class="j3-handoff-unrecorded">{{ row.statusText }}</span>
              </td>
              <td :class="!row.value.recorded ? 'j3-handoff-unrecorded' : ''">{{ row.value.text }}</td>
              <td :class="!row.reason.recorded ? 'j3-handoff-unrecorded' : ''">{{ row.reason.text }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="j3-handoff-sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ liveAnnouncement }}
    </div>
  </section>
</template>
