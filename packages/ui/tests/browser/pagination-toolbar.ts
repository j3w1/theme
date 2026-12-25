import { createApp, h, ref } from "vue";
import UI, { J3Button, J3Pagination, J3Provider, J3Toolbar } from "../../src/index";

const mountTarget = document.getElementById("app") ?? document.body.appendChild(document.createElement("div"));

createApp({
  setup() {
    const pageFirst = ref(1);
    const pageLast = ref(5);
    const pageLive = ref(1);
    const moreClicks = ref(0);
    const view = ref<string | number>("List");
    const editorTool = ref<string | number>("Undo");
    const busy = ref(false);
    const toolbarBusy = ref(false);
    const selections = ref(0);

    return () =>
      h(J3Provider, null, () =>
        h("main", { id: "pagination-toolbar-fixture", style: "display: grid; gap: 16px; padding: 16px; max-width: 720px" }, [
          h("section", { id: "pg-first-section" }, [
            h(J3Pagination, {
              id: "pg-first",
              pages: 5,
              modelValue: pageFirst.value,
              "onUpdate:modelValue": (next: number) => {
                pageFirst.value = next;
              },
            }),
          ]),
          h("section", { id: "pg-last-section" }, [
            h(J3Pagination, {
              id: "pg-last",
              pages: 5,
              modelValue: pageLast.value,
              "onUpdate:modelValue": (next: number) => {
                pageLast.value = next;
              },
            }),
          ]),
          h("section", { id: "pg-live-section" }, [
            h(J3Pagination, {
              id: "pg-live",
              pages: 6,
              modelValue: pageLive.value,
              "onUpdate:modelValue": (next: number) => {
                pageLive.value = next;
              },
            }),
            h("output", { id: "pg-live-out" }, String(pageLive.value)),
          ]),
          h("section", { id: "pg-more-section" }, [
            h(J3Pagination, {
              id: "pg-more",
              pages: 5,
              modelValue: 2,
              more: true,
              onMore: () => {
                moreClicks.value += 1;
              },
            }),
            h("output", { id: "pg-more-out" }, String(moreClicks.value)),
          ]),
          h("section", { id: "tb-default-section", style: "display: flex; align-items: center; gap: 8px" }, [
            h(J3Toolbar, {
              id: "tb-default",
              label: "Layout",
              items: ["List", "Grid"],
              modelValue: view.value,
              "onUpdate:modelValue": (next: string | number) => {
                view.value = next;
              },
            }),
            h(J3Button, {
              id: "tb-save-btn",
              loading: busy.value,
              onClick: () => {
                busy.value = !busy.value;
              },
            }, () => "Save"),
          ]),
          h("section", { id: "tb-roving-section" }, [
            h(J3Toolbar, {
              id: "tb-roving",
              label: "Editor",
              items: [
                "Undo",
                { label: "Redo", disabled: true },
                "Wrap",
                { label: "Sync", value: "sync", loading: toolbarBusy.value },
              ],
              modelValue: editorTool.value,
              onSelect: () => { selections.value += 1; },
              "onUpdate:modelValue": (next: string | number) => {
                editorTool.value = next;
              },
            }),
            h("button", {
              id: "tb-toggle-busy",
              type: "button",
              onClick: () => {
                toolbarBusy.value = !toolbarBusy.value;
              },
            }, "Toggle toolbar busy"),
            h("output", { id: "tb-selects" }, String(selections.value)),
            h("output", { id: "tb-roving-out" }, String(editorTool.value)),
          ]),
          h("section", { id: "tb-parts-section" }, [
            h(J3Toolbar, { id: "tb-parts", label: "Parts", items: [{ label: "Forms", icon: "search", count: 1200 }] }),
            // One pressed tool: outside a joined row, J3Button gives its icon an ink of its own.
            h(J3Toolbar, { id: "tb-parts-on", label: "Pressed parts", modelValue: "Forms", items: [{ label: "Forms", icon: "search", count: 1200 }] }),
          ]),
        ]),
      );
  },
})
  .use(UI)
  .mount(mountTarget);
