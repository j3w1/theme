import { createApp, h } from "vue";
import UI, { J3Provider, J3Timeline } from "../../src/index";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "timeline-harness";

createApp(() => h(J3Provider, null, () => h("div", {
  id: "timeline-canvas",
  style: "padding: 24px; display: grid; gap: 20px; max-width: 720px",
}, [
  h(J3Timeline, {
    id: "tl-done",
    progress: true,
    current: "Verifying",
    items: [{ id: "Published", label: "Published", node: "done" }],
  }),
  h(J3Timeline, {
    id: "tl-current",
    progress: true,
    current: "Verifying",
    items: [{ id: "Verifying", label: "Verifying" }],
  }),
  h(J3Timeline, {
    id: "tl-pending",
    progress: true,
    current: "Verifying",
    items: [{ id: "Notify", label: "Notify", node: "pending" }],
  }),
  h(J3Timeline, {
    id: "tl-meta",
    progress: true,
    current: "review",
    items: [
      { id: "tokens", time: "08:30", label: "Tokens generated", state: "ok", stateLabel: "done", meta: "j3w1 · Mon 11:10" },
      { id: "review", time: "10:00", label: "Components in review", state: "info", stateLabel: "in review", meta: "Ana · Tue 14:20" },
      { id: "release", time: "16:00", label: "Release 5.0.0", state: "idle", stateLabel: "open", meta: "Scheduled · Fri 16:00" },
    ],
  }),
  h(J3Timeline, {
    id: "tl-stepper",
    stepper: true,
    current: "verify",
    items: [
      { id: "pack", label: "Pack" },
      { id: "verify", label: "Verify" },
      { id: "dispatch", label: "Dispatch" },
    ],
  }),
  // Three steps fit and the fourth does not (A377). In Hack they need 274 and 374 px. This page loads no Hack and draws
  // narrower text, so the box is clearly narrower than the gallery's 358 px.
  h("div", { style: "max-width: 310px" }, h(J3Timeline, {
    id: "tl-wrap",
    stepper: true,
    current: "Review",
    items: ["Plan", "Build", "Review", "Ship"].map((id) => ({ id, label: id })),
  })),
  h(J3Timeline, {
    id: "tl-day",
    day: true,
    items: [
      { id: "am", time: "06:00", label: "Morning run", start: 6, end: 12 },
      { id: "pm", time: "14:00", label: "Dispatch window", start: 14, end: 18 },
    ],
  }),
]))).use(UI).mount(target);
