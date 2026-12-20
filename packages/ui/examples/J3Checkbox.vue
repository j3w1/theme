<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Checkbox, J3Stack } from "@j3w1/ui";

// A group with an indeterminate parent: the parent is mixed while some, not all, children are checked.
const files = ["tokens.css", "tokens.resolved.json", "digests.json"];
const picked = ref([true, true, false]);
const count = computed(() => picked.value.filter(Boolean).length);
const all = computed(() => count.value === files.length);
const some = computed(() => count.value > 0 && !all.value);
function setAll(value: boolean): void {
  picked.value = files.map(() => value || some.value);
}
const accepted = ref(false);
const submitted = ref(false);
</script>

<template>
  <J3Stack>
    <J3Checkbox :model-value="all" :indeterminate="some" :label="`All exports (${count} of ${files.length})`" @update:model-value="setAll" />
    <J3Checkbox v-for="(file, index) in files" :key="file" v-model="picked[index]" :label="file" style="margin-inline-start: 20px" />
    <!-- The error appears after a submit and pulses the box once. -->
    <J3Checkbox v-model="accepted" label="Accept release checklist" :error="submitted && !accepted ? 'Confirm the checklist before publishing.' : ''" />
    <J3Button variant="primary" @click="submitted = true">Publish</J3Button>
  </J3Stack>
</template>
