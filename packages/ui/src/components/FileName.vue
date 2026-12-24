<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useHeldFocus } from "../primitives/held-focus";
import J3Tooltip from "./J3Tooltip.vue";

const props = defineProps<{ name: string; disabled: boolean }>();
const text = useTemplateRef<HTMLElement>("text");
const display = ref(props.name);
const { held, hold, release } = useHeldFocus();
let observer: ResizeObserver | undefined;

// Like v1.38, shorten in the middle by grapheme (code point on older engines) to preserve the extension.
function fit() {
  display.value = props.name;
  const el = text.value;
  if (!el?.clientWidth) return;
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return;
  context.font = getComputedStyle(el).font;
  const width = el.clientWidth;
  if (context.measureText(props.name).width <= width) return;
  const parts = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter().segment(props.name), item => item.segment)
    : Array.from(props.name);
  const dot = parts.lastIndexOf(".");
  const extension = dot > 0 ? parts.length - dot : 0;
  let low = 1, high = parts.length - 1;
  display.value = "…";
  while (low <= high) {
    const count = Math.floor((low + high) / 2);
    const tail = Math.min(count - 1, Math.max(extension, Math.floor(count * 0.4)));
    const candidate = parts.slice(0, count - tail).join("") + "…" + parts.slice(parts.length - tail).join("");
    if (context.measureText(candidate).width <= width) {
      display.value = candidate;
      low = count + 1;
    } else high = count - 1;
  }
}
watch(() => props.name, fit, { flush: "post" });
onMounted(() => {
  if (text.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(fit);
    observer.observe(text.value);
  }
  document.fonts?.addEventListener("loadingdone", fit);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  document.fonts?.removeEventListener("loadingdone", fit);
});
</script>

<template>
  <J3Tooltip class="j3-file-input-name" :text="display === name ? undefined : name">
    <span ref="text" :tabindex="!disabled && (display !== name || held) ? 0 : undefined"
      @focus="hold" @blur="release"
      :aria-label="display !== name ? name : undefined">{{ display }}</span>
  </J3Tooltip>
</template>
