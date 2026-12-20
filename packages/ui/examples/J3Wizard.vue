<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Field, J3Wizard } from "@j3w1/ui";

const index = ref(0);
const tag = ref("");
const published = ref("");
</script>

<template>
  <J3Wizard v-model="index" aria-label="Publish release" :steps="['Choose tag', 'Review']"
    :disabled="!tag.trim()" finish-label="Publish" @finish="published = tag">
    <template #default="{ index: active }">
      <J3Field v-if="active === 0" label="Release tag" required>
        <template #default="{ id, required }">
          <input :id="id" v-model="tag" :required="required" />
        </template>
      </J3Field>
      <strong v-else>Publish {{ tag }}?</strong>
    </template>
    <template #actions>
      <J3Button variant="secondary" @click="index = 0; tag = ''">Reset</J3Button>
    </template>
  </J3Wizard>
  <p role="status">{{ published ? 'Published ' + published : '' }}</p>
</template>
