<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3SplitButton, J3Text } from "@j3w1/ui";

const message = ref("");
</script>

<template>
  <J3Cluster>
    <J3SplitButton
      label="Sync now"
      :options="['From a date', 'Full history']"
      @click="message = 'Sync requested'"
      @select="message = String($event)"
    />
    <J3SplitButton
      label="Refresh"
      icon="refresh"
      icon-only
      variant="outline"
      :options="['Reload', 'Full history']"
      @click="message = 'Refresh requested'"
      @select="message = String($event)"
    />
    <J3SplitButton
      label="Study"
      variant="outline"
      :options="['Study new', 'Re-study']"
      @click="message = 'Study requested'"
      @select="message = String($event)"
    />
    <J3Text role="status" :text="message" />
  </J3Cluster>
</template>
