<script setup lang="ts">
import { J3Status } from "@j3w1/ui";
import { J3ExampleFrame } from "@j3w1/ui/docs";

const code = '<J3Status state="ok" label="Delivered" />';
</script>

<template>
  <J3ExampleFrame :code="code" playground="playground-j3status">
    <J3Status state="ok" label="Delivered" />
  </J3ExampleFrame>
</template>
