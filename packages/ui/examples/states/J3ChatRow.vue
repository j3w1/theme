<script setup lang="ts">
import { J3ChatRow } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle :min="330">
    <div class="docs-state-unit">
      <small>Unread · count · pinned</small>
      <div class="docs-state-render">
        <J3ChatRow name="Lin · Yiwu supplier" time="10:31" preview="今天可以发货。" unread :count="2" pinned data-j3-component="J3ChatRow" data-j3-state="unread" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Read · own message ✓✓</small>
      <div class="docs-state-render">
        <J3ChatRow name="Tienda Cayma" time="09:58" own delivery="read" preview="Llegan el lunes." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Muted group · sender · media</small>
      <div class="docs-state-render">
        <J3ChatRow name="Warehouse team" time="09:12" sender="Luis" media="photo" muted unread :count="5" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Typing</small>
      <div class="docs-state-render">
        <J3ChatRow name="Customs broker" time="09:40" typing />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Selected</small>
      <div class="docs-state-render">
        <J3ChatRow name="Pedidos Arequipa" time="10:42" preview="Las cajas ya están rotuladas." selected />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Archived row</small>
      <div class="docs-state-render">
        <J3ChatRow archived name="Archived" unread :count="6" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3ChatRow name="Closed chat" time="Mon" preview="This chat is read-only." disabled />
      </div>
    </div>
  </StateGrid>
</template>
