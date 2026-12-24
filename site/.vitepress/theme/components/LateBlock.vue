<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";

/* A long copy of what another page holds in full. It is drawn one screen before the reader reaches it, so it does not
   weigh on the page. Until then its place keeps the height, and without JavaScript a link leads to the full page. */
const { height, text, label, href } = defineProps<{
  /** Height in px of the content once it is drawn. */
  height: number;
  /** What a reader without JavaScript sees: a sentence, then the link. */
  text: string;
  label: string;
  href: string;
}>();

const host = useTemplateRef<HTMLElement>("host");
const drawn = ref(false);
// Browsers read the inside of <noscript> as text, so it is set as one string. The empty room goes too.
const without = `<style>.docs-late{min-height:0!important}</style><p>${text} <a href="${href}">${label}</a></p>`;

let watcher: IntersectionObserver | undefined;
const draw = () => {
  drawn.value = true;
  watcher?.disconnect();
  window.removeEventListener("beforeprint", draw);
};

onMounted(() => {
  if (!host.value || typeof IntersectionObserver !== "function") return draw();
  watcher = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) draw();
  }, { root: host.value.closest(".j3-scroll-area-viewport"), rootMargin: "100% 0px" });
  watcher.observe(host.value);
  window.addEventListener("beforeprint", draw);
});
onBeforeUnmount(() => {
  watcher?.disconnect();
  window.removeEventListener("beforeprint", draw);
});
</script>

<template>
  <div ref="host" class="docs-late" :data-docs-late="drawn ? undefined : ''" :style="drawn ? undefined : { minHeight: `${height}px` }">
    <slot v-if="drawn" />
    <noscript v-else v-html="without" />
  </div>
</template>

<style scoped>
.docs-late {
  min-width: 0;
}
</style>
