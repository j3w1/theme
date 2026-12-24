<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3PlatformMark, registerMarks } from "@j3w1/ui";

registerMarks({
  north: { svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>', color: "var(--color-v5-bright)" },
});
const message = ref("");
</script>

<template>
  <J3Cluster>
    <J3Button variant="primary" @click="message = 'Draft saved locally'">Save changes</J3Button>
    <J3Button @click="message = 'Preview opened'">Preview</J3Button>
    <J3Button variant="tertiary" @click="message = 'Cancelled'">Cancel</J3Button>
    <J3Button variant="danger" icon="trash" @click="message = 'Simulated removal'">Delete workspace</J3Button>
    <J3Button @click="message = 'Sample destination selected'">
      <template #icon><J3PlatformMark platform="north" /></template>Send to North
    </J3Button>
    <span role="status">{{ message }}</span>
  </J3Cluster>
</template>
