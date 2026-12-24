<script setup lang="ts">
import { J3Avatar } from "@j3w1/ui";
</script>

<template>
  <div class="reviewers">
    <div class="stack" role="group" aria-label="5 reviewers online">
      <J3Avatar class="online" name="AN" :size="24" />
      <J3Avatar class="online" name="MK" :size="24" />
      <J3Avatar name="+3" :size="24" />
    </div>
    <small>5 reviewers online</small>
  </div>
</template>

<style scoped>
.reviewers,
.stack {
  display: flex;
  align-items: center;
}

.reviewers {
  gap: var(--v5-size-space-12);
}

.reviewers > small {
  color: var(--color-v5-muted);
}

.stack > * {
  position: relative;
  box-shadow: 0 0 0 2px var(--color-v5-canvas);
}

.stack > * + * {
  margin-left: calc(-1 * var(--v5-size-space-6));
}

.stack > .online {
  border-color: var(--color-v5-money-in);
}
</style>
