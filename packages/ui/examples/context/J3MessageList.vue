<script setup lang="ts">
import { ref } from "vue";
import { J3Composer, J3MessageList, J3Switch, type J3MessageItem } from "@j3w1/ui";
import cup from "./assets/chat-cup.svg";
import plate from "./assets/chat-plate.svg";
import carton from "./assets/chat-carton.svg";
import glass from "./assets/chat-glass.svg";
import bowl from "./assets/chat-bowl.svg";

const loading = ref(false);
const draft = ref("");
const thread = ref<J3MessageItem[]>([
  { id: 1, system: true, text: "Rosa added Luis" },
  { id: 2, day: "Yesterday", sender: "Rosa", text: "Llegó la muestra de tazas. ¿Confirmamos el color?", translation: "杯子样品到了。可以确认颜色吗？", lang: "es", time: "18:02" },
  { id: 3, day: "Yesterday", sender: "Rosa", images: [cup, plate, carton, glass, bowl], time: "18:03", forward: true },
  { id: 4, day: "Yesterday", sender: "+51 900 000 123", senderNote: "~ Cliente nuevo", text: "¿Tienen el set de 6 en stock?", lang: "es", time: "18:20" },
  { id: 5, day: "Today", own: true, text: "Sí, 18 cajas listas para el lunes.", lang: "es", time: "09:02", state: "read", quote: { sender: "+51 900 000 123", text: "¿Tienen el set de 6 en stock?" } },
  { id: 6, day: "Today", own: true, text: "Catálogo actualizado:", lang: "es", link: { url: "https://example.com/catalogo", title: "Catálogo de cerámica", description: "Tazas, platos y juegos de mesa · precios en soles", image: plate }, time: "09:03", state: "delivered" },
  { id: 7, day: "Today", sender: "Luis", text: "Perfecto 👍", lang: "es", time: "09:10", reactions: ["❤️ 2"] },
  { id: 8, day: "Today", sender: "Luis", state: "deleted", time: "09:11" },
  { id: 9, day: "Today", sender: "Rosa", image: carton, text: "Las cajas ya están rotuladas.", lang: "es", time: "10:42", forward: true },
]);

function send(text: string): void {
  thread.value = [...thread.value, { id: Date.now(), day: "Today", own: true, text, time: "10:45", state: "sent" }];
  draft.value = "";
}
</script>

<template>
  <div class="thread">
    <J3MessageList class="messages" :messages="thread" :height="420" :unread-count="2" label="Pedidos Arequipa" scroll-key="docs-thread" />
    <J3Composer v-model="draft" class="composer" @send="send" />
  </div>
  <J3MessageList class="empty" :messages="[]" :loading="loading" :height="120">
    <template #empty>
      <div class="day">Today</div>
      <p class="line">No messages yet. Start the thread below.</p>
    </template>
  </J3MessageList>
  <J3Switch v-model="loading" label="Load earlier messages" />
</template>

<style scoped>
.thread {
  display: grid;
  min-width: 0;
}

.messages {
  padding: 0 var(--v5-size-space-12);
}

.composer {
  padding: var(--v5-size-space-8) var(--v5-size-space-12);
  border-top: 1px solid var(--color-v5-line);
}

.empty {
  max-width: 320px;
  border: 1px solid var(--color-v5-line);
}

/* v1.38's page sets this day line as small centred text (built html:624, 2774; A376). */
.day {
  margin: var(--v5-size-space-12) 0 var(--v5-size-space-4);
  font-size: var(--v5-type-font-caption);
  color: var(--color-v5-muted);
  text-align: center;
}

.line {
  margin: var(--v5-size-space-8) 0;
  color: var(--color-v5-text);
  text-align: center;
}
</style>
