<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3SplitButton, J3Text, type J3SplitButtonOption } from "@j3w1/ui";

const message = ref("");

function pick(option: J3SplitButtonOption): void {
  message.value = typeof option === "string" ? option : (option.label ?? "");
}
</script>

<template>
  <J3Cluster>
    <J3SplitButton label="Sync now" :options="['From a date', 'Full history']" @click="message = 'Sync requested'" @select="pick" />
    <J3SplitButton
      label="Refresh"
      icon="refresh"
      icon-only
      variant="outline"
      :options="['Reload', 'Full history']"
      @click="message = 'Refresh requested'"
      @select="pick"
    />
    <J3SplitButton label="Study" variant="outline" :options="['Study new', 'Re-study']" @click="message = 'Study requested'" @select="pick" />
    <J3Text role="status" :text="message" />
  </J3Cluster>
</template>
