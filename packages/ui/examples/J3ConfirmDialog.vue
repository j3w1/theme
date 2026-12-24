<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3ConfirmDialog, J3Stack, J3Text } from "@j3w1/ui";

const visible = ref(false);
const deleting = ref(false);
const status = ref("Pending");
// Plain HTML attributes reach the text element: screen readers announce each new status.
const live = { role: "status" };
const ask = computed(() => deleting.value
  ? { title: "Delete workspace?", message: "Deleting this workspace removes all draft artifacts. This is a simulation.", confirm: "Delete workspace" }
  : { title: "Publish v5.0.0?", message: "Create a simulated release.", confirm: "Publish" });

function review(danger: boolean): void {
  deleting.value = danger;
  visible.value = true;
}
// The dialog stays open until you close it, so a request can run first.
function confirmed(): void {
  status.value = "Confirmed locally";
  visible.value = false;
}
</script>

<template>
  <J3Stack>
    <J3Cluster>
      <J3Button variant="primary" @click="review(false)">Review publish</J3Button>
      <J3Button variant="danger" @click="review(true)">Delete workspace</J3Button>
    </J3Cluster>
    <J3ConfirmDialog v-model:open="visible" v-bind="ask" :danger="deleting" cancel="Cancel" @confirm="confirmed" @cancel="status = 'Cancelled'" />
    <J3Text kind="small" v-bind="live" :text="status" />
  </J3Stack>
</template>
