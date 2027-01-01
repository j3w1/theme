<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3FollowUpPicker, type J3FollowUpValue } from "@j3w1/ui";

const replyFollowUp = ref<J3FollowUpValue | null>({ date: "2026-01-02", time: "09:00" });
const overdueFollowUp = ref<J3FollowUpValue | null>({ date: "2025-12-31", time: "16:00" });
const dateOnlyFollowUp = ref<J3FollowUpValue | null>({ date: "2026-01-05" });
const toolbarFollowUp = ref<J3FollowUpValue | null>(null);
</script>

<template>
  <J3FollowUpPicker
    v-model="replyFollowUp"
    label="Check shipment reply"
    :now="{ date: '2026-01-01', time: '10:30' }"
    min="2026-01-01"
    max="2026-01-31"
  />
  <h4 class="docs-follow-up-heading">Overdue follow-up</h4>
  <J3FollowUpPicker
    v-model="overdueFollowUp"
    label="Confirm packing list"
    :now="{ date: '2026-01-01', time: '10:30' }"
  />
  <h4 class="docs-follow-up-heading">Date-only and button variant</h4>
  <J3Cluster align="start">
    <J3FollowUpPicker
      v-model="dateOnlyFollowUp"
      label="Review day"
      date-only
      :now="{ date: '2026-01-01', time: '10:30' }"
    />
    <J3FollowUpPicker
      v-model="toolbarFollowUp"
      variant="button"
      placeholder="Remind me"
      :now="{ date: '2026-01-01', time: '10:30' }"
      :default-times="{ laterToday: '18:00', tomorrow: '08:30' }"
    />
  </J3Cluster>
</template>

<style scoped>
.docs-follow-up-heading {
  margin: 0;
  color: var(--color-v5-heading);
}
</style>
