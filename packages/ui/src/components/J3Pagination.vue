<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, useAttrs } from "vue";
import { useSelectable } from "../config";
import {
  paginationDefaults,
  type J3PaginationEvents,
  type J3PaginationProps,
  type J3PaginationSlots,
} from "../metadata/pagination";
import { buttonGroupKey } from "../primitives/button-row";
import J3Button from "./J3Button.vue";

export type { J3PaginationEvents, J3PaginationProps, J3PaginationSlots } from "../metadata/pagination";

defineOptions({ name: "J3Pagination", inheritAttrs: false });
const props = withDefaults(defineProps<J3PaginationProps>(), paginationDefaults);
const emit = defineEmits<J3PaginationEvents>();
defineSlots<J3PaginationSlots>();

const selectable = useSelectable("chrome", () => props.selectable);
const attrs = useAttrs();
// Provide buttonGroupKey so J3Button wraps its text in .j3-button-label (matching v1.38's span.label),
// letting disabled Previous/Next fade only their label while keeping the joined frame intact.
provide(buttonGroupKey, true);

const isCoarse = ref(false);
let pointerQuery: MediaQueryList | null = null;
const syncPointer = () => {
  isCoarse.value = Boolean(pointerQuery?.matches);
};

onMounted(() => {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    pointerQuery = window.matchMedia("(pointer: coarse)");
    syncPointer();
    pointerQuery.addEventListener("change", syncPointer);
  }
});

onBeforeUnmount(() => {
  pointerQuery?.removeEventListener("change", syncPointer);
  pointerQuery = null;
});

const rootAttrs = computed(() => {
  const { "aria-label": _ariaLabel, "aria-labelledby": _ariaLabelledby, ...rest } = attrs;
  void _ariaLabel;
  void _ariaLabelledby;
  return rest;
});

const navAriaLabelledby = computed(() =>
  typeof attrs["aria-labelledby"] === "string" && attrs["aria-labelledby"] ? attrs["aria-labelledby"] : undefined,
);

const navAriaLabel = computed(() => {
  if (navAriaLabelledby.value) return undefined;
  return typeof attrs["aria-label"] === "string" && attrs["aria-label"] ? attrs["aria-label"] : "Pagination";
});

const currentPage = computed(() => (Number.isFinite(props.modelValue) ? Math.floor(props.modelValue) : 1));
const totalPages = computed(() => (Number.isFinite(props.pages) ? Math.floor(props.pages) : 1));
const appendMode = computed(() => Boolean(props.more || isCoarse.value));
const atFirst = computed(() => currentPage.value <= 1);
const atLast = computed(() => currentPage.value >= totalPages.value);

type PageToken = { kind: "page"; page: number } | { kind: "ellipsis"; key: string };

// v1.38 navigation.js page window: {1, max(2, current - 1), current, current + 1, pages} filtered to 1..pages.
const pageTokens = computed<PageToken[]>(() => {
  const cur = currentPage.value;
  const total = totalPages.value;
  const nums = [...new Set([1, Math.max(2, cur - 1), cur, cur + 1, total])]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  const tokens: PageToken[] = [];
  for (let i = 0; i < nums.length; i += 1) {
    const n = nums[i];
    if (i > 0 && n - nums[i - 1] > 1) {
      tokens.push({ kind: "ellipsis", key: `gap-${nums[i - 1]}-${n}` });
    }
    tokens.push({ kind: "page", page: n });
  }
  return tokens;
});

function goTo(page: number): void {
  if (page < 1 || page > totalPages.value) return;
  emit("update:modelValue", page);
}

function onMore(): void {
  if (atLast.value) return;
  if (!props.more) emit("update:modelValue", currentPage.value + 1);
  emit("more");
}
</script>

<template>
  <nav
    v-bind="rootAttrs"
    class="j3-pagination"
    data-j3-cmp="J3Pagination"
    :aria-label="navAriaLabel"
    :aria-labelledby="navAriaLabelledby"
    :data-j3-selectable="String(selectable)"
  >
    <J3Button
      v-if="appendMode"
      class="j3-pagination-more"
      variant="secondary"
      :disabled="atLast"
      @click="onMore"
    >
      {{ isCoarse ? "Load more" : "Show more" }}
    </J3Button>
    <template v-else>
      <J3Button
        class="j3-pagination-prev"
        variant="secondary"
        :disabled="atFirst"
        @click="goTo(currentPage - 1)"
      >
        Previous
      </J3Button>
      <span class="j3-pagination-pages">
        <template v-for="token in pageTokens" :key="token.kind === 'page' ? token.page : token.key">
          <span v-if="token.kind === 'ellipsis'" class="j3-pagination-ellipsis" aria-hidden="true">…</span>
          <J3Button
            v-else
            class="j3-pagination-page"
            variant="tertiary"
            :aria-label="`Page ${token.page}`"
            :aria-current="token.page === currentPage ? 'page' : undefined"
            @click="goTo(token.page)"
          >
            {{ token.page }}
          </J3Button>
        </template>
      </span>
      <J3Button
        class="j3-pagination-next"
        variant="secondary"
        :disabled="atLast"
        @click="goTo(currentPage + 1)"
      >
        Next
      </J3Button>
    </template>
  </nav>
</template>
