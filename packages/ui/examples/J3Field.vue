<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field } from "@j3w1/ui";

const slug = ref("theme-renovation");
const error = computed(() => (/^[a-z0-9-]+$/.test(slug.value) ? "" : "Use lowercase letters, digits and hyphens."));
</script>

<template>
  <!-- The default slot gives the control its id and the wiring for the help or error line under it. -->
  <J3Field label="Task slug" required hint="Used in worktree paths and branch names." :error="error" :count="slug.length" :max="40">
    <template #default="{ id, describedBy, invalid, required, disabled }">
      <input :id="id" v-model="slug" :aria-describedby="describedBy" :aria-invalid="invalid" :required="required" :disabled="disabled" maxlength="40" />
    </template>
  </J3Field>
</template>
