<script setup lang="ts">
import { ref } from "vue";
import { J3Icon, J3List, J3ListRow } from "@j3w1/ui";

interface ProfileItem {
  id: string;
  label: string;
  meta?: string;
  locked?: boolean;
}

const profiles = ref<ProfileItem[]>([
  { id: "default", label: "default", meta: "the profile in use" },
  { id: "extended", label: "extended", meta: "two more colours" },
  { id: "high-contrast", label: "high-contrast" },
  { id: "print", label: "print", locked: true },
]);
const selected = ref("default");
</script>

<template>
  <J3List
    :items="profiles"
    sortable
    style="max-width: 340px"
    @update:items="(next) => { profiles = next as ProfileItem[]; }"
  >
    <template #item="{ item }">
      <J3ListRow
        :title="(item as ProfileItem).label"
        :meta="(item as ProfileItem).meta"
        interactive
        :disabled="Boolean((item as ProfileItem).locked)"
        :active="selected === (item as ProfileItem).label"
        @activate="selected = (item as ProfileItem).label"
      >
        <template #leading>
          <J3Icon :name="(item as ProfileItem).locked ? 'lock' : 'file'" />
        </template>
      </J3ListRow>
    </template>
  </J3List>
</template>
