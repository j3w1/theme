<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox, J3Cluster, J3Popover, J3Stack } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";

const examples = ref(true);
const actions = ref(false);

function reset(): void {
  examples.value = false;
  actions.value = false;
}
</script>

<template>
  <Stage>
    <J3Popover label="Filters" open>
      <J3Stack>
        <strong class="popover-title">Filter components</strong>
        <J3Checkbox :model-value="true" label="With examples" />
        <J3Checkbox label="With actions" />
        <J3Cluster justify="end" class="popover-footer">
          <J3Button variant="tertiary">Reset</J3Button>
          <J3Button variant="primary">Apply</J3Button>
        </J3Cluster>
      </J3Stack>
    </J3Popover>
  </Stage>
  <small class="live-caption">Live trigger</small>
  <J3Cluster>
    <J3Popover label="Filters">
      <template #default="{ close }">
        <J3Stack>
          <strong class="popover-title">Filter components</strong>
          <J3Checkbox v-model="examples" label="With examples" />
          <J3Checkbox v-model="actions" label="With actions" />
          <J3Cluster justify="end" class="popover-footer">
            <J3Button variant="tertiary" @click="reset">Reset</J3Button>
            <J3Button variant="primary" @click="close">Apply</J3Button>
          </J3Cluster>
        </J3Stack>
      </template>
    </J3Popover>
  </J3Cluster>
</template>

<style scoped>
.popover-title {
  padding-bottom: var(--v5-size-space-6);
  border-bottom: var(--v5-size-hair) solid var(--color-v5-line);
  color: var(--color-v5-heading);
  font-size: var(--v5-type-font-ui);
}

.popover-footer {
  padding-top: var(--v5-size-space-4);
}

.live-caption {
  display: block;
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-caption);
  line-height: calc(16 / 11);
  margin-top: var(--v5-size-space-12);
}
</style>
