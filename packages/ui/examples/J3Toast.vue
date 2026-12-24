<script setup lang="ts">
import { ref } from "vue";
import { J3Stack, J3Toast } from "@j3w1/ui";

const showSaved = ref(true);
const upload = ref<"failed" | "complete" | "closed">("failed");
</script>

<template>
  <J3Stack style="width: min(100%, 330px)">
    <J3Toast v-if="showSaved" state="ok" title="Settings saved." closable @close="showSaved = false" />
    <J3Toast state="busy" title="Uploading tarball" :progress="68" />
    <J3Toast v-if="upload === 'failed'" state="error" title="Upload timed out." retry @retry="upload = 'complete'" />
    <J3Toast v-else-if="upload === 'complete'" state="ok" title="Upload complete." closable @close="upload = 'closed'" />
  </J3Stack>
</template>
