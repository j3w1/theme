<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field, J3TextField } from "@j3w1/ui";

const repository = ref("theme");
const tag = ref("v5.0.0");
const error = computed(() => (/^[a-z0-9-]+$/.test(repository.value) ? "" : "Lowercase letters only."));
</script>

<template>
  <!-- Alone, the text field draws its own label and error line. -->
  <J3TextField v-model.trim="repository" label="Repository" placeholder="name" :error="error" clearable autocomplete="off" />
  <!-- Inside a J3Field the field's label and help name and describe the input. -->
  <J3Field label="Release tag" hint="Pushed with the release." required>
    <J3TextField v-model="tag" :loading="tag.length > 0 && !tag.startsWith('v')" />
  </J3Field>
</template>
