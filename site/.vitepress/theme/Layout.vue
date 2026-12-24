<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef, watch } from "vue";
import { useData, useRoute, useRouter, withBase } from "vitepress";
import {
  J3AppBar, J3Breadcrumbs, J3Button, J3Code, J3Drawer, J3Icon, J3Menu, J3PlatformMark, J3Popover, J3Prose,
  J3Provider, J3ScrollArea, J3SidebarNav, J3SkipLink, J3Switch,
} from "@j3w1/ui";
import {
  J3DocsLayout, J3DocsOutline, J3DocsSearch, J3PageActions, J3Pager, J3VersionSwitch,
} from "@j3w1/ui/docs";
import ComponentPageTemplate from "./components/ComponentPageTemplate.vue";
import DocPageTemplate from "./components/DocPageTemplate.vue";
import GalleryPage from "./components/GalleryPage.vue";
import IntroductionPage from "./components/IntroductionPage.vue";
import type { ComponentPageModel, DocPageModel, DocsChromeModel, GalleryPageModel } from "./types";
import { applyLegacyHashTranslation } from "../../lib/legacy-hash.mjs";
import { leavesRelease, versionOptions, versionsRoot } from "../../lib/version-links.mjs";

interface DocsPage {
  chrome: DocsChromeModel;
  model: ComponentPageModel | DocPageModel | GalleryPageModel;
  markdown: string;
}

const { site, theme, page } = useData();
const route = useRoute();
const router = useRouter();
const docs = computed(() => (page.value as { docs?: DocsPage }).docs);
const chrome = computed(() => docs.value?.chrome);
const releases = ref<DocsChromeModel["versions"]>();
// Read when the menu first opens. A site that was not put together from releases has no such file and keeps its own list.
async function loadReleases(open: boolean) {
  if (!open || releases.value || !chrome.value) return;
  try {
    const res = await fetch(`${versionsRoot(withBase("/"))}versions.json`);
    if (res.ok) releases.value = versionOptions(await res.json(), chrome.value.versions);
  } catch { /* offline: the menu keeps this release's own list */ }
}
const markdown = ref(false);
watch(() => route.path, () => { markdown.value = false; });
const settings = reactive({ motion: true, selectable: false });
const browse = ref(false);
// The graph gallery page has a second view that takes the whole width. Its address is #crown.
const crown = ref(false);

// The article scrolls inside its own column, so the window never does: this keeps the outline marker on the
// section in view, starts a new page at its top, and returns Back and Forward to where the reader was.
// Places are kept per history entry; a browser without the Navigation API starts the page at its top instead.
const article = useTemplateRef<InstanceType<typeof J3ScrollArea>>("article");
const active = ref("");
const marker = ref({ top: 0, height: 0 });
const positions = new Map<string, number>();
let shown = "";
let shownPath = route.path;
// True from Back or Forward until the saved place is back: where the page stands meanwhile is not the reader's place.
let restoring = false;
const entryKey = () =>
  (window as { navigation?: { currentEntry?: { key: string } | null } }).navigation?.currentEntry?.key ?? "";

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
  const link = document.querySelector<HTMLElement>('.docs-outline a[data-active="true"]');
  marker.value = link ? { top: link.offsetTop, height: link.offsetHeight } : { top: 0, height: 0 };
}));

function keepPlace() {
  if (shown && !restoring && article.value?.view) positions.set(shown, article.value.view.scrollTop);
}

function onScroll() {
  keepPlace();
  follow();
}

// The 404 page has no article, so the listener belongs to the article on screen, not to the layout.
watch(() => article.value?.view, (view, _previous, onCleanup) => {
  if (!view) return;
  view.addEventListener("scroll", onScroll, { passive: true });
  onCleanup(() => view.removeEventListener("scroll", onScroll));
  follow();
}, { flush: "post" });

function focusTitle() {
  document.querySelector<HTMLElement>(".docs-app h1")?.focus({ preventScroll: true });
}

// On Back and Forward the browser may jump to a #section at once. That jump is not the reader's place, so nothing
// is saved until the page settles. VitePress never settles an entry without a state, which is what typing a #section
// in the address bar makes, so that one settles here.
function onPopState(event: PopStateEvent) {
  if (event.state === null) settle(window.location.href);
  else shown = "";
}

// The form VitePress gives route.path: no index.html, and .html on an address that is not a folder.
const pagePath = (href: string) => {
  const path = new URL(href, window.location.origin).pathname.replace(/(^|\/)index(\.html)?$/, "$1");
  return path.endsWith("/") || path.endsWith(".html") ? path : `${path}.html`;
};

const showsCrown = () => chrome.value?.routeId === "gallery-graph" && window.location.hash === "#crown";

function findSection(hash: string) {
  try {
    return document.getElementById(decodeURIComponent(hash).slice(1));
  } catch {
    return null; // Not a valid escape, so no section has that name.
  }
}

// VitePress calls this after every navigation, once the page is loaded and on screen. The address changes earlier,
// so nothing may read or apply a place before then; a load that a newer one overtook is ignored.
function settle(to: string) {
  if (pagePath(to) !== route.path || pagePath(window.location.href) !== route.path) return;
  const samePage = route.path === shownPath;
  // A link to where the reader already is goes to its target, not back to their place. A Back or Forward that
  // loads after a newer section link also finds that link's entry, but was meant for another address.
  const entry = entryKey();
  const { hash } = window.location;
  const sameEntry = shown !== "" && shown === entry && new URL(to, window.location.origin).hash === hash;
  shownPath = route.path;
  shown = entry;
  const leftCrown = crown.value && !showsCrown();
  crown.value = showsCrown();
  browse.value = false;
  const saved = sameEntry ? undefined : positions.get(entry);
  restoring = saved !== undefined;
  void nextTick(() => {
    const view = article.value?.view;
    // A new page without the #section in the address opens at its title, like one without a #section. An old
    // section name has been replaced in the address by now, so it is read again.
    const section = window.location.hash;
    const atTop = !section || (!samePage && !findSection(section));
    if (view && saved !== undefined) {
      // VitePress scrolls to a #section one frame after the change, so the saved place goes in after it,
      // unless the reader has moved on by then.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (shown !== entry) return;
        view.scrollTop = saved;
        restoring = false;
      }));
    } else {
      restoring = false;
      if (view && atTop) view.scrollTop = 0;
    }
    // VitePress itself moves the focus to a #section, but not for an address typed by hand. Leaving the full-width
    // view removes the link that had the focus and makes the page narrower, so the section is found again here.
    const target = leftCrown ? findSection(section) : null;
    if (target) {
      if (saved === undefined) target.scrollIntoView();
      target.focus({ preventScroll: true });
    } else if (leftCrown) {
      // VitePress moves the focus to #crown one frame after the view opened. A reader who leaves before that frame
      // would lose the title again, so the title waits for it.
      requestAnimationFrame(() => {
        if (shown === entry) focusTitle();
      });
    } else if (!samePage && atTop) focusTitle();
    follow();
  });
}

function openSection(item: unknown) {
  const id = item && typeof item === "object" && "id" in item ? String(item.id) : "";
  if (id) void router.go(`${route.path}#${id}`);
}

function backToTop() {
  article.value?.toTop();
  focusTitle();
}

function openResult(item: unknown) {
  if (item && typeof item === "object" && "href" in item && typeof item.href === "string") {
    void router.go(item.href);
  }
}

const translateLegacyHash = () => {
  if (typeof window === "undefined") return;
  if (page.value.isNotFound) return;
  // The old address of the full-width view, typed on its own page, becomes #crown without a navigation.
  if (applyLegacyHashTranslation(theme.value?.routeIndex)?.samePage) crown.value = showsCrown();
};

// v1.38 trims the empty sides of a text link's icon: its box becomes the drawing plus half its line, set against the text.
const trimIcon = (link: unknown) => {
  const svg = link instanceof Element ? link.querySelector("svg") : null;
  const box = svg?.getBBox();
  if (!svg || !box?.width || !box.height) return;
  const pad = parseFloat(getComputedStyle(svg).strokeWidth) / 2;
  svg.setAttribute("viewBox", `${box.x - pad} ${box.y - pad} ${box.width + 2 * pad} ${box.height + 2 * pad}`);
  svg.setAttribute("preserveAspectRatio", "xMaxYMid meet");
};

// With a mouse, v1.38 keeps a wider margin beside a page too short to scroll. That margin can itself make the page long
// enough to scroll, so it stays only if the page still fits with it.
const short = ref(false);
const wrap = useTemplateRef<HTMLDivElement>("wrap");
let sizes: ResizeObserver | undefined;
let fitting = 0;
async function fit() {
  fitting = 0;
  const view = article.value?.view;
  if (!view) return;
  const scrolls = () => view.scrollHeight - view.clientHeight > 1;
  if (short.value !== scrolls()) return;
  if (short.value) {
    short.value = false;
    return;
  }
  short.value = true;
  await nextTick();
  if (scrolls()) short.value = false;
}
function refit() {
  fitting ||= requestAnimationFrame(() => void fit());
}
watch([wrap, () => article.value?.view], (seen) => {
  sizes?.disconnect();
  for (const el of seen) if (el) sizes?.observe(el);
});

onMounted(() => {
  if (typeof ResizeObserver !== "undefined") {
    sizes = new ResizeObserver(refit);
    for (const el of [wrap.value, article.value?.view]) if (el) sizes.observe(el);
  }
  translateLegacyHash();
  window.addEventListener("hashchange", translateLegacyHash);
  shown = entryKey();
  crown.value = showsCrown();
  // A scroll event comes a frame after the scroll, so a link followed within that frame would keep an older place.
  router.onBeforeRouteChange = (to) => {
    keepPlace();
    if (!leavesRelease(withBase("/"), to)) return;
    window.location.assign(to);
    return false;
  };
  router.onAfterRouteChange = settle;
  window.addEventListener("popstate", onPopState);
});

onBeforeUnmount(() => {
  sizes?.disconnect();
  if (fitting) cancelAnimationFrame(fitting);
  router.onBeforeRouteChange = undefined;
  router.onAfterRouteChange = undefined;
  if (typeof window !== "undefined") {
    window.removeEventListener("popstate", onPopState);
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
  <J3Provider
    class="docs-app"
    :motion="settings.motion ? undefined : 'reduce'"
    :selectable="settings.selectable ? 'all' : undefined"
  >
    <J3SkipLink href="#main" />
    <J3AppBar class="docs-bar" :stamp="false">
      <template #brand>
        <J3Button
          v-if="chrome"
          class="docs-nav-toggle"
          variant="tertiary"
          aria-label="Open navigation"
          @click="browse = true"
        >
          <template #icon>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" /></svg>
          </template>
        </J3Button>
        <a class="docs-brand" :href="withBase('/')">
          <J3Icon name="j3w1" :size="16" class="docs-brand-mark" />
          j3w1 / theme
        </a>
        <div class="docs-search">
          <J3DocsSearch :items="theme.searchItems" @select="openResult" />
        </div>
      </template>
      <nav class="docs-tabs" aria-label="Sections">
        <a
          v-for="tab in theme.tabs"
          :key="tab.id"
          :href="withBase(tab.path)"
          :aria-current="tab.label === chrome?.activeTab ? 'page' : undefined"
        >{{ tab.label }}</a>
      </nav>
      <template #actions>
        <J3VersionSwitch v-if="chrome" class="docs-version" :options="releases ?? chrome.versions" :label="chrome.versions[0].id" @update:open="loadReleases" />
        <a class="docs-github-link" href="https://github.com/j3w1/theme" aria-label="GitHub">
          <J3PlatformMark platform="github" :size="14" />
        </a>
        <J3Popover label="Settings">
          <template #trigger="{ toggle, open }">
            <J3Button
              class="docs-settings-toggle"
              variant="tertiary"
              aria-label="Settings"
              :aria-expanded="String(open)"
              @click="toggle"
            >
              <template #icon>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
      </section>
    </main>
    <J3DocsLayout v-else-if="docs && chrome" :class="['docs-shell', { 'docs-shell--wide': crown }]" :wide="crown">
      <template #navigation>
        <div class="docs-side">
          <J3ScrollArea label="Page navigation" scroll-key="docs-nav">
            <J3SidebarNav class="docs-side-nav" :groups="theme.sidebarGroups" :model-value="chrome.routeId" />
          </J3ScrollArea>
          <div class="docs-side-foot"><J3Icon name="pin" :size="12" /> {{ chrome.versions[0].id }}</div>
        </div>
      </template>
      <J3ScrollArea ref="article" class="docs-article" label="Documentation" :restore="false">
        <div ref="wrap" :class="['docs-main-wrap', { 'docs-main-wrap--short': short }]">
          <main id="main" :class="['docs-main', { 'docs-main--gallery': 'groups' in docs.model, 'docs-main--home': chrome.routeId === 'home' }]" :data-route="page.relativePath">
            <header class="docs-page-head">
              <J3Breadcrumbs v-if="chrome.breadcrumbs.length" :items="chrome.breadcrumbs" />
              <J3Icon v-if="chrome.routeId === 'home'" name="j3w1" :size="56" class="docs-hero-mark" />
              <h1 tabindex="-1">{{ chrome.title }}</h1>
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
              <GalleryPage v-else-if="'groups' in docs.model" :key="docs.model.id" :model="docs.model" :crown="crown" />
              <IntroductionPage v-else-if="docs.model.id === 'introduction'" :model="docs.model" />
              <DocPageTemplate v-else :model="docs.model" />
            </J3Prose>
            <footer class="docs-footer">
              <J3Pager :previous="chrome.pager.previous ?? undefined" :next="chrome.pager.next ?? undefined" />
              <div class="docs-footer-meta">
                <span v-if="chrome.updated">Last updated {{ chrome.updated }}</span>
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
            <a :ref="trimIcon" class="docs-rail-link" href="https://github.com/j3w1/theme/issues/new" target="_blank" rel="noopener noreferrer"><J3Icon name="warning" :size="12" />Report an issue<span class="docs-link-out" aria-hidden="true" /><span class="docs-link-note"> (opens in a new tab)</span></a>
            <a :ref="trimIcon" class="docs-rail-link" :href="chrome.actions.sourceHref" target="_blank" rel="noopener noreferrer"><J3Icon name="code" :size="12" />View source<span class="docs-link-out" aria-hidden="true" /><span class="docs-link-note"> (opens in a new tab)</span></a>
          </template>
        </J3DocsOutline>
      </template>
    </J3DocsLayout>
    <J3Drawer v-if="chrome" v-model:open="browse" side="left" title="Browse docs">
      <J3SidebarNav
        v-if="browse"
        :groups="theme.sidebarGroups"
        :model-value="chrome.routeId"
        @select="browse = false"
      />
    </J3Drawer>
  </J3Provider>
</template>
