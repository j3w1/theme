<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, provide, useAttrs, useTemplateRef } from "vue";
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
const attrs = useAttrs();
const root = useTemplateRef<HTMLDivElement>("root");
// Bound as one object: on a served page Vue writes a `:lang` again even when it is the same, and Chromium then restyles
// everything inside. Vue leaves an object's values as served, so onMounted corrects the ones that differ (#941).
const rootAttributes = computed(() => ({
  "data-j3-motion": resolved.value.motion === "reduce" ? "reduce" : undefined,
  "data-j3-selectable": String(resolved.value.selectable),
  lang: resolved.value.locale,
}));
const handleWindowBlur = () => root.value?.toggleAttribute("data-window-inactive", true);
const handleWindowFocus = () => root.value?.removeAttribute("data-window-inactive");

onMounted(() => {
  for (const [name, own] of Object.entries(rootAttributes.value)) {
    const value = name in attrs ? attrs[name] : own;
    if (value == null) root.value?.removeAttribute(name);
    else if (root.value?.getAttribute(name) !== String(value)) root.value?.setAttribute(name, String(value));
  }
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
    ref="root"
    v-bind="rootAttributes"
  >
    <slot />
  </div>
</template>
