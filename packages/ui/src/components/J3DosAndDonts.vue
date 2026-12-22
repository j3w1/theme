<script setup lang="ts">
import { computed, inject, provide } from "vue";
import { J3_CONFIG_KEY, resolveConfig, selectionKey, useJ3Config, useSelectable, type J3Selectable } from "../config";
import { dosAndDontsDefaults, type J3DosAndDontsProps } from "../metadata/docs-kit";
import J3Prose from "./J3Prose.vue";

defineOptions({ name: "J3DosAndDonts" });

export type { J3DosAndDontsProps } from "../metadata/docs-kit";

const props = withDefaults(defineProps<J3DosAndDontsProps>(), dosAndDontsDefaults);

const parentConfig = useJ3Config();
const parentSelection = inject(selectionKey, null);
const scopedSelection = computed<J3Selectable | undefined>(() => props.selectable ?? parentSelection?.value);
provide(selectionKey, scopedSelection);
provide(
  J3_CONFIG_KEY,
  computed(() =>
    props.selectable === undefined
      ? parentConfig.value
      : resolveConfig(parentConfig.value, { selectable: props.selectable }),
  ),
);
const resolvedSelectable = useSelectable("content", () => props.selectable);
</script>

<template>
  <J3Prose
    as="div"
    class="j3-dos-and-donts"
    data-j3-cmp="J3DosAndDonts"
    :data-j3-selectable="String(resolvedSelectable)"
    :selectable="resolvedSelectable"
  >
    <div class="j3-dos-and-donts-card j3-dos-and-donts-do">
      <strong class="j3-dos-and-donts-heading">✓ Do</strong>
      <p class="j3-dos-and-donts-copy">{{ good }}</p>
    </div>
    <div class="j3-dos-and-donts-card j3-dos-and-donts-dont">
      <strong class="j3-dos-and-donts-heading">× Don’t</strong>
      <p class="j3-dos-and-donts-copy">{{ bad }}</p>
    </div>
  </J3Prose>
</template>
