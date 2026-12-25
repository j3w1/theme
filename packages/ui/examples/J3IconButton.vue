<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3IconButton } from "@j3w1/ui";

// Each icon action needs a label, which names it for assistive technology. The pin is a toggle through aria-pressed.
// The refresh icon is in the full icon set, which draws in an app that installs the kit: app.use(J3w1UI).
const message = ref("");
const pinned = ref(false);
</script>

<template>
  <J3Cluster>
    <J3IconButton label="Refresh" icon="refresh" @click="message = 'Updated'" />
    <J3IconButton label="Copy link" icon="copy" variant="secondary" @click="message = 'Copy requested'" />
    <J3IconButton label="Pin panel" icon="pin" :aria-pressed="pinned" @click="pinned = !pinned" />
    <J3IconButton label="Close" icon="close" @click="message = 'Closed'" />
    <J3IconButton label="Saving" icon="save" loading />
    <J3IconButton label="Unavailable" icon="plus" disabled />
    <span role="status">{{ message }}</span>
  </J3Cluster>
</template>
