<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, useTemplateRef, type ComponentPublicInstance } from "vue";
import {
  J3Button, J3Cluster, J3Code, J3ErrorState, J3Icon, J3NumberField, J3Progress, J3RadioGroup, J3Select, J3SettingsPanel,
  J3Stack, J3Switch, J3TextField,
} from "@j3w1/ui";
import type { DocPageModel } from "../types";
import DocPageTemplate from "../components/DocPageTemplate.vue";

/* A draft form whose first save fails, so the page can show what survives the retry. */
defineProps<{ model: DocPageModel }>();

const tag = ref("v5.0.0");
const workers = ref(4);
const workersValid = ref(true);
const checked = ref(false);
const failedOnce = ref(false);
const phase = ref<"ready" | "saving" | "error" | "saved">("ready");
const tagInvalid = computed(() => !/^v\d+\.\d+\.\d+$/.test(tag.value));
const locked = computed(() => phase.value === "saving" || phase.value === "saved");

const tagInput = useTemplateRef<{ focus: () => void }>("tagInput");
const workersInput = useTemplateRef<{ focus: () => void }>("workersInput");
const retry = useTemplateRef<ComponentPublicInstance>("retry");
const saved = useTemplateRef<HTMLElement>("saved");
let timer: ReturnType<typeof setTimeout> | undefined;
onUnmounted(() => clearTimeout(timer));

function save() {
  if (locked.value) return;
  checked.value = true;
  if (tagInvalid.value || !workersValid.value) {
    (tagInvalid.value ? tagInput : workersInput).value?.focus();
    return;
  }
  phase.value = "saving";
  timer = setTimeout(async () => {
    phase.value = failedOnce.value ? "saved" : "error";
    failedOnce.value = true;
    await nextTick();
    if (phase.value === "saved") saved.value?.focus();
    else (retry.value?.$el as HTMLElement | undefined)?.focus();
  }, 1100);
}

async function edit() {
  phase.value = "ready";
  await nextTick();
  tagInput.value?.focus();
}

function reset() {
  clearTimeout(timer);
  failedOnce.value = checked.value = false;
  tag.value = "v5.0.0";
  workers.value = 4;
  workersValid.value = true;
  void edit();
}

let nextCheck = 2;
const checks = ref([{ id: 1, name: "Review label" }]);

const settings = ref({ gaps: true, wallpaper: "Black", workspaces: 14, scheme: "Ember", layout: "Short", folder: "~/.config/j3w1-theme" });
const settingRows = [
  { label: "Smart gaps", help: "Collapse outer gaps for a single window." },
  { label: "Wallpaper", help: "Choose the canvas." },
  { label: "Workspaces", help: "Limit open views." },
  { label: "Colour", help: "Choose an editor palette." },
  { label: "Layout", help: "Choose the view." },
  { label: "Config", help: "Local configuration folder." },
];

const formCode = `<script setup>
const tag = ref('v5.0.0')
const workers = ref(4)
const valid = ref(true)
const saving = ref(false)
const error = ref('')
</${"script"}>

<form @submit.prevent="save">
  <J3TextField v-model="tag" label="Release tag" :error="error" />
  <J3NumberField v-model="workers" label="Workers"
    :min="1" :max="12" @validity="valid = $event" />
  <J3Button type="submit" variant="primary" :loading="saving">
    Save draft
  </J3Button>
</form>`;
</script>

<template>
  <DocPageTemplate :model="model" related="links" class="docs-forms">
    <template #intro><p class="docs-intro">{{ model.sections[0].paragraphs[0] }}</p></template>

    <template #body-field-layout>
      <J3Button class="docs-reset" @click="reset">Reset</J3Button>
      <div class="docs-recipe">
        <div class="docs-recipe-top">
          <span>theme / release draft</span>
          <small>Simulated save</small>
        </div>
        <form novalidate @submit.prevent="save">
          <div class="docs-fields">
            <J3TextField
              ref="tagInput"
              v-model="tag"
              label="Release tag"
              :readonly="locked"
              :error="checked && tagInvalid ? 'Enter a version such as v5.0.0.' : ''"
            />
            <J3NumberField ref="workersInput" v-model="workers" label="Workers" :min="1" :max="12" :readonly="locked" @validity="workersValid = $event" />
          </div>
          <J3ErrorState
            v-if="phase === 'error'"
            title="Couldn’t save the draft"
            message="The connection dropped. Your edits are still here."
            details="503 · Draft service unavailable"
          >
            <template #actions><J3Button ref="retry" type="submit">Retry</J3Button></template>
          </J3ErrorState>
          <div v-else-if="phase === 'saved'" ref="saved" class="docs-saved" role="status" tabindex="-1">
            <J3Icon name="check" />
            <span>Draft {{ tag }} saved with {{ workers }} {{ workers === 1 ? "worker" : "workers" }}.</span>
            <J3Button icon="edit" @click="edit">Edit again</J3Button>
          </div>
          <J3Cluster v-else>
            <J3Button type="submit" variant="primary" icon="save" :loading="phase === 'saving'">Save draft</J3Button>
            <span role="status">{{ phase === "saving" ? "Saving draft" : failedOnce ? "Changes stay in this preview." : "The first save fails. Retry to finish." }}</span>
          </J3Cluster>
        </form>
        <div v-if="phase === 'saving'" class="docs-recipe-progress"><J3Progress label="Saving draft" /></div>
      </div>
    </template>

    <template #section-what-to-keep-on-failure>
      <J3Code lang="vue" label="vue · form excerpt" :text="formCode" />
    </template>

    <template #section-repeating-fields>
      <J3Stack>
        <J3Cluster v-for="check in checks" :key="check.id" align="end">
          <J3TextField v-model="check.name" :label="`Check ${check.id}`" />
          <J3Button variant="tertiary" :aria-label="`Remove check ${check.id}`" @click="checks = checks.filter((other) => other.id !== check.id)">Remove</J3Button>
        </J3Cluster>
        <J3Button class="docs-start" icon="plus" @click="checks.push({ id: nextCheck++, name: '' })">Add check</J3Button>
      </J3Stack>
    </template>

    <template #section-settings-forms>
      <div class="docs-settings">
        <J3SettingsPanel title="Appearance" :items="settingRows">
          <template #control="{ item }">
            <template v-if="'label' in item">
              <J3Switch v-if="item.label === 'Smart gaps'" v-model="settings.gaps" label="Smart gaps" />
              <J3Select v-else-if="item.label === 'Wallpaper'" v-model="settings.wallpaper" label="Wallpaper" :options="['Black', 'Solid']" />
              <J3NumberField v-else-if="item.label === 'Workspaces'" v-model="settings.workspaces" label="Workspaces" :min="1" :max="20" />
              <J3Select v-else-if="item.label === 'Colour'" v-model="settings.scheme" label="Colour scheme" :options="['Ember']" />
              <J3RadioGroup v-else-if="item.label === 'Layout'" v-model="settings.layout" label="Layout" orientation="horizontal" :items="['Short', 'Full', 'Hidden']" />
              <J3TextField v-else v-model="settings.folder" label="Configuration folder" />
            </template>
          </template>
        </J3SettingsPanel>
      </div>
    </template>
  </DocPageTemplate>
</template>

<style scoped>
/* The sections of this page stand closer than on the other guides. */
.docs-forms {
  gap: var(--v5-size-space-24);
}

.docs-intro {
  max-width: var(--v5-type-measure);
  margin: calc(-1 * var(--v5-size-space-16)) 0 0;
}

.docs-forms > :deep(.docs-next-links) {
  margin-top: var(--v5-size-space-6);
  line-height: 1.5;
}

.docs-start {
  justify-self: start;
}

/* The first heading shares its line with Reset, so its rule ends with the text. */
.docs-forms :deep(#field-layout) {
  position: relative;
}

.docs-forms :deep(#field-layout > h2) {
  justify-self: start;
}

.docs-reset {
  position: absolute;
  inset: -3px 0 auto auto;
}

.docs-settings {
  padding: var(--v5-size-space-12);
  border: 1px solid var(--color-v5-line);
}

@media (max-width: 700px) {
  .docs-settings {
    padding: var(--v5-size-space-10);
  }
}

.docs-settings :deep(h2) {
  margin-top: var(--v5-size-space-12);
  padding-bottom: var(--v5-size-space-8);
}

.docs-recipe {
  position: relative;
  font-size: var(--v5-type-font-ui);
  line-height: 18px;
  border: 1px solid var(--color-v5-line);
}

.docs-recipe-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--v5-size-space-8);
  padding: var(--v5-size-space-8) var(--v5-size-space-16);
  border-bottom: 1px solid var(--color-v5-line);
  background: var(--color-v5-surface);
}

.docs-recipe > form {
  display: grid;
  gap: var(--v5-size-space-24);
  padding: var(--v5-size-space-20) var(--v5-size-space-16);
}

.docs-fields {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-16);
}

.docs-fields > :first-child {
  width: min(228px, 100%);
}

.docs-saved {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-8);
  color: var(--color-v5-green);
}

.docs-saved:focus-visible {
  outline: 1px solid var(--color-v5-focus);
  outline-offset: 2px;
}

.docs-recipe-progress {
  position: absolute;
  inset: auto 0 0;
}
</style>
