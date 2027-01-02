<script setup lang="ts">
import { computed, ref } from "vue";
import {
  J3Cluster, J3CopyButton, J3HoverCard, J3Icon, J3Match, J3NumberField, J3SearchField, J3Segmented, J3Status, J3Switch,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import { useCardLink } from "../card-link";
import { vTrimIcons } from "../trim-icons";
import { matchesAll, matchesAny, searchWords } from "../search";
import icons from "./icons.json";

/* Every icon with a search in three languages, a size preview, and the status glyphs beside them. */
defineProps<{ model: DocPageModel }>();

interface IconEntry { name: string; set: string; en?: string; es?: string; zh?: string }

const SETS: Record<string, string> = { platform: "Platforms", work: "Work", interface: "Interface" };
const STATES = ["working", "needs-you", "waiting", "review", "merged", "queued", "ok", "failed", "idle", "unknown", "absent"] as const;

// These platforms' names stay rose beside their marks.
const ROSE_NAMES = ["aliwangwang", "wechat", "taobao", "1688", "1688-app", "tmall"];

const cardLink = useCardLink();
const query = ref("");
const set = ref("All");
const brand = ref(false);
const size = ref(16);

const terms = computed(() => searchWords(query.value));
const words = ({ zh, es, en }: IconEntry) => [zh, es, en].filter(Boolean).join(" ").split(" ").filter(Boolean);
const shown = computed(() => (icons as IconEntry[]).filter((icon) =>
  (set.value === "All" || SETS[icon.set] === set.value) && matchesAll([icon.name, ...words(icon)].join(" "), terms.value)));

const usage = (name: string) => `<J3Icon name="${name}" />`;

/** The words that match the search, or the first Chinese word. */
const tags = (icon: IconEntry) => {
  const matching = terms.value.length ? words(icon).filter((word) => matchesAny(word, terms.value)) : [];
  return matching.join(" ") || icon.zh?.split(" ")[0] || "";
};
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #section-the-set>
      <J3Cluster align="center" class="docs-icon-tools">
        <J3SearchField v-model="query" label="Filter icons" placeholder="Name, English, español, 中文" :count="shown.length" />
        <J3Segmented v-model="set" label="Set" :items="['All', 'Platforms', 'Work', 'Interface']" />
        <J3Switch v-model="brand" label="Brand colour" />
      </J3Cluster>
      <div v-if="shown.length" class="docs-icon-set">
        <div v-for="icon in shown" :id="`icon-${icon.name}`" :key="icon.name" :class="{ 'is-rose': ROSE_NAMES.includes(icon.name) }">
          <J3HoverCard :label="`Icon ${icon.name}`" class="docs-icon-link">
            <!-- Without a class: the hover card then gives the link its underline. -->
            <a v-trim-icons :href="`#icon-${icon.name}`" v-bind="cardLink">
              <J3Icon :name="icon.name" :brand="brand" class="docs-icon-mark" /><code><J3Match :text="icon.name" :query="query" /></code>
            </a>
            <template #card>
              <dl class="docs-icon-card">
                <dt>Preview</dt><dd><J3Icon :name="icon.name" :brand="brand" :size="24" /></dd>
                <dt>Set</dt><dd>{{ SETS[icon.set] }}</dd>
                <dt>Use</dt><dd><J3CopyButton :value="usage(icon.name)" :label="`Copy the usage of ${icon.name}`" /></dd>
                <template v-if="icon.en"><dt>English</dt><dd>{{ icon.en }}</dd></template>
                <template v-if="icon.es"><dt>Español</dt><dd lang="es">{{ icon.es }}</dd></template>
                <template v-if="icon.zh"><dt>中文</dt><dd lang="zh">{{ icon.zh }}</dd></template>
              </dl>
            </template>
          </J3HoverCard>
          <small v-if="tags(icon)" lang="zh"><J3Match :text="tags(icon)" :query="query" /></small>
          <J3CopyButton class="docs-icon-copy" :text="icon.name" :label="`Copy ${icon.name}`" />
        </div>
      </div>
      <p v-else>No matching symbol. Try “caja”, “微信” or “map”.</p>
    </template>

    <!-- The sentence about the control is for the Markdown version, which has no control. -->
    <template #body-sizes>
      <J3Cluster align="end">
        <J3NumberField v-model="size" label="Size in px" :min="12" :max="24" :step="2" />
        <J3Icon v-for="name in ['search', 'clock', 'save', 'chat']" :key="name" :name="name" :size="size" />
      </J3Cluster>
    </template>

    <template #section-glyphs-vs-icons>
      <J3Cluster class="docs-frame">
        <J3Status v-for="state in STATES" :key="state" :state="state" />
        <J3Status state="ok" tone="violet" label="Violet" />
        <J3Status state="review" tone="bright" label="Bright" />
      </J3Cluster>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-icon-tools {
  margin-block: var(--v5-size-space-8);
}

.docs-icon-set {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 224px), 1fr));
  gap: var(--v5-size-space-8) var(--v5-size-space-16);
}

.docs-icon-set > div {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-8);
  min-height: 28px;
  border-bottom: 1px solid var(--color-v5-line);
}

.docs-icon-set small {
  /* A long search word breaks, so the copy button stays in the row. */
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--color-v5-rose);
  font-size: 0.6875rem;
}

/* In a full row only the search word gives way: the name stays whole and the copy button inside the row. */
.docs-icon-link,
.docs-icon-copy {
  flex: none;
}

.docs-icon-set a {
  display: inline-flex;
  align-items: center;
  gap: var(--v5-size-link-icon-gap);
  padding-block: 0;
  /* The underline starts at the name, after the icon and the gap. */
  background-position-x: 1.375em;
  background-size: calc(100% - 1.5em) 8px;
}

.docs-icon-mark {
  width: 1em;
  height: 1em;
}

.docs-icon-mark:not([class*="j3-icon--pr-"]) {
  color: var(--color-v5-rose);
}

.docs-icon-set a > code {
  flex: none;
  color: var(--color-v5-link);
  font-family: var(--v5-type-mono);
  font-size: var(--v5-type-font-inline);
}

.docs-icon-set .is-rose a > code {
  color: var(--color-v5-rose);
}

.docs-frame {
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-primary);
}

@media (max-width: 600px) {
  .docs-frame {
    padding: var(--v5-size-space-10);
  }
}

.docs-icon-copy {
  margin-inline-start: auto;
}

.docs-icon-card {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: var(--v5-size-space-4) var(--v5-size-space-8);
  margin: 0;
  font-size: var(--v5-type-font-ui);
}

.docs-icon-card dt {
  color: var(--color-v5-rose);
}

.docs-icon-card dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
