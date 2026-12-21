<script setup lang="ts">
import { ref } from "vue";
import { J3MessageList, type J3MessageId, type J3MessageItem } from "@j3w1/ui";

const selected = ref<J3MessageId[]>([]);
const unreadCount = ref(2);
const transcript: J3MessageItem[] = [
  { id: 1, day: "Dec 11", sender: "Ana", text: "Grouped messages sit 2 px apart.", time: "09:12" },
  { id: 2, day: "Dec 11", sender: "Ana", text: "First bubble carries the tail.", time: "09:12" },
  { id: 3, day: "Dec 12", sender: "Lin", text: "Ships today.", time: "09:11" },
  { id: 4, day: "Dec 12", text: "Confirmed.", own: true, state: "read", time: "09:14" },
];
</script>

<template>
  <J3MessageList
    :messages="transcript"
    selection
    v-model:selected="selected"
    :unread="3"
    :unread-count="unreadCount"
    typing="Ana"
    @latest="unreadCount = 0"
  />
</template>
