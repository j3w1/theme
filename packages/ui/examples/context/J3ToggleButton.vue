<script setup lang="ts">
import { ref } from "vue";
import { J3ButtonGroup, J3Cluster, J3PlatformMark, J3ToggleButton } from "@j3w1/ui";
import CaseBox from "../parts/CaseBox.vue";

const checked = ref(false);
const alibaba = ref(true);
const wechat = ref(true);
</script>

<template>
  <CaseBox>
    <J3Cluster>
      <J3ToggleButton v-model="checked" label="Check" variant="danger" disabled />
    </J3Cluster>
  </CaseBox>
  <h3>Multiple sources</h3>
  <p>Each selected source keeps its own highlight. Leave at most one light action among the other controls. Icon buttons use the icon’s colour.</p>
  <J3Cluster>
    <J3ButtonGroup label="Sources">
      <J3ToggleButton v-model="alibaba" aria-label="1688"><J3PlatformMark platform="1688" /></J3ToggleButton>
      <J3ToggleButton v-model="wechat" aria-label="WeChat"><J3PlatformMark platform="wechat" /></J3ToggleButton>
    </J3ButtonGroup>
  </J3Cluster>
</template>

<style scoped>
h3 {
  margin: var(--v5-size-space-12) 0 calc(-1 * var(--v5-size-space-4));
}

p {
  max-width: 100%;
  margin: 0;
  line-height: 20px;
}
</style>
