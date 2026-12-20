<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import { wizardDefaults, type J3WizardEvents, type J3WizardProps, type J3WizardSlots, type J3WizardStep } from "../metadata/wizard";
import J3Button from "./J3Button.vue";

export type { J3WizardProps, J3WizardStep } from "../metadata/wizard";

const props = withDefaults(defineProps<J3WizardProps>(), wizardDefaults);
const emit = defineEmits<J3WizardEvents>();
defineSlots<J3WizardSlots>();
const selectable = useSelectable("content", () => props.selectable);
// Never silently select a different step when the parent's list shrinks.
const currentIndex = computed(() => {
  const index = props.modelValue;
  return Number.isInteger(index) && index >= 0 && index < props.steps.length ? index : -1;
});
const current = computed(() => props.steps[currentIndex.value]);
const last = computed(() => currentIndex.value >= 0 && currentIndex.value === props.steps.length - 1);
const forwardLabel = computed(() => last.value ? props.finishLabel : props.nextLabel);
const backDisabled = computed(() => currentIndex.value <= 0 || props.busy);
const forwardDisabled = computed(() => currentIndex.value < 0 || props.disabled);
const body = useTemplateRef<HTMLDivElement>("body");
const actions = useTemplateRef<HTMLDivElement>("actions");

function parentAcrossShadow(el: Element): Element | null {
  if (el.parentElement) return el.parentElement;
  const node = el.getRootNode();
  return "host" in node && node.host instanceof Element ? node.host : null;
}

function isUnavailableAction(action: HTMLElement): boolean {
  const explicitTab = action.getAttribute("tabindex");
  const hasNonNegativeTab = explicitTab !== null && Number.parseInt(explicitTab, 10) >= 0;
  if (explicitTab !== null && !hasNonNegativeTab) return true;
  if (action.matches(":disabled")) return true;
  if (!hasNonNegativeTab) {
    if (action.tagName === "DETAILS" && action.querySelector(":scope > summary")) return true;
    if (action.tagName === "SUMMARY" && (action.parentElement?.tagName !== "DETAILS" || action !== action.parentElement.querySelector(":scope > summary"))) return true;
    if (action.hasAttribute("contenteditable")) {
      const ce = action.getAttribute("contenteditable")!.toLowerCase();
      if (!["", "true", "plaintext-only"].includes(ce)
        && !action.matches('button, input:not([type="hidden"]), select, textarea, a[href], area[href], summary, details, audio[controls], video[controls], iframe')) {
        return true;
      }
    }
  }
  for (let cur: Element | null = action; cur; cur = parentAcrossShadow(cur)) {
    if (cur.hasAttribute("hidden") || cur.getAttribute("aria-disabled") === "true") return true;
    const parent = cur.parentElement;
    if (parent?.tagName === "DETAILS" && !parent.hasAttribute("open") && cur !== parent.querySelector(":scope > summary")) return true;
  }
  return false;
}

// Capture focus before native disabled takes it away. A busy primary stays focusable.
watch([backDisabled, forwardDisabled], async () => {
  const row = actions.value;
  if (!row) return;
  const root = row.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  const focused = active instanceof HTMLElement && row.contains(active) && active.matches("button")
    ? active
    : row.querySelector<HTMLElement>("button:focus");
  if (!focused) return;
  const doc = row.ownerDocument;
  const roots: Array<Document | ShadowRoot> = [root];
  let currentRoot: Node = root;
  while ("host" in currentRoot && currentRoot.host instanceof Node) {
    currentRoot = currentRoot.host.getRootNode();
    if (("activeElement" in currentRoot) && !roots.includes(currentRoot as Document | ShadowRoot)) {
      roots.push(currentRoot as Document | ShadowRoot);
    }
  }
  if (!roots.includes(doc)) roots.push(doc);
  let moved = false;
  const onFocusMove = (event: Event) => {
    if (event.target !== focused) moved = true;
  };
  for (const targetRoot of roots) {
    targetRoot.addEventListener("focus", onFocusMove, true);
    targetRoot.addEventListener("focusin", onFocusMove, true);
  }
  try {
    await nextTick();
  } finally {
    for (const targetRoot of roots) {
      targetRoot.removeEventListener("focus", onFocusMove, true);
      targetRoot.removeEventListener("focusin", onFocusMove, true);
    }
  }
  if (moved || !focused.matches(":disabled")) return;
  const inRoot = root.activeElement;
  const stayedOrLost = inRoot === focused
    || ((inRoot === null || inRoot === doc.body)
      && (doc.activeElement === doc.body || doc.activeElement === null || ("host" in root && doc.activeElement === root.host)));
  if (!stayedOrLost) return;
  const available = row.querySelectorAll<HTMLElement>(
    'button:not(:disabled), input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], area[href], summary, details, [contenteditable]:not([contenteditable="false"]), audio[controls], video[controls], iframe, [tabindex]:not([tabindex^="-"])',
  );
  for (const action of available) {
    if (isUnavailableAction(action)) continue;
    let focusedAny = false;
    const onFocus = () => { focusedAny = true; };
    for (const targetRoot of roots) {
      targetRoot.addEventListener("focus", onFocus, true);
      targetRoot.addEventListener("focusin", onFocus, true);
    }
    try {
      action.focus();
    } finally {
      for (const targetRoot of roots) {
        targetRoot.removeEventListener("focus", onFocus, true);
        targetRoot.removeEventListener("focusin", onFocus, true);
      }
    }
    if (focusedAny || root.activeElement === action) return;
  }
  body.value?.focus();
});

function label(step: J3WizardStep) {
  return typeof step === "object" ? step.label ?? step.title ?? step.name ?? String(step) : String(step);
}

// The parent can validate a proposed index before updating the model.
function back() {
  if (!backDisabled.value) emit("update:modelValue", currentIndex.value - 1);
}

function forward() {
  if (forwardDisabled.value || props.busy) return;
  if (last.value) emit("finish");
  else emit("update:modelValue", currentIndex.value + 1);
}
</script>

<template>
  <section class="j3-wizard" data-j3-cmp="J3Wizard" :data-j3-selectable="String(selectable)">
    <ol class="j3-wizard-steps">
      <template v-for="(step, index) in steps" :key="index">
        <li v-if="index" class="j3-wizard-line" aria-hidden="true" />
        <li class="j3-wizard-step" :class="{ 'j3-wizard-step--done': index < currentIndex }" :aria-current="index === currentIndex ? 'step' : undefined">
          <span class="j3-wizard-mark" aria-hidden="true">{{ index < currentIndex ? '✓' : index === currentIndex ? '●' : '○' }}</span>
          <span>{{ index + 1 }}. {{ label(step) }}</span>
          <span v-if="index < currentIndex" class="j3-wizard-sr"> (done)</span>
        </li>
      </template>
    </ol>
    <!-- Keep each polite announcement independent so clearing busy never repeats the step. -->
    <span class="j3-wizard-sr" aria-live="polite" aria-atomic="true">
      <template v-if="current !== undefined">Step {{ currentIndex + 1 }} of {{ steps.length }}: {{ label(current) }}</template>
    </span>
    <span class="j3-wizard-sr" role="status">
      <template v-if="busy && !forwardDisabled">{{ forwardLabel }} in progress</template>
    </span>
    <div ref="body" class="j3-wizard-body" tabindex="-1"><slot :index="currentIndex" :step="current" /></div>
    <div ref="actions" class="j3-wizard-actions">
      <J3Button variant="tertiary" :disabled="backDisabled" @click="back">{{ backLabel }}</J3Button>
      <span class="j3-wizard-gap" />
      <slot name="actions" />
      <J3Button variant="primary" :disabled="forwardDisabled" :loading="busy" @click="forward">{{ forwardLabel }}</J3Button>
    </div>
  </section>
</template>
