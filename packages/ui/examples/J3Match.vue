<script setup lang="ts">
import { J3Match } from "@j3w1/ui";
</script>

<template>
  <p><J3Match text="Café delivery · Lima" query="cafe lim" /></p>
  <p><J3Match text="Café delivery · Lima" query="Cusco" /></p>
  <p><J3Match text="Café delivery · Lima" query="" /></p>
</template>
