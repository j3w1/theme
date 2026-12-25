<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { J3Button, J3Icon, J3LoadingIndicator, J3TextField } from "@j3w1/ui";

const host = ref("docs.example.org");
const packageName = ref("j3w1-ui");
const weight = ref("");
const busy = ref(false);
const status = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;

function check(): void {
  clearTimeout(timer);
  busy.value = true;
  timer = setTimeout(() => {
    busy.value = false;
    status.value = "Check complete";
  }, 800);
}
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <J3TextField v-model="host" label="Host">
    <template #prefix>https://</template>
  </J3TextField>
  <J3TextField v-model="packageName" label="Package">
    <template #suffix>
      <J3LoadingIndicator size="sm" label="" aria-label="Checking availability" />
    </template>
  </J3TextField>
  <J3TextField v-model="weight" label="Parcel weight" placeholder="750" :loading="busy">
    <template #prefix><J3Icon name="box" :size="14" /></template>
    <template #suffix>g</template>
  </J3TextField>
  <J3Button @click="check">Check weight</J3Button>
  <small v-if="status" role="status">{{ status }}</small>
</template>
