<script setup lang="ts">
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import MarkedText from "../components/MarkedText.vue";

/* A card for each app, with a small picture of it in the theme's colours. The pictures are drawings: a screen reader
   hears only the name and what the theme is. */
defineProps<{ model: DocPageModel }>();

const PICTURES: Record<string, string> = {
  "app-telegram": "chat", "app-chatgpt": "chat", "app-claude-code": "diff", "app-orca": "work", "app-obsidian": "work",
};
const pictureOf = (id: string) => PICTURES[id] ?? "terminal";
</script>

<template>
  <DocPageTemplate :model="model" related="none">
    <template #body-all-apps="{ section }">
      <p>{{ section.paragraphs[0] }}</p>
      <div class="docs-theme-cards">
        <a v-for="(link, index) in section.links" :key="link.id" :href="link.href" class="docs-theme-card">
          <span :class="['docs-theme-card-picture', `is-${pictureOf(link.id)}`]" aria-hidden="true">
            <span class="docs-theme-card-bar"><i /><i /><i /><span>{{ link.label }}</span></span>
            <template v-if="pictureOf(link.id) === 'terminal'">
              <span><b>$</b> pnpm build</span><span class="is-ok">✓ built 153 components</span><span class="is-warn">! one preview out of date</span><span><b>$</b> <u /></span>
            </template>
            <template v-else-if="pictureOf(link.id) === 'chat'">
              <span lang="zh-CN">请确认标签数量</span><span class="is-own">18 labels, sending now ✓✓</span><span lang="zh-CN">谢谢</span>
            </template>
            <template v-else-if="pictureOf(link.id) === 'diff'">
              <span class="is-removed">- <b>const</b> workers <span class="is-operator">=</span> <em>2</em></span><span class="is-added">+ <b>const</b> workers <span class="is-operator">=</span> <em>4</em></span><span class="docs-theme-card-code">queue<span class="is-operator">.</span><span class="is-function">start</span><span class="is-bracket">()</span></span>
            </template>
            <template v-else>
              <span class="docs-theme-card-tabs"><span>Queue 8</span><span>Active 2</span></span><span class="docs-theme-card-code"><b>const</b> jobs <span class="is-operator">=</span> <em>24</em></span><span>Dispatch checklist</span>
            </template>
          </span>
          <strong>{{ link.label }}</strong>
          <small>{{ section.tables[0].rows[index][1] }}</small>
        </a>
      </div>
    </template>
    <template #body-install-any="{ section }">
      <ol class="docs-theme-steps">
        <li v-for="step in section.bullets" :key="step"><MarkedText :text="step" /></li>
      </ol>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-theme-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: var(--v5-size-space-8);
}

.docs-theme-card {
  display: grid;
  align-content: start;
  gap: var(--v5-size-space-4);
  min-width: 0;
  padding: var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
  color: var(--color-v5-rose);
  text-decoration: none;
}

.docs-theme-card:hover {
  border-color: var(--color-v5-active);
}

.docs-theme-card:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: -1px;
}

.docs-theme-card strong {
  color: var(--color-v5-heading);
  font-size: 0.75rem;
  line-height: var(--v5-type-leading-reading);
}

.docs-theme-card small {
  color: var(--color-v5-rose);
  font-size: var(--v5-type-font-caption);
  line-height: 1rem;
}

.docs-theme-card-picture {
  display: block;
  height: 104px;
  margin-bottom: var(--v5-size-space-4);
  overflow: hidden;
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
  color: var(--color-v5-text);
  font-size: var(--v5-type-font-reading);
  line-height: 1.25rem;
}

.docs-theme-card-picture > span:not(.docs-theme-card-bar) {
  display: block;
  padding-inline: var(--v5-size-space-8);
  white-space: nowrap;
}

.docs-theme-card-bar {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-4);
  height: 16px;
  margin-bottom: var(--v5-size-space-4);
  padding-inline: var(--v5-size-space-6);
  border-bottom: 1px solid var(--color-v5-line);
  color: var(--color-v5-rose);
  font-size: 0.625rem;
  line-height: 15px;
}

.docs-theme-card-bar > i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--color-v5-line);
}

.docs-theme-card-bar > span {
  margin-inline-start: var(--v5-size-space-4);
}

.docs-theme-card-bar > i:first-child {
  background: var(--color-v5-active);
}

.docs-theme-card-picture b {
  color: var(--color-v5-syntax-keyword);
  font-weight: 400;
}

.docs-theme-card-picture em {
  color: var(--color-v5-syntax-number);
  font-style: normal;
}

.docs-theme-card-picture .is-operator {
  color: var(--color-v5-syntax-operator);
}

.docs-theme-card-picture .is-function {
  color: var(--color-v5-syntax-function);
}

.docs-theme-card-picture .is-bracket {
  color: var(--color-v5-syntax-bracket);
}

.docs-theme-card-picture.is-terminal b {
  color: var(--color-v5-accent);
  font-weight: 700;
}

/* v1.38's indent; the page template gives a page's lists three characters. */
.docs-section > ol.docs-theme-steps {
  padding-inline-start: 18px;
}

.docs-theme-card-code {
  color: var(--color-v5-syntax-plain);
}

.is-terminal .is-ok {
  color: var(--color-v5-green);
}

.is-terminal .is-warn {
  color: var(--color-v5-gold);
}

.is-terminal u {
  display: inline-block;
  width: 6px;
  height: 10px;
  background: var(--color-v5-bright);
  vertical-align: middle;
}

.docs-theme-card-picture.is-chat > span:not(.docs-theme-card-bar) {
  width: max-content;
  max-width: 100%;
  padding: 1px var(--v5-size-space-6);
  border: 1px solid var(--color-v5-line);
  border-radius: 6px;
  font-family: var(--v5-type-font-sans);
  font-variant-numeric: tabular-nums;
  /* Also for the Chinese lines, which are taller in running text. */
  line-height: 1.25rem;
}

.docs-theme-card-picture.is-chat > span.is-own {
  border-color: var(--color-v5-frame-hover);
  background: var(--color-v5-message-own);
}

.is-diff .is-removed {
  background: var(--color-v5-diff-remove);
}

.is-diff .is-added {
  background: var(--color-v5-diff-add);
  color: var(--color-v5-heading);
}

.docs-theme-card-picture > .docs-theme-card-tabs:not(.docs-theme-card-bar) {
  display: flex;
  gap: var(--v5-size-space-8);
}

.docs-theme-card-tabs > span:first-child {
  border-bottom: 1px solid var(--color-v5-active);
  color: var(--color-v5-heading);
}
</style>
