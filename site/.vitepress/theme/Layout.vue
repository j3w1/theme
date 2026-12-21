<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useData, useRoute, useRouter, withBase } from "vitepress";
import {
  J3AppBar, J3Breadcrumbs, J3Code, J3Prose, J3SidebarNav, J3SkipLink, J3Tabs,
} from "@j3w1/ui";
import {
  J3DocsLayout, J3DocsOutline, J3DocsSearch, J3PageActions, J3Pager, J3VersionSwitch,
} from "@j3w1/ui/docs";
import ComponentPageTemplate from "./components/ComponentPageTemplate.vue";
import DocPageTemplate from "./components/DocPageTemplate.vue";
import type { ComponentPageModel, DocPageModel, DocsChromeModel } from "./types";
import { applyLegacyHashTranslation } from "../../lib/legacy-hash.mjs";

interface DocsPage {
  chrome: DocsChromeModel;
  model: ComponentPageModel | DocPageModel;
  markdown: string;
}

const { site, theme, page } = useData();
const route = useRoute();
const router = useRouter();
const docs = computed(() => (page.value as { docs?: DocsPage }).docs);
const chrome = computed(() => docs.value?.chrome);
const markdown = ref(false);
watch(docs, () => { markdown.value = false; });

function openTab(label: string | number) {
  const tab = theme.value.tabs.find((item: { label: string }) => item.label === label);
  if (tab) void router.go(withBase(tab.path));
}

function openResult(item: unknown) {
  if (item && typeof item === "object" && "href" in item && typeof item.href === "string") {
    void router.go(item.href);
  }
}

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
  <div class="docs-app">
    <J3SkipLink href="#main" />
    <J3AppBar>
      <template #brand>
        <a class="docs-brand" :href="withBase('/')">{{ site.title }}</a>
      </template>
      <J3Tabs
        label="Primary sections"
        :items="theme.tabs.map((tab: { label: string }) => tab.label)"
        :model-value="chrome?.activeTab"
        @update:model-value="openTab"
      />
      <template #actions>
        <J3DocsSearch :items="theme.searchItems" @select="openResult" />
        <J3VersionSwitch v-if="chrome" :options="chrome.versions" :label="chrome.versions[0].id" />
      </template>
    </J3AppBar>
    <main v-if="page.isNotFound" id="main" class="docs-main">
      <section class="docs-not-found" aria-labelledby="not-found-title">
        <h1 id="not-found-title">Page not found</h1>
        <p class="docs-not-found-copy">
          The page you requested does not exist at this address. It may have moved in the v5
          documentation or the bookmark may be out of date.
        </p>
        <nav aria-label="Recovery links" class="docs-not-found-nav">
          <ul>
            <li><a :href="withBase('/')">Home</a></li>
            <li><a :href="withBase('/introduction/')">Introduction</a></li>
            <li><a :href="withBase('/components/')">Components</a></li>
            <li><a :href="withBase('/tokens/')">Token reference</a></li>
          </ul>
        </nav>
      </section>
    </main>
    <J3DocsLayout v-else-if="docs && chrome">
      <template #navigation>
        <J3SidebarNav :groups="theme.sidebarGroups" :model-value="chrome.routeId" scroll-key="docs" />
      </template>
      <main id="main" class="docs-main-wrap" :data-route="page.relativePath">
        <div class="docs-main">
          <J3Breadcrumbs v-if="chrome.breadcrumbs.length" :items="chrome.breadcrumbs" />
          <header class="docs-page-head">
            <h1>{{ chrome.title }}</h1>
            <p class="docs-lead">{{ 'purpose' in docs.model ? docs.model.purpose : docs.model.description }}</p>
            <J3PageActions
              :key="chrome.routeId"
              :text="docs.markdown"
              :markdown="markdown"
              :edit-href="chrome.actions.editHref"
              :playground="chrome.actions.playgroundHref"
              @toggle="markdown = $event"
            />
          </header>
          <J3Code v-if="markdown" lang="markdown" :text="docs.markdown" />
          <J3Prose v-else as="article">
            <ComponentPageTemplate
              v-if="'purpose' in docs.model"
              :key="docs.model.id"
              :model="docs.model"
              :markdown-text="docs.markdown"
            />
            <DocPageTemplate v-else :model="docs.model" />
          </J3Prose>
          <J3Pager :previous="chrome.pager.previous ?? undefined" :next="chrome.pager.next ?? undefined" />
        </div>
      </main>
      <template #outline>
        <J3DocsOutline v-if="!markdown" :items="chrome.outline" />
      </template>
    </J3DocsLayout>
  </div>
</template>
