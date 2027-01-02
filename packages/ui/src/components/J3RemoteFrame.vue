<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from "vue";
import { useSelectable } from "../config";
import {
  REMOTE_FRAME_QUALITY,
  REMOTE_FRAME_STATES,
  remoteFrameDefaults,
  type J3RemoteFrameEvents,
  type J3RemoteFrameProps,
  type J3RemoteFrameSlots,
} from "../metadata/remote-frame";
import { safeThumbSrc } from "../primitives/document-surface";
import J3Button from "./J3Button.vue";
import J3IconButton from "./J3IconButton.vue";
import J3LoadingIndicator from "./J3LoadingIndicator.vue";
import J3Status from "./J3Status.vue";

export type {
  J3RemoteFrameDevice,
  J3RemoteFrameEvents,
  J3RemoteFrameProps,
  J3RemoteFrameQuality,
  J3RemoteFrameSlots,
  J3RemoteFrameState,
} from "../metadata/remote-frame";

const props = withDefaults(defineProps<J3RemoteFrameProps>(), remoteFrameDefaults);
const emit = defineEmits<J3RemoteFrameEvents>();
defineSlots<J3RemoteFrameSlots>();
const selection = useSelectable("content", () => props.selectable);

const state = computed(() => (Object.hasOwn(REMOTE_FRAME_STATES, props.state) ? props.state : remoteFrameDefaults.state));
const device = computed(() => (props.device === "phone" || props.device === "desktop" ? props.device : "none"));
const live = computed(() => state.value === "connected");
const heading = computed(() => REMOTE_FRAME_STATES[state.value]);

const quality = computed(() =>
  props.quality && Object.hasOwn(REMOTE_FRAME_QUALITY, props.quality) && (live.value || state.value === "paused")
    ? { name: props.quality, ...REMOTE_FRAME_QUALITY[props.quality] }
    : null,
);
const latency = computed(() => (live.value && Number.isFinite(props.latency) ? props.latency! : null));
const lag = computed(() => (latency.value === null ? "" : latency.value < 80 ? "ok" : latency.value < 200 ? "warn" : "danger"));

const image = computed(() => safeThumbSrc(props.src));
const deviceStatus = computed(() => {
  if (!live.value && state.value !== "paused") return [];
  const parts = Array.isArray(props.status) ? props.status : [props.status];
  const texts = parts.slice(0, 2).map((part) => (part == null ? "" : String(part)));
  return texts.some(Boolean) ? texts : [];
});

// The state's own action sits on the screen; the toolbar keeps the controls of a live session.
const card = computed(() => {
  if (state.value === "lost") {
    return { hint: props.reason || "Check the network.", action: "Reconnect", run: () => emit("reconnect") };
  }
  if (state.value === "paused") {
    return { hint: "Remote input is off.", action: "Resume", run: () => emit("reconnect") };
  }
  if (state.value === "disconnected") {
    return { hint: props.reason || "Ready to connect.", action: "Connect", run: () => emit("connect") };
  }
  return null;
});

// Another state replaces the toolbar and the card, so a focused control in them would drop keyboard focus; the next button takes it.
// Connecting has no button, so the focus is owed to the state after it, until something else on the page takes focus.
const root = useTemplateRef<HTMLDivElement>("root");
let owed = false;
watch(state, () => {
  const active = (root.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
  const held = active && root.value?.contains(active) ? active : null;
  if (!held && !owed) return;
  void nextTick(() => {
    // Lost focus falls back to the body of the frame's document, also from a shadow root; anywhere else, the app moved it and keeps it.
    const page = root.value?.ownerDocument;
    if (!page || held?.isConnected || (page.activeElement && page.activeElement !== page.body)) return;
    const next = root.value?.querySelector<HTMLElement>(".j3-remote-frame-action button")
      ?? root.value?.querySelector<HTMLElement>(".j3-remote-frame-tools button:not(:disabled)");
    if (next) return next.focus({ preventScroll: true });
    owed = true;
    page.addEventListener("focusin", () => { owed = false; }, { once: true });
  });
});
</script>

<template>
  <div
    ref="root"
    :class="['j3-remote-frame', `j3-remote-frame--${device}`, `j3-remote-frame--${state}`]"
    :role="label ? 'group' : undefined"
    :aria-label="label || undefined"
    data-j3-cmp="J3RemoteFrame"
    :data-j3-selectable="String(selection)"
  >
    <div class="j3-remote-frame-bar">
      <span class="j3-remote-frame-title">
        <J3Status :state="heading.status" :label="heading.word" :selectable="selectable" />
        <strong v-if="label" class="j3-remote-frame-label">{{ label }}</strong>
      </span>
      <span class="j3-remote-frame-stats">
        <span
          v-if="quality"
          :class="['j3-remote-frame-quality', `j3-remote-frame-quality--${quality.name}`]"
          role="img"
          :aria-label="`Quality ${quality.word}`"
        >
          <span class="j3-remote-frame-bars" aria-hidden="true">
            <i v-for="bar in 4" :key="bar" :class="['j3-remote-frame-signal', { 'j3-remote-frame-signal--on': bar <= quality.bars }]" />
          </span>{{ quality.word }}</span>
        <span v-if="latency !== null" :class="['j3-remote-frame-lag', `j3-remote-frame-lag--${lag}`]">{{ latency }} ms</span>
        <span v-if="live && resolution" class="j3-remote-frame-resolution">{{ resolution }}</span>
      </span>
      <span class="j3-remote-frame-tools">
        <slot name="actions">
          <template v-if="live">
            <J3IconButton icon="keyboard" label="Send keys" @click="emit('keyboard')" />
            <J3IconButton v-if="device === 'phone'" icon="rotate" label="Rotate" @click="emit('rotate')" />
            <J3IconButton icon="fullscreen" label="Full screen" @click="emit('fullscreen')" />
            <J3Button variant="tertiary" @click="emit('pause')">Pause</J3Button>
          </template>
        </slot>
      </span>
    </div>
    <div class="j3-remote-frame-stage">
      <div class="j3-remote-frame-device">
        <span v-if="device === 'phone'" class="j3-remote-frame-notch" aria-hidden="true" />
        <div class="j3-remote-frame-screen">
          <div v-if="deviceStatus.length" class="j3-remote-frame-status">
            <span class="j3-remote-frame-status-start">{{ deviceStatus[0] }}</span>
            <span v-if="deviceStatus[1]" class="j3-remote-frame-status-end">{{ deviceStatus[1] }}</span>
          </div>
          <template v-if="state === 'connected' || state === 'paused' || state === 'lost'">
            <div v-if="$slots.default" class="j3-remote-frame-safe" :inert="!live || undefined"><slot /></div>
            <img v-else-if="image" class="j3-remote-frame-image" :src="image" :alt="label || 'Remote screen'" />
            <span v-else-if="label" class="j3-remote-frame-empty">{{ label }}</span>
          </template>
          <div v-if="$slots.notice" class="j3-remote-frame-notice">
            <slot name="notice" />
          </div>
          <div v-if="state === 'connecting'" class="j3-remote-frame-overlay">
            <J3LoadingIndicator class="j3-remote-frame-wait" :label="step || 'Opening the session'" :selectable="selectable" />
          </div>
          <div v-else-if="card" :key="state" class="j3-remote-frame-overlay" :role="state === 'lost' ? 'alert' : undefined">
            <div class="j3-remote-frame-card">
              <!-- v1.38's 16-unit screen glyph; the view box is its ink plus half the 1.5 px stroke at 32 px. -->
              <svg
                class="j3-remote-frame-glyph"
                viewBox="1.7049180327868854 2.7049180327868854 12.59016393442623 11.09016393442623"
                width="32"
                height="32"
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M2 3h12v8H2zM5.5 13.5h5M8 11v2.5" />
              </svg>
              <div class="j3-remote-frame-copy">
                <strong class="j3-remote-frame-heading">{{ heading.word }}</strong>
                <small class="j3-remote-frame-hint">{{ card.hint }}</small>
              </div>
              <div class="j3-remote-frame-action">
                <J3Button variant="primary" @click="card.run()">{{ card.action }}</J3Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
