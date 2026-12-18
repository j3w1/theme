<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref } from "vue";
import { J3_CONFIG_KEY, useJ3Config, type ResolvedJ3Config } from "../config";
import type { J3ProviderProps, J3ProviderSlots } from "../metadata/provider";

export type { J3ProviderProps } from "../metadata/provider";

// Preserve `undefined` for omitted Boolean-like props so Vue's runtime Boolean
// coercion does not turn omitted `selectable` or `dev` into `false`.
const props = withDefaults(defineProps<J3ProviderProps>(), {
  selectable: undefined,
  motion: undefined,
  locale: undefined,
  dev: undefined,
});
defineSlots<J3ProviderSlots>();
const parent = useJ3Config();

const resolved = computed<ResolvedJ3Config>(() => ({
  selectable: props.selectable ?? parent.value.selectable,
  motion: props.motion ?? parent.value.motion,
  locale: props.locale ?? parent.value.locale,
  dev: props.dev ?? parent.value.dev,
}));

const isWindowInactive = (): boolean =>
  typeof document !== "undefined" && typeof document.hasFocus === "function"
    ? !document.hasFocus()
    : false;

const windowInactive = ref(isWindowInactive());

const handleWindowBlur = () => {
  windowInactive.value = true;
};

const handleWindowFocus = () => {
  windowInactive.value = false;
};

onMounted(() => {
  windowInactive.value = isWindowInactive();
  if (typeof window !== "undefined") {
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
  }
});

onBeforeUnmount(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("blur", handleWindowBlur);
    window.removeEventListener("focus", handleWindowFocus);
  }
});

provide(J3_CONFIG_KEY, resolved);
</script>

<template>
  <div
    class="j3-provider"
    :data-j3-motion="resolved.motion === 'reduce' ? 'reduce' : undefined"
    :data-j3-selectable="String(resolved.selectable)"
    :data-window-inactive="windowInactive ? '' : undefined"
    :lang="resolved.locale"
  >
    <slot />
  </div>
</template>
