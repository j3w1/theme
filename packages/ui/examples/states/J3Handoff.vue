<script setup lang="ts">
import {
  J3Handoff,
  J3Stack,
  type J3HandoffStage,
  type J3HandoffStep,
} from "@j3w1/ui";

const stages: readonly J3HandoffStage[] = [
  { id: "intake", label: "Intake", role: "Triage", state: "ok", time: "10:00" },
  { id: "build", label: "Builder", state: "working" },
  { id: "verify", label: "Verifier" },
];

const handoffs: readonly J3HandoffStep[] = [
  {
    id: "step-1",
    from: "intake",
    to: "build",
    time: "10:02",
    items: [
      { label: "Issue scope", status: "passed", value: "Handoff relay" },
      { label: "Unverified screenshot", status: "dropped", reason: "Stale commit" },
      { label: "Reduced motion check", status: "flagged", value: "Required", reason: "Verify static connector" },
    ],
  },
  {
    id: "step-2",
    from: "build",
    to: "verify",
    items: [],
  },
];
</script>

<template>
  <J3Stack>
    <J3Handoff
      label="Relay with dropped and unrecorded fields"
      :stages="stages"
      :handoffs="handoffs"
      model-value="step-1"
    />
    <J3Handoff
      label="Table fallback"
      :stages="stages"
      :handoffs="handoffs"
      view="table"
    />
    <J3Handoff
      label="Empty handoff"
      :stages="[]"
      :handoffs="[]"
    />
  </J3Stack>
</template>
