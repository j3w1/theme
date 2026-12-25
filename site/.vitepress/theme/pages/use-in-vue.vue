<script setup lang="ts">
import { computed, defineAsyncComponent, defineComponent, h, onErrorCaptured, onMounted, onUnmounted, ref, shallowRef, useId, useTemplateRef, type Component } from "vue";
import {
  J3Badge, J3Button, J3Cluster, J3Code, J3Dialog, J3Disclosure, J3ErrorState, J3ListRow, J3NumberField, J3Provider, J3RouteProgress, J3Select,
  J3Skeleton, J3Switch, J3Table, J3Tabs, J3Text, J3TextField, J3Toast, vJ3Scroll,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import MarkedText from "../components/MarkedText.vue";

/* A first Vue app, then one small running example for each Vue feature the kit works with. */
const props = defineProps<{ model: DocPageModel }>();

const JOBS = 24;
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const workers = ref(4);
// The component of the sample below it, with the counts in words.
const ReleaseSummary = defineComponent({
  props: { workers: { type: Number, default: 4 } },
  setup(props) {
    const batches = computed(() => Math.ceil(JOBS / props.workers));
    return () => h("output", { "aria-live": "polite" },
      `${JOBS} jobs · ${plural(props.workers, "worker")} · ${plural(batches.value, "batch", "batches")}`);
  },
});
const noBuild = ref(false);
const NODE = "Node.js version supported by Vue";

const limit = ref(4);
const limitOpen = ref(false);

const projects = [{ id: "draft", label: "Draft", count: 5 }, { id: "review", label: "Review", count: 2 }];
const columns = [{ key: "label", label: "Stage" }, { key: "count", label: "Items" }];
const stage = ref("draft");
const isCount = (column: unknown) => (column as { key?: string }).key === "count";

const selectable = ref(false);

// Each line of the page text is "`name`: what it does".
const helpers = Object.fromEntries((props.model.sections.find((section) => section.id === "composables")?.bullets ?? [])
  .map((line) => line.slice(1).split("`: ") as [string, string]));
const helper = ref("useClipboard");

const requestOpen = ref(false);
const feed = ref(["Draft created"]);
let updates = 1;
const addUpdate = () => feed.value.push(`Update ${++updates}`);

// The panel loads in the browser only, so the built page holds its placeholder.
const Panel = shallowRef<Component>();
const attempt = ref(0);
const panelError = ref("");
function load(fails: boolean) {
  panelError.value = "";
  attempt.value += 1;
  Panel.value = defineAsyncComponent(async () => {
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (fails) throw new Error("The sample panel could not load.");
    return defineComponent({ render: () => h("span", "Loaded the local review panel.") });
  });
}
onMounted(() => load(false));
onErrorCaptured((error) => {
  panelError.value = error.message;
  return false;
});

const notes = (name: string) => defineComponent({
  name: `${name}Note`,
  setup() {
    const note = ref("");
    return () => h(J3TextField, {
      class: "docs-draft",
      modelValue: note.value,
      label: `${name} note`,
      placeholder: "Type a note and switch tabs",
      "onUpdate:modelValue": (value: string) => { note.value = value; },
    });
  },
});
const panes: Record<string, Component> = { Labels: notes("Labels"), Receipts: notes("Receipts") };
const tab = ref("Labels");

const route = ref("Queue");
const nextRoute = ref("Queue");
const loading = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
function navigate(name: unknown) {
  nextRoute.value = String(name);
  loading.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => {
    route.value = nextRoute.value;
    loading.value = false;
  }, 800);
}
onUnmounted(() => clearTimeout(timer));

const tag = ref("v5.0.0");
const tagInput = useTemplateRef<{ focus: () => void }>("tagInput");
const hintId = useId();

const END = `</${"script"}>`;
const code = {
  project: "npm create vue@latest\ncd theme-demo\nnpm install\nnpm run dev",
  summary: `<script setup>
import { computed } from 'vue'

const { workers = 4 } = defineProps({ workers: Number })
const batches = computed(() => Math.ceil(24 / workers))
${END}

<template>
  <output aria-live="polite">
    24 jobs · {{ workers }} {{ workers === 1 ? 'worker' : 'workers' }} ·
    {{ batches }} {{ batches === 1 ? 'batch' : 'batches' }}
  </output>
</template>`,
  parent: `<script setup>
import { ref } from 'vue'
import { J3NumberField } from '@j3w1/ui'
import ReleaseSummary from './ReleaseSummary.vue'

const workers = ref(4)
${END}

<template>
  <J3NumberField v-model="workers" label="Workers" :min="1" :max="12" />
  <ReleaseSummary :workers="workers" />
</template>`,
  noBuild: `h(J3NumberField, {
  modelValue: workers.value,
  'onUpdate:modelValue': v => workers.value = v,
  label: 'Workers'
})`,
  models: `const workers = defineModel<number>({ required: true })
const open = defineModel<boolean>("open", { required: true })`,
  typed: `type Project = { id: string, label: string, count: number }
const selected = ref<Project["id"]>("draft")`,
  slots: `<script setup>
import { J3Badge, J3Table, J3Text } from '@j3w1/ui'

const projects = [{ id: 'draft', label: 'Draft', count: 5 }, { id: 'review', label: 'Review', count: 2 }]
const columns = [{ key: 'label', label: 'Stage' }, { key: 'count', label: 'Items' }]
${END}

<template>
  <J3Table label="Projects" :columns="columns" :rows="projects">
    <template #cell="{ column, value }">
      <J3Badge v-if="column.key === 'count'" :label="String(value)" />
      <J3Text v-else :text="String(value)" />
    </template>
  </J3Table>
</template>`,
  provider: `<J3Provider :selectable="false">
  <J3Text text="Static label" />
  <J3Text selectable="all" text="release/R14" />
</J3Provider>`,
  composable: `import { onMounted, onUnmounted, ref } from "vue"

export function useBreakpoint(query: string) {
  const matches = ref(false)
  let media: MediaQueryList | undefined
  const sync = () => { matches.value = media?.matches ?? false }
  onMounted(() => {
    media = matchMedia(query)
    sync()
    media.addEventListener("change", sync)
  })
  onUnmounted(() => media?.removeEventListener("change", sync))
  return matches
}`,
  transitions: `<TransitionGroup name="fade" tag="div">
  <J3Toast v-for="entry in feed" :key="entry" :title="entry" />
</TransitionGroup>`,
  suspense: `<Suspense>
  <AsyncPanel />
  <template #fallback><J3Skeleton :lines="3" /></template>
</Suspense>`,
  keepAlive: `<KeepAlive :max="2">
  <component :is="panes[tab]" />
</KeepAlive>`,
  directives: `<ul v-j3-scroll class="queue">
  <li v-for="order in orders" :key="order.id">{{ order.title }}</li>
</ul>
<code v-j3-selectable="'all'">release/R14</code>
<J3Button v-j3-tooltip="'Copy the release name'">Copy</J3Button>`,
  router: `router.beforeEach(() => { loading.value = true })
router.afterEach(() => { loading.value = false })
router.onError(() => { loading.value = false })`,
  refs: `const input = useTemplateRef("tagInput")
const hintId = useId()
defineExpose({ focus: () => input.value?.focus() })`,
};
</script>

<template>
  <DocPageTemplate :model="model" related="links" class="docs-vue">
    <template #intro>
      <p class="docs-intro"><MarkedText :text="model.sections[0].paragraphs[0]" /></p>
    </template>
    <template #body-start-a-vue-project="{ section }">
      <p>
        <template v-for="(part, index) in section.paragraphs[1].split(NODE)" :key="index">
          <a v-if="index" href="https://vuejs.org/guide/quick-start.html" target="_blank" rel="noopener">{{ NODE }}</a><MarkedText :text="part" />
        </template>
      </p>
      <J3Code lang="sh" label="Terminal" :text="code.project" />
    </template>

    <template #section-render-a-release-summary>
      <div class="docs-sample">
        <J3NumberField v-model="workers" label="Workers" :min="1" :max="12" />
        <ReleaseSummary :workers="workers" />
      </div>
      <J3Code lang="vue" label="App.vue · Vue 3.5" :text="code.summary" />
    </template>

    <template #body-connect-a-field="{ section }">
      <p><MarkedText :text="section.paragraphs[0]" /></p>
      <J3Code lang="vue" label="vue · App.vue" :text="code.parent" />
      <J3Disclosure v-model:open="noBuild" label="Without a build step" class="docs-no-build">
        <p>Keep the render function in <code>src/components/Workers.js</code>.</p>
        <J3Code lang="js" label="Workers.js" :text="code.noBuild" />
      </J3Disclosure>
      <p><MarkedText :text="section.paragraphs[1]" /></p>
    </template>

    <template #section-define-model>
      <J3Cluster align="end">
        <J3NumberField v-model="limit" label="Workers" :min="1" :max="12" />
        <J3Button @click="limitOpen = true">Review count</J3Button>
      </J3Cluster>
      <J3Dialog v-model:open="limitOpen" title="Review worker count">
        {{ plural(limit, "worker") }}
        <template #footer><J3Button @click="limitOpen = false">Close</J3Button></template>
      </J3Dialog>
      <J3Code lang="ts" label="ts" :text="code.models" />
    </template>

    <template #section-generics>
      <J3Select v-model="stage" label="Stage" :options="projects" />
      <code class="docs-value">selected = "{{ stage }}"</code>
      <J3Code lang="ts" label="ts" :text="code.typed" />
    </template>

    <template #section-scoped-slots>
      <J3Table label="Projects" :columns="columns" :rows="projects">
        <template #cell="{ column, value }">
          <J3Badge v-if="isCount(column)" :label="String(value)" />
          <J3Text v-else :text="String(value)" />
        </template>
      </J3Table>
      <J3Code lang="vue" label="vue · scoped slot" :text="code.slots" />
    </template>

    <template #section-provide-inject>
      <J3Switch v-model="selectable" label="Allow selection" />
      <J3Provider :selectable="selectable">
        <J3Cluster class="docs-reading-line">
          <J3Text text="Static label" />
          <J3Text selectable="all" text="release/R14" />
        </J3Cluster>
      </J3Provider>
      <J3Code lang="vue" label="vue · provider" :text="code.provider" />
    </template>

    <template #body-composables="{ section }">
      <p>{{ section.paragraphs[0] }}</p>
      <J3Select v-model="helper" label="Helper" :options="Object.keys(helpers)" />
      <p>{{ helpers[helper] }}</p>
    </template>
    <template #section-composables>
      <J3Code lang="ts" label="Example composable" :text="code.composable" />
    </template>

    <template #section-teleport-transitions>
      <J3Cluster>
        <J3Button @click="requestOpen = true">Open dialog</J3Button>
        <J3Button :disabled="feed.length >= 3" @click="addUpdate">Add update</J3Button>
      </J3Cluster>
      <J3Dialog v-model:open="requestOpen" title="Review request">Press Escape to return to the trigger.</J3Dialog>
      <TransitionGroup tag="div" name="docs-fade" class="docs-feed">
        <J3Toast v-for="entry in feed" :key="entry" :title="entry" closable @close="feed = feed.filter((other) => other !== entry)" />
      </TransitionGroup>
      <J3Code lang="vue" label="Vue" :text="code.transitions" />
    </template>

    <template #section-suspense-errors>
      <J3Button class="docs-start" @click="load(true)">Simulate failure</J3Button>
      <J3ErrorState v-if="panelError" title="Panel unavailable" :message="panelError" retry @retry="load(false)" />
      <Suspense v-else-if="Panel" :key="attempt">
        <component :is="Panel" />
        <template #fallback><J3Skeleton :lines="3" /></template>
      </Suspense>
      <J3Skeleton v-else :lines="3" />
      <J3Code lang="vue" label="Vue · experimental" :text="code.suspense" />
    </template>

    <template #section-keep-alive>
      <J3Tabs v-model="tab" label="Saved drafts" :items="Object.keys(panes)" />
      <KeepAlive :max="2"><component :is="panes[tab]" /></KeepAlive>
      <J3Code lang="vue" label="Vue" :text="code.keepAlive" />
    </template>

    <template #section-directives>
      <div v-j3-scroll class="docs-queue" role="region" aria-label="Review queue" tabindex="0">
        <J3ListRow v-for="n in 10" :key="n" :title="`Order ${n}`" meta="Awaiting review" />
      </div>
      <J3Code lang="vue" label="vue · directives" :text="code.directives" />
    </template>

    <template #section-vue-router>
      <div class="docs-route">
        <J3Tabs label="Simulated route" :model-value="nextRoute" :items="['Queue', 'Reports']" @update:model-value="navigate" />
        <J3RouteProgress inline :loading="loading" />
      </div>
      <J3Text :text="loading ? `Opening ${nextRoute}` : `${route} ready`" />
      <J3Code lang="ts" label="Router example" :text="code.router" />
    </template>

    <template #section-refs-ssr-hydration>
      <J3Cluster align="end">
        <J3Button @click="tagInput?.focus()">Focus tag</J3Button>
        <J3TextField ref="tagInput" v-model="tag" label="Tag" :aria-describedby="hintId" />
      </J3Cluster>
      <small :id="hintId" class="docs-hint">Use a version tag such as v5.0.0.</small>
      <J3Code lang="ts" label="Vue 3.5 · script setup" :text="code.refs" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
/* The first part is a guide, where v1.38 leaves 24 px between sections; the list of features keeps 32 px. */
.docs-vue {
  gap: var(--v5-size-space-24);
}

.docs-vue > :deep(#define-model ~ section) {
  margin-top: var(--v5-size-space-8);
}

.docs-intro {
  max-width: var(--measure);
  margin: calc(-1 * var(--v5-size-space-16)) 0 0;
}

/* On touch the page head leaves 20 px instead of 32 px, so 4 px less keeps the text 16 px under it. */
@media (pointer: coarse) {
  .docs-intro {
    margin-top: calc(-1 * var(--v5-size-space-4));
  }
}

.docs-vue > :deep(.docs-next-links) {
  margin-top: var(--v5-size-space-6);
  line-height: 1.125rem;
}

.docs-no-build {
  margin-top: var(--v5-size-space-8);
}

.docs-sample {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-24);
  padding: var(--v5-size-space-16);
  border: 1px solid var(--color-v5-line);
}

.docs-sample > output {
  color: var(--color-v5-text);
  font-size: 0.75rem;
}

.docs-value,
.docs-start {
  justify-self: start;
}

/* The provider sets the interface's line height; the two words here are reading text. */
.docs-reading-line {
  line-height: 1.6;
}

/* v1.38's own value: a hair under 16 px. The page template sets small text too, so this has to be more specific. */
.docs-vue small.docs-hint {
  line-height: calc(1.230769rem * 0.8125);
}

/* As wide as a field in v1.38's guide (built html:5701; A529). */
.docs-vue :deep(.docs-draft) {
  width: min(300px, 100%);
}

.docs-feed {
  display: grid;
  gap: var(--v5-size-space-8);
}

.docs-queue {
  height: 114px;
  overflow: hidden auto;
}

.docs-queue:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: -1px;
}

/* The bar runs along the lower edge of the tabs and takes no room of its own. */
.docs-route {
  position: relative;
}

.docs-fade-enter-active,
.docs-fade-leave-active {
  transition: opacity var(--v5-motion-motion-regular);
}

.docs-fade-enter-from,
.docs-fade-leave-to {
  opacity: 0;
}

@media (max-width: 700px) {
  .docs-sample {
    gap: var(--v5-size-space-12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .docs-fade-enter-active,
  .docs-fade-leave-active {
    transition: none;
  }
}
</style>
