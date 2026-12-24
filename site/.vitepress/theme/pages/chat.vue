<script setup lang="ts">
import { computed, ref } from "vue";
import { J3ChatRow, J3Composer, J3MessageList, type J3ChatRowProps, type J3MessageItem } from "@j3w1/ui";
import type { DocPageModel } from "../types";
import ChatLayout from "../components/ChatLayout.vue";
import DocPageTemplate from "../components/DocPageTemplate.vue";
import DocTable from "../components/DocTable.vue";

/* Three short threads in three languages, then a chat app's desktop and phone screens. */
defineProps<{ model: DocPageModel }>();

const threads: { row: J3ChatRowProps & { name: string; time: string }; lang?: string; lines: [string, string, string] }[] = [
  {
    row: { name: "Mei Chen", time: "14:32", preview: "The revised labels are ready.", count: 2 },
    lines: ["Can you check the address on the carton?", "Use the warehouse address. I’ll send the order number.", "The revised labels are ready."],
  },
  {
    row: { name: "Rosa Flores", time: "13:08", preview: "Listas para el viernes.", own: true, delivery: "read" },
    lang: "es",
    lines: ["¿Cuándo salen las cajas?", "Mañana por la mañana.", "Listas para el viernes."],
  },
  {
    row: { name: "Lin Wei", time: "11:24", preview: "请确认标签上的数量。" },
    lang: "zh",
    lines: ["请确认收件地址。", "好的，谢谢。", "请确认标签上的数量。"],
  },
];
const open = ref(0);
const drafts = ref(threads.map(() => ""));
const sent = ref<J3MessageItem[][]>(threads.map(() => []));
const messages = computed<J3MessageItem[]>(() => {
  const { row, lang, lines } = threads[open.value];
  return [
    { id: 1, day: "Today", sender: row.name, text: lines[0], lang, time: "10:12" },
    { id: 2, day: "Today", own: true, text: lines[1], lang, quote: { sender: row.name, text: lines[0] }, state: "read", time: "10:14" },
    { id: 3, day: "Today", own: true, text: "Order R14-217 · Arequipa", state: "read", time: "10:15" },
    { id: 4, day: "Today", sender: row.name, text: lines[2], lang, time: row.time },
    ...sent.value[open.value],
  ];
});
function send(text: string) {
  const own = sent.value[open.value];
  own.push({ id: 5 + own.length, day: "Today", own: true, text, state: "sent", time: "14:35" });
  drafts.value[open.value] = "";
}

const search = ref("");
</script>

<template>
  <DocPageTemplate :model="model" related="none">
    <template #section-messages>
      <div class="docs-inbox">
        <div role="group" aria-label="Conversations">
          <J3ChatRow v-for="({ row }, index) in threads" :key="row.name" v-bind="row" :selected="open === index" @select="open = index" />
        </div>
        <div class="docs-inbox-thread">
          <J3MessageList :key="open" :messages="messages" :height="304" :label="threads[open].row.name" />
          <J3Composer v-model="drafts[open]" label="Reply" @send="send" />
        </div>
      </div>
    </template>

    <template #body-rules="{ section }">
      <DocTable v-for="table in section.tables" :key="table.label" v-bind="table" reading>
        <template #cell="{ value }">
          <span :lang="/\p{Script=Han}/u.test(value) ? 'zh' : undefined" :class="{ 'docs-inter': value === 'Inter' }">{{ value }}</span>
        </template>
      </DocTable>
    </template>

    <template #section-desktop-layout>
      <ChatLayout v-model:query="search" view="desktop" />
    </template>

    <template #section-phone-layout>
      <ChatLayout v-model:query="search" view="phones" />
    </template>
  </DocPageTemplate>
</template>

<style scoped>
/* Chinese text keeps the row's line height, so its row is as high as the others. */
[lang="zh"] {
  display: block;
  line-height: inherit;
}

/* The day label floats over the messages without a band behind it. */
.docs-inbox-thread :deep([role="list"] > :not([role])) {
  background: none;
}

.docs-inter {
  font-family: var(--v5-type-font-sans);
}

.docs-inbox {
  display: grid;
  grid-template-columns: minmax(212px, 34%) minmax(0, 1fr);
  gap: var(--v5-size-space-12);
}

.docs-inbox > div {
  min-width: 0;
}

.docs-inbox-thread {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--v5-size-space-8);
  padding: var(--v5-size-space-8);
  background: var(--color-v5-raised);
}

@media (max-width: 700px) {
  .docs-inbox {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
