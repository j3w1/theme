<script setup lang="ts">
import { ref } from "vue";
import { J3ChatRow } from "@j3w1/ui";

const selected = ref(false);
const unread = ref(true);

function openChat(): void {
  selected.value = true;
  unread.value = false;
}
</script>

<template>
  <J3ChatRow
    name="Lin · Yiwu supplier"
    time="10:31"
    preview="今天可以发货。"
    :unread="unread"
    :count="unread ? 2 : 0"
    :selected="selected"
    pinned
    @select="openChat"
  />
</template>
