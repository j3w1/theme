import { createApp, h, ref } from "vue";
import UI, { J3Provider, J3TextViewer } from "../../src/index";

const TEXT = [
  "SUPPLIER PAYMENT INSTRUCTION · CASE HL-2026-14",
  "Supplier: Tallowbox Packaging Co (contact: R. Chen)",
  "",
  "    indented: Amount due $4,320.50 USD",
  `Reference ${"HL2026".repeat(60)}`,
  ...Array.from({ length: 20 }, (_, index) => `${index + 1}. Verification entry`),
].join("\n");

const state = window as unknown as { setViewer: (props: Record<string, unknown>) => void; longText: (lines: number) => string };
const viewer = ref<Record<string, unknown>>({ title: "payment-instruction.txt", text: TEXT });
state.setViewer = (props) => { viewer.value = props; };
// Every fifth line wraps, so the drawn heights differ from one line to the next.
state.longText = lines => Array.from({ length: lines }, (_, index) =>
  `Line ${index + 1}${index % 5 === 4 ? ` ${"wraps over several rows ".repeat(14)}` : ""}`).join("\n");

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "text-viewer-fixture";

createApp(() => h(J3Provider, null, () => h("div", { style: "display: grid; gap: 12px; padding: 12px" }, [
  h("button", { id: "before", type: "button" }, "Before"),
  h(J3TextViewer, { id: "viewer", ...viewer.value }),
  h("button", { id: "after", type: "button" }, "After"),
  h(J3TextViewer, { id: "loading", loading: true, style: "height: 200px" }),
  h(J3TextViewer, { id: "empty", title: "empty.txt", text: "", style: "height: 200px" }),
  h(J3TextViewer, { id: "error", error: "Unable to load text file.", style: "height: 200px" }),
]))).use(UI).mount(target);
