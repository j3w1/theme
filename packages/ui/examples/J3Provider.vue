<script setup lang="ts">
import { J3Button, J3Provider, useSelectable, vJ3Selectable } from "@j3w1/ui";

const content = useSelectable("content");
</script>

<template>
  <J3Provider locale="en" time-zone="Asia/Shanghai" motion="reduce" :selectable="false">
    <J3Button>Save</J3Button>
    <J3Provider :selectable="content">
      <p>Changes saved.</p>
      <code v-j3-selectable="'all'">INV-123</code>
    </J3Provider>
  </J3Provider>
</template>
