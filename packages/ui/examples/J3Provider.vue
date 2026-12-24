<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Cluster, J3LoadingIndicator, J3Money, J3Provider, J3Segmented, J3Stack, J3Text } from "@j3w1/ui";

const scope = ref<string | number>("content");
const selectable = computed(() => (scope.value === "chrome" ? false : scope.value === "IDs" ? "all" : true));
</script>

<template>
  <J3Stack>
    <J3Segmented v-model="scope" :items="['chrome', 'content', 'IDs']" label="Selection scope" />
    <J3Provider :selectable="selectable">
      <J3Stack>
        <J3Text :text="scope === 'IDs' ? 'j3w1-ui-5.0.0.tgz' : 'Inherited child subtree · try selecting this text'" />
        <J3Cluster><J3Money :amount="124" /><J3LoadingIndicator label="Updating" /></J3Cluster>
      </J3Stack>
    </J3Provider>
  </J3Stack>
</template>
