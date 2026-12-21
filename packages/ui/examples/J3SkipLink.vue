<script setup lang="ts">
import { J3SkipLink } from "@j3w1/ui";
</script>

<template>
  <!-- First in the page, before the app bar. Press Tab to reveal it. -->
  <J3SkipLink href="#main" label="Skip to content" />
  <header>App bar</header>
  <main id="main">
    <h1>Workboard</h1>
  </main>
</template>
