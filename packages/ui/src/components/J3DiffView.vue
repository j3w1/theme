<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useSelectable } from "../config";
import {
  diffLineNumber,
  diffLineText,
  diffMarker,
  diffViewDefaults,
  resolveDiffKind,
  type J3DiffLine,
  type J3DiffViewProps,
  type J3DiffViewSlots,
} from "../metadata/devtools";
import { getCodeHighlighterLoader } from "../primitives/code-registry";
import {
  highlightDiffLines,
  isPlainLanguage,
  splitDiffRuns,
  type DiffLineRuns,
  type DiffToken,
} from "../primitives/diff";
import J3ScrollArea from "./J3ScrollArea.vue";

defineOptions({ name: "J3DiffView" });

export type { J3DiffLine, J3DiffLineKind, J3DiffViewProps, J3DiffViewSlots } from "../metadata/devtools";

const props = withDefaults(defineProps<J3DiffViewProps>(), diffViewDefaults);
defineSlots<J3DiffViewSlots>();

const resolvedSelectable = useSelectable("content", () => props.selectable);
const rows = computed(() => props.lines ?? []);
const beforeLines = computed(() => rows.value.filter((line) => resolveDiffKind(line.kind) !== "add"));
const afterLines = computed(() => rows.value.filter((line) => resolveDiffKind(line.kind) !== "remove"));

interface CachedDiffTokens {
  text: string;
  tokens: DiffToken[];
}

const highlighted = ref<Array<CachedDiffTokens | null>>([]);
let mounted = false;
let generation = 0;

async function refreshHighlight(): Promise<void> {
  const current = ++generation;
  highlighted.value = [];
  if (props.split) {
    return;
  }
  const entries = rows.value.map((line) => ({
    text: diffLineText(line),
    language: line.language ?? props.language,
  }));
  if (!entries.some((entry) => !isPlainLanguage(entry.language))) {
    return;
  }
  const tokens = await highlightDiffLines(entries);
  if (current === generation) {
    highlighted.value = entries.map((entry, index) => {
      const lineTokens = tokens[index];
      return lineTokens ? { text: entry.text, tokens: lineTokens } : null;
    });
  }
}

onMounted(() => {
  mounted = true;
  void refreshHighlight();
});

watch(
  [rows, () => props.language, () => props.split, getCodeHighlighterLoader],
  () => {
    if (mounted) void refreshHighlight();
  },
  { deep: true },
);

function runsFor(line: J3DiffLine, index: number): DiffLineRuns {
  const text = diffLineText(line);
  const entry = highlighted.value[index];
  const lineTokens = entry && entry.text === text ? entry.tokens : null;
  return splitDiffRuns(lineTokens, text, line.mark);
}

const lineRuns = computed(() => rows.value.map((line, index) => runsFor(line, index)));
</script>

<template>
  <div
    v-if="split"
    class="j3-diff-view j3-diff-view--split"
    data-j3-cmp="J3DiffView"
    :data-j3-selectable="String(resolvedSelectable)"
  >
    <section class="j3-diff-side">
      <strong class="j3-diff-side-label">Before</strong>
      <J3DiffView :lines="beforeLines" label="Before" :language="language" :selectable="selectable">
        <template v-if="$slots.line" #line="slotProps">
          <slot name="line" v-bind="slotProps" />
        </template>
      </J3DiffView>
    </section>
    <section class="j3-diff-side">
      <strong class="j3-diff-side-label">After</strong>
      <J3DiffView :lines="afterLines" label="After" :language="language" :selectable="selectable">
        <template v-if="$slots.line" #line="slotProps">
          <slot name="line" v-bind="slotProps" />
        </template>
      </J3DiffView>
    </section>
  </div>
  <J3ScrollArea
    v-else
    class="j3-diff-view j3-patch"
    :label="label"
    :selectable="selectable"
    data-j3-cmp="J3DiffView"
  >
    <div
      v-for="(line, index) in rows"
      :key="index"
      :class="['j3-diff-line', `j3-diff-line--${resolveDiffKind(line.kind)}`]"
    >
      <small class="j3-diff-num">{{ diffLineNumber(line, index) }}</small>
      <b class="j3-diff-marker">{{ diffMarker(line.kind) }}</b>
      <slot name="line" :line="line">
        <span class="j3-diff-text"><template v-for="(token, ti) in lineRuns[index].before" :key="`b-${ti}`"><span v-if="token.style || token.italic" :style="{ color: token.style, fontStyle: token.italic ? 'italic' : undefined }">{{ token.text }}</span><template v-else>{{ token.text }}</template></template><mark v-if="lineRuns[index].marked.length" :class="['j3-diff-word', resolveDiffKind(line.kind) === 'add' ? 'j3-diff-word--add' : undefined, resolveDiffKind(line.kind) === 'remove' ? 'j3-diff-word--remove' : undefined]"><template v-for="(token, ti) in lineRuns[index].marked" :key="`m-${ti}`"><i v-if="token.italic">{{ token.text }}</i><template v-else>{{ token.text }}</template></template></mark><template v-for="(token, ti) in lineRuns[index].after" :key="`a-${ti}`"><span v-if="token.style || token.italic" :style="{ color: token.style, fontStyle: token.italic ? 'italic' : undefined }">{{ token.text }}</span><template v-else>{{ token.text }}</template></template></span>
      </slot>
    </div>
  </J3ScrollArea>
</template>
