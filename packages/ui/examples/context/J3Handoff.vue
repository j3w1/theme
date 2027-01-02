<script setup lang="ts">
import { ref } from "vue";
import {
  J3Handoff,
  J3Panel,
  type J3HandoffStage,
  type J3HandoffStep,
} from "@j3w1/ui";

const selected = ref<string | number | null>("h1");

const stages: readonly J3HandoffStage[] = [
  { id: "scout", label: "Scout", role: "Investigator", state: "ok", time: "09:12" },
  { id: "coord", label: "Coordinator", role: "Planner", state: "ok", time: "09:18" },
  { id: "review", label: "Reviewer", role: "Verifier", state: "needs-you" },
];

const handoffs: readonly J3HandoffStep[] = [
  {
    id: "h1",
    from: "scout",
    to: "coord",
    time: "09:15",
    items: [
      { label: "Repro trace", status: "passed", value: "3 failing specs" },
      { label: "Raw console dump", status: "dropped", value: "420 KB", reason: "Summarised before handoff" },
    ],
  },
  {
    id: "h2",
    from: "coord",
    to: "review",
    time: "09:22",
    live: true,
    items: [
      { label: "Fix commit", status: "passed", value: "a1b2c3d" },
      { label: "Narrow viewport check", status: "flagged", value: "412 px", reason: "Verify vertical curve alignment" },
    ],
  },
];
</script>

<template>
  <J3Panel title="Active objective handoffs">
    <J3Handoff
      v-model="selected"
      label="Task relay"
      :stages="stages"
      :handoffs="handoffs"
    />
  </J3Panel>
</template>
