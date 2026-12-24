<script setup lang="ts">
import { J3MessageBubble } from "@j3w1/ui";
</script>

<template>
  <!-- A bubble outside J3MessageList is a list item, so the app gives it the list. -->
  <div role="list" aria-label="Messages" style="display: contents">
    <J3MessageBubble
      text="Updated the Ember syntax contrast ratios on #000000."
      sender="Lin"
      time="09:12"
      state="edited"
    />
  </div>
</template>
