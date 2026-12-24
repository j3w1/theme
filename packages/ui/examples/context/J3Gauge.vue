<script setup lang="ts">
import { J3Gauge, type J3GaugeItem } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";

const meters: J3GaugeItem[] = [
  { label: "Storage volume", caption: "Under pace", value: 48, max: 100, marker: 70, markerLabel: "Target" },
  { label: "Worker hours", caption: "At pace", value: 71, max: 100, marker: 71, markerLabel: "Now" },
  { label: "API requests", caption: "Ahead of pace", value: 84, max: 100, marker: 71, paceWarning: "API quota running ahead of weekly pace" },
  { label: "Export limit", caption: "Cap reached", value: 100, max: 100, marker: 85 },
];
</script>

<template>
  <ExampleGroup caption="Weekly quota ahead of pace with a &quot;Now&quot; marker &amp; gold warning">
    <J3Gauge
      label="Weekly compute quota"
      caption="Resets Thu 04:00"
      :value="73"
      :max="100"
      :marker="71"
      marker-label="Now · day 5 of 7"
      pace-warning="At this pace it runs out Wed 22:00"
    />
  </ExampleGroup>
  <ExampleGroup caption="Credit used against a cap">
    <J3Gauge
      label="Build credit"
      caption="Resets Thu 04:00"
      :value="22.1"
      :max="500"
      value-text="$22.10 / $500 used"
      :marker="120"
      marker-label="Expected"
    />
  </ExampleGroup>
  <ExampleGroup caption="Stacked meters · under pace, at pace, ahead of pace &amp; 100% danger">
    <J3Gauge :items="meters" />
  </ExampleGroup>
</template>
