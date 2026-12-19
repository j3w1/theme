<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, provide, useTemplateRef } from "vue";
import { J3_CONFIG_KEY, useJ3Config, resolveConfig, selectionKey } from "../config";
import type { J3ProviderProps } from "../metadata/provider";

export type { J3ProviderProps } from "../metadata/provider";

// Preserve `undefined` for omitted Boolean-like props so Vue's runtime Boolean
// coercion does not turn omitted `selectable` or `dev` into `false`.
const props = withDefaults(defineProps<J3ProviderProps>(), {
  selectable: undefined,
  motion: undefined,
  locale: undefined,
  dev: undefined,
});
const parent = useJ3Config();
const inheritedSelection = inject(selectionKey, null);
provide(selectionKey, computed(() => props.selectable ?? inheritedSelection?.value));

const resolved = computed(() => resolveConfig(parent.value, props));
const root = useTemplateRef<HTMLDivElement>("root");
const handleWindowBlur = () => root.value?.toggleAttribute("data-window-inactive", true);
const handleWindowFocus = () => root.value?.removeAttribute("data-window-inactive");

onMounted(() => {
  if (document.hasFocus?.() === false) handleWindowBlur();
  window.addEventListener("blur", handleWindowBlur);
  window.addEventListener("focus", handleWindowFocus);
});

onBeforeUnmount(() => {
  window.removeEventListener("blur", handleWindowBlur);
  window.removeEventListener("focus", handleWindowFocus);
});

provide(J3_CONFIG_KEY, resolved);
</script>

<template>
  <div
    class="j3-provider"
    data-j3-cmp="J3Provider"
    :data-j3-motion="resolved.motion === 'reduce' ? 'reduce' : undefined"
    :data-j3-selectable="String(resolved.selectable)"
    ref="root"
    :lang="resolved.locale"
  >
    <slot />
  </div>
</template>
