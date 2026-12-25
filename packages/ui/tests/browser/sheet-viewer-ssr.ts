import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Provider, J3SheetViewer, type J3Sheet } from "../../src/index";
import { SHEET_VIEWER_SHEETS as sheets, SHEET_VIEWER_TITLE as title } from "../helpers/sheet-viewer-workbook";

const state = window as unknown as { ssrHtml: string; ssrHydrated: boolean; hydrate: () => void };
const long: J3Sheet[] = [{ name: "Long", columns: ["Ref", "Amount"], rows: Array.from({ length: 1_200 }, (_, i) => [`L-${i + 1}`, i]) }];

const App = {
  setup: () => () => h(J3Provider, null, () => [
    h(J3SheetViewer, { id: "ssr-sheet", title, sheets }),
    h(J3SheetViewer, { id: "ssr-sheet-long", sheets: long }),
    h(J3SheetViewer, { loading: true }),
    h(J3SheetViewer, { error: "Spreadsheet preview failed." }),
    h(J3SheetViewer),
  ]),
};

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "sheet-viewer-ssr";
host.innerHTML = state.ssrHtml = await renderToString(createSSRApp(App).use(UI));
state.hydrate = () => {
  createSSRApp(App).use(UI).mount(host);
  state.ssrHydrated = true;
};
