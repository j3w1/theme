<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  codeEditorDefaults,
  countLeadingSpaces,
  editorGutterMark,
  mapNormalizedRangesToRaw,
  normalizeEditorNewlines,
  replaceAllEditorRanges,
  replaceEditorRange,
  resolveEditorHeight,
  resolveEditorMarker,
  runEditorRegexAsync,
  searchEditorMatches,
  sliceLeadingTokens,
  type AsyncEditorSearchHandle,
  type EditorSearchResult,
  type J3CodeEditorEvents,
  type J3CodeEditorMarker,
  type J3CodeEditorMethods,
  type J3CodeEditorProps,
  type J3CodeEditorSlots,
} from "../metadata/code-editor";
import type { J3EditorSearchMode } from "../metadata/editor-search";
import { getCodeHighlighterLoader } from "../primitives/code-registry";
import {
  isPlainLanguage,
  loadDiffHighlighter,
  parseHighlightedLines,
  type DiffToken,
} from "../primitives/diff";
import J3Button from "./J3Button.vue";
import J3CopyButton from "./J3CopyButton.vue";
import J3EditorSearch from "./J3EditorSearch.vue";
import J3Icon from "./J3Icon.vue";
import J3ScrollArea from "./J3ScrollArea.vue";

defineOptions({ name: "J3CodeEditor" });

export type {
  J3CodeEditorEvents,
  J3CodeEditorMarker,
  J3CodeEditorMarkers,
  J3CodeEditorMethods,
  J3CodeEditorProps,
  J3CodeEditorSlots,
} from "../metadata/code-editor";

const props = withDefaults(defineProps<J3CodeEditorProps>(), codeEditorDefaults);
const emit = defineEmits<J3CodeEditorEvents>();
defineSlots<J3CodeEditorSlots>();

const selectable = useSelectable("content", () => props.selectable);
const textarea = useTemplateRef<HTMLTextAreaElement>("textarea");
const scrollArea = useTemplateRef<InstanceType<typeof J3ScrollArea>>("scrollArea");
const paint = useTemplateRef<HTMLDivElement>("paint");
const findBtn = useTemplateRef<InstanceType<typeof J3Button>>("findBtn");
const searchBar = useTemplateRef<InstanceType<typeof J3EditorSearch>>("searchBar");

const source = computed(() => props.modelValue ?? "");
const normalizedSource = computed(() => normalizeEditorNewlines(source.value));
const sourceLines = computed(() => normalizedSource.value.split("\n"));
const accessibleLabel = computed(() => props.label || "Source");
const viewStyle = computed(() => ({ "--_j3-editor-height": `${resolveEditorHeight(props.rows)}px` }));

const findOpen = ref(false);
const query = ref("");
const matchIndex = ref(0);
const searchModes = ref<J3EditorSearchMode[]>([]);
const replaceText = ref("");
const replaceOpen = ref(false);
const caretLine = ref<number | null>(null);

interface CachedHighlight {
  source: string;
  language: string;
  lines: DiffToken[][];
}

const highlighted = ref<CachedHighlight | null>(null);
let mounted = false;
let generation = 0;

async function refreshHighlight(): Promise<void> {
  const current = ++generation;
  highlighted.value = null;
  if (isPlainLanguage(props.language)) return;
  const lang = props.language!.trim().toLowerCase();
  const snapshot = normalizedSource.value;
  const expected = snapshot.split("\n");
  const highlight = await loadDiffHighlighter();
  if (!highlight || current !== generation) return;
  try {
    const out = await highlight(snapshot, lang);
    if (out.fallback || current !== generation) return;
    const parsed = parseHighlightedLines(out.html, expected);
    if (parsed && current === generation) {
      highlighted.value = { source: snapshot, language: lang, lines: parsed };
    }
  } catch {
    // Plain-text fallback on highlighter error.
  }
}

onMounted(() => {
  mounted = true;
  void refreshHighlight();
});

watch(
  [normalizedSource, () => props.language, getCodeHighlighterLoader],
  () => {
    if (mounted) void refreshHighlight();
  },
);

const regexSearchResult = ref<EditorSearchResult>({ matches: [], incomplete: false });
let activeRegexSearch: AsyncEditorSearchHandle | null = null;
let searchGeneration = 0;
let pendingReveal = false;

function cancelActiveRegexSearch(): void {
  if (activeRegexSearch) {
    activeRegexSearch.cancel();
    activeRegexSearch = null;
  }
}

onBeforeUnmount(() => {
  cancelActiveRegexSearch();
});

const isRegexMode = computed(() => searchModes.value.includes(".*"));

watch(
  [normalizedSource, query, searchModes, findOpen],
  () => {
    cancelActiveRegexSearch();
    const gen = ++searchGeneration;
    if (!findOpen.value || !query.value || !isRegexMode.value) {
      regexSearchResult.value = { matches: [], incomplete: false };
      return;
    }
    let resolvedSync = false;
    let syncResult: EditorSearchResult | null = null;
    // Hold incomplete=true while an async Worker search is in flight so Replace All stays disabled until completion.
    const handle = runEditorRegexAsync(normalizedSource.value, query.value, searchModes.value, {
      onResult(result) {
        if (gen !== searchGeneration) return;
        resolvedSync = true;
        syncResult = result;
        regexSearchResult.value = result;
        if (!result.matches.length) matchIndex.value = 0;
        else if (matchIndex.value >= result.matches.length) matchIndex.value = result.matches.length - 1;
        if (pendingReveal && findOpen.value && result.matches.length > 0) {
          pendingReveal = false;
          void nextTick(() => {
            if (gen === searchGeneration && findOpen.value && matches.value.length > 0) {
              revealMatch(Math.min(matchIndex.value, matches.value.length - 1));
            }
          });
        }
      },
    });
    if (resolvedSync && syncResult) {
      regexSearchResult.value = syncResult;
    } else {
      activeRegexSearch = handle;
      regexSearchResult.value = { matches: [], incomplete: true };
    }
  },
  { flush: "sync" },
);

const searchResult = computed<EditorSearchResult>(() => {
  if (!findOpen.value || !query.value) return { matches: [], incomplete: false };
  if (isRegexMode.value) return regexSearchResult.value;
  return searchEditorMatches(normalizedSource.value, query.value, searchModes.value);
});
const matches = computed(() => searchResult.value.matches);
const searchIncomplete = computed(() => searchResult.value.incomplete);

watch(matches, (next) => {
  if (!next.length) matchIndex.value = 0;
  else if (matchIndex.value >= next.length) matchIndex.value = next.length - 1;
});

function lineAtOffset(text: string, offset: number): number {
  return text.slice(0, Math.max(0, offset)).split("\n").length;
}

function trackCaret(event: Event): void {
  const el = event.target as HTMLTextAreaElement | null;
  if (!el) return;
  caretLine.value = lineAtOffset(el.value, el.selectionStart ?? 0);
}

function onInput(event: Event): void {
  const el = event.target as HTMLTextAreaElement | null;
  if (!el) return;
  emit("update:modelValue", el.value);
  trackCaret(event);
}

function onKeydown(event: KeyboardEvent): void {
  if (event.isComposing || props.disabled) return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    emit("save", source.value);
  }
}

function closeFind(): void {
  findOpen.value = false;
  void nextTick(() => {
    if (!props.disabled && textarea.value) {
      textarea.value.focus();
    } else {
      findBtn.value?.focus();
    }
  });
}

interface MeasuredRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

function collectTextNodes(root: Node, out: Text[]): void {
  for (let child = root.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === 3) {
      out.push(child as Text);
    } else if (child.nodeType === 1 && !(child as HTMLElement).classList?.contains("j3-code-editor-indent")) {
      collectTextNodes(child, out);
    }
  }
}

/** Measures the rendered viewport rect of the match start on its painted row using DOM Range geometry. */
function measureMatchRect(
  rowEl: HTMLElement,
  lineText: string,
  colStart: number,
  colEnd: number,
  lead: number,
): MeasuredRect | null {
  const codeEl = rowEl.querySelector<HTMLElement>(".j3-code-editor-code-text");
  if (!codeEl || typeof document === "undefined" || typeof document.createRange !== "function") return null;

  let indentSpanRect: MeasuredRect | null = null;
  if (colStart < lead && lead > 0) {
    const indentEl = codeEl.querySelector<HTMLElement>(".j3-code-editor-indent");
    const indentRect = indentEl?.getBoundingClientRect();
    if (indentRect && indentRect.width > 0 && indentRect.height > 0) {
      const startX = indentRect.left + (colStart / lead) * indentRect.width;
      const endCol = Math.min(lead, Math.max(colStart + 1, colEnd));
      const endX = indentRect.left + (endCol / lead) * indentRect.width;
      indentSpanRect = {
        top: indentRect.top,
        bottom: indentRect.bottom,
        left: startX,
        right: endX,
        width: endX - startX,
        height: indentRect.height,
      };
      if (colEnd <= lead) return indentSpanRect;
    }
  }

  const textNodes: Text[] = [];
  collectTextNodes(codeEl, textNodes);
  if (!textNodes.length) return indentSpanRect;

  const clampedStart = Math.max(lead, Math.min(colStart, lineText.length));
  const clampedEnd = Math.min(lineText.length, Math.max(clampedStart + 1, colEnd));
  let offset = lead;
  let startNode: Text | null = null;
  let startOff = 0;
  let endNode: Text | null = null;
  let endOff = 0;

  for (let i = 0; i < textNodes.length; i += 1) {
    const node = textNodes[i];
    const len = node.data.length;
    const nextOffset = offset + len;
    if (!startNode && (clampedStart < nextOffset || (i === textNodes.length - 1 && clampedStart <= nextOffset))) {
      startNode = node;
      startOff = Math.max(0, Math.min(len, clampedStart - offset));
    }
    if (startNode && !endNode && (clampedEnd <= nextOffset || i === textNodes.length - 1)) {
      endNode = node;
      endOff = Math.max(startNode === node ? startOff : 0, Math.min(len, clampedEnd - offset));
      break;
    }
    offset = nextOffset;
  }

  if (!startNode) return indentSpanRect;
  if (!endNode) {
    endNode = startNode;
    endOff = Math.min(startNode.data.length, startOff + 1);
  }
  const domRange = document.createRange();
  domRange.setStart(startNode, startOff);
  domRange.setEnd(endNode, endOff);
  const rects = domRange.getClientRects();
  // Union every fragment on the first visual line (seeded by any leading indent rect, a10.3) so a match
  // spanning indentation or multiple highlighted <span> tokens measures its full first-line width (a9.2).
  let firstLineTop: number | null = indentSpanRect ? indentSpanRect.top : null;
  let top = indentSpanRect ? indentSpanRect.top : Infinity;
  let bottom = indentSpanRect ? indentSpanRect.bottom : -Infinity;
  let left = indentSpanRect ? indentSpanRect.left : Infinity;
  let right = indentSpanRect ? indentSpanRect.right : -Infinity;
  let hasTextRect = false;
  for (let i = 0; i < rects.length; i += 1) {
    const r = rects[i];
    if (r.width === 0 && r.height === 0) continue;
    if (firstLineTop === null) {
      firstLineTop = r.top;
    } else if (Math.abs(r.top - firstLineTop) > Math.max(4, (bottom - top) * 0.5)) {
      break;
    }
    hasTextRect = true;
    if (r.top < top) top = r.top;
    if (r.bottom > bottom) bottom = r.bottom;
    if (r.left < left) left = r.left;
    if (r.right > right) right = r.right;
  }
  if (!hasTextRect) {
    const rect = domRange.getBoundingClientRect();
    if (rect && (rect.width > 0 || rect.height > 0)) {
      if (firstLineTop === null || Math.abs(rect.top - firstLineTop) <= Math.max(4, (bottom - top) * 0.5)) {
        if (firstLineTop === null) firstLineTop = rect.top;
        if (rect.top < top) top = rect.top;
        if (rect.bottom > bottom) bottom = rect.bottom;
        if (rect.left < left) left = rect.left;
        if (rect.right > right) right = rect.right;
      }
    }
  }
  if (firstLineTop !== null) {
    return {
      top,
      bottom,
      left,
      right,
      width: right - left,
      height: bottom - top,
    };
  }
  return indentSpanRect;
}

function revealMatch(index: number): void {
  const range = matches.value[index];
  if (!range) return;
  const [start, length] = range;
  const lineNumber = lineAtOffset(normalizedSource.value, start);
  caretLine.value = lineNumber;
  const el = textarea.value;
  if (el && !props.disabled) {
    el.setSelectionRange(start, start + length);
  }
  const viewport = scrollArea.value?.view;
  const rowEl = paint.value?.children[lineNumber - 1] as HTMLElement | undefined;
  if (!viewport || !rowEl) return;
  const vpRect = viewport.getBoundingClientRect();
  const rowRect = rowEl.getBoundingClientRect();
  const lineText = sourceLines.value[lineNumber - 1] ?? "";
  const lineStart = normalizedSource.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const colStart = Math.max(0, start - lineStart);
  const colEnd = Math.min(lineText.length, colStart + Math.max(1, length));
  const lead = countLeadingSpaces(lineText);
  const hitRect = measureMatchRect(rowEl, lineText, colStart, colEnd, lead);

  const verticalTarget =
    rowRect.height > viewport.clientHeight && hitRect && hitRect.height > 0 ? hitRect : rowRect;
  if (vpRect.height > 0 && verticalTarget.height > 0) {
    const top = verticalTarget.top - vpRect.top + viewport.scrollTop;
    const bottom = verticalTarget.bottom - vpRect.top + viewport.scrollTop;
    if (top < viewport.scrollTop) {
      viewport.scrollTop = Math.max(0, top);
    } else if (bottom > viewport.scrollTop + viewport.clientHeight) {
      // Never push a match start above the viewport when the measured target is taller than the viewport.
      if (verticalTarget.height > viewport.clientHeight) {
        viewport.scrollTop = Math.max(0, top);
      } else {
        viewport.scrollTop = Math.max(0, bottom - viewport.clientHeight);
      }
    }
  }

  if (!props.wrap && viewport.scrollWidth > viewport.clientWidth && vpRect.width > 0 && hitRect && hitRect.width > 0) {
    // Bound padding by available viewport headroom so a near-viewport-width hit is never clipped (a9.2),
    // and apply signed geometry deltas so horizontal scroll works in both LTR and inherited RTL (a9.3).
    const pad = Math.min(16, Math.max(0, Math.floor((vpRect.width - hitRect.width) / 2)));
    const leftDelta = hitRect.left - vpRect.left;
    const rightDelta = hitRect.right - vpRect.right;
    if (hitRect.width > vpRect.width) {
      if (leftDelta < 0 || leftDelta > 16) {
        viewport.scrollLeft += leftDelta;
      }
    } else if (leftDelta < 0) {
      // Only snap back to scrollLeft = 0 on column 0 when the gutter + hit still fit inside the viewport (a11.1).
      const canResetToZero = colStart === 0 && rightDelta + viewport.scrollLeft <= 0;
      viewport.scrollLeft += canResetToZero ? -viewport.scrollLeft : leftDelta - pad;
    } else if (rightDelta > 0) {
      viewport.scrollLeft += rightDelta + pad;
    }
  }
}

function toggleFind(): void {
  findOpen.value = !findOpen.value;
  if (findOpen.value) {
    pendingReveal = true;
    void nextTick(() => {
      searchBar.value?.focus();
      if (matches.value.length) {
        pendingReveal = false;
        revealMatch(Math.min(matchIndex.value, matches.value.length - 1));
      }
    });
  } else {
    pendingReveal = false;
  }
}

function onQueryChange(next: string): void {
  pendingReveal = true;
  query.value = next;
  matchIndex.value = 0;
  if (matches.value.length) {
    pendingReveal = false;
    revealMatch(0);
  }
}

function onOptionsChange(next: J3EditorSearchMode[]): void {
  pendingReveal = true;
  searchModes.value = next;
  matchIndex.value = 0;
  if (matches.value.length) {
    pendingReveal = false;
    revealMatch(0);
  }
}

function jump(delta: number): void {
  const total = matches.value.length;
  if (!total) return;
  pendingReveal = false;
  matchIndex.value = (matchIndex.value + total + delta) % total;
  revealMatch(matchIndex.value);
}

function onReplace(replacement: string): void {
  if (props.readonly || props.disabled || !matches.value.length) return;
  const idx = Math.min(matchIndex.value, matches.value.length - 1);
  const [rawRange] = mapNormalizedRangesToRaw(source.value, [matches.value[idx]]);
  const next = replaceEditorRange(source.value, rawRange, replacement);
  pendingReveal = true;
  emit("update:modelValue", next);
  void nextTick(() => {
    if (findOpen.value && matches.value.length) {
      pendingReveal = false;
      revealMatch(Math.min(matchIndex.value, matches.value.length - 1));
    }
  });
}

function onReplaceAll(replacement: string): void {
  if (props.readonly || props.disabled || searchIncomplete.value || !matches.value.length) return;
  const rawRanges = mapNormalizedRangesToRaw(source.value, matches.value);
  const next = replaceAllEditorRanges(source.value, rawRanges, replacement);
  matchIndex.value = 0;
  emit("update:modelValue", next);
}

// Custom data-* attributes bind through v-bind objects so vue-tsc strictTemplates accepts them.
function indentDots(lead: number): Record<string, string> {
  return { "data-dots": "·".repeat(lead) };
}

interface PaintedRow {
  number: number;
  active: boolean;
  marker: J3CodeEditorMarker | undefined;
  gutterMark: string;
  lead: number;
  empty: boolean;
  tokens: DiffToken[];
}

const paintedRows = computed<PaintedRow[]>(() => {
  const cache = highlighted.value;
  const lang = (props.language ?? "").trim().toLowerCase();
  const validCache = cache && cache.source === normalizedSource.value && cache.language === lang ? cache.lines : null;
  const activeTarget = caretLine.value ?? props.activeLine;
  return sourceLines.value.map((line, index) => {
    const number = index + 1;
    const marker = resolveEditorMarker(props.markers?.[number]);
    const lead = countLeadingSpaces(line);
    const tokens = sliceLeadingTokens(validCache?.[index], line, lead);
    return {
      number,
      active: activeTarget === number,
      marker,
      gutterMark: editorGutterMark(line, marker),
      lead,
      empty: line.length === 0,
      tokens,
    };
  });
});

defineExpose<J3CodeEditorMethods>({
  focus: () => textarea.value?.focus(),
});
</script>

<template>
  <div
    :class="['j3-code-editor', {
      'j3-code-editor--readonly': readonly,
      'j3-code-editor--disabled': disabled,
      'j3-code-editor--wrapped': wrap,
    }]"
    data-j3-cmp="J3CodeEditor"
    :data-j3-selectable="String(selectable)"
  >
    <div class="j3-code-editor-toolbar">
      <span v-if="label" class="j3-code-editor-label">{{ label }}</span>
      <small v-if="readonly" class="j3-code-editor-readonly">
        <J3Icon name="lock" :size="12" />Read-only
      </small>
      <slot name="toolbar" />
      <J3Button
        ref="findBtn"
        variant="secondary"
        icon="search"
        class="j3-code-editor-find-btn"
        :aria-expanded="findOpen"
        :selectable="false"
        @click="toggleFind"
      >Find</J3Button>
      <J3CopyButton :text="source" label="Copy source" :selectable="false" />
    </div>
    <J3EditorSearch
      v-if="findOpen"
      ref="searchBar"
      :model-value="query"
      :count="matches.length"
      :index="matchIndex"
      :incomplete="searchIncomplete"
      :modes="searchModes"
      :replace-text="replaceText"
      :replace-open="replaceOpen"
      :readonly="readonly || disabled"
      @update:model-value="onQueryChange"
      @update:replace-text="replaceText = $event"
      @update:replace-open="replaceOpen = $event"
      @options="onOptionsChange"
      @next="jump(1)"
      @previous="jump(-1)"
      @replace="onReplace"
      @replace-all="onReplaceAll"
      @close="closeFind"
    />
    <J3ScrollArea
      ref="scrollArea"
      :label="accessibleLabel"
      :both="!wrap"
      :selectable="selectable"
      class="j3-code-editor-view"
      :style="viewStyle"
    >
      <div class="j3-code-editor-surface">
        <div ref="paint" class="j3-code-editor-paint" aria-hidden="true">
          <div
            v-for="row in paintedRows"
            :key="row.number"
            :class="['j3-code-editor-row', {
              'j3-code-editor-row--active': row.active,
              'j3-code-editor-row--error': row.marker === 'error',
              'j3-code-editor-row--warning': row.marker === 'warning',
              'j3-code-editor-row--info': row.marker === 'info',
            }]"
          >
            <span
              :class="['j3-code-editor-line-num', {
                'j3-code-editor-line-num--error': row.marker === 'error',
                'j3-code-editor-line-num--warning': row.marker === 'warning',
                'j3-code-editor-line-num--info': row.marker === 'info',
              }]"
            ><i class="j3-code-editor-gutter-mark">{{ row.gutterMark }}</i>{{ row.number }}</span>
            <span class="j3-code-editor-code-text"><template v-if="row.empty"> </template><template v-else><span v-if="row.lead > 0" class="j3-code-editor-indent" aria-hidden="true" v-bind="indentDots(row.lead)" /><template v-for="(token, ti) in row.tokens" :key="ti"><span v-if="token.style || token.italic" :style="{ color: token.style, fontStyle: token.italic ? 'italic' : undefined }">{{ token.text }}</span><template v-else>{{ token.text }}</template></template></template></span>
          </div>
        </div>
        <textarea
          ref="textarea"
          class="j3-code-editor-input"
          :value="source"
          :rows="rows || 8"
          :aria-label="accessibleLabel"
          :readonly="readonly"
          :disabled="disabled"
          spellcheck="false"
          @input="onInput"
          @click="trackCaret"
          @keyup="trackCaret"
          @keydown="onKeydown"
        />
      </div>
    </J3ScrollArea>
  </div>
</template>
