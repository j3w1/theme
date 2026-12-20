<script setup lang="ts">
// D2-early placeholder layout. Replaced by @j3w1/ui/docs (J3DocsLayout) after C6-02 lands.
import { nextTick, onBeforeUnmount, onMounted, watch } from "vue";
import { useData, useRoute, withBase } from "vitepress";
import { applyLegacyHashTranslation } from "../../lib/legacy-hash.mjs";

const { site, theme, page } = useData();
const route = useRoute();

const translateLegacyHash = () => {
  if (typeof window === "undefined") return;
  if (page.value.isNotFound) return;
  applyLegacyHashTranslation(theme.value?.routeIndex);
};

onMounted(() => {
  translateLegacyHash();
  window.addEventListener("hashchange", translateLegacyHash);
});

onBeforeUnmount(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("hashchange", translateLegacyHash);
  }
});

watch(
  () => [route.path, page.value.isNotFound],
  () => {
    void nextTick(translateLegacyHash);
  },
);
</script>

<template>
  <div class="j3-docs-placeholder">
    <a class="j3-placeholder-skip" href="#main">Skip to content</a>
    <header class="j3-placeholder-header">
      <a class="j3-placeholder-brand" :href="withBase('/')">{{ site.title }}</a>
      <nav aria-label="Primary sections" class="j3-placeholder-nav">
        <a
          v-for="tab in theme.tabs ?? []"
          :key="tab.id"
          class="j3-placeholder-link"
          :href="withBase(tab.path)"
        >
          {{ tab.label }}
        </a>
      </nav>
    </header>
    <main id="main" class="j3-placeholder-main" :data-route="page.relativePath">
      <section v-if="page.isNotFound" class="j3-not-found" aria-labelledby="not-found-title">
        <h1 id="not-found-title">Page not found</h1>
        <p class="j3-not-found-copy">
          The page you requested does not exist at this address. It may have moved in the v5
          documentation or the bookmark may be out of date.
        </p>
        <nav aria-label="Recovery links" class="j3-not-found-nav">
          <ul>
            <li><a :href="withBase('/')">Home</a></li>
            <li><a :href="withBase('/introduction/')">Introduction</a></li>
            <li><a :href="withBase('/components/')">Components</a></li>
            <li><a :href="withBase('/tokens/')">Token reference</a></li>
          </ul>
        </nav>
      </section>
      <Content v-else />
    </main>
  </div>
</template>

<style scoped>
.j3-not-found {
  display: grid;
  gap: var(--space-12);
  padding: var(--space-16);
  border: 1px solid var(--color-border-default);
  background: var(--color-surface-default);
}

.j3-not-found-copy {
  margin: 0;
  color: var(--color-text-muted);
}

.j3-not-found-nav ul {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-12);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
