<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field, J3TextField } from "@j3w1/ui";

const scope = ref("");
const error = computed(() =>
  scope.value.startsWith("@") && scope.value.length > 1 ? "" : "Enter a scope starting with “@”.",
);
</script>

<template>
  <!-- The error replaces the help line; the field gives the control its id and describing line. -->
  <J3Field label="Package scope" hint="Start with @." :error="error" :count="scope.length" :max="24">
    <J3TextField v-model="scope" label="Package scope" placeholder="@scope" maxlength="24" />
  </J3Field>
</template>
