<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import {
  J3AgentGraph,
  J3Button,
  J3Cluster,
  J3Stack,
  J3Text,
  type J3AgentGraphAgent,
  type J3AgentGraphCall,
  type J3AgentGraphMethods,
  type J3AgentGraphTool,
} from "@j3w1/ui";

const graph = useTemplateRef<J3AgentGraphMethods>("graph");
const selected = ref<string | undefined>("lead");
const note = ref("Click Pulse call or Pulse answer to trace live tool traffic.");

const agents: J3AgentGraphAgent[] = [
  { id: "director", name: "Director", role: "Director", model: "opus-5-5", state: "working", updatedAt: "16:18" },
  { id: "lead", name: "Theme lead", role: "Lead", model: "opus-5-5", state: "working", parentId: "director", updatedAt: "16:17" },
  { id: "coord", name: "#1184 Graph", role: "Coordinator", model: "gemini-4-neon", state: "needs-you", parentId: "director", updatedAt: "16:16", attentionReason: "Approve visual review" },
  { id: "scout", name: "Browser scout", role: "Scout", state: "failed", parentId: "director", attentionReason: "Timeout on 412 px capture" },
];

const tools: J3AgentGraphTool[] = [
  { id: "git", name: "Git CLI", kind: "cli", state: "ok", endpoint: "local" },
  { id: "browser", name: "Chromium", kind: "browser", state: "failed", endpoint: "ci-runner" },
  { id: "github", name: "GitHub API", kind: "api", state: "working", endpoint: "api.github.com" },
];

const calls: J3AgentGraphCall[] = [
  { id: "c-lead-git", agentId: "lead", toolId: "git", label: "diff", direction: "call", state: "calling", durationMs: 42, timestamp: "16:17" },
  { id: "c-lead-gh", agentId: "lead", toolId: "github", label: "PR checks", direction: "answer", state: "answering", durationMs: 185, timestamp: "16:18" },
  { id: "c-coord-gh", agentId: "coord", toolId: "github", label: "review card", direction: "call", state: "needs-you", timestamp: "16:16" },
  { id: "c-scout-br", agentId: "scout", toolId: "browser", label: "screenshot", direction: "call", state: "failed", durationMs: 30000 },
];

function sendPulse(direction: "call" | "answer"): void {
  const sent = graph.value?.pulseCall("c-lead-git", {
    direction,
    state: direction === "answer" ? "answering" : "calling",
  });
  note.value = sent ? `Sent ${direction} pulse on Git CLI.` : "Reduced motion active; edges stay steady.";
}
</script>

<template>
  <J3Stack>
    <J3AgentGraph
      ref="graph"
      v-model="selected"
      :agents="agents"
      :tools="tools"
      :calls="calls"
      :height="440"
    />
    <J3Cluster>
      <J3Button size="sm" @click="sendPulse('call')">Pulse call</J3Button>
      <J3Button size="sm" @click="sendPulse('answer')">Pulse answer</J3Button>
      <J3Text :text="note" />
    </J3Cluster>
  </J3Stack>
</template>
