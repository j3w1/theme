<script setup lang="ts">
import { computed } from "vue";
import { useSelectable } from "../config";
import { matchDefaults, matchRuns, type J3MatchProps } from "../metadata/display";

export type { J3MatchProps } from "../metadata/display";

const props = withDefaults(defineProps<J3MatchProps>(), matchDefaults);
const selectable = useSelectable("content", () => props.selectable);
const runs = computed(() => matchRuns(props.text, props.query));
</script>

<template>
  <span class="j3-match-text" data-j3-cmp="J3Match" :data-j3-selectable="String(selectable)"><template
    v-for="(run, index) in runs" :key="index"><mark v-if="run.marked" class="j3-match">{{ run.text }}</mark><template
    v-else>{{ run.text }}</template></template></span>
</template>
