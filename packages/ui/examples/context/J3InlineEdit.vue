<script setup lang="ts">
import { ref } from "vue";
import { J3InlineEdit, J3ListRow } from "@j3w1/ui";

const branch = ref("main");
</script>

<template>
  <div class="docs-inline-edit">
    <J3ListRow title="Release branch">
      <template #actions>
        <J3InlineEdit v-model="branch" label="Name" required />
      </template>
    </J3ListRow>
    <p>Click “{{ branch }}” above to edit inline; press Enter to save or Esc to revert.</p>
  </div>
</template>

<style scoped>
.docs-inline-edit {
  display: grid;
  gap: var(--v5-size-space-8);
  max-width: 360px;
}

.docs-inline-edit > p {
  margin: 0;
  color: var(--color-v5-muted);
  font-size: var(--v5-type-font-panel);
  line-height: calc(1.538462rem * 0.8125);
}
</style>
