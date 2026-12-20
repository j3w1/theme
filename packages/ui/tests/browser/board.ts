import { createApp, h, ref } from "vue";
import UI, { J3Board, J3Provider, type J3BoardColumn } from "../../src/index";

const moves = ref<Array<{ id: string; from: number; to: number }>>([]);
(window as unknown as { boardMoves?: typeof moves.value }).boardMoves = moves.value;

const liveColumns = ref<J3BoardColumn[]>([
  { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }, { id: "Q17", label: "Document retries" }] },
  { label: "Building", limit: 2, items: [{ id: "Q08", label: "Batch imports" }, { id: "Q09", label: "Align date filters" }] },
  { label: "Review", limit: 2, items: [{ id: "Q07", label: "Test offline export" }] },
]);

const readonlyColumns: J3BoardColumn[] = [
  { label: "Queue", limit: 4, items: [{ id: "R14", label: "Inspect slow queries" }, { id: "R17", label: "Document retries" }] },
];

const longUnbrokenColumns: J3BoardColumn[] = [
  {
    label: "Superlongunbrokencolumntitlewithoutanyspaces",
    limit: 2,
    items: [
      {
        id: "UNBROKEN-TASK-ID-0123456789ABCDEF",
        label: "Superlongunbrokentasklabelwithoutanyspaces0123456789abcdef",
      },
    ],
  },
  { label: "Done", limit: 2, items: [] },
];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "board-harness";

createApp(() => h(J3Provider, null, () => h("div", {
  id: "board-canvas",
  style: "padding: 24px; display: grid; gap: 24px; max-width: 820px",
}, [
  h(J3Board, {
    id: "board-live",
    label: "Release work",
    columns: liveColumns.value,
    "onUpdate:columns": (next: J3BoardColumn[]) => { liveColumns.value = next; },
    onMove: (payload: { item: { id: string }; from: number; to: number }) => {
      moves.value.push({ id: payload.item.id, from: payload.from, to: payload.to });
    },
  }),
  h(J3Board, {
    id: "board-readonly",
    label: "Read only board",
    columns: readonlyColumns,
    disabled: true,
  }),
  h(J3Board, {
    id: "board-unbroken",
    label: "Unbroken labels board",
    columns: longUnbrokenColumns,
  }),
]))).use(UI).mount(target);
