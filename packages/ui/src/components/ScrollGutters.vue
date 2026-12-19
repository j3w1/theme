<script setup lang="ts">
import { SCROLL } from "../metadata/scroll-area";
import type { ScrollBar } from "../primitives/scroll-bar";

// Internal: the gutters of one j3w1 bar, drawn by J3ScrollArea and v-j3-scroll.
defineProps<{ bar: ScrollBar }>();
</script>

<template>
  <div
    v-for="track in bar.tracks.value"
    :key="track.key"
    :class="['j3-scroll-area-gutter', {
      'j3-scroll-area-gutter--across': track.across,
      'j3-scroll-area-gutter--shown': bar.shown.value,
      'j3-scroll-area-gutter--expanded': bar.dragging.value === track.key || bar.hot.value === track.key,
    }]"
    aria-hidden="true"
    @pointerenter="bar.hot.value = $event.pointerType === 'touch' ? false : track.key"
    @pointerleave="bar.hot.value = false"
    @pointerdown.self="bar.page($event, track)"
    @wheel="bar.gutterWheel($event, track)"
  >
    <template v-if="!track.short">
      <span v-for="dir in [-1, 1]" :key="dir" :class="['j3-scroll-area-arrow', { 'j3-scroll-area-arrow--end': dir === 1 }]"
        @click="bar.moveBy(track, dir * SCROLL.line)">
        <svg viewBox="0 0 11 9" width="11" height="9" focusable="false">
          <path d="M.8 7.7 5.5 1l4.7 6.7Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round" />
        </svg>
      </span>
    </template>
    <span
      class="j3-scroll-area-thumb"
      :style="track.across ? { width: track.length + 'px', left: track.position + 'px' } : { height: track.length + 'px', top: track.position + 'px' }"
      @pointerdown="bar.startDrag($event, track)"
    />
  </div>
</template>
