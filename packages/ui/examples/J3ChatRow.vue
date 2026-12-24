<script setup lang="ts">
import { ref } from "vue";
import { J3Avatar, J3ChatRow } from "@j3w1/ui";

const active = ref(false);
const unread = ref(true);

function openChat(): void {
  active.value = true;
  unread.value = false;
}
</script>

<template>
  <J3ChatRow title="Lin" detail="请确认标签的数量。" time="09:11" :count="2" :unread="unread" :active="active" interactive @select="openChat">
    <template #leading><J3Avatar name="Li" /></template>
  </J3ChatRow>
</template>
