<script setup lang="ts">
import { ref } from "vue";
import { J3Alert, J3Button, J3Stack } from "@j3w1/ui";

const showNote = ref(true);
const status = ref("");
</script>

<template>
  <J3Stack>
    <J3Alert
      v-if="showNote"
      title="Note."
      state="info"
      closable
      message="Fonts ship inside the package. No external CDN requests are made."
      @close="showNote = false"
    />
    <J3Alert
      title="Unsaved changes."
      state="warning"
      message="Draft stays local until you publish."
    />
    <J3Alert
      title="Release check failed."
      state="error"
      message="Fix 1 banned native control before merging."
    >
      <template #actions>
        <J3Button variant="tertiary" @click="status = 'Replace the native select with J3Select.'">Inspect</J3Button>
      </template>
    </J3Alert>
    <small v-if="status" role="status">{{ status }}</small>
  </J3Stack>
</template>
