<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Dialog, J3Switch } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const destructive = ref(true);
const open = ref(false);
const status = ref("");

function confirm(): void {
  open.value = false;
  status.value = destructive.value ? "Discarded" : "Saved";
}
</script>

<template>
  <Stage>
    <J3Dialog open title="Delete release draft?">
      Removes unpublished draft v5.0.0-rc.1 and its checksum manifest.
      <template #footer>
        <J3Button variant="tertiary">Cancel</J3Button>
        <J3Button variant="danger">Delete draft</J3Button>
      </template>
    </J3Dialog>
  </Stage>
  <J3Cluster>
    <J3Switch v-model="destructive" label="Destructive" />
    <J3Button @click="open = true">Open confirmation</J3Button>
  </J3Cluster>
  <J3Dialog v-model:open="open" :title="destructive ? 'Discard changes?' : 'Save changes?'">
    {{ destructive ? "The unsaved values will be lost." : "Save the changes in this example." }}
    <template #footer>
      <J3Button @click="open = false">Cancel</J3Button>
      <J3Button :variant="destructive ? 'danger' : 'primary'" :icon="destructive ? 'trash' : 'save'" @click="confirm">
        {{ destructive ? "Discard" : "Save" }}
      </J3Button>
    </template>
  </J3Dialog>
  <small v-if="status" role="status">{{ status }}</small>
</template>
