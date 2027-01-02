<script setup lang="ts">
import { ref } from "vue";
import {
  J3Handoff,
  type J3HandoffStage,
  type J3HandoffStep,
  type J3HandoffViewMode,
} from "@j3w1/ui";

const selected = ref<string | number | null>("h2");
const view = ref<J3HandoffViewMode>("relay");

const stages: readonly J3HandoffStage[] = [
  { id: "lead", label: "Lead", role: "Planner", state: "ok", time: "14:00" },
  { id: "builder", label: "Builder", role: "Implementer", state: "ok", time: "14:09" },
  { id: "reviewer", label: "Reviewer", role: "Verifier", state: "working", time: "14:15" },
  { id: "merger", label: "Merger", state: "queued" },
];

const handoffs: readonly J3HandoffStep[] = [
  {
    id: "h1",
    from: "lead",
    to: "builder",
    label: "Dispatch brief",
    time: "14:01",
    items: [
      { id: "brief", label: "Acceptance criteria", status: "passed", value: "4 items", kind: "spec" },
      { id: "paths", label: "Target paths", status: "passed", value: "packages/ui/src/", kind: "scope" },
      { id: "chat", label: "Earlier brainstorm notes", status: "dropped", value: "12 lines", reason: "Trimmed to fit dispatch brief", kind: "context" },
    ],
  },
  {
    id: "h2",
    from: "builder",
    to: "reviewer",
    label: "Review candidate",
    time: "14:11",
    live: true,
    items: [
      { id: "diff", label: "Committed diff", status: "passed", value: "8 files", kind: "git" },
      { id: "ci", label: "Hosted CI run", status: "passed", value: "release-gate green", kind: "proof" },
      { id: "local", label: "Scratch benchmark", status: "dropped", reason: "Not attached to review packet", kind: "artifact" },
      { id: "budget", label: "Gzip size budget", status: "flagged", value: "21.4 KiB", reason: "Confirm tight ceiling after first CI measurement", kind: "check" },
    ],
  },
  {
    id: "h3",
    from: "reviewer",
    to: "merger",
    label: "Merge verdict",
    items: [
      { id: "verdict", label: "Review verdict", status: "flagged", reason: "Awaiting final sign-off" },
    ],
  },
];
</script>

<template>
  <J3Handoff
    v-model="selected"
    v-model:view="view"
    label="Release relay"
    :stages="stages"
    :handoffs="handoffs"
  />
</template>
