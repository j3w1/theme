<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onMounted, onUpdated, provide, ref, shallowRef, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import { numberText } from "../metadata/number-field";
import {
  TEXT_VIEWER, TEXT_VIEWER_SHORTCUTS, estimateLineHeight, findHits, foldLines, stepTextSize, textLines, textViewerDefaults,
  type J3TextViewerEvents, type J3TextViewerProps, type J3TextViewerSlots,
} from "../metadata/text-viewer";
import { buildRowOffsets, computeMessageWindow, findFirstRowEndingAfter } from "../primitives/messages";
import { embeddedScroll } from "../primitives/scroll-bar";
import { useViewerFullscreen } from "../primitives/viewer";
import J3Button from "./J3Button.vue";
import J3Card from "./J3Card.vue";
import J3CopyButton from "./J3CopyButton.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Icon from "./J3Icon.vue";
import J3Match from "./J3Match.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import J3SearchField from "./J3SearchField.vue";
import J3ShortcutsDialog from "./J3ShortcutsDialog.vue";
import J3Skeleton from "./J3Skeleton.vue";

export type { J3TextViewerEvents, J3TextViewerProps, J3TextViewerSlots } from "../metadata/text-viewer";

const props = withDefaults(defineProps<J3TextViewerProps>(), textViewerDefaults);
const emit = defineEmits<J3TextViewerEvents>();
defineSlots<J3TextViewerSlots>();
const resolvedSelectable = useSelectable("content", () => props.selectable);

const name = computed(() => String(props.title || textViewerDefaults.title));
const content = computed(() => String(props.text ?? ""));
const reading = computed(() => !props.loading && !props.error && content.value !== "");
const lines = computed(() => textLines(content.value));
const digits = computed(() => Math.max(3, String(lines.value.length).length));
const lineCount = computed(() => `${numberText(lines.value.length)} ${lines.value.length === 1 ? "line" : "lines"}`);

// v1.38 keeps these on the viewer: the props give the first value and a later change of a prop applies.
const numbered = ref(props.lineNumbers);
const wrapped = ref(props.wrap);
const size = ref<number>(TEXT_VIEWER.size);
const query = ref("");
watch(() => props.lineNumbers, (next) => { numbered.value = next; });
watch(() => props.wrap, (next) => { wrapped.value = next; });

const folded = computed(() => foldLines(lines.value));
const hits = computed(() => findHits(() => folded.value, query.value));

const card = useTemplateRef<InstanceType<typeof J3Card>>("card");
const root = computed<HTMLElement | null>(() => card.value?.$el ?? null);
const fullscreen = ref(false);
useViewerFullscreen(fullscreen, root, () => { fullscreen.value = false; });
const help = ref(false);

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  if ((event.target as Element).matches("input, textarea")) return;
  const key = event.key.toLowerCase();
  // The sheet sits inside the viewer, so its keys arrive here too: only ? acts, and closes it.
  if (help.value && key !== "?") return;
  if (key === "+" || key === "=") size.value = stepTextSize(size.value, 1);
  else if (key === "-") size.value = stepTextSize(size.value, -1);
  else if (key !== "w" && key !== "f" && key !== "?") return;
  else if (!event.repeat) {
    if (key === "?") help.value = !help.value;
    else if (key === "w") wrapped.value = !wrapped.value;
    else fullscreen.value = !fullscreen.value;
  }
  event.preventDefault();
}

// The room kept beside a vertical bar changes the text's height, so the bar measures a frame later (as J3Tabs).
provide(embeddedScroll, "resize");

// A long text draws only the lines near the viewport. Lines wrap, so their heights differ: a line counts with an
// estimate until it is drawn and measured, and the line at the top of the viewport stays where it is meanwhile.
const area = useTemplateRef<InstanceType<typeof J3ScrollArea>>("area");
const body = useTemplateRef<HTMLElement>("body");
const windowed = computed(() => lines.value.length > TEXT_VIEWER.windowAbove);
const top = ref(0);
let atEnd = false;
const height = ref<number>(TEXT_VIEWER.viewport);
const row = ref<number>(TEXT_VIEWER.size * TEXT_VIEWER.leading);
const columns = ref(Infinity);
const estimates = computed(() => windowed.value
  ? lines.value.map(line => estimateLineHeight(line.length, columns.value, row.value))
  : []);
// New estimates (another text, width, size or wrapping) drop every measured height.
const measured = computed(() => ({ of: estimates.value, heights: [...estimates.value] }));
const offsets = shallowRef(buildRowOffsets(measured.value.heights));
const slice = computed(() =>
  computeMessageWindow(offsets.value, windowed.value ? lines.value.length : 0, top.value - TEXT_VIEWER.padding, height.value));
const start = computed(() => windowed.value ? slice.value.start : 0);
const end = computed(() => windowed.value ? slice.value.end : lines.value.length);
const rows = computed(() => lines.value.slice(start.value, end.value).map((text, i) => ({ text, index: start.value + i })));
const longest = computed(() => windowed.value && !wrapped.value
  ? lines.value.reduce((most, line) => Math.max(most, line.length), 0)
  : 0);
const bodyStyle = computed(() => ({
  "--_j3-digits": digits.value,
  fontSize: `${size.value / 16}rem`,
  ...(windowed.value && {
    paddingTop: `${TEXT_VIEWER.padding + slice.value.topSpacer}px`,
    paddingBottom: `${TEXT_VIEWER.padding + slice.value.bottomSpacer}px`,
  }),
  ...(longest.value && { "--_j3-longest": longest.value }),
}));

watch(measured, (next) => { offsets.value = buildRowOffsets(next.heights); }, { flush: "sync" });

watch(offsets, (next, previous) => {
  const view = area.value?.view;
  if (!view || !windowed.value || top.value <= TEXT_VIEWER.padding) return;
  const at = top.value - TEXT_VIEWER.padding;
  const index = Math.min(findFirstRowEndingAfter(previous, previous.length - 1, at), lines.value.length - 1);
  const into = at - previous[index]!;
  const tall = next[index + 1]! - next[index]!;
  // A line that is now shorter than the part scrolled past keeps its last row in view.
  view.scrollTop = atEnd && next.length === previous.length
    ? view.scrollHeight
    : next[index]! + (into < tall ? into : Math.max(0, tall - row.value)) + TEXT_VIEWER.padding;
  top.value = view.scrollTop;
}, { flush: "post" });

// Only a scroll moves the reader's place: lines that turn out shorter than estimated can make the browser clamp the
// offset before the correction above runs, and that clamped offset is not where the reader was.
function readScroll(): void {
  const view = area.value?.view;
  if (!view) return;
  top.value = view.scrollTop;
  atEnd = view.scrollTop + view.clientHeight >= view.scrollHeight - 1;
}
// The other states have no text, Exit button or sheet: leaving the text closes both, and it opens at its start again.
watch(reading, (next) => {
  if (next) return;
  fullscreen.value = false;
  help.value = false;
  top.value = 0;
  atEnd = false;
});
// A detached viewport loses its offset without a scroll event.
onActivated(() => {
  if (area.value?.view) area.value.view.scrollTop = top.value;
});
function onScroll(event: Event): void {
  if (event.target === area.value?.view) readScroll();
}

function measure(): void {
  const view = area.value?.view;
  const first = body.value?.firstElementChild as HTMLElement | null | undefined;
  if (!view || !first || !windowed.value) return;
  height.value = view.clientHeight;
  const style = getComputedStyle(first);
  const pitch = parseFloat(style.lineHeight);
  // Without layout (a hidden viewer, a DOM without styles) there is nothing to measure.
  if (!pitch || !view.offsetWidth) return;
  // Layout keeps 1/64 px steps, so whole lines match this estimate exactly.
  row.value = Math.floor(pitch * 64) / 64;
  const label = numbered.value ? (first.firstElementChild as HTMLElement).offsetWidth + parseFloat(style.columnGap) : 0;
  const width = first.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - label;
  columns.value = wrapped.value ? Math.max(1, Math.floor(width / (parseFloat(style.fontSize) * TEXT_VIEWER.column))) : Infinity;
  const { heights } = measured.value;
  // Client rects include an ancestor's transform; layout sizes do not.
  const scale = view.getBoundingClientRect().height / view.offsetHeight;
  let changed = false;
  for (const line of body.value!.children) {
    const index = Number(line.getAttribute("aria-posinset")) - 1;
    const drawn = line.getBoundingClientRect().height / scale;
    if (index in heights && Math.abs(heights[index]! - drawn) > 0.01) {
      heights[index] = drawn;
      changed = true;
    }
  }
  if (changed) offsets.value = buildRowOffsets(heights);
}

// Attributes for the root elements of J3Card and J3ScrollArea, which are not props of theirs.
const rootAttrs = { tabindex: 0, onKeydown };
const areaAttrs = { onScrollCapturePassive: onScroll };

let observer: ResizeObserver | undefined;
let frame = 0;
onMounted(() => {
  // A resized viewport is measured before it paints, so it never shows blank. Measuring changes the text's own height,
  // so a change of that alone waits for the next frame instead of looping the observer.
  if (typeof ResizeObserver === "function") observer = new ResizeObserver((entries) => {
    if (entries.some(entry => entry.target === area.value?.view)) measure();
    else frame ||= requestAnimationFrame(() => { frame = 0; measure(); });
  });
  watch([() => area.value?.view, body], (targets) => {
    observer?.disconnect();
    for (const target of targets) if (target) observer?.observe(target);
  }, { immediate: true, flush: "post" });
  readScroll();
  measure();
});
onUpdated(measure);
onBeforeUnmount(() => { observer?.disconnect(); cancelAnimationFrame(frame); });
</script>

<template>
  <J3Card
    v-if="loading"
    class="j3-text-viewer j3-text-viewer--loading"
    data-j3-cmp="J3TextViewer"
    :selectable="resolvedSelectable"
  >
    <J3Skeleton :lines="4" label="Loading" :selectable="selectable" />
  </J3Card>

  <J3Card
    v-else-if="error"
    class="j3-text-viewer j3-text-viewer--error"
    data-j3-cmp="J3TextViewer"
    :selectable="resolvedSelectable"
  >
    <J3ErrorState title="Could not read file" :message="String(error)" retry :selectable="selectable" @retry="emit('retry')" />
  </J3Card>

  <J3Card
    v-else-if="!reading"
    class="j3-text-viewer j3-text-viewer--empty"
    data-j3-cmp="J3TextViewer"
    :selectable="resolvedSelectable"
  >
    <J3EmptyState title="Empty text file" message="This file contains zero lines." :selectable="selectable" />
  </J3Card>

  <J3Card
    v-else
    ref="card"
    :class="['j3-text-viewer', { 'j3-text-viewer--fullscreen': fullscreen }]"
    data-j3-cmp="J3TextViewer"
    v-bind="rootAttrs"
    :aria-label="name"
    :selectable="resolvedSelectable"
  >
    <header class="j3-text-viewer-bar">
      <div class="j3-text-viewer-file">
        <J3Icon name="file" :size="14" />
        <strong class="j3-text-viewer-title">{{ name }}</strong>
        <span class="j3-text-viewer-count">{{ lineCount }}</span>
      </div>
      <div class="j3-text-viewer-actions">
        <J3SearchField v-model="query" label="Find in text" placeholder="Find…" :count="hits?.count" :selectable="selectable" />
        <J3Button class="j3-text-viewer-wrap" variant="tertiary" :aria-pressed="wrapped" aria-keyshortcuts="W" @click="wrapped = !wrapped">Wrap</J3Button>
        <J3Button class="j3-text-viewer-numbers" variant="tertiary" @click="numbered = !numbered">{{ numbered ? "Lines" : "No lines" }}</J3Button>
        <J3CopyButton label="Copy text" :text="content" />
        <J3Button class="j3-text-viewer-help" variant="tertiary" aria-label="Keyboard shortcuts" aria-haspopup="dialog" aria-keyshortcuts="?" @click="help = true">?</J3Button>
        <J3Button class="j3-text-viewer-screen" variant="tertiary" :aria-pressed="fullscreen" aria-keyshortcuts="F" @click="fullscreen = !fullscreen">{{ fullscreen ? "Exit" : "Full screen" }}</J3Button>
      </div>
    </header>
    <J3ScrollArea
      ref="area"
      class="j3-text-viewer-scroll"
      :label="`${name} text`"
      :both="!wrapped"
      :selectable="selectable"
      v-bind="areaAttrs"
    >
      <div
        ref="body"
        :class="['j3-text-viewer-body', { 'j3-text-viewer-body--wrap': wrapped, 'j3-text-viewer-body--windowed': windowed }]"
        :style="bodyStyle"
        :role="windowed ? 'list' : undefined"
      >
        <div
          v-for="{ text: line, index } in rows"
          :key="index"
          :class="['j3-text-viewer-line', { 'j3-text-viewer-line--hit': hits?.has(index) }]"
          :role="windowed ? 'listitem' : undefined"
          :aria-setsize="windowed ? lines.length : undefined"
          :aria-posinset="windowed ? index + 1 : undefined"
        >
          <span v-if="numbered" class="j3-text-viewer-number" aria-hidden="true">{{ index + 1 }}</span>
          <span class="j3-text-viewer-text"><J3Match v-if="hits?.has(index)" :text="line" :query="query" :selectable="selectable" /><template v-else>{{ line }}</template></span>
        </div>
      </div>
    </J3ScrollArea>
    <J3ShortcutsDialog v-model:open="help" :items="TEXT_VIEWER_SHORTCUTS" :selectable="selectable" />
  </J3Card>
</template>
