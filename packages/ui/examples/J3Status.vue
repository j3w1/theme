<script setup lang="ts">
import { J3Status } from "@j3w1/ui";
</script>

<template>
  <p>Shipment 4471 is <J3Status state="ok" variant="plain" /> and the courier is <J3Status label="online" live />.</p>
  <p><J3Status state="working" /> <J3Status state="failed" boxed /> <J3Status state="waiting" variant="solid" :count="3" /></p>
</template>
