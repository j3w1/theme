<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, useTemplateRef, type ComponentPublicInstance } from "vue";
import {
  J3Button, J3Cluster, J3Code, J3ErrorState, J3Icon, J3NumberField, J3Progress, J3SettingsPanel, J3Stack, J3TextField,
  type J3SettingsChange, type J3SettingsSection, type J3SettingsValue,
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

const settings = ref<Record<string, J3SettingsValue>>({ name: "North Pier Desk", files: true, rates: true, language: "English" });
const section = ref("capabilities");
const sections = computed<J3SettingsSection[]>(() => [
  { id: "general", group: "workspace", label: "General", rows: [
    { id: "name", title: "Workspace name", help: "Shown in exported ledgers.", control: "text", value: settings.value.name },
  ] },
  { id: "capabilities", group: "workspace", label: "Capabilities", icon: "grid", rows: [
    { id: "files", title: "Create and edit files", tag: "Local only", help: "Export packing lists and invoices to disk.", control: "switch", value: settings.value.files },
    { id: "rates", title: "Fetch reference rates while exporting", help: "Pull the latest quotes into workbooks.", control: "switch", value: settings.value.rates, parent: "files" },
    { id: "language", title: "Spoken language", help: "Used for voice summaries.", control: "select", value: settings.value.language, options: ["English", "Spanish", "Mandarin"] },
  ] },
]);
function applySetting({ id, value }: J3SettingsChange) {
  settings.value = { ...settings.value, [id]: value };
}

const formCode = `<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3NumberField, J3TextField } from "@j3w1/ui";

const tag = ref("v5.0.0");
const workers = ref(4);
const valid = ref(true);
const saving = ref(false);
const error = ref("");
</${"script"}>

<template>
  <form @submit.prevent="save">
    <J3TextField v-model="tag" label="Release tag" :error="error" />
    <J3NumberField v-model="workers" label="Workers" :min="1" :max="12" @validity="valid = $event" />
    <J3Button type="submit" variant="primary" :loading="saving">Save draft</J3Button>
  </form>
</template>`;
</script>

<template>
  <DocPageTemplate :model="model" related="links">
    <template #section-field-layout>
      <J3Button class="docs-start" @click="reset">Reset</J3Button>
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

    <template #section-keep-on-failure>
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
      <J3SettingsPanel v-model:active-section="section" :sections="sections" @change="applySetting" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
.docs-start {
  justify-self: start;
}

.docs-recipe {
  position: relative;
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

.docs-fields > * {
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
