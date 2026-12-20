<script setup lang="ts">
import { J3Button } from "@j3w1/ui";

// The parent sets saving while the save runs; the busy button keeps its width and ignores further clicks.
defineProps<{ saving?: boolean }>();
const emit = defineEmits<{ save: []; preview: []; cancel: []; remove: [] }>();
</script>

<template>
  <J3Button variant="primary" icon="save" :loading="saving" @click="emit('save')">Save changes</J3Button>
  <J3Button variant="secondary" @click="emit('preview')">Preview</J3Button>
  <J3Button variant="tertiary" @click="emit('cancel')">Cancel</J3Button>
  <J3Button variant="danger" icon="trash" @click="emit('remove')">Delete workspace</J3Button>
  <J3Button icon="download" aria-label="Download" />
  <J3Button disabled>Publish</J3Button>
</template>
