import { createApp, h, ref, type VNode } from "vue";
import UI, { J3Dialog, J3DocumentViewer, J3ImageViewer, J3Provider, J3SheetViewer, J3TextViewer } from "../../src/index";
import { PAGES } from "./document-viewer-pages";

// Each viewer is the last thing in a dialog, so its last control is also the dialog's last.
const picture = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="gray"/></svg>')}`;
const viewers: Record<string, () => VNode> = {
  j3documentviewer: () => h(J3DocumentViewer, { id: "viewer", docId: "doc-w12", title: "Settlement.pdf", pages: PAGES }),
  j3imageviewer: () => h(J3ImageViewer, { id: "viewer", items: [{ title: "Carton lot", src: picture, alt: "Carton lot" }, { title: "Bank slip", src: picture, alt: "Bank slip" }] }),
  j3sheetviewer: () => h(J3SheetViewer, { id: "viewer", title: "Stock.xlsx", sheets: [{ name: "Stock", columns: ["Item", "Units"], rows: [["Cartons", 24], ["Pallets", 6]] }] }),
  longsheet: () => h(J3SheetViewer, { id: "viewer", title: "Ledger.xlsx", sheets: [{ name: "Ledger", columns: ["Item", "Units"], rows: Array.from({ length: 200 }, (_, row) => [`Item ${row + 1}`, row]) }] }),
  j3textviewer: () => h(J3TextViewer, { id: "viewer", title: "notes.txt", text: "Pickup at the north gate" }),
};
const shown = ref("");
Object.assign(window, { openViewer: (name: string) => { shown.value = name; } });

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));

createApp(() =>
  h(J3Provider, null, () =>
    h(J3Dialog, { title: "Attachment", open: Boolean(shown.value), "onUpdate:open": (open: boolean) => { if (!open) shown.value = ""; } }, { default: () => viewers[shown.value]?.() }),
  ),
).use(UI).mount(host);
