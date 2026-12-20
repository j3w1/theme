<script setup lang="ts">
// D2-early placeholder layout. Replaced by @j3w1/ui/docs (J3DocsLayout) after C6-02 lands.
import { useData, withBase } from "vitepress";

const { site, theme, page } = useData();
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
      <Content />
    </main>
  </div>
</template>
