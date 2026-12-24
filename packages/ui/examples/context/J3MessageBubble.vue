<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3MessageBubble, J3MessageList, type J3MessageItem } from "@j3w1/ui";

const held = ref(true);
const delivery = ref<J3MessageItem[]>([
  { id: "a", day: "Today", sender: "Lin", text: "请确认标签的数量。", translation: "Please confirm the number of labels.", lang: "zh", time: "09:11" },
  { id: "b", own: true, text: "I will check the packing list and mark each carton before the driver collects the shipment.", state: "sending", time: "09:12" },
  { id: "c", own: true, text: "18 labels", state: "sent", time: "09:13" },
  { id: "d", own: true, text: "Received", state: "read", time: "09:14" },
  { id: "e", own: true, text: "Packing list", file: "packing.pdf", size: "64 KB", state: "failed", time: "09:15" },
  { id: "f", own: true, text: "Waiting for confirmation", state: "unclear", time: "09:16" },
]);

function resend(id: J3MessageItem["id"]): void {
  delivery.value = delivery.value.map((message) => (message.id === id ? { ...message, state: "sent" } : message));
}
</script>

<template>
  <!-- A bubble outside J3MessageList is a list item, so the app gives it the list. -->
  <div role="list" aria-label="Message waiting for approval" style="display: contents">
    <J3MessageBubble text="Release v5.0.0 ready for review" time="09:10" :state="held ? 'held' : undefined">
      <template #actions>
        <J3Button variant="primary" @click="held = false">Approve</J3Button>
        <J3Button @click="held = true">Hold</J3Button>
      </template>
    </J3MessageBubble>
  </div>
  <J3MessageList :height="700" typing="Lin" :messages="delivery" @retry="resend($event.id)" />
</template>
