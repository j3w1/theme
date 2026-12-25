<script setup lang="ts">
import { computed, inject, onMounted, provide, ref, useTemplateRef, watch } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import { matches } from "../metadata/display";
import {
  DOCUMENT_VIEWER_SHORTCUTS,
  documentViewerDefaults,
  type J3DocumentViewerEvents,
  type J3DocumentViewerProps,
  type J3DocumentViewerSlots,
} from "../metadata/document-viewer";
import { documentPages, documentPdf, pageLines } from "../primitives/document-pages";
import { useDocumentMemory, type DocumentPlace } from "../primitives/memory";
import { numberText } from "../primitives/number";
import { useAreaKey } from "../primitives/scroll-keys";
import { useViewerFullscreen } from "../primitives/viewer";
import { useViewerMotion } from "../primitives/viewer-motion";
import DocumentSheet from "./DocumentSheet.vue";
import J3Button from "./J3Button.vue";
import J3Card from "./J3Card.vue";
import J3CopyButton from "./J3CopyButton.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Icon from "./J3Icon.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3SearchField from "./J3SearchField.vue";
import J3ShortcutsDialog from "./J3ShortcutsDialog.vue";
import J3Skeleton from "./J3Skeleton.vue";

defineOptions({ name: "J3DocumentViewer" });

export type {
  J3DocumentViewerBlock,
  J3DocumentViewerEvents,
  J3DocumentViewerPage,
  J3DocumentViewerProps,
  J3DocumentViewerSlots,
} from "../metadata/document-viewer";

const props = withDefaults(defineProps<J3DocumentViewerProps>(), documentViewerDefaults);
const emit = defineEmits<J3DocumentViewerEvents>();
defineSlots<J3DocumentViewerSlots>();

const parentConfig = useJ3Config();
const parentSelection = inject(selectionKey, null);
const scopedSelection = computed<J3Selectable | undefined>(() => props.selectable ?? parentSelection?.value);
provide(selectionKey, scopedSelection);
provide(
  J3_CONFIG_KEY,
  computed(() =>
    props.selectable === undefined
      ? parentConfig.value
      : resolveConfig(parentConfig.value, { selectable: props.selectable }),
  ),
);
const resolvedSelectable = useSelectable("content", () => props.selectable);

const ZOOM_MIN = 25;
const ZOOM_MAX = 800;
const ZOOM_STEP = 25;
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const number = (value: unknown, or: number): number => (typeof value === "number" && Number.isFinite(value) ? value : or);
const startPage = (): number => Math.max(1, Math.round(number(props.initialPage, 1)));
const startZoom = (): number => clamp(number(props.initialZoom, 100), ZOOM_MIN, ZOOM_MAX);

const card = useTemplateRef<InstanceType<typeof J3Card>>("card");
const root = computed<HTMLElement | null>(() => (card.value?.$el as HTMLElement | undefined) ?? null);
const mainView = useTemplateRef<InstanceType<typeof J3ScrollArea>>("mainView");
const earlierView = useTemplateRef<InstanceType<typeof J3ScrollArea>>("earlierView");

const pages = computed(() => documentPages(props.pages));
const earlier = computed(() => documentPages(props.comparePages));
const ready = computed(() => !props.loading && !props.error && pages.value.length > 0);

// The page asked for is kept as it is, so one remembered or linked before the pages arrive shows once they do.
const wanted = ref(startPage());
const page = computed(() => (pages.value.length ? clamp(wanted.value, 1, pages.value.length) : wanted.value));
const zoom = ref(startZoom());
const pan = ref({ x: 0, y: 0 });
const rotation = ref(0);
const motion = useViewerMotion(root, pan, zoom, rotation, true);
const current = computed(() => pages.value[page.value - 1]);

function goTo(next: number): void {
  const to = clamp(next, 1, pages.value.length || 1);
  if (to === page.value) return;
  wanted.value = to;
  motion.reset();
  zoom.value = 100;
  rotation.value = 0;
}

// A page button can turn disabled under the reader, so focus waits on the viewer, where the page keys work.
function turn(step: -1 | 1): void {
  root.value?.focus({ preventScroll: true });
  goTo(page.value + step);
}

const rotate = (): void => { rotation.value = (rotation.value + 90) % 360; };

// Where the document opens: this history entry's own place, then a link to it, then the initial props.
const key = useAreaKey(
  () => (props.docId ? `j3:document:${props.docId}` : ""),
  () => memory.read(),
  () => `J3DocumentViewer: docId "${props.docId}" is already used by a mounted viewer, so this viewer does not remember its page and zoom until that viewer unmounts. Give each viewer its own docId.`,
);
const memory = useDocumentMemory(key, () => (ready.value ? { page: page.value, zoom: zoom.value } : undefined));

function linked(name: "page" | "zoom"): number | undefined {
  const query = new URLSearchParams(window.location.search);
  const value = query.get(name);
  return props.docId && query.get("doc") === props.docId && value && /^\d{1,6}$/.test(value) ? Number(value) : undefined;
}

function place({ page: to, zoom: scale }: DocumentPlace): void {
  if (to === page.value && scale === zoom.value) return;
  motion.reset();
  if (to !== page.value) rotation.value = 0;
  wanted.value = Math.max(1, to);
  zoom.value = clamp(scale, ZOOM_MIN, ZOOM_MAX);
}

function open(): void {
  const kept = memory.hasStored.value ? memory.state.value : null;
  place(kept ?? { page: linked("page") ?? startPage(), zoom: linked("zoom") ?? startZoom() });
}

onMounted(() => {
  // Back and Forward bring their entry's place; an entry without one leaves the viewer as it is.
  watch(memory.state, (kept) => { if (kept) place(kept); });
  watch(() => props.docId, () => {
    memory.read();
    motion.reset();
    rotation.value = 0;
    compare.value = false;
    query.value = "";
    open();
  });
  watch([page, zoom], ([toPage, toZoom], [fromPage, fromZoom]) => {
    if (!ready.value) return;
    memory.save({ page: toPage, zoom: toZoom });
    if (toPage !== fromPage) emit("page-change", toPage);
    if (toZoom !== fromZoom) emit("zoom-change", toZoom);
  });
  open();
});

const searching = ref(false);
const query = ref("");
const hit = ref(0);
const hits = computed(() => query.value.trim()
  ? pages.value.flatMap((item, index) => (matches(pageLines(item).join(" "), query.value) ? [index + 1] : []))
  : []);
const status = computed(() => {
  if (hits.value.length) return `Page match ${Math.min(hit.value, hits.value.length - 1) + 1} of ${hits.value.length}`;
  return query.value.trim() ? "No matches" : "Type to highlight";
});

function find(next: string): void {
  query.value = next;
  hit.value = 0;
  if (hits.value.length) goTo(hits.value[0]!);
}

function stepHit(step: -1 | 1): void {
  const count = hits.value.length;
  if (!count) return;
  hit.value = (Math.min(hit.value, count - 1) + step + count) % count;
  goTo(hits.value[hit.value]!);
}

const compare = ref(false);
const split = computed(() => compare.value && earlier.value.length > 0);
const earlierPage = computed(() => earlier.value[page.value - 1]);

// Setting one pane's position fires its own scroll event; that echo must not move the first pane back.
let echo: { view: HTMLElement; top: number } | null = null;
function follow(event: Event): void {
  const from = event.target as HTMLElement;
  const views: (HTMLElement | null | undefined)[] = [mainView.value?.view, earlierView.value?.view];
  const other = views[1 - views.indexOf(from)];
  if (!views.includes(from) || !other || (echo?.view === from && echo.top === from.scrollTop)) return;
  other.scrollTop = from.scrollTop;
  echo = { view: other, top: other.scrollTop };
}

const full = ref(false);
useViewerFullscreen(full, root, () => { full.value = false; });
const help = ref(false);
// Without comparePages the C key does nothing, so the sheet leaves its row out.
const shortcuts = computed(() => DOCUMENT_VIEWER_SHORTCUTS.filter((item) => earlier.value.length || item.keys[0] !== "C"));
// A loading, error or empty viewer has no Exit button and no sheet, so leaving the document closes both.
watch(ready, (now) => {
  if (now) return;
  full.value = false;
  help.value = false;
});

// The link carries the page's own address, which only the browser knows and which can change without the viewer.
const link = ref("");
function refreshLink(): void {
  const url = new URL(window.location.href);
  url.searchParams.set("doc", props.docId ?? "");
  url.searchParams.set("page", String(page.value));
  url.searchParams.set("zoom", String(Math.round(zoom.value)));
  link.value = url.href;
}
onMounted(() => watch([page, zoom, () => props.docId], refreshLink, { immediate: true }));

function download(): void {
  const url = URL.createObjectURL(new Blob([documentPdf(props.title, pages.value)], { type: "application/pdf" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${props.docId || "document"}.pdf`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const print = (): void => window.print();

function onKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement;
  if (!ready.value || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (target.closest("input, textarea, select, [contenteditable]")) return;
  // The sheet sits inside the viewer, so its keys arrive here too: only ? acts, and closes it.
  if (help.value && event.key !== "?") return;
  const actions: Record<string, () => void> = {
    "?": () => { if (!event.repeat) help.value = !help.value; },
    "+": () => motion.scale(zoom.value + ZOOM_STEP),
    "=": () => motion.scale(zoom.value + ZOOM_STEP),
    "-": () => motion.scale(zoom.value - ZOOM_STEP),
    "0": () => motion.scale(100),
    "1": () => motion.toggle(),
    r: rotate,
    f: () => { full.value = !full.value; },
    c: () => { if (earlier.value.length) compare.value = !compare.value; },
    ArrowRight: () => turn(1),
    PageDown: () => turn(1),
    ArrowLeft: () => turn(-1),
    PageUp: () => turn(-1),
  };
  const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
  if (!action) return;
  event.preventDefault();
  action();
}
// J3Card declares neither, so they pass through to its element as one object.
const keys: Record<string, unknown> = { tabindex: -1, onKeydown };
// viewer-motion measures the first scroll viewport inside this mark.
const stage: Record<string, unknown> = { "data-j3-viewer-stage": "" };
</script>

<template>
  <J3Card
    ref="card"
    :class="['j3-doc-viewer', { 'j3-doc-viewer--full': full, 'j3-doc-viewer--state': !ready }]"
    data-j3-cmp="J3DocumentViewer"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
    :aria-label="title || undefined"
    :aria-busy="loading || undefined"
    v-bind="keys"
  >
    <J3Skeleton v-if="loading" :lines="2" label="Loading" :selectable="scopedSelection" />
    <J3ErrorState
      v-else-if="error"
      title="Could not open document"
      :message="error"
      retry
      :selectable="scopedSelection"
      @retry="emit('retry')"
    />
    <J3EmptyState
      v-else-if="!current"
      title="No pages to show"
      message="This document has no pages yet."
      :selectable="scopedSelection"
    />
    <template v-else>
      <header class="j3-doc-viewer-bar">
        <div class="j3-doc-viewer-name">
          <J3Icon name="pdf" :size="14" />
          <strong class="j3-doc-viewer-title">{{ title }}</strong>
          <span class="j3-doc-viewer-count" role="status">Page {{ numberText(page) }} of {{ numberText(pages.length) }}</span>
        </div>
        <div class="j3-doc-viewer-tools" role="group" aria-label="Document controls" @pointerenter="refreshLink" @focusin="refreshLink">
          <J3Button class="j3-doc-viewer-prev" variant="tertiary" icon="left" aria-label="Previous page" :disabled="page <= 1" @click="turn(-1)" />
          <J3Button class="j3-doc-viewer-next" variant="tertiary" icon="right" aria-label="Next page" :disabled="page >= pages.length" @click="turn(1)" />
          <J3Button class="j3-doc-viewer-zoom-out" variant="tertiary" icon="zoom-out" aria-label="Zoom out" @click="motion.scale(zoom - ZOOM_STEP)" />
          <span class="j3-doc-viewer-zoom">{{ Math.round(zoom) }}%</span>
          <J3Button class="j3-doc-viewer-zoom-in" variant="tertiary" icon="zoom-in" aria-label="Zoom in" @click="motion.scale(zoom + ZOOM_STEP)" />
          <J3Button class="j3-doc-viewer-actual" variant="tertiary" @click="motion.toggle()">1:1</J3Button>
          <J3Button class="j3-doc-viewer-fit" variant="tertiary" :aria-pressed="zoom === 100" @click="motion.scale(100)">Fit</J3Button>
          <J3Button class="j3-doc-viewer-rotate" variant="tertiary" icon="rotate" aria-label="Rotate 90 degrees" @click="rotate" />
          <J3Button class="j3-doc-viewer-find" variant="tertiary" icon="search" aria-label="Find text in document" :aria-pressed="searching" @click="searching = !searching" />
          <J3Button v-if="earlier.length" class="j3-doc-viewer-compare" variant="tertiary" icon="compare" aria-label="Compare versions" :aria-pressed="split" @click="compare = !compare" />
          <J3CopyButton class="j3-doc-viewer-copy-text" :text="pageLines(current).join('\n')" label="Copy page text" />
          <J3CopyButton v-if="docId" class="j3-doc-viewer-copy-link" :text="link" label="Copy link" show-label />
          <J3Button class="j3-doc-viewer-download" variant="tertiary" icon="download" aria-label="Download PDF" @click="download" />
          <J3Button class="j3-doc-viewer-print" variant="tertiary" icon="print" aria-label="Print document" @click="print" />
          <J3Button class="j3-doc-viewer-help" variant="tertiary" aria-label="Keyboard shortcuts" aria-haspopup="dialog" aria-keyshortcuts="?" @click="help = true">?</J3Button>
          <J3Button class="j3-doc-viewer-screen" variant="tertiary" :aria-pressed="full" @click="full = !full">{{ full ? "Exit" : "Full screen" }}</J3Button>
        </div>
      </header>

      <div v-if="searching" class="j3-doc-viewer-search">
        <J3SearchField
          label="Find in document"
          placeholder="Search text"
          :model-value="query"
          :count="hits.length"
          :selectable="scopedSelection"
          @update:model-value="find($event ?? '')"
        />
        <J3Button class="j3-doc-viewer-match-prev" variant="tertiary" :disabled="!hits.length" @click="stepHit(-1)">Prev</J3Button>
        <J3Button class="j3-doc-viewer-match-next" variant="tertiary" :disabled="!hits.length" @click="stepHit(1)">Next</J3Button>
        <small role="status">{{ status }}</small>
      </div>

      <div class="j3-doc-viewer-workspace">
        <J3ScrollArea class="j3-doc-viewer-rail" label="Page thumbnails" both>
          <div class="j3-doc-viewer-thumbs">
            <J3Button
              v-for="(item, index) in pages"
              :key="index"
              class="j3-doc-viewer-thumb"
              variant="tertiary"
              :aria-pressed="page === index + 1"
              :aria-current="page === index + 1 ? 'page' : undefined"
              @click="goTo(index + 1)"
            >
              <span class="j3-doc-viewer-thumb-number">{{ item.number }}</span>
              <small v-if="item.label" class="j3-doc-viewer-thumb-label">{{ item.label }}</small>
            </J3Button>
          </div>
        </J3ScrollArea>
        <div :class="['j3-doc-viewer-panes', { 'j3-doc-viewer-panes--split': split }]" v-bind="stage" @scroll.capture="follow">
          <J3ScrollArea
            ref="mainView"
            class="j3-doc-viewer-view"
            label="Document page viewport"
          >
            <div
              :class="['j3-doc-viewer-stage', { 'j3-doc-viewer-stage--pannable': zoom > 100 }]"
              @wheel="motion.wheel"
              @pointerdown="motion.down"
              @dblclick="motion.toggle"
            >
              <DocumentSheet
                main
                :page="current"
                :query="query"
                :version="split ? 'Current version' : undefined"
                :style="{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100}) rotate(${rotation}deg)` }"
              />
            </div>
          </J3ScrollArea>
          <J3ScrollArea
            v-if="split"
            ref="earlierView"
            class="j3-doc-viewer-view"
            label="Comparison version viewport"
          >
            <div class="j3-doc-viewer-stage">
              <DocumentSheet
                v-if="earlierPage"
                :page="earlierPage"
                :query="query"
                version="Earlier version"
                :style="{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100}) rotate(${rotation}deg)` }"
              />
              <J3EmptyState v-else inline :title="`No page ${page}`" message="The earlier version is shorter." />
            </div>
          </J3ScrollArea>
        </div>
      </div>

      <footer class="j3-doc-viewer-foot">
        <small>Select text to copy a passage.</small>
        <small>Press ? for shortcuts · Ctrl+wheel zooms around pointer</small>
      </footer>
      <J3ShortcutsDialog v-model:open="help" :items="shortcuts" :selectable="scopedSelection" />
    </template>
  </J3Card>
</template>
