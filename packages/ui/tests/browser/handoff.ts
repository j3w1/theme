import { createApp, h, ref } from "vue";
import UI, {
  J3Handoff,
  J3Provider,
  type J3HandoffSelection,
  type J3HandoffStage,
  type J3HandoffStep,
  type J3HandoffViewMode,
} from "../../src/index";

const stages: readonly J3HandoffStage[] = [
  { id: "lead", label: "Lead", role: "Planner", state: "ok", time: "14:00" },
  { id: "builder", label: "Builder", role: "Implementer", state: "ok", time: "14:08" },
  { id: "reviewer", label: "Reviewer", role: "Verifier", state: "working", time: "14:14" },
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
      { id: "chat", label: "Earlier brainstorm notes", status: "dropped", value: "12 lines", reason: "Trimmed at context cap", kind: "context" },
    ],
  },
  {
    id: "h2",
    from: "builder",
    to: "reviewer",
    label: "Review candidate",
    time: "14:10",
    live: true,
    items: [
      { id: "diff", label: "Committed diff", status: "passed", value: "8 files", kind: "git" },
      { id: "bench", label: "Scratch benchmark", status: "dropped", reason: "Not attached to review packet" },
      { id: "budget", label: "Gzip size budget", status: "flagged", value: "21.4 KiB", reason: "Tighten after CI measurement", kind: "check" },
    ],
  },
  {
    id: "h3",
    from: "reviewer",
    to: "merger",
    label: "Merge verdict",
    items: [
      { id: "verdict", label: "Review sign-off", status: "flagged", reason: "Awaiting final check" },
    ],
  },
];

const mountRoot = document.createElement("main");
mountRoot.id = "handoff-fixture";
mountRoot.style.padding = "16px";
mountRoot.style.display = "flex";
mountRoot.style.flexDirection = "column";
mountRoot.style.gap = "24px";
document.body.appendChild(mountRoot);

createApp({
  setup() {
    const selected = ref<string | number | null>("h2");
    const view = ref<J3HandoffViewMode>("relay");
    const lastSelection = ref<string>("none");

    return () =>
      h(J3Provider, null, () => [
        h("div", { id: "handoff-main" }, [
          h(J3Handoff, {
            label: "Release relay",
            stages,
            handoffs,
            modelValue: selected.value,
            view: view.value,
            "onUpdate:modelValue": (val: string | number | null) => {
              selected.value = val;
            },
            "onUpdate:view": (val: J3HandoffViewMode) => {
              view.value = val;
            },
            onSelect: (sel: J3HandoffSelection) => {
              lastSelection.value = `${sel.kind}:${String(sel.id)}`;
            },
          }),
          h("output", { id: "handoff-last-selection" }, lastSelection.value),
        ]),
        h("div", { id: "handoff-empty" }, [
          h(J3Handoff, {
            label: "Empty relay",
            stages: [],
            handoffs: [],
          }),
        ]),
        h("div", { id: "handoff-reduced-provider" }, [
          h(J3Provider, { motion: "reduce" }, () =>
            h(J3Handoff, {
              label: "Provider reduced relay",
              stages,
              handoffs,
            }),
          ),
        ]),
      ]);
  },
})
  .use(UI)
  .mount(mountRoot);
