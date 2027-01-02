<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef, watch } from "vue";
import { Content, useData, useRoute, useRouter, withBase } from "vitepress";
import J3AppBar from "../components/J3AppBar.vue";
import J3Breadcrumbs from "../components/J3Breadcrumbs.vue";
import J3Button from "../components/J3Button.vue";
import J3Code from "../components/J3Code.vue";
import J3DocsLayout from "../components/J3DocsLayout.vue";
import J3DocsOutline from "../components/J3DocsOutline.vue";
import J3DocsSearch from "../components/J3DocsSearch.vue";
import J3Drawer from "../components/J3Drawer.vue";
import J3Icon from "../components/J3Icon.vue";
import J3Menu from "../components/J3Menu.vue";
import J3PageActions from "../components/J3PageActions.vue";
import J3Pager from "../components/J3Pager.vue";
import J3PlatformMark from "../components/J3PlatformMark.vue";
import J3Popover from "../components/J3Popover.vue";
import J3Prose from "../components/J3Prose.vue";
import J3Provider from "../components/J3Provider.vue";
import J3ScrollArea from "../components/J3ScrollArea.vue";
import J3SidebarNav from "../components/J3SidebarNav.vue";
import J3SkipLink from "../components/J3SkipLink.vue";
import J3Switch from "../components/J3Switch.vue";
import J3VersionSwitch from "../components/J3VersionSwitch.vue";
import { describePage } from "./pages";
import type { J3DocsPage, J3DocsThemeConfig } from "./vitepress-types";

const props = defineProps<{
  /** The page on screen; without one it is worked out from the Markdown page and the themeConfig. */
  page?: J3DocsPage;
  /** Whether the current address shows a view that takes the whole window width. Asked again after every navigation. */
  wide?: () => boolean;
  /** A class for the article's main element. */
  mainClass?: string;
  /** A list for the version switch that is known only at run time; it replaces the one in themeConfig. */
  versions?: J3DocsThemeConfig["versions"];
}>();
const emit = defineEmits<{
  /** The version switch was opened. */
  openVersions: [];
}>();
defineSlots<{
  /** The article, by default the Markdown page. */
  default?(scope: { page: J3DocsPage; wide: boolean }): unknown;
  /** Drawn beside the page title, before it. */
  mark?(scope: { page: J3DocsPage }): unknown;
  /** The 404 page. Its heading needs the id not-found-title. */
  "not-found"?(): unknown;
}>();

const { site, theme, page: source } = useData<J3DocsThemeConfig>();
const shownPage = computed(() => props.page ?? (source.value.isNotFound ? undefined : describePage(source.value, theme.value, site.value)));
const route = useRoute();
const router = useRouter();
let hooks: Pick<typeof router, "onBeforeRouteChange" | "onAfterRouteChange"> = {};
const version = computed(() => {
  const first = theme.value.versions?.[0];
  return first && String(first.id ?? first.value ?? first.label);
});
const markdown = ref(false);
watch(() => route.path, () => { markdown.value = false; });
const settings = reactive({ motion: true, selectable: false });
const browse = ref(false);
const isWide = ref(false);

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
  const items = shownPage.value?.outline ?? [];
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

// The list changes its height when a label wraps later, for example once the web font is there. The Markdown view
// has no list, so the one drawn after it is a new element.
watch([active, () => shownPage.value?.id, markdown], (_now, _before, onCleanup) => {
  const link = document.querySelector<HTMLElement>('.docs-outline a[data-active="true"]');
  const place = () => {
    marker.value = link ? { top: link.offsetTop, height: link.offsetHeight } : { top: 0, height: 0 };
  };
  place();
  if (!link?.parentElement || typeof ResizeObserver === "undefined") return;
  const list = new ResizeObserver(place);
  list.observe(link.parentElement);
  onCleanup(() => list.disconnect());
}, { flush: "post" });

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

const showsWide = () => props.wide?.() ?? false;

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
  const overtaken = shown !== "" && shown === entry && !sameEntry;
  shownPath = route.path;
  shown = entry;
  const leftWide = isWide.value && !showsWide();
  isWide.value = showsWide();
  browse.value = false;
  const saved = sameEntry ? undefined : positions.get(entry);
  restoring = saved !== undefined || overtaken;
  void nextTick(() => {
    const view = article.value?.view;
    // A new page without the #section in the address opens at its title, like one without a #section. An old
    // section name has been replaced in the address by now, so it is read again.
    const section = window.location.hash;
    const atTop = !section || (!samePage && !findSection(section));
    if (view && restoring) {
      // VitePress scrolls to a #section one frame after the change, so the saved place goes in after it,
      // unless the reader has moved on by then.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (shown !== entry) return;
        // Overtaken before the first scroll event of the newer link: its place is not known yet, but its target is.
        if (saved !== undefined) view.scrollTop = saved;
        else if (section) findSection(section)?.scrollIntoView();
        else view.scrollTop = 0;
        restoring = false;
      }));
    } else {
      restoring = false;
      if (view && atTop) view.scrollTop = 0;
    }
    // VitePress itself moves the focus to a #section, but not for an address typed by hand. Leaving the full-width
    // view removes the link that had the focus and makes the page narrower, so the section is found again here.
    const target = leftWide ? findSection(section) : null;
    if (target) {
      if (saved === undefined) target.scrollIntoView();
      target.focus({ preventScroll: true });
    } else if (leftWide) {
      // VitePress moves the focus to the view's #section one frame after the view opened. A reader who leaves before
      // that frame would lose the title again, so the title waits for it.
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
  shown = entryKey();
  isWide.value = showsWide();
  // A scroll event comes a frame after the scroll, so a link followed within that frame would keep an older place.
  // An app may have its own hooks there, for example to count page views.
  hooks = { onBeforeRouteChange: router.onBeforeRouteChange, onAfterRouteChange: router.onAfterRouteChange };
  router.onBeforeRouteChange = (to) => {
    keepPlace();
    return hooks.onBeforeRouteChange?.(to);
  };
  router.onAfterRouteChange = (to) => {
    settle(to);
    return hooks.onAfterRouteChange?.(to);
  };
  window.addEventListener("popstate", onPopState);
});

onBeforeUnmount(() => {
  sizes?.disconnect();
  if (fitting) cancelAnimationFrame(fitting);
  Object.assign(router, hooks);
  if (typeof window !== "undefined") {
    window.removeEventListener("popstate", onPopState);
  }
});

// For an address rewritten without a navigation.
defineExpose({ updateWide: () => { isWide.value = showsWide(); } });
</script>

<template>
  <J3Provider
    class="docs-app"
    :motion="settings.motion ? undefined : 'reduce'"
    :selectable="settings.selectable ? 'all' : undefined"
  >
    <J3SkipLink v-if="shownPage || source.isNotFound" href="#main" />
    <J3AppBar class="docs-bar" :stamp="false">
      <template #brand>
        <J3Button
          v-if="shownPage && theme.sidebarGroups?.length"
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
          <J3Icon v-if="theme.brand?.icon" :name="theme.brand.icon" :size="16" class="docs-brand-mark" />
          {{ theme.brand?.name ?? site.title }}
        </a>
        <div v-if="theme.searchItems?.length" class="docs-search">
          <J3DocsSearch :items="theme.searchItems" @select="openResult" />
        </div>
      </template>
      <nav v-if="theme.tabs?.length" class="docs-tabs" aria-label="Sections">
        <a
          v-for="tab in theme.tabs"
          :key="tab.id"
          :href="withBase(tab.path)"
          :aria-current="tab.label === shownPage?.tab ? 'page' : undefined"
        >{{ tab.label }}</a>
      </nav>
      <template #actions>
        <J3VersionSwitch v-if="shownPage && theme.versions?.length" class="docs-version" :options="props.versions ?? theme.versions" :label="version" @update:open="$event && emit('openVersions')" />
        <a v-if="theme.repository" class="docs-github-link" :href="theme.repository" aria-label="GitHub">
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
    <main v-if="source.isNotFound" id="main" class="docs-main docs-main--alone">
      <section class="docs-not-found" aria-labelledby="not-found-title">
        <slot name="not-found">
          <h1 id="not-found-title" tabindex="-1">Page not found</h1>
          <p class="docs-not-found-copy">There is no page at this address.</p>
          <nav aria-label="Recovery links" class="docs-not-found-nav">
            <ul><li><a :href="withBase('/')">Home</a></li></ul>
          </nav>
        </slot>
      </section>
    </main>
    <J3DocsLayout v-else-if="shownPage" :class="['docs-shell', { 'docs-shell--wide': isWide }]" :wide="isWide">
      <template #navigation>
        <div class="docs-side">
          <J3ScrollArea label="Page navigation" scroll-key="docs-nav">
            <J3SidebarNav class="docs-side-nav" :groups="theme.sidebarGroups" :model-value="shownPage.id" />
          </J3ScrollArea>
          <div v-if="version" class="docs-side-foot"><J3Icon name="pin" :size="12" /> {{ version }}</div>
        </div>
      </template>
      <J3ScrollArea ref="article" class="docs-article" label="Documentation" :restore="false">
        <div ref="wrap" :class="['docs-main-wrap', { 'docs-main-wrap--short': short }]">
          <main id="main" :class="['docs-main', mainClass]" :data-route="source.relativePath">
            <header class="docs-page-head">
              <J3Breadcrumbs v-if="shownPage.breadcrumbs?.length" :items="shownPage.breadcrumbs" />
              <slot name="mark" :page="shownPage" />
              <h1 tabindex="-1">{{ shownPage.title }}</h1>
              <p v-if="shownPage.lead" class="docs-lead">{{ shownPage.lead }}</p>
              <J3PageActions
                v-if="shownPage.markdown"
                :key="shownPage.id"
                :text="shownPage.markdown"
                :markdown="markdown"
                :edit-href="shownPage.editHref"
                :playground="shownPage.playground"
                @toggle="markdown = $event"
              />
              <J3Menu
                v-if="shownPage.outline?.length && !markdown"
                class="docs-contents-menu"
                label="Contents"
                :items="shownPage.outline.map(({ id, label, text }) => ({ id, label: label ?? text ?? id }))"
                @select="openSection"
              />
            </header>
            <J3Code v-if="markdown" lang="markdown" :text="shownPage.markdown" />
            <J3Prose v-else as="article" class="docs-prose">
              <slot :page="shownPage" :wide="isWide"><Content class="docs-markdown" /></slot>
            </J3Prose>
            <footer class="docs-footer">
              <J3Pager :previous="shownPage.previous ?? undefined" :next="shownPage.next ?? undefined" />
              <div class="docs-footer-meta">
                <span v-if="shownPage.updated">Last updated {{ shownPage.updated }}</span>
                <span>{{ site.title }} {{ version }}</span>
                <J3Button class="docs-footer-top" variant="tertiary" icon="up" @click="backToTop">Back to top</J3Button>
              </div>
            </footer>
            <nav v-if="shownPage.agentLinks?.length" aria-label="Agent files" class="docs-agent-links">
              <a
                v-for="link in shownPage.agentLinks"
                :key="link.href"
                :href="link.href"
                target="_blank"
                rel="noopener noreferrer"
              >{{ link.label }}<span class="docs-link-out" aria-hidden="true" /><span class="docs-link-note"> (opens in a new tab)</span></a>
            </nav>
          </main>
        </div>
      </J3ScrollArea>
      <template #outline>
        <J3DocsOutline
          class="docs-outline"
          :items="markdown ? [] : shownPage.outline"
          :active="active"
          :marker="marker"
        >
          <template #extra>
            <a :ref="trimIcon" v-if="theme.repository" class="docs-rail-link" :href="`${theme.repository}/issues/new`" target="_blank" rel="noopener noreferrer"><J3Icon name="warning" :size="12" />Report an issue<span class="docs-link-out" aria-hidden="true" /><span class="docs-link-note"> (opens in a new tab)</span></a>
            <a :ref="trimIcon" v-if="shownPage.sourceHref" class="docs-rail-link" :href="shownPage.sourceHref" target="_blank" rel="noopener noreferrer"><J3Icon name="code" :size="12" />View source<span class="docs-link-out" aria-hidden="true" /><span class="docs-link-note"> (opens in a new tab)</span></a>
            <a
              v-for="link in shownPage.agentLinks ?? []"
              :key="link.href"
              :ref="trimIcon"
              class="docs-rail-link"
              :href="link.href"
              target="_blank"
              rel="noopener noreferrer"
            ><J3Icon name="file" :size="12" />{{ link.label }}<span class="docs-link-out" aria-hidden="true" /><span class="docs-link-note"> (opens in a new tab)</span></a>
          </template>
        </J3DocsOutline>
      </template>
    </J3DocsLayout>
    <J3Drawer v-if="shownPage && theme.sidebarGroups?.length" v-model:open="browse" side="left" title="Browse docs">
      <J3SidebarNav
        v-if="browse"
        :groups="theme.sidebarGroups"
        :model-value="shownPage.id"
        @select="browse = false"
      />
    </J3Drawer>
  </J3Provider>
</template>
