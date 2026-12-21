<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from "vue";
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
  searchEditorMatches,
  sliceLeadingTokens,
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

const searchResult = computed(() => searchEditorMatches(normalizedSource.value, query.value, searchModes.value));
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
  if (vpRect.height > 0 && rowRect.height > 0) {
    const rowTop = rowRect.top - vpRect.top + viewport.scrollTop;
    const rowBottom = rowTop + rowRect.height;
    if (rowTop < viewport.scrollTop) {
      viewport.scrollTop = Math.max(0, rowTop);
    } else if (rowBottom > viewport.scrollTop + viewport.clientHeight) {
      viewport.scrollTop = Math.max(0, rowBottom - viewport.clientHeight);
    }
  }
  if (!props.wrap && viewport.scrollWidth > viewport.clientWidth && vpRect.width > 0) {
    const lineStart = normalizedSource.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const col = start - lineStart;
    const codeEl = rowEl.querySelector<HTMLElement>(".j3-code-editor-code-text");
    const lineLen = Math.max(1, (sourceLines.value[lineNumber - 1] ?? "").length);
    const textWidth = codeEl ? codeEl.scrollWidth : 0;
    const charW = textWidth > 0 ? textWidth / lineLen : 7.2;
    const gutterW = codeEl ? codeEl.getBoundingClientRect().left - vpRect.left + viewport.scrollLeft : 48;
    const targetLeft = gutterW + col * charW;
    const targetRight = targetLeft + Math.max(1, length) * charW;
    if (targetLeft < viewport.scrollLeft) {
      viewport.scrollLeft = Math.max(0, targetLeft - gutterW);
    } else if (targetRight > viewport.scrollLeft + viewport.clientWidth) {
      viewport.scrollLeft = Math.max(0, targetRight - viewport.clientWidth + 16);
    }
  }
}

function toggleFind(): void {
  findOpen.value = !findOpen.value;
  if (findOpen.value) {
    void nextTick(() => {
      searchBar.value?.focus();
      if (matches.value.length) revealMatch(Math.min(matchIndex.value, matches.value.length - 1));
    });
  }
}

function onQueryChange(next: string): void {
  query.value = next;
  matchIndex.value = 0;
  if (matches.value.length) revealMatch(0);
}

function onOptionsChange(next: J3EditorSearchMode[]): void {
  searchModes.value = next;
  matchIndex.value = 0;
  if (matches.value.length) revealMatch(0);
}

function jump(delta: number): void {
  const total = matches.value.length;
  if (!total) return;
  matchIndex.value = (matchIndex.value + total + delta) % total;
  revealMatch(matchIndex.value);
}

function onReplace(replacement: string): void {
  if (props.readonly || props.disabled || !matches.value.length) return;
  const idx = Math.min(matchIndex.value, matches.value.length - 1);
  const [rawRange] = mapNormalizedRangesToRaw(source.value, [matches.value[idx]]);
  const next = replaceEditorRange(source.value, rawRange, replacement);
  emit("update:modelValue", next);
  void nextTick(() => {
    if (findOpen.value && matches.value.length) {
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
