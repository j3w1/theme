<script setup lang="ts">
import { ref } from "vue";
import {
  J3Avatar, J3LoadingIndicator, J3MessageBubble, J3MessageList, J3Stack,
  type J3MessageId, type J3MessageItem,
} from "@j3w1/ui";

const selected = ref<J3MessageId[]>([5]);
const unreadCount = ref(2);
const transcript: J3MessageItem[] = [
  { id: 1, day: "Dec 11", sender: "Ana", text: "Grouped messages sit 2 px apart with 6 px sender-side joins.", time: "09:12" },
  { id: 2, day: "Dec 11", sender: "Ana", text: "Avatar sits beside the group’s last bubble; 12 px separates groups.", time: "09:12" },
  { id: 3, day: "Dec 11", sender: "Ana", text: "Stage 1 checks passed.", time: "09:14" },
  { id: 4, day: "Dec 11", sender: "Ana", text: "Tarball signed.", time: "09:14" },
  { id: 5, day: "Dec 11", text: "Ready to publish stage 1.", time: "09:15", state: "read", own: true },
];
</script>

<template>
  <J3Stack class="thread">
    <div class="older"><J3LoadingIndicator size="sm" label="Loading older messages" /><small>1,420 messages</small></div>
    <J3MessageList
      v-model:selected="selected"
      :messages="transcript"
      selection
      :unread="3"
      :unread-count="unreadCount"
      typing="Ana"
      :height="480"
      @latest="unreadCount = 0"
    >
      <template #message="{ message, position }">
        <div class="line" :class="{ own: message.own }">
          <span v-if="!message.own" class="slot">
            <J3Avatar v-if="position === 'last' || position === 'single'" name="AN" :size="24" />
          </span>
          <J3MessageBubble v-bind="message" class="bubble" :position="position" />
        </div>
      </template>
    </J3MessageList>
    <small role="status">{{ selected.length }} selected</small>
  </J3Stack>
</template>

<style scoped>
.thread {
  width: min(100%, 560px);
  margin-inline: auto;
}

.older {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 0;
}

.thread > small,
.older small {
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
}

.older small {
  color: var(--color-v5-muted);
}

.line {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: flex-end;
  gap: 8px;
}

.line.own {
  justify-content: flex-end;
}

.slot {
  display: grid;
  flex: 0 0 24px;
  width: 24px;
}

.bubble {
  flex: 1;
  min-width: 0;
}
</style>
