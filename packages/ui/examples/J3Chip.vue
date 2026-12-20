<script setup lang="ts">
import { ref } from "vue";
import { J3Badge, J3Chip, J3Cluster, J3Stack } from "@j3w1/ui";

const selected = ref<"All" | "New" | "Changed">("All");
const filters = ref(["Ready", "Peru", "In stock"]);
</script>

<template>
  <J3Stack>
    <J3Cluster>
      <J3Chip :pressed="selected === 'All'" @click="selected = 'All'">
        <span>All</span>
        <J3Badge :label="70" />
      </J3Chip>
      <J3Chip :pressed="selected === 'New'" @click="selected = 'New'">
        <span>New</span>
        <J3Badge :label="10" />
      </J3Chip>
      <J3Chip label="Changed" :pressed="selected === 'Changed'" @click="selected = 'Changed'" />
      <J3Chip label="Archived" :pressed="false" disabled />
    </J3Cluster>
    <J3Cluster>
      <J3Chip
        v-for="item in filters"
        :key="item"
        :label="item"
        removable
        @remove="filters = filters.filter((entry) => entry !== item)"
      />
      <J3Chip label="Violet" tone="violet" />
      <J3Chip label="R14" variant="code" />
      <J3Chip label="v5.0.0" variant="version" />
      <J3Chip label="USD" variant="unit" />
    </J3Cluster>
  </J3Stack>
</template>
