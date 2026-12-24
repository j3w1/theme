<script setup lang="ts">
import { J3SkipLink } from "@j3w1/ui";
</script>

<template>
  <!-- First in the page, before the app bar. Press Tab to reveal it. -->
  <J3SkipLink href="#workboard" label="Skip to content" />
  <header>App bar</header>
  <section id="workboard">
    <strong>Workboard</strong>
  </section>
</template>
