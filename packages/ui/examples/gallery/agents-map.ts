import type { J3GraphGroup, J3GraphLink, J3GraphNode } from "@j3w1/ui";

/** Row-arranged agents map showing shared trunks per parent across two tiers and group frames. */
export const nodes: readonly J3GraphNode[] = [
  // Row 0: top hub
  { id: "director", label: "Director", role: "director", state: "working", time: "16:18", model: "opus-5-5 · med", x: 460, y: 12, width: 240, meta: "13 agents", color: "accent" },

  // Row 1: direct reports split around open center stem (x = 540..620)
  { id: "ch-ord", label: "NP-1124 packing", role: "orders", state: "working", time: "16:05", model: "sonnet-5-5 · med", x: 20, y: 112, width: 245, color: "#ace077" },
  { id: "sc-orca", label: "Orca 1.10 notes", role: "scout", state: "working", time: "16:10", model: "gemini-4-neon · low", x: 295, y: 112, width: 245, color: "text" },
  { id: "ld-shn", label: "web-portal", role: "lead", state: "idle", time: "11:42", model: "gemini-4-neon · med", x: 620, y: 112, width: 245, color: "#ff5e98" },
  { id: "concierge", label: "Concierge", role: "concierge", state: "idle", time: "09:00", model: "gpt-6-luna · low", x: 895, y: 112, width: 245 },

  // Row 2: team leads inside group frames, fed by the same vertical trunk from Director
  { id: "ld-dev", label: "platform-core", role: "lead", state: "working", time: "15:00", model: "opus-5-5 · med", x: 20, y: 236, width: 350, meta: "2 coordinators · 2 working", group: "repo-ld-dev", color: "#07c1b0" },
  { id: "ld-pod", label: "pod", role: "lead", state: "idle", time: "13:40", model: "opus-5-5 · med", x: 405, y: 236, width: 350, meta: "2 agents · 1 working · 1 failed", group: "repo-ld-pod", color: "violet" },
  { id: "an-ren", label: "dev-renovation", role: "analyst", state: "working", time: "15:40", model: "opus-5-5 · high", x: 785, y: 236, width: 355, meta: "2 agents · 1 working · 1 finished", group: "analysts", color: "string" },

  // Row 3: children under each lead via each lead's own shared trunk
  { id: "co-750", label: "#750 Top bar", role: "coordinator", state: "working", time: "15:30", model: "gpt-6.2-sol · med", x: 20, y: 340, width: 165, group: "repo-ld-dev", color: "#07c1b0" },
  { id: "co-745", label: "#745 Flicker", role: "coordinator", state: "working", time: "15:45", model: "gpt-6.2-sol · med", x: 205, y: 340, width: 165, group: "repo-ld-dev", color: "#07c1b0" },
  { id: "co-669", label: "#669 Recovery", role: "coordinator", state: "working", time: "15:55", model: "gpt-6.2-sol · med", x: 405, y: 340, width: 165, group: "repo-ld-pod", color: "violet" },
  { id: "wk-741", label: "Orphan check", role: "reviewer", state: "failed", time: "16:08", model: "gpt-6.2-sol · high", x: 590, y: 340, width: 165, group: "repo-ld-pod", color: "violet" },
  { id: "des-ren", label: "Design previews", role: "designer", state: "working", time: "16:02", model: "fable-5-2 · high", x: 785, y: 340, width: 168, group: "analysts", color: "string" },
  { id: "sc-prov", label: "Provider colours", role: "scout", state: "success", time: "15:56", model: "gemini-4-neon · low", x: 972, y: 340, width: 168, group: "analysts", color: "string" },
];

export const links: readonly J3GraphLink[] = [
  { id: "event-ch-ord", from: "director", to: "ch-ord" },
  { id: "event-sc-orca", from: "director", to: "sc-orca" },
  { id: "event-ld-shn", from: "director", to: "ld-shn" },
  { id: "event-concierge", from: "director", to: "concierge" },
  { id: "event-ld-dev", from: "director", to: "ld-dev" },
  { id: "event-ld-pod", from: "director", to: "ld-pod" },
  { id: "event-an-ren", from: "director", to: "an-ren" },
  { id: "event-co-750", from: "ld-dev", to: "co-750" },
  { id: "event-co-745", from: "ld-dev", to: "co-745" },
  { id: "event-co-669", from: "ld-pod", to: "co-669" },
  { id: "event-wk-741", from: "ld-pod", to: "wk-741", color: "danger", pulse: true, signalColor: "danger" },
  { id: "event-des-ren", from: "an-ren", to: "des-ren" },
  { id: "event-sc-prov", from: "an-ren", to: "sc-prov" },
];

export const groups: readonly J3GraphGroup[] = [
  { id: "repo-ld-dev", label: "platform-core · 3", x: 8, y: 208, width: 374, height: 194, color: "#07c1b0" },
  { id: "repo-ld-pod", label: "pod · 3", x: 393, y: 208, width: 374, height: 194, color: "violet" },
  { id: "analysts", label: "Analysts · 3", x: 773, y: 208, width: 379, height: 194, color: "string" },
];
