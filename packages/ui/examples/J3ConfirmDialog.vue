<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ConfirmDialog } from "@j3w1/ui";

const visible = ref(false);
const deleting = ref(false);

async function deleteDraft(): Promise<void> {
  deleting.value = true;
  await new Promise((resolve) => setTimeout(resolve, 800)); // Your request goes here.
  deleting.value = false;
  visible.value = false;
}
</script>

<template>
  <J3Button variant="danger" @click="visible = true">Delete draft</J3Button>
  <J3ConfirmDialog
    v-model:open="visible"
    title="Delete draft?"
    message="Removes the draft permanently."
    confirm="Delete draft"
    danger
    :loading="deleting"
    @confirm="deleteDraft"
  />
</template>
