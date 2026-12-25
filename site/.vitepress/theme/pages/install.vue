<script setup lang="ts">
import { computed, ref } from "vue";
import { withBase } from "vitepress";
import { J3Button, J3Code, J3Disclosure, J3Link, J3Tabs, J3TextField } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import MarkedText from "../components/MarkedText.vue";
import { data as notices } from "./install.data";

/* The steps from an empty app to a first component, with the commands of the chosen package manager. */
const props = defineProps<{ model: DocPageModel }>();

const commands = computed(() => {
  const { rows } = props.model.sections.find((section) => section.id === "install-the-package")!.tables[0];
  return Object.fromEntries(rows.map(([name, add, update]) => [name, { add: plain(add), update: plain(update) }]));
});
const plain = (marked: string) => marked.replaceAll("`", "");
const managers = computed(() => Object.keys(commands.value));
const manager = ref("pnpm");

const tag = ref("v5.0.0");
const saved = ref(false);

const entry = `import { createApp } from 'vue'
import J3w1UI from '@j3w1/ui'
import '@j3w1/ui/styles.css'
import App from './App.vue'

createApp(App).use(J3w1UI).mount('#app')`;

const component = `<script setup>
import { ref } from 'vue'
import { J3Button, J3TextField } from '@j3w1/ui'

const tag = ref('v5.0.0')
function save() {
  console.log('Saved', tag.value)
}
</${"script"}>

<template>
  <J3TextField v-model="tag" label="Release tag" />
  <J3Button variant="primary" @click="save">Save changes</J3Button>
</template>`;

// The package imports "vue" by name, so a page without a bundler maps that name to a file.
const dist = "https://unpkg.com/@j3w1/ui@5/dist";
const single = `<link rel="stylesheet" href="${dist}/styles.css">
<script type="importmap">
{ "imports": { "vue": "https://unpkg.com/vue@3.5/dist/vue.esm-browser.prod.js" } }
</${"script"}>
<div id="app"></div>
<script type="module">
import { createApp, ref, h } from 'vue'
import J3w1UI, { J3Button } from '${dist}/index.js'

createApp({
  setup() {
    const saved = ref(false)
    return () => h(J3Button, { variant: 'primary', onClick: () => saved.value = true },
      () => saved.value ? 'Saved' : 'Save changes')
  }
}).use(J3w1UI).mount('#app')
</${"script"}>`;

// A Vue template can't read import.meta, so the script passes it on.
const provider = `<script setup>
import { J3Provider } from '@j3w1/ui'

const dev = import.meta.env.DEV
</${"script"}>

<template>
  <J3Provider locale="es" motion="reduce" :dev="dev">
    <RouterView />
  </J3Provider>
</template>`;
</script>

<template>
  <DocPageTemplate :model="model" class="docs-install" related="none">
    <template #body-install-the-package="{ section }">
      <J3Tabs v-model="manager" class="docs-managers" label="Package manager" :items="managers" />
      <J3Code lang="sh" :label="`sh · ${manager}`" :text="commands[manager].add" />
      <p>Find the package for your version on <J3Link href="https://github.com/j3w1/theme/releases" label="GitHub releases" />.</p>
      <p><MarkedText :text="section.paragraphs[1]" /></p>
    </template>

    <template #section-import-the-styles-once>
      <J3Code lang="ts" label="ts · src/main.ts" :text="entry" />
    </template>

    <template #body-use-a-component="{ section }">
      <p><MarkedText :text="section.paragraphs[0]" /></p>
      <div class="docs-demo">
        <J3TextField v-model="tag" label="Release tag" />
        <J3Button variant="primary" @click="saved = true">{{ saved ? "Saved" : "Save changes" }}</J3Button>
      </div>
      <J3Code lang="vue" label="vue · src/App.vue" :text="component" />
      <J3Disclosure label="Without a build step" :open="false" class="docs-single">
        <p>{{ section.paragraphs[1] }}</p>
        <J3Code lang="html" label="html · index.html" :text="single" />
      </J3Disclosure>
    </template>

    <template #body-update>
      <p>Read the <a :href="withBase('/changelog/')">Changelog</a> before updating.</p>
      <J3Code lang="sh" :label="`sh · ${manager}`" :text="commands[manager].update" />
    </template>

    <template #body-fonts="{ section }">
      <p>{{ section.paragraphs[0] }}</p>
      <J3Code
        v-for="[system, command] in section.tables[0].rows"
        :key="system"
        :lang="system === 'Windows' ? 'powershell' : 'sh'"
        :label="system"
        :text="plain(command)"
      />
      <p><MarkedText :text="section.paragraphs[1]" /></p>
    </template>

    <template #section-configuration>
      <J3Code lang="vue" label="vue · src/App.vue" :text="provider" />
    </template>

    <template #section-licences>
      <J3Code lang="text" label="JsBarcode · MIT licence" :text="notices.jsbarcode" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-install :deep(:is(#configuration, #licences) > ul) {
  padding-inline-start: 18px;
}

.docs-install :deep(:is(#configuration, #licences) > ul > li + li) {
  margin-top: var(--v5-size-space-10);
}

.docs-managers {
  margin-bottom: var(--v5-size-space-4);
}

.docs-demo {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--v5-size-space-8);
  margin-block: var(--v5-size-space-8);
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

.docs-single {
  margin-top: var(--v5-size-space-8);
}

.docs-single p {
  max-width: var(--measure);
  margin-block: var(--v5-size-space-8);
}
</style>
