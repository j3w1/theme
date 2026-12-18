<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";
</script>

<template>
  <p><J3Icon name="incoming" /> Incoming</p>
  <p><J3Icon name="outgoing" tone="secondary" /> Outgoing</p>
  <p><J3Icon name="transfer" tone="active" :size="18" /> Transfer</p>
  <p><J3Icon name="j3w1" :size="24" /> j3w1</p>
</template>
