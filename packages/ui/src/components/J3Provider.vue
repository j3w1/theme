<script setup lang="ts">
import { computed, provide } from "vue";
import { J3_CONFIG_KEY, useJ3Config, type J3Motion, type J3Selectable, type ResolvedJ3Config } from "../config";

export interface J3ProviderProps {
  selectable?: J3Selectable;
  motion?: J3Motion;
  locale?: string;
  dev?: boolean;
}

// Preserve `undefined` for omitted Boolean-like props so Vue's runtime Boolean
// coercion does not turn omitted `selectable` or `dev` into `false`.
const props = withDefaults(defineProps<J3ProviderProps>(), {
  selectable: undefined,
  motion: undefined,
  locale: undefined,
  dev: undefined,
});
const parent = useJ3Config();

const resolved = computed<ResolvedJ3Config>(() => ({
  selectable: props.selectable ?? parent.value.selectable,
  motion: props.motion ?? parent.value.motion,
  locale: props.locale ?? parent.value.locale,
  dev: props.dev ?? parent.value.dev,
}));

provide(J3_CONFIG_KEY, resolved);
</script>

<template>
  <div
    class="j3-provider"
    :data-j3-motion="resolved.motion === 'reduce' ? 'reduce' : undefined"
    :data-j3-selectable="String(resolved.selectable)"
    :lang="resolved.locale"
  >
    <slot />
  </div>
</template>
