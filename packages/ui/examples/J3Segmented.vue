<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3Segmented, J3Stack, type J3ChoiceValue } from "@j3w1/ui";

// The value is a J3ChoiceValue: an item's value, else its text.
const view = ref<J3ChoiceValue>("Compact");
const filter = ref<J3ChoiceValue>("open");
</script>

<template>
  <J3Stack>
    <J3Segmented v-model="view" label="View" :items="['Compact', 'Wide', 'List']" />
    <!-- Counts follow the label; a disabled segment is skipped by the arrow keys. Inside a J3Field the field's label names it. -->
    <J3Field label="Issues" hint="Archived issues are read-only.">
      <J3Segmented
        v-model="filter"
        :items="[{ label: 'Open', value: 'open', count: 12 }, { label: 'Closed', value: 'closed', count: 1480 }, { label: 'Archived', value: 'archived', disabled: true }]"
      />
    </J3Field>
  </J3Stack>
</template>
