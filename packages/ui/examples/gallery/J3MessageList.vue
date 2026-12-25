<script setup lang="ts">
import { ref } from "vue";
import { J3MessageList, J3Stack, type J3MessageItem } from "@j3w1/ui";

const messages = ref<J3MessageItem[]>([
  { id: 1, day: "Yesterday", sender: "Lin", text: "请确认标签的数量。", translation: "Please confirm the label count.", lang: "zh", time: "08:20" },
  { id: 2, day: "Yesterday", own: true, text: "18 red labels", time: "08:23", state: "sent", group: "1 of 2" },
  { id: 3, day: "Yesterday", own: true, text: "8 packing slips", time: "08:23", state: "sent", group: "2 of 2" },
  { id: 4, day: "Today", sender: "Lin", text: "今天可以发货。", translation: "We can ship today.", lang: "zh", time: "09:11" },
  { id: 5, day: "Today", own: true, text: "Use the original address.", state: "marked", time: "09:14" },
  { id: 6, day: "Today", own: true, text: "Please include the receipt.", state: "unclear", time: "09:15" },
  { id: 7, day: "Today", own: true, text: "Send the tracking number.", state: "failed", time: "09:16" },
  { id: 8, day: "Today", own: true, text: "Thank you.", state: "sending", time: "09:17" },
]);

function resend(id: J3MessageItem["id"]): void {
  messages.value = messages.value.map((message) => (message.id === id ? { ...message, state: "sent" } : message));
}
</script>

<template>
  <J3Stack>
    <J3MessageList :messages="messages" :height="1200" :unread="4" @retry="resend($event.id)" />
  </J3Stack>
</template>
