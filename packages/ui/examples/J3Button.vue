<script setup lang="ts">
import { J3Button } from "@j3w1/ui";

const emit = defineEmits<{ save: [] }>();
</script>

<template>
  <J3Button variant="primary" @click="emit('save')">Save changes</J3Button>
</template>
