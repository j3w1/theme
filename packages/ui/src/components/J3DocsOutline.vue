<script setup lang="ts">
import { computed, inject, provide } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import {
  docsOutlineDefaults,
  sectionHref,
  type J3DocsOutlineEvents,
  type J3DocsOutlineItem,
  type J3DocsOutlineProps,
  type J3DocsOutlineSlots,
} from "../metadata/docs-kit";
import J3ScrollArea from "./J3ScrollArea.vue";

defineOptions({ name: "J3DocsOutline" });

export type {
  J3DocsOutlineEvents,
  J3DocsOutlineItem,
  J3DocsOutlineMarker,
  J3DocsOutlineProps,
  J3DocsOutlineSlots,
} from "../metadata/docs-kit";

const props = withDefaults(defineProps<J3DocsOutlineProps>(), docsOutlineDefaults);
const emit = defineEmits<J3DocsOutlineEvents>();
defineSlots<J3DocsOutlineSlots>();

const parentConfig = useJ3Config();
const parentSelection = inject(selectionKey, null);
const scopedSelection = computed<J3Selectable | undefined>(() => props.selectable ?? parentSelection?.value);
provide(selectionKey, scopedSelection);
provide(
  J3_CONFIG_KEY,
  computed(() =>
    props.selectable === undefined
      ? parentConfig.value
      : resolveConfig(parentConfig.value, { selectable: props.selectable }),
  ),
);
const resolvedSelectable = useSelectable("content", () => props.selectable);

const safeItems = computed<readonly J3DocsOutlineItem[]>(() => (Array.isArray(props.items) ? props.items : []));

const markerStyle = computed<Record<string, string> | null>(() => {
  const m = props.marker;
  if (!m || !Number.isFinite(m.top) || !Number.isFinite(m.height)) return null;
  return {
    transform: `translateY(${m.top}px)`,
    height: `${Math.max(0, m.height)}px`,
  };
});

// A script-like prefix gives no link at all. Other colons are ordinary id text ("update:open").
const UNSAFE_PREFIX = /^[\s#]*(?:javascript|data|vbscript):/i;

function itemHref(item: J3DocsOutlineItem): string | undefined {
  const prefix = typeof props.prefix === "string" ? props.prefix : "";
  if (UNSAFE_PREFIX.test(prefix)) return undefined;
  return sectionHref(`${prefix}${item.id}`);
}

function itemLabel(item: J3DocsOutlineItem): string {
  return item.text || item.label || item.id;
}

function linkDataAttrs(item: J3DocsOutlineItem): Record<string, unknown> {
  return { "data-active": String(props.active === item.id) };
}
</script>

<template>
  <J3ScrollArea
    class="j3-docs-outline"
    label="Section navigation"
    data-j3-cmp="J3DocsOutline"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
  >
    <nav class="j3-docs-outline-nav" aria-label="On this page">
      <h4 class="j3-docs-outline-heading">On this page</h4>
      <div v-if="safeItems.length" class="j3-docs-outline-toc">
        <i v-if="markerStyle" class="j3-docs-outline-marker" aria-hidden="true" :style="markerStyle" />
        <a
          v-for="(item, idx) in safeItems"
          :key="`${idx}:${item.id}`"
          class="j3-docs-outline-link"
          :href="itemHref(item)"
          :aria-current="active === item.id ? 'location' : undefined"
          v-bind="linkDataAttrs(item)"
          @click="emit('navigate', item.id)"
        >{{ itemLabel(item) }}</a>
      </div>
      <div v-if="$slots.extra" class="j3-docs-outline-extra">
        <slot name="extra" />
      </div>
    </nav>
  </J3ScrollArea>
</template>
