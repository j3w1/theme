<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3ConfirmDialog } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const open = ref(false);
const deleting = ref(false);
const status = ref("");

function ask(remove: boolean): void {
  deleting.value = remove;
  open.value = true;
}
function confirm(): void {
  open.value = false;
  status.value = deleting.value ? "Deleted locally" : "Published locally";
}
</script>

<template>
  <Stage class="confirm-stage">
    <J3ConfirmDialog open title="Publish v5.0.0?" message="Creates an immutable release tarball." confirm="Publish" />
    <J3ConfirmDialog open danger title="Delete draft?" message="Removes the draft permanently." confirm="Delete" />
  </Stage>
  <J3Cluster>
    <J3Button variant="primary" @click="ask(false)">Publish v5.0.0</J3Button>
    <J3Button variant="danger" @click="ask(true)">Delete draft</J3Button>
  </J3Cluster>
  <J3ConfirmDialog
    v-model:open="open"
    :danger="deleting"
    :title="deleting ? 'Delete draft?' : 'Publish v5.0.0?'"
    :message="deleting ? 'Removes the draft permanently.' : 'Creates an immutable release tarball.'"
    :confirm="deleting ? 'Delete' : 'Publish'"
    @confirm="confirm"
  />
  <small v-if="status" role="status">{{ status }}</small>
</template>

<style scoped>
.confirm-stage {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 295px), 1fr));
}
</style>
