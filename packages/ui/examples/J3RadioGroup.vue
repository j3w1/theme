<script setup lang="ts">
import { ref } from "vue";
import { J3RadioGroup, type J3ChoiceValue } from "@j3w1/ui";

// The value is a J3ChoiceValue: an item's value, else its text.
const sort = ref<J3ChoiceValue>("Newest first");
</script>

<template>
  <J3RadioGroup
    v-model="sort"
    label="Sort order"
    :items="['Newest first', 'Oldest first', { label: 'Manual order (locked)', disabled: true }]"
    hint="Arrow keys move and choose. Tab leaves the group."
  />
</template>
