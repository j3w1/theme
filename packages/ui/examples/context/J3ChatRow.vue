<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3ChatRow, type J3ChatRowProps } from "@j3w1/ui";

interface Chat {
  id: string;
  row: J3ChatRowProps;
  favorite?: boolean;
  group?: boolean;
}

const chats: Chat[] = [
  { id: "orders", favorite: true, group: true, row: { name: "Pedidos Arequipa", time: "10:42", sender: "Rosa", media: "photo", unread: true, count: 12, muted: true, pinned: true } },
  { id: "lin", favorite: true, row: { name: "Lin · Yiwu supplier", time: "10:31", preview: "今天可以发货。", unread: true, count: 2, pinned: true } },
  { id: "store", row: { name: "Tienda Cayma", time: "09:58", own: true, delivery: "read", preview: "Llegan el lunes." } },
  { id: "customs", row: { name: "Customs broker", time: "09:40", typing: true } },
  { id: "team", group: true, row: { name: "Warehouse team", time: "09:12", sender: "Luis", media: "sticker", muted: true, unread: true, count: 5 } },
  { id: "freight", row: { name: "Freight forwarder", time: "Yesterday", own: true, delivery: "delivered", media: "document", preview: "Packing list v3.pdf" } },
  { id: "pay", group: true, row: { name: "Pagos y cambio", time: "Yesterday", sender: "Ana", preview: "Tipo de cambio 7.18 ¥ / USD", muted: true } },
  { id: "mei", row: { name: "Mei Chen", time: "Wed", preview: "The revised labels are ready." } },
  { id: "qa", group: true, row: { name: "Quality checks", time: "Tue", preview: "All 18 cartons passed." } },
];
const filters = [
  { label: "All", test: () => true },
  { label: "Unread", counted: true, test: (chat: Chat) => Boolean(chat.row.unread) },
  { label: "Favorites", test: (chat: Chat) => Boolean(chat.favorite) },
  { label: "Groups", counted: true, test: (chat: Chat) => Boolean(chat.group) },
].map((filter) => ({ ...filter, count: filter.counted ? chats.filter(filter.test).length : 0 }));
const filter = ref("All");
const open = ref("orders");
const note = ref("");
const shown = computed(() => chats.filter(filters.find((item) => item.label === filter.value)!.test).slice(0, 6));
</script>

<template>
  <J3ChatRow name="Dock team" preview="The manifest is ready." time="14:20">
    <template #actions>
      <J3Button @click="note = 'Conversation pinned'">Pin</J3Button>
      <J3Button @click="note = 'Conversation muted'">Mute</J3Button>
    </template>
  </J3ChatRow>
  <div class="list" role="group" aria-label="Chats">
    <div class="filters" role="group" aria-label="Filter chats">
      <button v-for="item in filters" :key="item.label" type="button" :aria-pressed="filter === item.label" @click="filter = item.label">
        {{ item.label }}<span v-if="item.count">{{ item.count }}</span>
      </button>
    </div>
    <J3ChatRow archived name="Archived" :count="6" />
    <J3ChatRow v-for="chat in shown" :key="chat.id" v-bind="chat.row" :selected="open === chat.id" @select="open = chat.id" />
  </div>
  <small v-if="note" role="status">{{ note }}</small>
</template>

<style scoped>
.list {
  display: grid;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-v5-line);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-4);
  padding: var(--v5-size-space-4) var(--v5-size-space-8);
}

@media (pointer: coarse) {
  .filters {
    gap: var(--v5-size-space-8);
  }
}

.filters > button {
  flex: none;
  height: 24px;
  padding: 0 var(--v5-size-space-8);
  border: 1px solid var(--color-v5-line);
  border-radius: 12px;
  background: none;
  color: var(--color-v5-rose);
  font: inherit;
  font-size: var(--v5-type-font-ui);
  cursor: pointer;
}

.filters > button[aria-pressed="true"] {
  border-color: var(--color-v5-active);
  background: var(--color-v5-select);
  color: var(--color-v5-heading);
}

.filters > button:focus-visible {
  outline: 1px solid var(--color-v5-active);
}

.filters > button > span {
  margin-left: var(--v5-size-space-6);
  color: var(--color-v5-bright);
}

.filters > button[aria-pressed="true"] > span {
  color: var(--color-v5-heading);
}
</style>
