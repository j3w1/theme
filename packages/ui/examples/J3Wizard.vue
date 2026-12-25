<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox, J3Stack, J3Wizard } from "@j3w1/ui";

const step = ref(1);
const titles = ["Choose tokens", "Verify clean install", "Publish"];
const axeCheck = ref(true);
const message = ref("");
</script>

<template>
  <J3Wizard v-model="step" :steps="['Tokens', 'Verify', 'Publish']" @finish="message = 'Simulation complete'">
    <template #default="{ index }">
      <J3Stack :gap="8">
        <strong>Step {{ index + 1 }}: {{ titles[index] }}</strong>
        <template v-if="index === 1">
          <span>Confirm tarball checksum and zero banned elements before publishing.</span>
          <J3Checkbox v-model="axeCheck" label="Run Playwright axe check" />
        </template>
        <small v-if="message" role="status">{{ message }}</small>
      </J3Stack>
    </template>
    <template #actions>
      <J3Button @click="message = 'Draft saved locally'">Save draft</J3Button>
    </template>
  </J3Wizard>
</template>
