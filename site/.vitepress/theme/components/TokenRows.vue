<script setup lang="ts">
import type { Token } from "../pages/tokens.data";
import TokenRow from "./TokenRow.vue";

/* A few rows of the token list that start together. */
defineProps<{ tokens: Token[]; query: string }>();
</script>

<template>
  <div role="rowgroup">
    <TokenRow v-for="token in tokens" :key="token.name" :token="token" :query="query" />
  </div>
</template>
