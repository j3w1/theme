<script setup lang="ts">
import { ref } from "vue";
import {
  J3AgentGraph,
  type J3AgentGraphAgent,
  type J3AgentGraphCall,
  type J3AgentGraphTool,
} from "@j3w1/ui";

const selected = ref<string | undefined>("lead-2");

const tools: J3AgentGraphTool[] = [
  { id: "tool-git", name: "Git CLI", kind: "cli", state: "ok" },
  { id: "tool-ci", name: "GitHub Actions", kind: "api", state: "working" },
  { id: "tool-browser", name: "Playwright", kind: "browser", state: "failed" },
  { id: "tool-search", name: "Code search", kind: "index", state: "ok" },
  { id: "tool-docs", name: "Docs generator", kind: "cli", state: "ok" },
  { id: "tool-mail", name: "Orca mail", kind: "ipc", state: "ok" },
];

const agents: J3AgentGraphAgent[] = [
  { id: "director", name: "Director", role: "Director", model: "Planner", state: "working", updatedAt: "16:20" },
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `lead-${i + 1}`,
    name: `Lead ${i + 1}`,
    role: "Lead",
    model: "Planner",
    state: (i === 1 ? "needs-you" : "working") as J3AgentGraphAgent["state"],
    parentId: "director",
    updatedAt: "16:19",
    attentionReason: i === 1 ? "Waiting on release decision" : undefined,
  })),
  ...Array.from({ length: 24 }, (_, i) => ({
    id: `worker-${i + 1}`,
    name: `Agent ${i + 1}`,
    role: i % 3 === 0 ? "Scout" : i % 3 === 1 ? "Builder" : "Reviewer",
    model: i % 2 === 0 ? "Fast" : undefined,
    state: (
      i === 20 ? "failed" : i === 23 ? "needs-you" : i % 4 === 0 ? "working" : "idle"
    ) as J3AgentGraphAgent["state"],
    parentId: `lead-${Math.floor(i / 5) + 1 > 5 ? 5 : Math.floor(i / 5) + 1}`,
    updatedAt: i % 5 === 0 ? undefined : "16:18",
    attentionReason:
      i === 20
        ? "Browser check timed out"
        : i === 23
          ? "Confirm scope boundary"
          : undefined,
  })),
];

// Bottom-row agents (worker-19..worker-24) call tools straight down in left-to-right order so connectors never cross.
const calls: J3AgentGraphCall[] = [
  { id: "f-1", agentId: "worker-19", toolId: "tool-git", label: "status", direction: "call", state: "calling", durationMs: 28 },
  { id: "f-2", agentId: "worker-20", toolId: "tool-ci", label: "runs", direction: "answer", state: "answering", durationMs: 210 },
  { id: "f-3", agentId: "worker-21", toolId: "tool-browser", label: "capture", direction: "call", state: "failed", durationMs: 15200 },
  { id: "f-4", agentId: "worker-22", toolId: "tool-search", label: "search", direction: "call", state: "calling", durationMs: 14 },
  { id: "f-5", agentId: "worker-23", toolId: "tool-docs", label: "generate", direction: "answer", state: "answering", durationMs: 840 },
  { id: "f-6", agentId: "worker-24", toolId: "tool-mail", label: "card", direction: "call", state: "needs-you" },
];
</script>

<template>
  <J3AgentGraph
    v-model="selected"
    label="30-agent live fleet"
    :agents="agents"
    :tools="tools"
    :calls="calls"
    :height="540"
  />
</template>
