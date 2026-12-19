<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";
</script>

<template>
  <!-- J3Icon draws in currentColor; the element that holds it supplies the role. -->
  <p style="color: var(--color-v5-icon)"><J3Icon name="incoming" /> Incoming</p>
  <p style="color: var(--color-v5-muted)"><J3Icon name="outgoing" /> Outgoing</p>
  <p style="color: var(--color-v5-active)"><J3Icon name="transfer" :size="18" /> Transfer</p>
  <p style="color: var(--color-v5-heading)"><J3Icon name="exchange" brand /> Exchange</p>
  <p><J3Icon name="j3w1" :size="24" /> j3w1</p>
</template>
