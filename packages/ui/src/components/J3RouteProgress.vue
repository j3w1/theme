<script lang="ts">
// Reference-count route-owned aria-busy per main element. Only claims elements
// that did not already have a host-owned aria-busy attribute, observes external
// writes to aria-busy to yield ownership if the host takes over mid-route, and
// on release only removes aria-busy if the route still owns it.
interface BusyEntry {
  owners: Set<symbol>;
  hostOwned: boolean;
  observer: MutationObserver | null;
}

const busyMains = new WeakMap<Element, BusyEntry>();
</script>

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

const root = ref<HTMLElement | null>(null);
const owner = Symbol("j3-route-progress");
let activeMain: Element | null = null;

const pct = ref(0);
const phase = ref<Phase>("idle");
const errorTone = ref(false);
const announced = ref("");
const mounted = ref(false);
const osReduced = ref(false);
let mediaQuery: MediaQueryList | null = null;
let trickleTimer: ReturnType<typeof setInterval> | null = null;
let fadeTimer: ReturnType<typeof setTimeout> | null = null;

const hasExplicitProgress = (prog: number | undefined): prog is number =>
  typeof prog === "number" && Number.isFinite(prog);
const isPositiveProgress = (prog: number | undefined): prog is number =>
  hasExplicitProgress(prog) && prog > 0;

const stopTrickle = () => {
  if (trickleTimer !== null) {
    clearInterval(trickleTimer);
    trickleTimer = null;
  }
};

const clearTimers = () => {
  stopTrickle();
  if (fadeTimer !== null) {
    clearTimeout(fadeTimer);
    fadeTimer = null;
  }
};

const isReduced = computed(() => config.value.motion === "reduce" || (mounted.value && osReduced.value));

const onMediaChange = (event: MediaQueryListEvent) => {
  osReduced.value = event.matches;
};

function releaseMainBusy() {
  if (!activeMain) return;
  const main = activeMain;
  activeMain = null;
  const entry = busyMains.get(main);
  if (!entry) return;
  if (entry.observer && entry.observer.takeRecords().length > 0) {
    entry.hostOwned = true;
  }
  entry.owners.delete(owner);
  if (entry.owners.size === 0) {
    entry.observer?.disconnect();
    busyMains.delete(main);
    if (!entry.hostOwned && main.getAttribute("aria-busy") === "true") {
      main.removeAttribute("aria-busy");
    }
  }
}

function setMainBusy(busy: boolean) {
  if (typeof document === "undefined") return;
  if (!busy || props.inline) {
    releaseMainBusy();
    return;
  }
  const main = root.value?.closest("main") ?? document.querySelector("main[data-page]");
  if (activeMain && activeMain !== main) releaseMainBusy();
  if (!main) return;
  let entry = busyMains.get(main);
  if (entry) {
    if (entry.observer && entry.observer.takeRecords().length > 0) {
      entry.hostOwned = true;
    }
    if (entry.hostOwned) return;
  } else {
    // Preserve host-owned aria-busy (whether "true" or "false"); do not overwrite or claim it.
    if (main.hasAttribute("aria-busy")) return;
    main.setAttribute("aria-busy", "true");
    entry = { owners: new Set<symbol>(), hostOwned: false, observer: null };
    if (typeof MutationObserver === "function") {
      const targetEntry = entry;
      const observer = new MutationObserver(() => {
        targetEntry.hostOwned = true;
        observer.disconnect();
      });
      observer.observe(main, { attributes: true, attributeFilter: ["aria-busy"] });
      targetEntry.observer = observer;
    }
    busyMains.set(main, entry);
  }
  entry.owners.add(owner);
  activeMain = main;
}

function scheduleFade(holdMs: number) {
  if (!mounted.value) return;
  const reducedNow = isReduced.value;
  fadeTimer = setTimeout(() => {
    phase.value = "fading";
    fadeTimer = setTimeout(() => {
      phase.value = "idle";
      errorTone.value = false;
      pct.value = 0;
      fadeTimer = null;
    }, reducedNow ? 0 : 200);
  }, reducedNow ? 0 : holdMs);
}

function startTrickle() {
  if (!mounted.value || hasExplicitProgress(props.progress)) return;
  stopTrickle();
  if (isReduced.value) {
    pct.value = 48;
    return;
  }
  if (pct.value >= 90) {
    pct.value = 90;
    return;
  }
  trickleTimer = setInterval(() => {
    const next = Math.min(90, +(pct.value + (90 - pct.value) * 0.22).toFixed(1));
    if (next <= pct.value || next >= 90) {
      pct.value = 90;
      stopTrickle();
    } else {
      pct.value = next;
    }
  }, 180);
}

function start() {
  clearTimers();
  phase.value = "loading";
  errorTone.value = false;
  announced.value = "";
  if (mounted.value) setMainBusy(!props.inline);
  if (hasExplicitProgress(props.progress)) {
    pct.value = clampProgress(props.progress, 100, 0);
    return;
  }
  if (isReduced.value) {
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
  errorTone.value = false;
  pct.value = 100;
  announced.value = "Loaded";
  scheduleFade(80);
}

function fail() {
  clearTimers();
  setMainBusy(false);
  phase.value = "error";
  errorTone.value = true;
  pct.value = 100;
  announced.value = "Navigation failed";
  scheduleFade(320);
}

function reset() {
  clearTimers();
  setMainBusy(false);
  phase.value = "idle";
  errorTone.value = false;
  pct.value = 0;
  announced.value = "";
}

watch(
  () => [props.loading, props.state, props.progress, props.inline] as const,
  ([loading, st, prog, inline], prev) => {
    const [prevLoading, prevSt, prevProg] = prev ?? [false, undefined, undefined, false];
    if (st === "error") {
      if (!prev || prevSt !== "error") fail();
      else setMainBusy(false);
    } else if (st === "finish") {
      if (!prev || prevSt !== "finish") finish();
      else setMainBusy(false);
    } else if (st === "idle") {
      if (phase.value !== "idle" || (prevSt && prevSt !== "idle") || prevLoading || isPositiveProgress(prevProg)) reset();
      else setMainBusy(false);
    } else if (!loading && prevLoading && st !== "loading") {
      finish();
    } else if (prevSt === "loading" && st === undefined && !loading && prog === prevProg) {
      reset();
    } else if (
      st === "loading" ||
      loading ||
      (isPositiveProgress(prog) && (!prev || prog !== prevProg || phase.value === "loading"))
    ) {
      if (hasExplicitProgress(prog)) {
        clearTimers();
        phase.value = "loading";
        errorTone.value = false;
        announced.value = "";
        pct.value = clampProgress(prog, 100, 0);
        if (mounted.value) setMainBusy(!inline);
      } else if (phase.value !== "loading" || hasExplicitProgress(prevProg)) {
        start();
      } else if (mounted.value) {
        setMainBusy(!inline);
      }
    } else if (phase.value === "loading" && (prevSt === "loading" || isPositiveProgress(prevProg))) {
      reset();
    } else {
      setMainBusy(false);
    }
  },
  { immediate: true },
);

watch(isReduced, (reducedNow) => {
  if (!mounted.value || phase.value !== "loading" || hasExplicitProgress(props.progress)) return;
  if (reducedNow) {
    stopTrickle();
    pct.value = 48;
  } else if (trickleTimer === null) {
    startTrickle();
  }
});

onMounted(() => {
  mounted.value = true;
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    osReduced.value = mediaQuery.matches;
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", onMediaChange);
    } else if (typeof mediaQuery.addListener === "function") {
      mediaQuery.addListener(onMediaChange);
    }
  }
  if (phase.value === "loading") {
    setMainBusy(!props.inline);
    if (!hasExplicitProgress(props.progress)) startTrickle();
  } else if (phase.value === "finishing") {
    scheduleFade(80);
  } else if (phase.value === "error") {
    scheduleFade(320);
  }
});

onBeforeUnmount(() => {
  mounted.value = false;
  if (mediaQuery) {
    if (typeof mediaQuery.removeEventListener === "function") {
      mediaQuery.removeEventListener("change", onMediaChange);
    } else if (typeof mediaQuery.removeListener === "function") {
      mediaQuery.removeListener(onMediaChange);
    }
    mediaQuery = null;
  }
  clearTimers();
  releaseMainBusy();
});

const visible = computed(() => phase.value !== "idle");
const isError = computed(() => errorTone.value && (phase.value === "error" || phase.value === "fading"));
const isFading = computed(() => phase.value === "fading");
const accessibleLabel = computed(() => props.label || "Page loading");
const stateAttr = computed<Record<string, string>>(() => ({ "data-state": phase.value }));
const fillStyle = computed(() => ({
  transform: `scaleX(${(visible.value ? pct.value : 0) / 100})`,
}));
</script>

<template>
  <div
    ref="root"
    :class="[
      'j3-route-progress',
      {
        'j3-route-progress--inline': inline,
        'j3-route-progress--visible': visible,
        'j3-route-progress--error': isError,
        'j3-route-progress--fading': isFading,
      },
    ]"
    v-bind="stateAttr"
    data-j3-cmp="J3RouteProgress"
    :data-j3-selectable="String(selectable)"
  >
    <div
      class="j3-route-progress-bar"
      role="progressbar"
      :aria-label="accessibleLabel"
      :aria-valuemin="0"
      :aria-valuemax="100"
      :aria-valuenow="visible ? Math.round(pct) : undefined"
      :aria-hidden="visible ? undefined : 'true'"
    >
      <span class="j3-route-progress-fill" :style="fillStyle" />
    </div>
    <span class="j3-route-progress-sr" role="status" aria-live="polite" aria-atomic="true">{{ announced }}</span>
  </div>
</template>
