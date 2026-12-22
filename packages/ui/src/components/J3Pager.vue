<script setup lang="ts">
import { computed, inject, provide } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import { pagerDefaults, sectionHref, type J3PagerLink, type J3PagerProps } from "../metadata/docs-kit";
import { safeUrl } from "../primitives/url";

defineOptions({ name: "J3Pager" });

export type { J3PagerLink, J3PagerProps } from "../metadata/docs-kit";

const props = withDefaults(defineProps<J3PagerProps>(), pagerDefaults);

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

function resolveLink(link: J3PagerLink | undefined): { href: string | undefined; label: string } | null {
  if (!link || !link.label) return null;
  const href = link.href ? safeUrl(link.href) ?? undefined : sectionHref(link.id);
  return { href, label: link.label };
}

const prevLink = computed(() => resolveLink(props.previous));
const nextLink = computed(() => resolveLink(props.next));
</script>

<template>
  <nav
    class="j3-pager"
    aria-label="Previous and next page"
    data-j3-cmp="J3Pager"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <a v-if="prevLink && prevLink.href" class="j3-pager-link j3-pager-prev" :href="prevLink.href">
      <small class="j3-pager-dir">Previous</small>
      <span class="j3-pager-label">{{ prevLink.label }}</span>
    </a>
    <span v-else-if="prevLink" class="j3-pager-link j3-pager-prev j3-pager-link--static">
      <small class="j3-pager-dir">Previous</small>
      <span class="j3-pager-label">{{ prevLink.label }}</span>
    </span>
    <span v-else class="j3-pager-spacer" aria-hidden="true" />

    <a v-if="nextLink && nextLink.href" class="j3-pager-link j3-pager-next" :href="nextLink.href">
      <small class="j3-pager-dir">Next</small>
      <span class="j3-pager-label">{{ nextLink.label }}</span>
    </a>
    <span v-else-if="nextLink" class="j3-pager-link j3-pager-next j3-pager-link--static">
      <small class="j3-pager-dir">Next</small>
      <span class="j3-pager-label">{{ nextLink.label }}</span>
    </span>
    <span v-else class="j3-pager-spacer" aria-hidden="true" />
  </nav>
</template>
