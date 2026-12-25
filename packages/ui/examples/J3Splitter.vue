<script setup lang="ts">
import { ref } from "vue";
import { J3Splitter, J3Stack, J3Text } from "@j3w1/ui";

// The first pane's share of the width, in percent.
const split = ref(38);
</script>

<template>
  <J3Splitter v-model="split" label="Resize explorer" :min="10" :max="80">
    <template #first>
      <J3Stack :padding="8">
        <J3Text kind="strong" text="Explorer" />
        <J3Text text="tokens.css" />
        <J3Text text="styles.css" />
        <J3Text text="J3Button.vue" />
      </J3Stack>
    </template>
    <template #second>
      <J3Stack :padding="8">
        <J3Text kind="strong" text="Editor" />
        <J3Text :text="`Left pane · ${split}%`" />
      </J3Stack>
    </template>
  </J3Splitter>
</template>
