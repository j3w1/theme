<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef, watch } from "vue";
import { useData, useRoute, useRouter, withBase } from "vitepress";
import {
  J3AppBar, J3Breadcrumbs, J3Button, J3Code, J3Drawer, J3Icon, J3Menu, J3PlatformMark, J3Popover, J3Prose,
  J3Provider, J3ScrollArea, J3SidebarNav, J3SkipLink, J3Switch, J3Tabs,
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
const settings = reactive({ motion: true, selectable: false });
const browse = ref(false);

// The article scrolls inside its own column, so the window never does: this keeps the outline marker on the
// section in view, starts a new page at its top, and returns Back and Forward to where the reader was.
const article = useTemplateRef<InstanceType<typeof J3ScrollArea>>("article");
const active = ref("");
const marker = ref({ top: 0, height: 0 });
const positions = new Map<string, number>();
let returning = false;

function follow() {
  const view = article.value?.view;
  const items = chrome.value?.outline ?? [];
  if (!view || !items.length) return;
  const line = view.getBoundingClientRect().top + 96;
  let current = items[0].id;
  for (const { id } of items) {
    const section = document.getElementById(id);
    if (section && section.getBoundingClientRect().top <= line) current = id;
  }
  const atEnd = view.scrollHeight > view.clientHeight && view.scrollTop + view.clientHeight >= view.scrollHeight - 2;
  active.value = atEnd ? items[items.length - 1].id : current;
}

watch([active, () => chrome.value?.routeId], () => nextTick(() => {
  const link = document.querySelector<HTMLElement>('.docs-shell a[data-active="true"][aria-current="location"]');
  marker.value = link ? { top: link.offsetTop, height: link.offsetHeight } : { top: 0, height: 0 };
}));

watch(() => route.path, (_path, previous) => {
  if (previous && article.value?.view) positions.set(previous, article.value.view.scrollTop);
  browse.value = false;
});

// VitePress scrolls to a #section one frame after the page changes, so a return to a saved place waits for it.
watch(docs, () => nextTick(() => {
  const view = article.value?.view;
  const saved = returning ? positions.get(route.path) : undefined;
  returning = false;
  if (view && saved !== undefined) {
    requestAnimationFrame(() => requestAnimationFrame(() => { view.scrollTop = saved; }));
  } else if (view && !window.location.hash) {
    view.scrollTop = 0;
  }
  follow();
}), { flush: "post" });

const markReturning = () => { returning = true; };

function openSection(item: unknown) {
  const id = item && typeof item === "object" && "id" in item ? String(item.id) : "";
  if (id) void router.go(`${route.path}#${id}`);
}

function backToTop() {
  article.value?.toTop();
}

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
  window.addEventListener("popstate", markReturning, { capture: true });
  article.value?.view?.addEventListener("scroll", follow, { passive: true });
  follow();
});

onBeforeUnmount(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("hashchange", translateLegacyHash);
    window.removeEventListener("popstate", markReturning, { capture: true });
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
  <J3Provider
    class="docs-app"
    :motion="settings.motion ? undefined : 'reduce'"
    :selectable="settings.selectable ? 'all' : undefined"
  >
    <J3SkipLink href="#main" />
    <J3AppBar class="docs-bar">
      <template #brand>
        <J3Button
          v-if="chrome"
          class="docs-nav-toggle"
          variant="tertiary"
          icon="menu"
          aria-label="Open navigation"
          @click="browse = true"
        />
        <a class="docs-brand" :href="withBase('/')">
          <img class="docs-brand-mark" :src="withBase('/favicon.svg')" alt="" width="16" height="16" />
          {{ site.title }}
        </a>
        <div class="docs-search">
          <J3DocsSearch :items="theme.searchItems" @select="openResult" />
        </div>
      </template>
      <J3Tabs
        class="docs-tabs"
        label="Primary sections"
        :items="theme.tabs.map((tab: { label: string }) => tab.label)"
        :model-value="chrome?.activeTab"
        @update:model-value="openTab"
      />
      <template #actions>
        <J3VersionSwitch v-if="chrome" :options="chrome.versions" :label="chrome.versions[0].id" />
        <a class="docs-github-link" href="https://github.com/j3w1/theme" aria-label="GitHub">
          <J3PlatformMark platform="github" :size="14" />
        </a>
        <J3Popover label="Settings">
          <template #trigger="{ toggle, open }">
            <J3Button
              variant="tertiary"
              aria-label="Settings"
              :aria-expanded="String(open)"
              @click="toggle"
            >
              <template #icon>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M10 2h4l.6 2.7 2.1 1.2 2.7-.8 2 3.5-2 1.9v3l2 1.9-2 3.5-2.7-.8-2.1 1.2L14 22h-4l-.6-2.7-2.1-1.2-2.7.8-2-3.5 2-1.9v-3l-2-1.9 2-3.5 2.7.8 2.1-1.2Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z" />
                </svg>
              </template>
            </J3Button>
          </template>
          <div class="docs-settings-body">
            <strong>Settings</strong>
            <J3Switch v-model="settings.motion" label="Motion" />
            <J3Switch v-model="settings.selectable" label="Text selectable" />
            <small>Dark only. There is no light mode.</small>
          </div>
        </J3Popover>
      </template>
    </J3AppBar>
    <main v-if="page.isNotFound" id="main" class="docs-main docs-main--alone">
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
    <J3DocsLayout v-else-if="docs && chrome" class="docs-shell">
      <template #navigation>
        <div class="docs-side">
          <J3ScrollArea label="Page navigation" scroll-key="docs-nav">
            <J3SidebarNav class="docs-side-nav" :groups="theme.sidebarGroups" :model-value="chrome.routeId" />
          </J3ScrollArea>
          <div class="docs-side-foot"><J3Icon name="pin" :size="12" /> {{ chrome.versions[0].id }}</div>
        </div>
      </template>
      <J3ScrollArea ref="article" class="docs-article" label="Documentation" :restore="false">
        <div class="docs-main-wrap">
          <main id="main" class="docs-main" :data-route="page.relativePath">
            <header class="docs-page-head">
              <J3Breadcrumbs v-if="chrome.breadcrumbs.length" :items="chrome.breadcrumbs" />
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
              <J3Menu
                v-if="chrome.outline.length && !markdown"
                class="docs-contents-menu"
                label="Contents"
                :items="chrome.outline.map(({ id, label }) => ({ id, label }))"
                @select="openSection"
              />
            </header>
            <J3Code v-if="markdown" lang="markdown" :text="docs.markdown" />
            <J3Prose v-else as="article" class="docs-prose">
              <ComponentPageTemplate
                v-if="'purpose' in docs.model"
                :key="docs.model.id"
                :model="docs.model"
                :markdown-text="docs.markdown"
              />
              <DocPageTemplate v-else :model="docs.model" />
            </J3Prose>
            <footer class="docs-footer">
              <J3Pager :previous="chrome.pager.previous ?? undefined" :next="chrome.pager.next ?? undefined" />
              <div class="docs-footer-meta">
                <span>{{ site.title }} {{ chrome.versions[0].id }}</span>
                <J3Button class="docs-footer-top" variant="tertiary" icon="up" @click="backToTop">Back to top</J3Button>
              </div>
            </footer>
          </main>
        </div>
      </J3ScrollArea>
      <template #outline>
        <J3DocsOutline
          class="docs-outline"
          :items="markdown ? [] : chrome.outline"
          :active="active"
          :marker="marker"
        >
          <template #extra>
            <a href="https://github.com/j3w1/theme/issues/new"><J3Icon name="warning" :size="12" />Report an issue</a>
            <a :href="chrome.actions.sourceHref"><J3Icon name="code" :size="12" />View source</a>
          </template>
        </J3DocsOutline>
      </template>
    </J3DocsLayout>
    <J3Drawer v-if="chrome" v-model:open="browse" side="left" title="Browse docs">
      <J3SidebarNav v-if="browse" :groups="theme.sidebarGroups" :model-value="chrome.routeId" />
    </J3Drawer>
  </J3Provider>
</template>
