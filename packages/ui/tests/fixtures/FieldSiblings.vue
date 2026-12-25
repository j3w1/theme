<script setup lang="ts">
// Two sibling v-ifs in one J3Field. With the textarea first in source order, Vue mounts the incoming textarea before
// it unmounts the outgoing text field (#222 review a3.1b).
import { ref } from "vue";
import { J3Field, J3Textarea, J3TextField } from "../../src/index";
const props = defineProps<{ textareaFirst: boolean }>();
const multi = ref(false);
defineExpose({ multi });
</script>
<template>
  <J3Field label="Summary" error="Summary required.">
    <template v-if="props.textareaFirst">
      <J3Textarea v-if="multi" model-value="" />
      <J3TextField v-if="!multi" model-value="" />
    </template>
    <template v-else>
      <J3TextField v-if="!multi" model-value="" />
      <J3Textarea v-if="multi" model-value="" />
    </template>
  </J3Field>
</template>
