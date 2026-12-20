<script setup lang="ts">
import { J3Button, J3EmptyState, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3EmptyState title="No documents yet" message="Documents you add appear here.">
      <template #actions>
        <J3Button variant="primary">Add documents</J3Button>
      </template>
    </J3EmptyState>
    <J3EmptyState title="No documents" inline />
  </J3Stack>
</template>
