<script setup lang="ts">
import { J3MessageList, type J3MessageItem } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const messages: J3MessageItem[] = [{ id: 1, sender: "Lin", text: "Ships today.", time: "09:11" }];
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Typing indicator</small>
      <div class="docs-state-render">
        <J3MessageList :height="150" typing="Lin" :messages="messages" data-j3-component="J3MessageList" data-j3-state="typing" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Jump to latest</small>
      <div class="docs-state-render">
        <J3MessageList :height="150" :unread-count="3" :messages="messages" />
      </div>
    </div>
  </StateGrid>
</template>
