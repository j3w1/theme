<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useData, useRoute, useRouter, withBase } from "vitepress";
import { J3Icon } from "@j3w1/ui";
import { Layout as DocsLayout, type J3DocsPage, type J3DocsThemeConfig } from "@j3w1/ui/docs/vitepress";
import ComponentPageTemplate from "./components/ComponentPageTemplate.vue";
import DocPageTemplate from "./components/DocPageTemplate.vue";
import GalleryPage from "./components/GalleryPage.vue";
import IntroductionPage from "./components/IntroductionPage.vue";
import { resolveDocPage } from "./pages";
import type { ComponentPageModel, DocPageModel, DocsChromeModel, GalleryPageModel } from "./types";
import { applyLegacyHashTranslation } from "../../lib/legacy-hash.mjs";
import { leavesRelease, versionOptions, versionsRoot } from "../../lib/version-links.mjs";

interface DocsPage {
  chrome: DocsChromeModel;
  model: ComponentPageModel | DocPageModel | GalleryPageModel;
  markdown: string;
}

const { theme, page } = useData();
const route = useRoute();
const docs = computed(() => (page.value as { docs?: DocsPage }).docs);
// The page's own component, for the doc pages that draw live content.
const docPage = computed(() => (docs.value ? resolveDocPage(docs.value.model.id) : null));
const framed = computed<J3DocsPage | undefined>(() => {
  if (!docs.value) return undefined;
  const { chrome, model, markdown } = docs.value;
  return {
    id: chrome.routeId,
    title: chrome.title,
    lead: "purpose" in model ? model.purpose : model.lead,
    tab: chrome.activeTab,
    breadcrumbs: chrome.breadcrumbs,
    outline: chrome.outline,
    previous: chrome.pager.previous,
    next: chrome.pager.next,
    markdown,
    editHref: chrome.actions.editHref,
    sourceHref: chrome.actions.sourceHref,
    playground: chrome.actions.playgroundHref,
    updated: chrome.updated,
  };
});
const mainClass = computed(() => {
  if (docs.value?.model.id === "chat") return "docs-main--gallery docs-main--app";
  if (docs.value && ("groups" in docs.value.model || ["components", "playground"].includes(docs.value.model.id))) return "docs-main--gallery";
  return docs.value?.chrome.routeId === "home" ? "docs-main--home" : undefined;
});
const frame = useTemplateRef<{ updateWide(): void }>("frame");

const versions = ref<J3DocsThemeConfig["versions"]>();
// Read when the menu first opens. A site that was not put together from releases has no such file and keeps its own list.
async function loadVersions() {
  if (versions.value) return;
  try {
    const res = await fetch(`${versionsRoot(withBase("/"))}versions.json`);
    if (res.ok) versions.value = versionOptions(await res.json(), theme.value.versions);
  } catch { /* offline: the menu keeps this release's own list */ }
}
// The frame calls this hook with its own. VitePress would look for another release's page in this one and show its 404.
if (typeof window !== "undefined") {
  useRouter().onBeforeRouteChange = (to) => {
    if (!leavesRelease(withBase("/"), to)) return;
    window.location.assign(to);
    return false;
  };
}

// The graph gallery page has a second view that takes the whole width. Its address is #crown.
const showsCrown = () => docs.value?.chrome.routeId === "gallery-graph" && window.location.hash === "#crown";

const translateLegacyHash = () => {
  if (typeof window === "undefined") return;
  if (page.value.isNotFound) return;
  // The old address of the full-width view, typed on its own page, becomes #crown without a navigation.
  if (applyLegacyHashTranslation(theme.value?.routeIndex)?.samePage) frame.value?.updateWide();
};

onMounted(() => {
  translateLegacyHash();
  window.addEventListener("hashchange", translateLegacyHash);
});

onBeforeUnmount(() => {
  if (typeof window !== "undefined") window.removeEventListener("hashchange", translateLegacyHash);
});

watch(
  () => [route.path, page.value.isNotFound],
  () => {
    void nextTick(translateLegacyHash);
  },
);
</script>

<template>
  <DocsLayout
    ref="frame"
    :page="framed"
    :wide="showsCrown"
    :main-class="mainClass"
    :versions="versions"
    @open-versions="loadVersions"
  >
    <template #mark="{ page: { id } }">
      <J3Icon v-if="id === 'home'" name="j3w1" :size="56" class="docs-hero-mark" />
    </template>
    <template #default="{ wide }">
      <template v-if="docs">
        <ComponentPageTemplate
          v-if="'purpose' in docs.model"
          :key="docs.model.id"
          :model="docs.model"
          :markdown-text="docs.markdown"
        />
        <GalleryPage v-else-if="'groups' in docs.model" :key="docs.model.id" :model="docs.model" :crown="wide" />
        <IntroductionPage v-else-if="docs.model.id === 'introduction'" :model="docs.model" />
        <component :is="docPage" v-else-if="docPage" :key="docs.model.id" :model="docs.model" />
        <DocPageTemplate v-else :model="docs.model" />
      </template>
    </template>
    <template #not-found>
      <h1 id="not-found-title" tabindex="-1">Page not found</h1>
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
    </template>
  </DocsLayout>
</template>
