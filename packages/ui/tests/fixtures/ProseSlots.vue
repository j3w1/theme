<script setup lang="ts">
// Slot content as an application writes it, compiled by Vue (review a20 of #516).
import { h } from "vue";
import J3Prose from "../../src/components/J3Prose.vue";

defineProps<{ items: { id: number; text: string }[]; isNew: boolean; label: string }>();
const Label = () => h("span", "Component label");
const PhotoLink = () => h("a", { id: "component-photo", href: "/photo", target: "_blank" }, [
  h("span", { "aria-hidden": "true" }, "★"), h("img", { alt: "Installation guide" }),
]);
</script>

<template>
  <div>
    <J3Prose v-for="item in items" :key="item.id" class="item"><p>{{ item.text }}</p></J3Prose>
    <J3Prose id="links">
      <p>See <a id="conditional" href="/guide">Guide<!-- edition --><em v-if="isNew"> new</em></a>.</p>
      <p><a id="v-text" href="/x" v-text="label" /></p>
      <p><a id="component-label" href="/y"><Label /></a></p>
      <p><a id="install"></a>Install</p>
      <p><a id="photo" href="/photo" target="_blank"><span aria-hidden="true">★</span><img alt="Installation guide"></a> now</p>
      <p><PhotoLink /></p>
    </J3Prose>
  </div>
</template>
