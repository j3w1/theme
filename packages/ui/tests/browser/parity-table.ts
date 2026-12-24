import { createApp, h, nextTick } from "vue";
import UI, { J3Button, J3DataTable, J3Provider, J3Status, J3Table, type J3StatusState, type J3TableColumn, type J3TableRow } from "../../src/index";
import { assertParityProps } from "./parity-guard";

// The kit side of tests/parity/j3table.mjs (Analyst A113 / A114); no spec imports it.
// Renders J3Table with the ComponentSample.vue #cell J3Status (size="sm") slot for #example .table-sample
// (static-4 hairlines and zebra-8 zebra stripes) in the measured v1.38 container width.
// For tests/parity/j3datatable.mjs it renders J3DataTable with the #bulk slot of v1.38's main example (A434).
export const parityInputs: readonly string[] = [];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number; scrollWidth?: number; scrollHeight?: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  if (input.component !== "J3Table" && input.component !== "J3DataTable") {
    throw new Error(`parity-table.ts renders J3Table and J3DataTable, not ${input.component}`);
  }
  const props = assertParityProps(input.component, input.props);
  const dataTable = input.component === "J3DataTable";
  // A column named "amount" is drawn by J3Table itself (A450), so that table gets no cell slot.
  const moneyColumn = !dataTable && (input.props.columns as { key: string }[]).some((column) => column.key === "amount");

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() => h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
    h("div", { id: "parity-scroller" }, [
      h("div", { id: "parity-content" }, [
        h("div", { id: "parity-at" }, [
          dataTable ? h(J3DataTable, props, {
            bulk: () => [h(J3Button, { variant: "tertiary" }, () => "Show names"), h("small", { role: "status" })],
          }) : h(J3Table, props, moneyColumn ? {} : {
            cell: ({ column, row, value }: { column: J3TableColumn; row: J3TableRow; value: unknown }) => {
              const key = typeof column === "string" ? column : column.key;
              if (key === "state") {
                return h(J3Status, { size: "sm", state: String(row.state ?? value ?? "idle") as J3StatusState });
              }
              return value == null ? "" : String(value);
            },
          }),
        ]),
      ]),
    ]),
  ])).use(UI).mount(target);

  void nextTick(() => {
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
    Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    const content = document.getElementById("parity-content")!;
    content.style.cssText = "position: relative";
    Object.assign(content.style, {
      width: `${Math.max(0, box.left + box.width, Number.isFinite(box.scrollWidth) ? box.scrollWidth! : 0)}px`,
      height: `${Math.max(0, box.top + box.height, Number.isFinite(box.scrollHeight) ? box.scrollHeight! : 0)}px`,
    });
    const holder = document.getElementById("parity-at")!;
    holder.style.cssText = typeof input.width === "number" ?
      `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px` :
      "position: absolute; display: flex; align-items: flex-start";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
