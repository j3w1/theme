<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  shallowRef,
  watch,
} from "vue";
import { version as pkgVersion } from "../../package.json";
import { useSelectable } from "../config";
import {
  J3_APP_BAR_VERSION_KEY,
  appBarDefaults,
  appBarFullVersion,
  appBarShortVersion,
  appBarThemeVersion,
  type J3AppBarFit,
  type J3AppBarProps,
  type J3AppBarSlots,
} from "../metadata/app-bar";
import J3Button from "./J3Button.vue";
import J3Popover from "./J3Popover.vue";
import J3Tooltip from "./J3Tooltip.vue";

export type {
  J3AppBarFit,
  J3AppBarProps,
  J3AppBarSlots,
  J3AppBarVersionContext,
} from "../metadata/app-bar";

defineOptions({ name: "J3AppBar" });
const props = withDefaults(defineProps<J3AppBarProps>(), appBarDefaults);
defineSlots<J3AppBarSlots>();

const selectable = useSelectable("chrome", () => props.selectable);

const bar = ref<HTMLElement | null>(null);
const menu = shallowRef<HTMLElement | null>(null);
const fit = ref<J3AppBarFit>("full");
const wrap = ref(false);
// Bound via Record to satisfy strictTemplates dataAttributes checks (same pattern as J3RouteProgress).
const rowAttrs = computed<Record<string, string | undefined>>(() => ({
  "data-fit": fit.value,
  "data-wrap": wrap.value ? "true" : undefined,
}));

const release = appBarThemeVersion(pkgVersion);
const short = appBarShortVersion(release);
const full = computed(() => (props.stamp ? appBarFullVersion(release, props.version, props.appVersion) : ""));

provide(J3_APP_BAR_VERSION_KEY, { menu, text: full });

let observer: ResizeObserver | undefined;
let changes: MutationObserver | undefined;
let observedRow: HTMLElement | null = null;
let unmounted = false;
let measuring = false;

function disconnectObservers(): void {
  observer?.disconnect();
  observer = undefined;
  changes?.disconnect();
  changes = undefined;
  observedRow = null;
}

function observeRow(row: HTMLElement | null): void {
  if (unmounted) {
    disconnectObservers();
    return;
  }
  if (row === observedRow) return;
  disconnectObservers();
  if (!row) return;
  observedRow = row;
  if (typeof ResizeObserver === "function") {
    observer = new ResizeObserver(measure);
    observer.observe(row);
  }
  if (typeof MutationObserver === "function") {
    changes = new MutationObserver((records) => {
      const relevant = records.some((record) => {
        const target = record.target instanceof Element ? record.target : record.target.parentElement;
        if (!target) return true;
        return !target.closest(".j3-popover-panel, .j3-tooltip-tip");
      });
      if (relevant) measure();
    });
    changes.observe(row, {
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["style", "class", "hidden", "dir"],
      subtree: true,
    });
  }
}

function measure(): void {
  const row = bar.value;
  if (!row || unmounted || measuring || typeof window === "undefined") return;
  measuring = true;
  try {
    // What a control in the bar opened stays its descendant, but takes no room in it.
    const opened = (el: Element): boolean => {
      const overlay = el.closest(".j3-popover-panel, .j3-dialog, dialog, [role=dialog]");
      return !!overlay && row.contains(overlay);
    };
    const options = [...row.querySelectorAll<HTMLElement>(".j3-menu")].filter((el) => !opened(el));
    const more = options.find((el) => el.querySelector('[aria-label="More"]')) ?? options.at(-1) ?? null;

    // Re-read both row edges on every step because tighter fit levels narrow the outer padding
    // and RTL layouts overflow across the physical left edge.
    const fits = (): boolean => {
      if (row.scrollWidth > row.clientWidth + 1) return false;
      const bounds = row.getBoundingClientRect();
      return [
        ...row.querySelectorAll<HTMLElement>(":scope > *, .j3-app-bar-end > *, .j3-app-bar-version, .j3-cluster > *"),
      ].every((el) => {
        if (opened(el)) return true;
        const rect = el.getBoundingClientRect();
        if (!rect.width) return true;
        return rect.left >= bounds.left - 0.25 && rect.right <= bounds.right + 0.25;
      });
    };

    const clipped = (): boolean =>
      [...row.querySelectorAll<HTMLElement>(":scope > .j3-tabs > .j3-scroll-area-viewport")].some(
        (viewport) => viewport.scrollWidth > viewport.clientWidth + 1,
      );

    // The end group's controls share one line: a cluster in it may break into lines of its own.
    const endOnOneLine = (): boolean => {
      const boxes = [...row.querySelectorAll<HTMLElement>(".j3-app-bar-end > *, .j3-app-bar-end .j3-cluster > *")]
        .filter((el) => !opened(el))
        .map((el) => el.getBoundingClientRect())
        .filter((rect) => rect.width);
      return !boxes.length || Math.max(...boxes.map((rect) => rect.top)) < Math.min(...boxes.map((rect) => rect.bottom));
    };

    delete row.dataset.wrap;
    row.dataset.fit = "full";
    let nextFit: J3AppBarFit = "full";
    let nextWrap = false;

    const coarse = typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    if (coarse) {
      if (!fits() || clipped()) {
        row.dataset.wrap = "true";
        nextWrap = true;
      }
      fit.value = "full";
      wrap.value = nextWrap;
      menu.value = null;
      return;
    }

    const levels: readonly J3AppBarFit[] = [
      "compact",
      "tight",
      more ? "more" : "fallback",
      more ? "dense" : "fallback-dense",
    ];
    for (const level of levels) {
      if (fits()) break;
      row.dataset.fit = level;
      nextFit = level;
    }

    // Last-resort wrap: inline tabs move onto their own full-width row below the brand and end group,
    // and bars without inline tabs reflow their control groups so nothing overflows in LTR or RTL.
    // It takes the roomiest step that keeps the end group on one line; if none does, the group breaks at the densest (A274).
    if (!fits() || clipped()) {
      row.dataset.wrap = "true";
      nextWrap = true;
      const wrapLevels: readonly J3AppBarFit[] = [
        "full",
        "compact",
        "tight",
        more ? "more" : "fallback",
        more ? "dense" : "fallback-dense",
      ];
      for (const level of wrapLevels) {
        row.dataset.fit = level;
        nextFit = level;
        if (fits() && endOnOneLine()) break;
      }
    }

    fit.value = nextFit;
    wrap.value = nextWrap;
    menu.value = props.stamp && (nextFit === "more" || nextFit === "dense") ? more : null;
  } finally {
    measuring = false;
  }
}

watch(
  bar,
  (row) => {
    observeRow(row);
    if (row && !unmounted) measure();
  },
  { flush: "post" },
);

onMounted(() => {
  observeRow(bar.value);
  if (typeof document !== "undefined") {
    void document.fonts?.ready.then(() => {
      if (!unmounted) measure();
    });
  }
  measure();
});

onUpdated(() => {
  observeRow(bar.value);
  measure();
});

onBeforeUnmount(() => {
  unmounted = true;
  disconnectObservers();
  menu.value = null;
});
</script>

<template>
  <header class="j3-app-bar" data-j3-cmp="J3AppBar" :data-j3-selectable="String(selectable)">
    <div class="j3-app-bar-chrome">
      <div ref="bar" class="j3-app-bar-row" v-bind="rowAttrs">
        <slot v-if="$slots.brand" name="brand" />
        <strong v-else-if="brand" class="j3-app-bar-brand">{{ brand }}</strong>
        <slot />
        <slot v-if="$slots.agents" name="actions" />
        <div class="j3-app-bar-end">
          <span v-if="stamp" class="j3-app-bar-stamp-host">
            <J3Tooltip :text="full">
              <small class="j3-app-bar-version" tabindex="0" :aria-label="full">
                <span class="j3-app-bar-stamp-full">{{ full }}</span>
                <span class="j3-app-bar-stamp-short">{{ short }}</span>
              </small>
            </J3Tooltip>
          </span>
          <slot v-if="$slots.agents" name="agents" />
          <slot v-else-if="$slots.actions" name="actions" />
          <span v-if="stamp" class="j3-app-bar-stamp-fallback">
            <J3Popover label="More">
              <template #trigger="{ toggle, open }">
                <J3Button variant="tertiary" aria-label="More" :aria-expanded="String(open)" @click="toggle">
                  <template #icon>
                    <svg
                      class="j3-app-bar-more-icon"
                      width="18"
                      height="18"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.35"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <circle cx="3.5" cy="8" r="1.1" />
                      <circle cx="8" cy="8" r="1.1" />
                      <circle cx="12.5" cy="8" r="1.1" />
                    </svg>
                  </template>
                </J3Button>
              </template>
              <small class="j3-app-bar-version-note">{{ full }}</small>
            </J3Popover>
          </span>
        </div>
      </div>
      <div v-if="$slots.place" class="j3-app-bar-place"><slot name="place" /></div>
      <div v-if="$slots.route" class="j3-app-bar-route"><slot name="route" /></div>
    </div>
    <nav
      v-if="$slots.tabs"
      :class="bottomTabs ? 'j3-bottom-tabs' : 'j3-app-bar-tabs'"
      :role="bottomTabs ? undefined : 'none'"
      :aria-label="bottomTabs ? 'Main destinations' : undefined"
    >
      <slot name="tabs" />
    </nav>
  </header>
</template>
