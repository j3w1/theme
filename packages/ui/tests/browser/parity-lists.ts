import { createApp, h, nextTick } from "vue";
import UI, { J3ActivityRow, J3Button, J3Icon, J3List, J3ListRow, J3Provider } from "../../src/index";

// Kit fixture for J3List and J3ActivityRow v1.38 parity specs (tests/parity/{j3list,j3activityrow}.mjs).
export const parityInputs: readonly string[] = ["specimen"];

type Box = { x: number; y: number; width: number; height: number; top: number; left: number };
type ParityInput = {
  component: string;
  props: Record<string, unknown>;
  inputs?: { specimen?: string };
  at: { x: number; y: number };
  scroller: Box | null;
  width?: number | null;
};

const input = (window as unknown as { parityInput?: ParityInput }).parityInput;

if (input) {
  const specimen = input.inputs?.specimen;
  const renderComponent = () => {
    if (input.component === "J3List") {
      if (specimen === "active") {
        return h(
          J3List,
          { id: "pl-list-active", items: [{ id: "default", label: "default" }] },
          {
            item: () =>
              h(
                J3ListRow,
                { title: "default", interactive: true, active: true },
                { leading: () => h(J3Icon, { name: "file" }) },
              ),
          },
        );
      }
      if (specimen === "disabled") {
        return h(
          J3List,
          { id: "pl-list-disabled", items: [{ id: "print", label: "print (locked)" }] },
          {
            item: () =>
              h(
                J3ListRow,
                { title: "print (locked)", interactive: true, disabled: true },
                { leading: () => h(J3Icon, { name: "lock" }) },
              ),
          },
        );
      }
      if (specimen === "example-row") {
        const profiles = [
          { id: "default", label: "default", meta: "the profile in use" },
          { id: "extended", label: "extended", meta: "two more colours" },
          { id: "high-contrast", label: "high-contrast" },
          { id: "print", label: "print", locked: true },
        ];
        return h(
          J3List,
          { id: "pl-list-example", style: "max-width: 340px", sortable: true, items: profiles },
          {
            item: ({ item }: { item: unknown }) => {
              const entry = item as (typeof profiles)[number];
              return h(
                J3ListRow,
                {
                  title: entry.label,
                  meta: entry.meta,
                  interactive: true,
                  disabled: Boolean(entry.locked),
                  active: entry.id === "default",
                },
                { leading: () => h(J3Icon, { name: entry.locked ? "lock" : "file" }) },
              );
            },
          },
        );
      }
      throw new Error(`Unknown J3List parity specimen: ${String(specimen)}`);
    }
    if (input.component === "J3ActivityRow") {
      return h(
        J3ActivityRow,
        {
          id: "pl-activity-failed",
          title: "Packing list",
          meta: "Last sync",
          time: "14:25",
          state: "failed",
        },
        {
          actions: () => h(J3Button, null, () => "Retry"),
        },
      );
    }
    throw new Error(`parity-lists.ts renders J3List or J3ActivityRow, not ${input.component}`);
  };

  document.getElementById("app")?.setAttribute("hidden", "");
  const target = document.body.appendChild(document.createElement("section"));
  target.id = "parity";
  target.style.cssText = "position: fixed; inset: 0; margin: 0";
  createApp(() =>
    h(J3Provider, { style: "position: absolute; inset: 0" }, () => [
      h("div", { id: "parity-scroller" }, [
        h("div", { id: "parity-content" }, [
          h("div", { id: "parity-at" }, [renderComponent()]),
        ]),
      ]),
    ]),
  )
    .use(UI)
    .mount(target);

  void nextTick(() => {
    const box = input.scroller ?? { x: 0, y: 0, width: innerWidth, height: innerHeight, top: 0, left: 0 };
    const scroller = document.getElementById("parity-scroller")!;
    scroller.style.cssText = "position: absolute; overflow: auto; scrollbar-width: none";
    Object.assign(scroller.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    const content = document.getElementById("parity-content")!;
    content.style.cssText = "position: relative";
    Object.assign(content.style, { width: `${box.left + box.width}px`, height: `${box.top + box.height}px` });
    const holder = document.getElementById("parity-at")!;
    holder.style.cssText =
      typeof input.width === "number"
        ? `position: absolute; display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; width: ${input.width}px`
        : "position: absolute; display: flex; align-items: flex-start";
    holder.dataset.x = String(input.at.x - box.x + box.left);
    holder.dataset.y = String(input.at.y - box.y + box.top);
    holder.style.left = `${holder.dataset.x}px`;
    holder.style.top = `${holder.dataset.y}px`;
    scroller.scrollTop = box.top;
    scroller.scrollLeft = box.left;
    target.dataset.parityReady = "true";
  });
}
