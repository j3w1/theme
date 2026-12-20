<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from "vue";
import J3Button from "./J3Button.vue";
import J3ScrollArea from "./J3ScrollArea.vue";
import { useJ3Config, useSelectable } from "../config";
import { beginCopy, copyHold, useCopyStatus } from "../primitives/copy";
import { copyButtonDefaults, type J3CopyButtonProps, type J3CopyButtonEvents, type J3CopyButtonState } from "../metadata/copy-button";

export type { J3CopyButtonProps, J3CopyButtonState } from "../metadata/copy-button";

const props = withDefaults(defineProps<J3CopyButtonProps>(), copyButtonDefaults);
const emit = defineEmits<J3CopyButtonEvents>();
defineSlots<{}>();
const config = useJ3Config();
const selectable = useSelectable("chrome", () => props.selectable);
const host = useTemplateRef<HTMLElement>("host");
const content = computed(() => String(props.value ?? props.text ?? ""));
const feedback = ref<J3CopyButtonState>();
const shown = computed(() => feedback.value ?? props.state);
const { region, uid, announce } = useCopyStatus();
let timer: ReturnType<typeof setTimeout> | undefined;
let pending: AbortController | undefined;

function show(source: HTMLElement, result: J3CopyButtonState) {
  feedback.value = result;
  announce(source, result === "copied" ? "Copied" : "Copy failed");
  clearTimeout(timer);
  timer = setTimeout(() => { feedback.value = undefined; }, copyHold(source));
}

async function copy() {
  const source = host.value;
  if (!source || props.disabled) return;
  const value = content.value;
  const request = beginCopy(source);
  pending = request;
  let failure: unknown;
  let result: J3CopyButtonState = "copied";
  try {
    await navigator.clipboard.writeText(value);
  } catch (error) {
    failure = error;
    result = "error";
  }
  try {
    if (host.value !== source || !source.isConnected) return;
    if (result === "copied") emit("copy", value);
    else emit("error", failure);
    if (!request.signal.aborted && host.value === source) show(source, result);
  } finally {
    request.abort();
    if (pending === request) pending = undefined;
  }
}

watch(() => props.state, state => {
  if (state === "error" && host.value) show(host.value, state);
});
onBeforeUnmount(() => {
  pending?.abort();
  clearTimeout(timer);
});
</script>

<template>
  <span ref="host" class="j3-copy-button" :data-j3-selectable="String(selectable)"
    :data-j3-motion="config.motion === 'reduce' ? 'reduce' : undefined"
    :class="{
      'j3-copy-button--field': value != null,
      'j3-copy-button--icon': !showLabel,
      'j3-copy-button--result': !!shown,
      'j3-copy-button--copied': shown === 'copied',
      'j3-copy-button--error': shown === 'error',
    }">
    <J3ScrollArea v-if="value != null" horizontal :label="label" :selectable="true">
      <code>{{ content }}</code>
    </J3ScrollArea>
    <J3Button variant="tertiary" :disabled="disabled" :aria-label="label" :selectable="selectable"
      :icon="shown === 'copied' ? 'check' : shown === 'error' ? 'close' : 'copy'" @click="copy">
      <template v-if="showLabel" #default><span class="j3-copy-button-label">{{ label }}</span></template>
    </J3Button>
    <Teleport v-if="region.owners[0] === uid && region.target" :to="region.target">
      <div class="j3-copy-button-live" role="status" aria-live="polite" aria-atomic="true">{{ region.message }}</div>
    </Teleport>
  </span>
</template>
