<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field, J3RadioGroup, J3Stack, type J3ChoiceValue } from "@j3w1/ui";

// The value is a J3ChoiceValue: an item's value, else its text.
const sort = ref<J3ChoiceValue>("Newest first");
// The error appears once a publish is attempted without a choice.
const publish = ref<J3ChoiceValue>();
const error = computed(() => (publish.value ? "" : "Choose when to publish."));
const layout = ref<J3ChoiceValue>("compact");
</script>

<template>
  <J3Stack>
    <J3RadioGroup
      v-model="sort"
      label="Sort order"
      :items="['Newest first', 'Oldest first', { label: 'Manual order (locked)', disabled: true }]"
      hint="Arrow keys move and choose. Tab leaves the group."
    />
    <!-- Inside a J3Field the field's label names the group and its line describes it. -->
    <J3Field label="Publish" :error="error" required>
      <J3RadioGroup v-model="publish" :items="[{ label: 'Release now', value: 'now' }, { label: 'Schedule for later', value: 'later' }]" />
    </J3Field>
    <J3RadioGroup
      v-model="layout"
      legend="Diff layout"
      orientation="horizontal"
      :items="[{ label: 'Compact', value: 'compact' }, { label: 'Split', value: 'split' }, { label: 'Raw', value: 'raw' }]"
    />
  </J3Stack>
</template>
