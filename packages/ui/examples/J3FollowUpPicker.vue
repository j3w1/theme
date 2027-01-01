<script setup lang="ts">
import { ref } from "vue";
import { J3FollowUpPicker, J3Stack, type J3FollowUpValue } from "@j3w1/ui";

const followUp = ref<J3FollowUpValue | null>({ date: "2026-01-02", time: "09:00" });
</script>

<template>
  <J3Stack>
    <J3FollowUpPicker
      v-model="followUp"
      label="Follow up with supplier"
      :now="{ date: '2026-01-01', time: '10:30' }"
    />
  </J3Stack>
</template>
