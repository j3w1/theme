<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { withBase } from "vitepress";
import { J3Button, J3Code, J3ErrorState, J3NumberField, J3Segmented, J3Select, J3Skeleton, J3Switch, J3TextField } from "@j3w1/ui";
import { buildControls, templateOf, writeProps } from "../../../lib/playground.mjs";
import type { DocPageModel } from "../types";
import ArrowLinks from "../components/ArrowLinks.vue";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import { examplePropsFor, resolveExampleComponent } from "../examples";
import { playground } from "../playground";
import { data } from "./components.data";

/* Pick a component, change its props and copy the code. `?c=` in the address names the component. */
defineProps<{ model: DocPageModel }>();

type Value = string | number | boolean | undefined;
interface Control { name: string; kind: string; options: string[]; initial: Value }

const FIRST_CONTROLS = 4;
const names = data.tree.flatMap((group) => group.subgroups.flatMap(({ components }) => components.map(({ name }) => name)));
const contracts = import.meta.glob<object>("../../../../exports/ui/contracts/*.json", { import: "component" });
const sources = import.meta.glob<string>("../../../../packages/ui/examples/J3*.vue", { query: "?raw", import: "default" });

const name = ref("J3Button");
const id = computed(() => name.value.toLowerCase());
const shown = shallowRef<{ name: string; source: string; controls: Control[] }>();
const error = ref("");
const revision = ref(0);
const all = ref(false);
const format = ref("Template");

const example = computed(() => shown.value && resolveExampleComponent(shown.value.name));
const controls = computed(() => shown.value?.controls.slice(0, all.value ? undefined : FIRST_CONTROLS) ?? []);
const code = computed(() => {
  if (!shown.value) return "";
  const source = writeProps(shown.value.source, shown.value.name, playground);
  return format.value === "Template" ? templateOf(source) : source;
});
const changed = computed(() => Object.keys(playground));

function clear() {
  for (const key of Object.keys(playground)) delete playground[key];
}
function reset() {
  clear();
  revision.value += 1;
}

const valueOf = (control: Control) => (Object.hasOwn(playground, control.name) ? playground[control.name] : control.initial) as Value;
function change(control: Control, value: Value) {
  if (value === control.initial || (value === "" && control.initial === undefined)) delete playground[control.name];
  else playground[control.name] = value;
}
const pick = (control: Control, value: string) => change(control, value === "true" ? true : value === "false" ? false : value);

async function load() {
  const wanted = name.value;
  error.value = "";
  try {
    const [contract, source] = await Promise.all([
      contracts[`../../../../exports/ui/contracts/${id.value}.json`](),
      sources[`../../../../packages/ui/examples/${wanted}.vue`](),
    ]);
    if (wanted !== name.value) return;
    clear();
    all.value = false;
    shown.value = { name: wanted, source, controls: buildControls(contract, source) as Control[] };
  } catch {
    if (wanted === name.value) error.value = `The example of ${wanted} could not be read.`;
  }
}
watch(name, () => {
  const url = new URL(location.href);
  url.searchParams.set("c", id.value);
  history.replaceState(history.state, "", url);
  load();
});

onMounted(() => {
  const asked = new URLSearchParams(location.search).get("c")?.toLowerCase();
  const found = names.find((entry) => entry.toLowerCase() === asked);
  if (found && found !== name.value) name.value = found;
  else load();
});
onBeforeUnmount(clear);
</script>

<template>
  <DocPageTemplate :model="model" related="none">
    <template #section-component>
      <div class="docs-play-pick">
        <J3Select v-model="name" searchable label="Component" :options="names" />
        <ArrowLinks :links="[{ label: `Open the ${name} page`, href: withBase(`/components/${id}/`) }]" />
      </div>
    </template>

    <template #section-props>
      <J3ErrorState v-if="error" title="Example unavailable" :message="error" retry @retry="load" />
      <div v-else-if="shown" class="docs-play">
        <div class="docs-play-bar">
          <strong>{{ shown.name }}</strong>
          <J3Button :disabled="!changed.length" @click="reset">Reset</J3Button>
        </div>
        <div :key="`${shown.name}-${revision}`" class="docs-play-view">
          <component :is="example" v-bind="examplePropsFor(shown.name)" />
        </div>
        <div v-if="controls.length" class="docs-play-controls">
          <template v-for="control in controls" :key="`${shown.name}-${control.name}`">
            <J3Switch
              v-if="control.kind === 'switch'"
              :label="control.name"
              :model-value="Boolean(valueOf(control))"
              @update:model-value="change(control, $event)"
            />
            <J3Select
              v-else-if="control.kind === 'select'"
              :label="control.name"
              :options="control.options"
              placeholder="Not set"
              :model-value="valueOf(control) === undefined ? undefined : String(valueOf(control))"
              @update:model-value="pick(control, String($event))"
            />
            <J3NumberField
              v-else-if="control.kind === 'number'"
              :label="control.name"
              :model-value="Number(valueOf(control))"
              @update:model-value="change(control, $event)"
            />
            <J3TextField
              v-else
              :label="control.name"
              :model-value="String(valueOf(control) ?? '')"
              @update:model-value="change(control, $event)"
            />
          </template>
          <J3Button v-if="shown.controls.length > FIRST_CONTROLS" variant="tertiary" :aria-expanded="all" @click="all = !all">
            {{ all ? "Fewer controls" : "More controls" }}
          </J3Button>
        </div>
        <div class="docs-play-status" role="status">{{ changed.length ? `Changed: ${changed.join(", ")}` : "No props changed" }}</div>
        <J3Segmented v-model="format" label="Code format" :items="['Template', 'Full SFC']" />
        <J3Code lang="vue" :label="`${shown.name}.vue`" :text="code" />
      </div>
      <J3Skeleton v-else :lines="8" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-play-pick {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--v5-size-space-12);
}

.docs-play {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.docs-play-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--v5-size-space-8);
  padding: 3px var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
}

.docs-play-view {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: center;
  gap: var(--v5-size-space-12);
  min-height: 94px;
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
  border-top: 0;
  background: var(--color-v5-canvas);
}

.docs-play-view > :is(a, button, kbd, span, svg) {
  justify-self: start;
}

.docs-play-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--v5-size-space-12) var(--v5-size-space-16);
  padding: 7px var(--v5-size-space-10);
  border: 1px solid var(--color-v5-line);
  border-top: 0;
  background: var(--color-v5-surface);
}

.docs-play-status {
  margin: 0;
  padding: var(--v5-size-space-4) var(--v5-size-space-10);
  border: 1px solid var(--color-v5-line);
  border-top: 0;
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-caption);
}

.docs-play > :deep([role="radiogroup"]) {
  justify-self: start;
  margin-block: var(--v5-size-space-12);
}
</style>
