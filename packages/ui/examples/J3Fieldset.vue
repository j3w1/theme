<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Field, J3Fieldset } from "@j3w1/ui";

const locked = ref(false);
const tag = ref("v5.0.0");
</script>

<template>
  <!-- Disabling the fieldset disables every control inside and tells each J3Field. -->
  <J3Fieldset legend="Release target" :disabled="locked">
    <J3Field label="Tag" hint="Pushed with the release.">
      <template #default="{ id, describedBy, disabled }">
        <input :id="id" v-model="tag" :aria-describedby="describedBy" :disabled="disabled" />
      </template>
    </J3Field>
  </J3Fieldset>
  <J3Button @click="locked = !locked">{{ locked ? "Unlock" : "Lock" }} the release</J3Button>
</template>
