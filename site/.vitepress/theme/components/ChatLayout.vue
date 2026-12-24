<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  J3Avatar, J3ChatRow, J3Chip, J3Composer, J3IconButton, J3MessageList, J3ScrollArea, J3SearchField, J3Status,
  type J3ChatRowProps, type J3MessageItem,
} from "@j3w1/ui";
import cup from "../../../../packages/ui/examples/context/assets/chat-cup.svg";
import plate from "../../../../packages/ui/examples/context/assets/chat-plate.svg";
import carton from "../../../../packages/ui/examples/context/assets/chat-carton.svg";
import glass from "../../../../packages/ui/examples/context/assets/chat-glass.svg";
import bowl from "../../../../packages/ui/examples/context/assets/chat-bowl.svg";

/* A chat app on one screen (list beside thread) or on two phone screens. Both views share the caller's search. */
defineProps<{ view: "desktop" | "phones" }>();
const query = defineModel<string>("query", { required: true });

interface Chat {
  id: string;
  row: J3ChatRowProps & { name: string };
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
const FILTERS: { label: string; counted?: boolean; test: (chat: Chat) => boolean }[] = [
  { label: "All", test: () => true },
  { label: "Unread", counted: true, test: (chat) => Boolean(chat.row.unread) },
  { label: "Favorites", test: (chat) => Boolean(chat.favorite) },
  { label: "Groups", counted: true, test: (chat) => Boolean(chat.group) },
];
const filters = FILTERS.map(({ label, counted, test }) => ({ label, test, count: counted ? chats.filter(test).length : 0 }));
const filter = ref(filters[0]);
const open = ref(chats[0]);
// J3ChatRow's letters: the first of the first two words. J3Avatar takes the first two of the name.
const initials = computed(() => open.value.row.name.replace(/[^\p{L}\p{N} ]/gu, "").trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join(""));
const searching = computed(() => query.value.trim() !== "");
const shown = computed(() => {
  const words = query.value.trim().toLowerCase().split(/\s+/);
  return chats.filter((chat) => filter.value.test(chat)
    && words.every((word) => [chat.row.name, chat.row.sender, chat.row.preview].join(" ").toLowerCase().includes(word)));
});

// An app loads one thread for each chat. This sample keeps one thread for all of them.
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
const draft = ref("");
// Text typed for one chat is not sent to another.
watch(open, () => { draft.value = ""; });
function send(text: string) {
  thread.value.push({ id: thread.value.length + 1, day: "Today", own: true, text, time: "10:45", state: "sent" });
  draft.value = "";
}
</script>

<template>
  <div :class="view === 'desktop' ? 'docs-chat-desktop' : 'docs-chat-phones'">
    <div v-if="view === 'desktop'" class="docs-chat-rail" role="group" aria-label="Sections">
      <span class="docs-chat-place is-open"><J3IconButton icon="chat" label="Chats, 3 unread" aria-current="true" /><b aria-hidden="true">3</b></span>
      <span class="docs-chat-place"><J3IconButton icon="phone" label="Calls" /></span>
      <span class="docs-chat-place"><J3IconButton icon="archive" label="Archived, 6 chats" /><b aria-hidden="true">6</b></span>
    </div>

    <div class="docs-chat-screen is-list" role="group" :aria-label="view === 'desktop' ? 'Chat list' : 'Phone chat list'">
      <div class="docs-chat-head">
        <h3>Chats</h3>
        <J3IconButton v-if="view === 'desktop'" icon="plus" label="New chat" />
        <J3IconButton v-else icon="camera" label="Camera" />
        <J3IconButton icon="more" label="More" />
      </div>
      <div class="docs-chat-find">
        <J3SearchField v-model="query" class="docs-chat-search" aria-label="Search chats" :placeholder="view === 'desktop' ? 'Search or start a new chat' : 'Search'" />
      </div>
      <J3ScrollArea horizontal label="Chat filters">
        <div class="docs-chat-filters" role="group" aria-label="Filter chats">
          <J3Chip v-for="item in filters" :key="item.label" class="docs-chat-filter" :pressed="filter.label === item.label" @click="filter = item">
            {{ item.label }}<span v-if="item.count">{{ item.count }}</span>
          </J3Chip>
        </div>
      </J3ScrollArea>
      <J3ChatRow v-if="view === 'phones' && !searching" archived name="Archived" :count="6" />
      <J3ScrollArea class="docs-chat-rows" label="Chats">
        <J3ChatRow v-if="view === 'desktop' && !searching" archived name="Archived" :count="6" />
        <J3ChatRow
          v-for="chat in shown"
          :key="chat.id"
          v-bind="chat.row"
          :query="query"
          :selected="view === 'desktop' && open.id === chat.id"
          @select="open = chat"
        />
        <p v-if="!shown.length" class="docs-chat-none">No chats match.</p>
        <div v-if="view === 'phones'" class="docs-chat-clear"></div>
      </J3ScrollArea>
      <span v-if="view === 'phones'" class="docs-chat-new"><J3IconButton icon="plus" variant="primary" label="New chat" /></span>
    </div>

    <div class="docs-chat-screen is-thread" role="group" :aria-label="view === 'desktop' ? open.row.name : 'Phone thread'">
      <div class="docs-chat-head">
        <J3IconButton v-if="view === 'phones'" icon="back" label="Back" />
        <J3Avatar class="docs-chat-avatar" :name="initials" :aria-label="open.row.name" :size="36" />
        <span class="docs-chat-who">
          <strong>{{ open.row.name }}</strong>
          <J3Status variant="plain" state="online" size="sm" />
        </span>
        <J3IconButton icon="video" label="Video call" />
        <J3IconButton v-if="view === 'desktop'" icon="search" label="Search in chat" />
        <J3IconButton icon="more" label="More" />
      </div>
      <div class="docs-chat-messages">
        <J3MessageList :messages="thread" :height="view === 'desktop' ? 400 : 540" :unread-count="2" :label="open.row.name" :scroll-key="`docs-chat-${view}`" />
      </div>
      <div class="docs-chat-reply">
        <J3Composer v-model="draft" label="Message" :placeholder="view === 'desktop' ? 'Type a message' : 'Message'" emoji attach camera voice @send="send" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.docs-chat-desktop {
  display: grid;
  grid-template-columns: 56px minmax(260px, 340px) minmax(0, 1fr);
  height: 560px;
  border: 1px solid var(--color-v5-line);
  background: var(--color-v5-canvas);
}

.docs-chat-phones {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-16);
}

.docs-chat-rail {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: var(--v5-size-space-8);
  padding-block: var(--v5-size-space-8);
  border-inline-end: 1px solid var(--color-v5-line);
}

.docs-chat-place {
  position: relative;
  display: grid;
}

/* The kit's parts take this app's shapes and resting colours. Their hover, press and focus looks stay the kit's. */
.docs-chat-place > :deep(button) {
  width: 40px;
  height: 40px;
  border-radius: 50%;
}

.docs-chat-place > :deep(button:not(:hover, :active)),
.docs-chat-place > :deep(button:not(:hover, :active) [data-j3-cmp="J3Icon"]) {
  color: var(--color-v5-rose);
}

.docs-chat-place.is-open > :deep(button:not(:hover, :active)) {
  background: var(--color-v5-track);
}

.docs-chat-place.is-open > :deep(button:not(:hover, :active) [data-j3-cmp="J3Icon"]) {
  color: var(--color-v5-heading);
}

.docs-chat-place > b {
  position: absolute;
  inset: var(--v5-size-space-2) 0 auto auto;
  min-width: 16px;
  padding: 0 var(--v5-size-space-4);
  border-radius: 8px;
  background: var(--color-v5-primary);
  color: var(--color-v5-heading);
  font-size: 0.625rem;
  line-height: var(--v5-type-leading-reading);
  text-align: center;
  pointer-events: none;
}

.docs-chat-screen {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
}

.docs-chat-screen.is-list {
  grid-template-rows: auto auto auto minmax(0, 1fr);
}

/* A phone keeps the archived chats above the list, except while a search hides them. */
.docs-chat-phones > .is-list:has(> :nth-child(6)) {
  grid-template-rows: auto auto auto auto minmax(0, 1fr);
}

.docs-chat-screen.is-thread {
  grid-template-rows: auto minmax(0, 1fr) auto;
}

.docs-chat-desktop > .is-list {
  border-inline-end: 1px solid var(--color-v5-line);
}

.docs-chat-phones > .docs-chat-screen {
  width: 360px;
  max-width: 100%;
  height: 700px;
  overflow: hidden;
  border: 1px solid var(--color-v5-line);
  border-radius: 16px;
  background: var(--color-v5-canvas);
}

.docs-chat-phones > .is-thread {
  grid-template-rows: auto auto auto;
  align-content: start;
}

.docs-chat-head {
  display: flex;
  align-items: center;
  gap: var(--v5-size-space-4);
  min-height: 48px;
  padding: var(--v5-size-space-4) var(--v5-size-space-8) var(--v5-size-space-4) var(--v5-size-space-12);
}

.docs-chat-head > h3 {
  flex: 1;
  margin: 0;
  font-size: var(--v5-type-font-h4);
}

.is-thread > .docs-chat-head {
  min-height: 52px;
  border-bottom: 1px solid var(--color-v5-line);
}

.docs-chat-who {
  display: grid;
  flex: 1;
  min-width: 0;
}

.docs-chat-who > strong {
  overflow: hidden;
  line-height: calc(20 / 14);
  color: var(--color-v5-heading);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.docs-chat-find {
  padding: 0 var(--v5-size-space-12) var(--v5-size-space-8);
}

.docs-chat-search > :deep(div) {
  height: 34px;
  gap: 0;
  padding-inline: 11px 0;
  border-radius: 17px;
  background: var(--color-v5-track);
}

.docs-chat-search > :deep(div:not(:hover, :focus-within)) {
  border-color: var(--color-v5-line);
}

/* The icon's own size is an inline style. */
.docs-chat-search :deep(div > [data-j3-cmp="J3Icon"]) {
  width: 14px !important;
  height: 14px !important;
  margin-inline-end: 9px;
  color: var(--color-v5-rose);
}

.docs-chat-search :deep(input) {
  padding-inline: 0 var(--v5-size-space-12);
  font-size: var(--v5-type-font-panel);
}

.docs-chat-search :deep(input)::placeholder {
  color: var(--color-v5-muted);
}

.docs-chat-search :deep(button) {
  border-radius: 0 16px 16px 0;
}

.docs-chat-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--v5-size-space-4);
  padding: var(--v5-size-space-4) var(--v5-size-space-8);
}

.docs-chat-filter {
  flex: none;
  gap: 0;
  height: 24px;
  padding: 0 var(--v5-size-space-8);
  border-radius: 12px;
  font-size: var(--v5-type-font-ui);
  font-weight: 400;
}

.docs-chat-filter:not(:hover, :active) {
  border-color: var(--color-v5-line);
  background: none;
  color: var(--color-v5-rose);
}

.docs-chat-filter[aria-pressed="true"]:not(:hover, :active) {
  border-color: var(--color-v5-active);
  background: var(--color-v5-select);
  color: var(--color-v5-heading);
}

.docs-chat-filter > span {
  margin-inline-start: var(--v5-size-space-6);
  color: var(--color-v5-bright);
}

.docs-chat-filter[aria-pressed="true"] > span {
  color: var(--color-v5-heading);
}

/* On touch the filters stay on one row that scrolls sideways. */
@media (pointer: coarse) {
  .docs-chat-filters {
    flex-wrap: nowrap;
    gap: var(--v5-size-space-8);
    width: max-content;
  }
}

.docs-chat-none {
  margin: 0;
  padding: var(--v5-size-space-16);
  color: var(--color-v5-muted);
}

/* The last row scrolls clear of the floating button. */
.docs-chat-clear {
  height: 68px;
}

/* The initials badge matches the ones in the chat list. */
.docs-chat-avatar {
  border: 0;
  background: var(--color-v5-track);
  color: var(--color-v5-bright);
  font-size: var(--v5-type-font-panel);
  line-height: var(--v5-type-leading-reading);
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.docs-chat-new {
  position: absolute;
  inset: auto var(--v5-size-space-16) var(--v5-size-space-16) auto;
}

.docs-chat-new > :deep(button) {
  width: 52px;
  height: 52px;
  border: 0;
  border-radius: 16px;
}

.docs-chat-messages {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
}

/* The list fills the thread, so its jump button stays just above the reply field. */
.docs-chat-messages > * {
  padding: 0 var(--v5-size-space-12);
}

.docs-chat-reply {
  padding: var(--v5-size-space-8);
  border-top: 1px solid var(--color-v5-line);
}

@media (max-width: 900px) {
  .docs-chat-desktop {
    grid-template-columns: 48px minmax(0, 1fr);
  }

  .docs-chat-desktop > .is-thread {
    display: none;
  }
}
</style>
