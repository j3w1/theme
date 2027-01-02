<script setup lang="ts">
import { J3Gauge } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle :min="316">
    <div class="docs-state-unit">
      <small>Under pace</small>
      <div class="docs-state-render">
        <J3Gauge label="Disk storage" caption="Resets monthly" :value="48" :max="100" :marker="70" marker-label="Limit" data-j3-component="J3Gauge" data-j3-state="under-pace" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>At pace</small>
      <div class="docs-state-render">
        <J3Gauge label="Worker quota" caption="Resets Thu 04:00" :value="71" :max="100" :marker="71" marker-label="Now · day 5 of 7" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Ahead of pace · gold ⚠</small>
      <div class="docs-state-render">
        <J3Gauge
          label="Weekly compute"
          caption="Resets Thu 04:00"
          :value="73"
          :max="100"
          :marker="71"
          marker-label="Now · day 5 of 7"
          pace-warning="At this pace it runs out Wed 22:00"
        />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>100% · danger ✕</small>
      <div class="docs-state-render">
        <J3Gauge label="Export cap" caption="Limit reached" :value="100" :max="100" :marker="85" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Tone · ok ✓</small>
      <div class="docs-state-render">
        <J3Gauge label="Disk headroom" caption="Healthy" :value="38" :max="100" tone="ok" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Tone · warn ⚠</small>
      <div class="docs-state-render">
        <J3Gauge label="Queue pressure" caption="Watch level" :value="76" :max="100" tone="warn" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Tone · danger ✕</small>
      <div class="docs-state-render">
        <J3Gauge label="Error budget" caption="Critical" :value="92" :max="100" tone="danger" />
      </div>
    </div>
  </StateGrid>
</template>
