<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import J3Tooltip from "./J3Tooltip.vue";
import {
  RELATIVE_TIME_REFRESH, RELATIVE_TIME_ZONE, relativeAbsolute, relativeInstant, relativeLabel, relativeTimeDefaults, relativeTip,
  type J3RelativeTimeProps,
} from "../metadata/text";

export type { J3RelativeTimeProps } from "../metadata/text";

const props = withDefaults(defineProps<J3RelativeTimeProps>(), relativeTimeDefaults);
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
const zone = computed(() => config.value.timeZone ?? RELATIVE_TIME_ZONE);
const date = computed(() => relativeInstant(props.time));
// The clock is read only once mounted. The server and the hydrating client both render the absolute time, which
// depends on nothing but the time prop and the zone, so they always agree; the relative label follows on mount.
// While mounted with a valid time it reads the clock again every 30 s; the timer stops on unmount.
const now = ref<number | null>(null);
const mounted = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;
const stop = () => {
  clearInterval(timer);
  timer = undefined;
};
watch(() => mounted.value && date.value !== null, run => {
  stop();
  if (!run) return;
  now.value = Date.now();
  timer = setInterval(() => { now.value = Date.now(); }, RELATIVE_TIME_REFRESH);
});
onMounted(() => { mounted.value = true; });
onBeforeUnmount(() => {
  mounted.value = false;
  stop();
});

const label = computed(() => {
  const value = date.value;
  if (!value) return "";
  return now.value === null ? relativeAbsolute(value, zone.value) : relativeLabel(value, now.value, zone.value);
});
const tip = computed(() => date.value ? relativeTip(date.value, zone.value) : "");
</script>

<template>
  <J3Tooltip
    v-if="date"
    class="j3-relative-time"
    data-j3-cmp="J3RelativeTime"
    :data-j3-selectable="String(selectable)"
    :text="tip"
    :selectable="selectable"
  >
    <time class="j3-relative-time-label" tabindex="0" :datetime="date.toISOString()">{{ label }}</time>
  </J3Tooltip>
  <span
    v-else
    class="j3-relative-time j3-relative-time--unknown"
    data-j3-cmp="J3RelativeTime"
    :data-j3-selectable="String(selectable)"
  >Unknown time</span>
</template>
