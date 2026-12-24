<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue";
import { J3Button, J3Cluster, J3Dialog, J3IconButton, type J3ButtonVariant } from "@j3w1/ui";

const busy = ref(false);
const open = ref(false);
const status = ref("");

let timer: ReturnType<typeof setTimeout> | undefined;
function save(): void {
  clearTimeout(timer);
  busy.value = true;
  timer = setTimeout(() => {
    busy.value = false;
    status.value = "Changes saved locally";
  }, 800);
}
onBeforeUnmount(() => clearTimeout(timer));

function remove(): void {
  open.value = false;
  status.value = "Sample removed";
}

const loading: ReadonlyArray<readonly [J3ButtonVariant, string]> = [
  ["primary", "Saving"],
  ["secondary", "Loading"],
  ["tertiary", "Cancelling"],
  ["danger", "Deleting"],
];
const disabled: ReadonlyArray<readonly [J3ButtonVariant, string]> = [
  ["primary", "Save changes"],
  ["secondary", "Preview"],
  ["tertiary", "Cancel"],
  ["danger", "Delete"],
];
</script>

<template>
  <J3Cluster>
    <J3Button variant="primary" icon="save" :loading="busy" @click="save">Save changes</J3Button>
    <J3Button @click="status = 'Preview ready'">Preview</J3Button>
    <J3Button variant="tertiary" @click="status = 'Cancelled'">Cancel</J3Button>
    <J3Button variant="danger" icon="trash" @click="open = true">Delete workspace</J3Button>
  </J3Cluster>
  <h4>With an icon</h4>
  <J3Cluster>
    <J3Button icon="download" @click="status = 'Download requested'">Download</J3Button>
  </J3Cluster>
  <J3Dialog v-model:open="open" title="Delete this draft?" width="sm">
    <template #footer="{ close }">
      <J3Button @click="close">Cancel</J3Button>
      <J3Button variant="danger" @click="remove">Delete</J3Button>
    </template>
  </J3Dialog>
  <h4>Busy (all variants, no ellipsis)</h4>
  <J3Cluster>
    <J3Button v-for="[variant, label] in loading" :key="variant" :variant="variant" loading>{{ label }}</J3Button>
    <J3IconButton label="Refreshing" icon="refresh" variant="secondary" loading />
  </J3Cluster>
  <h4>Disabled (38% opacity)</h4>
  <J3Cluster>
    <J3Button v-for="[variant, label] in disabled" :key="variant" :variant="variant" disabled>{{ label }}</J3Button>
    <J3IconButton label="Refresh" variant="secondary" icon="refresh" disabled />
  </J3Cluster>
  <small v-if="status" role="status">{{ status }}</small>
</template>

<style scoped>
h4 {
  margin: 0;
  color: var(--color-v5-heading);
}
</style>
