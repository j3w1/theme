<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import {
  clampProgress,
  routeProgressDefaults,
  type J3RouteProgressProps,
} from "../metadata/progress";

export type { J3RouteProgressProps, J3RouteProgressState } from "../metadata/progress";

type Phase = "idle" | "loading" | "finishing" | "error" | "fading";

const props = withDefaults(defineProps<J3RouteProgressProps>(), routeProgressDefaults);
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);

const pct = ref(0);
const phase = ref<Phase>("idle");
const announced = ref("");
const mounted = ref(false);
let trickleTimer: ReturnType<typeof setInterval> | null = null;
let fadeTimer: ReturnType<typeof setTimeout> | null = null;
let busyApplied = false;

const clearTimers = () => {
  if (trickleTimer !== null) {
    clearInterval(trickleTimer);
    trickleTimer = null;
  }
  if (fadeTimer !== null) {
    clearTimeout(fadeTimer);
    fadeTimer = null;
  }
};

const reduced = () =>
  config.value.motion === "reduce" ||
  (mounted.value &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches);

function setMainBusy(busy: boolean) {
  if (typeof document === "undefined") return;
  if (busy && props.inline) return;
  if (!busy && !busyApplied) return;
  const main = document.querySelector("main[data-page]");
  if (main) {
    if (busy) {
      main.setAttribute("aria-busy", "true");
      busyApplied = true;
    } else {
      main.removeAttribute("aria-busy");
      busyApplied = false;
    }
  } else if (!busy) {
    busyApplied = false;
  }
}

function scheduleFade(holdMs: number) {
  if (!mounted.value) return;
  const isReduced = reduced();
  fadeTimer = setTimeout(() => {
    phase.value = "fading";
    fadeTimer = setTimeout(() => {
      phase.value = "idle";
      pct.value = 0;
      fadeTimer = null;
    }, isReduced ? 0 : 200);
  }, isReduced ? 0 : holdMs);
}

function startTrickle() {
  if (!mounted.value || props.progress != null) return;
  if (reduced()) {
    pct.value = 48;
    return;
  }
  trickleTimer = setInterval(() => {
    if (pct.value < 90) pct.value = Math.min(90, +(pct.value + (90 - pct.value) * 0.22).toFixed(1));
  }, 180);
}

function start() {
  clearTimers();
  phase.value = "loading";
  announced.value = "";
  if (mounted.value) setMainBusy(true);
  if (props.progress != null) {
    pct.value = clampProgress(props.progress, 100, 0);
    return;
  }
  if (reduced()) {
    pct.value = 48;
    return;
  }
  pct.value = 14;
  startTrickle();
}

function finish() {
  clearTimers();
  setMainBusy(false);
  phase.value = "finishing";
  pct.value = 100;
  announced.value = "Loaded";
  scheduleFade(80);
}

function fail() {
  clearTimers();
  setMainBusy(false);
  phase.value = "error";
  pct.value = 100;
  announced.value = "Navigation failed";
  scheduleFade(320);
}

function reset() {
  clearTimers();
  setMainBusy(false);
  phase.value = "idle";
  pct.value = 0;
  announced.value = "";
}

watch(
  () => [props.loading, props.state, props.progress] as const,
  ([loading, st, prog], prev) => {
    const [prevLoading, prevSt] = prev ?? [false, undefined, undefined];
    if (st === "error") fail();
    else if (st === "finish") finish();
    else if (st === "loading" || loading) start();
    else if (st === "idle" && prevSt && prevSt !== "idle") reset();
    else if (!loading && prevLoading) finish();
    else if (prog != null && prog > 0) {
      clearTimers();
      phase.value = "loading";
      pct.value = clampProgress(prog, 100, 0);
    }
  },
  { immediate: true },
);

watch(
  () => props.inline,
  inline => {
    if (inline) setMainBusy(false);
    else if (mounted.value && phase.value === "loading") setMainBusy(true);
  },
);

onMounted(() => {
  mounted.value = true;
  if (phase.value === "loading") {
    setMainBusy(true);
    if (props.progress == null) startTrickle();
  } else if (phase.value === "finishing") {
    scheduleFade(80);
  } else if (phase.value === "error") {
    scheduleFade(320);
  }
});

onBeforeUnmount(() => {
  mounted.value = false;
  clearTimers();
  setMainBusy(false);
});

const visible = computed(() => phase.value !== "idle");
const isError = computed(() => phase.value === "error");
const isFading = computed(() => phase.value === "fading");
const accessibleLabel = computed(() => props.label || "Page loading");
const stateAttr = computed<Record<string, string>>(() => ({ "data-state": phase.value }));
const fillStyle = computed(() => ({
  transform: `scaleX(${(visible.value ? pct.value : 0) / 100})`,
}));
</script>

<template>
  <div
    :class="[
      'j3-route-progress',
      {
        'j3-route-progress--inline': inline,
        'j3-route-progress--visible': visible,
        'j3-route-progress--error': isError,
        'j3-route-progress--fading': isFading,
      },
    ]"
    role="progressbar"
    :aria-label="accessibleLabel"
    :aria-valuemin="0"
    :aria-valuemax="100"
    :aria-valuenow="visible ? Math.round(pct) : undefined"
    :aria-hidden="visible ? undefined : 'true'"
    v-bind="stateAttr"
    data-j3-cmp="J3RouteProgress"
    :data-j3-selectable="String(selectable)"
  >
    <span class="j3-route-progress-fill" :style="fillStyle" />
    <span class="j3-route-progress-sr" aria-live="polite" aria-atomic="true">{{ announced }}</span>
  </div>
</template>
