<script setup lang="ts">
import { J3Chip, J3CopyButton, J3HoverCard, J3Icon } from "@j3w1/ui";
import { useCardLink } from "../card-link";
import type { RelatedComponentLink } from "../types";

/* The name of a related component. As in v1.38 it opens a card with what the component is for and its import line. */
defineProps<{ item: RelatedComponentLink }>();

const cardLink = useCardLink();
</script>

<template>
  <J3HoverCard :label="`Component ${item.label}`">
    <!-- Without a class: the hover card then gives the link its underline. -->
    <a :href="item.href" v-bind="cardLink" data-related>{{ item.label }}</a>
    <template #card>
      <div class="docs-component-card">
        <div class="docs-card-name"><strong>{{ item.label }}</strong><J3Chip :label="item.group" /></div>
        <p>{{ item.purpose }}</p>
        <dl>
          <template v-if="item.props.length">
            <dt>Key props</dt><dd class="docs-card-props"><code v-for="name in item.props" :key="name">{{ name }}</code></dd>
          </template>
          <dt>Import</dt><dd><J3CopyButton :value="item.importSnippet" label="Copy import" /></dd>
        </dl>
        <a :href="item.href" class="docs-card-open">Open {{ item.label }}<J3Icon name="arrow" /></a>
      </div>
    </template>
  </J3HoverCard>
</template>

<style scoped>
/* The link keeps the box it has in a plain list of related pages. */
[data-related] {
  display: block;
  padding-block: 0;
  font-size: 0.97em;
}

.docs-card-name {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--v5-size-space-8);
  align-items: baseline;
  min-height: 26px;
  margin-bottom: var(--v5-size-space-4);
  padding-bottom: var(--v5-size-space-4);
  border-bottom: 1px solid var(--color-v5-line);
}

.docs-component-card > dl {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: var(--v5-size-space-4) var(--v5-size-space-8);
  align-items: baseline;
  margin: 0;
}

.docs-component-card dt {
  color: var(--color-v5-rose);
  font-size: var(--v5-type-font-caption);
}

.docs-component-card dd {
  min-width: 0;
  margin: 0;
}

.docs-card-props {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-4);
}

.docs-card-props > code {
  padding: 0 var(--v5-size-space-4);
  border: 1px solid var(--color-v5-line);
  line-height: 1rem;
}

.docs-card-open {
  display: inline-flex;
  gap: var(--v5-size-space-4);
  align-items: center;
  margin-top: var(--v5-size-space-6);
  font-size: var(--v5-type-font-caption);
  text-decoration: none;
}
</style>
