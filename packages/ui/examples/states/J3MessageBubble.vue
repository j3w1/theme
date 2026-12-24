<script setup lang="ts">
import { J3Button, J3MessageBubble } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Incoming</small>
      <div class="docs-state-render" role="list" aria-label="Incoming">
        <J3MessageBubble text="Please confirm." time="15:20" data-j3-component="J3MessageBubble" data-j3-state="incoming" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Sent and read</small>
      <div class="docs-state-render" role="list" aria-label="Sent and read">
        <J3MessageBubble text="Please confirm." time="15:20" own state="read" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Square (controls)</small>
      <div class="docs-state-render" role="list" aria-label="Square (controls)">
        <J3MessageBubble text="Please confirm." time="15:20" state="held">
          <template #actions>
            <J3Button variant="primary">Approve</J3Button>
            <J3Button>Hold</J3Button>
          </template>
        </J3MessageBubble>
      </div>
    </div>
  </StateGrid>
</template>
