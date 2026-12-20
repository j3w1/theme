<script setup lang="ts">
import { J3Button, J3PageHeader } from "@j3w1/ui";
</script>

<template>
  <section>
    <J3PageHeader title="Shipments" description="8 in transit" :level="2">
      <template #actions>
        <J3Button>Refresh</J3Button>
      </template>
    </J3PageHeader>
    <p>Carton 4471 cleared customs.</p>
  </section>
</template>
