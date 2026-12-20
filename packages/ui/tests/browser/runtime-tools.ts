import { createApp, h, ref } from "vue";
import UI, {
  J3Diagnostics,
  J3JsonViewer,
  J3LogViewer,
  J3Provider,
  type J3DiagnosticItem,
  type J3JsonSelectPayload,
  type J3LogViewerItem,
} from "../../src/index";

const logItems: J3LogViewerItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  level: (["info", "ok", "warning", "error"] as const)[index % 4],
  text: `19:01:${String(12 + index).padStart(2, "0")}  ${["Read design tokens", "Finished rendering", "Source unavailable", "Missing metadata"][index % 4]}`,
}));

const diagItems: J3DiagnosticItem[] = [
  { id: "e1", state: "error", message: "Missing label", file: "App.vue", line: 12 },
  { id: "w1", state: "warning", message: "Unused role", file: "Theme.vue", line: 8, column: 4 },
  { id: "i1", state: "info", message: "Token alias note", file: "tokens.css", line: 3 },
];

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "runtime-tools";
host.style.cssText = "padding: 16px; max-width: 960px; box-sizing: border-box";

createApp({
  setup() {
    const follow = ref(true);
    const lastJson = ref("");
    const lastDiag = ref("");
    return () =>
      h(J3Provider, null, () =>
        h("div", { style: "display: grid; gap: 16px; min-width: 0" }, [
          h(J3LogViewer, {
            id: "log-following",
            items: logItems,
            height: 104,
            follow: follow.value,
            "onUpdate:follow": (next: boolean) => {
              follow.value = next;
            },
          }),
          h(J3LogViewer, {
            id: "log-paused",
            items: logItems,
            height: 104,
            follow: false,
          }),
          h(J3JsonViewer, {
            id: "json-expanded",
            label: "Order",
            value: {
              file: "draft",
              count: 2,
              verified: true,
              notes: null,
              config: { nested: { depth: 3 } },
            },
            expandDepth: 2,
            copyable: true,
            onSelect: (payload: J3JsonSelectPayload) => {
              lastJson.value = `${payload.path}=${JSON.stringify(payload.value)}`;
            },
          }),
          h(J3JsonViewer, {
            id: "json-collapsed",
            label: "Collapsed",
            value: { config: { count: 2 }, name: "ok" },
            expandDepth: 1,
            copyable: true,
          }),
          h("output", { id: "json-selected-out" }, lastJson.value),
          h(J3Diagnostics, {
            id: "diag-populated",
            items: diagItems,
            onSelect: (item: J3DiagnosticItem) => {
              lastDiag.value = `${item.file}:${item.line}`;
            },
          }),
          h(J3Diagnostics, {
            id: "diag-clean",
            items: [],
          }),
          h("output", { id: "diag-selected-out" }, lastDiag.value),
        ]),
      );
  },
}).use(UI).mount(host);
