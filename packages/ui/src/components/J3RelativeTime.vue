<script lang="ts">
// One development warning per unknown zone or locale, however many times show it.
const warned = new Set<string>();
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, warn, watch } from "vue";
import { useJ3Config, useSelectable } from "../config";
import J3Tooltip from "./J3Tooltip.vue";
import {
  RELATIVE_TIME_REFRESH, knownLocale, knownZone, relativeAbsolute, relativeInstant, relativeLabel, relativeTimeDefaults, relativeTip, relativeZone,
  relativeZoneFree, type J3RelativeTimeProps,
} from "../metadata/text";

export type { J3RelativeTimeProps } from "../metadata/text";

const props = withDefaults(defineProps<J3RelativeTimeProps>(), relativeTimeDefaults);
const config = useJ3Config();
const selectable = useSelectable("content", () => props.selectable);
// The provider's zone when Intl knows it; otherwise undefined, the reader's own zone (ruling A22).
const zone = computed(() => relativeZone(config.value.timeZone));
const locale = computed(() => config.value.locale);
watch(() => config.value.timeZone, given => {
  if (!given || knownZone(given) || warned.has(given)) return;
  warned.add(given);
  warn(`J3RelativeTime: the provider timeZone "${given}" is not a time zone Intl knows, so times are shown in the reader's own zone.`);
}, { immediate: true });
watch(locale, given => {
  if (!given || knownLocale(given) || warned.has(`locale:${given}`)) return;
  warned.add(`locale:${given}`);
  warn(`J3RelativeTime: the provider locale "${given}" is not a language tag Intl accepts, so times are shown in English.`);
}, { immediate: true });
const date = computed(() => relativeInstant(props.time));
// The clock and the reader's zone are read only once mounted. The server and the hydrating client both render the
// absolute time, in the provider's zone or, with none, in UTC marked UTC, which depend on nothing but the time prop,
// the zone and the locale, so they always agree; the relative label follows on mount. While mounted with a valid time
// it reads the clock again every 30 s; the timer stops on unmount.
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

const first = computed(() => {
  const value = date.value;
  if (!value) return "";
  return zone.value ? relativeAbsolute(value, zone.value, locale.value) : relativeZoneFree(value, locale.value);
});
const label = computed(() => date.value && now.value !== null ? relativeLabel(date.value, now.value, zone.value, locale.value) : first.value);
const tip = computed(() => date.value && now.value !== null ? relativeTip(date.value, now.value, zone.value, locale.value) : first.value);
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
