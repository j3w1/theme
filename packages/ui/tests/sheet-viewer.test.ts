import { mount, type VueWrapper } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3SheetViewer, type J3Sheet, type J3SheetSelection } from "../src/index";
import { columnLetter, selectionText, sheetGrid, sheetText } from "../src/primitives/sheet";

const goods: J3Sheet = {
  name: "Goods",
  columns: ["SKU", "Name", "Cartons", "Unit (CNY)", "Rate"],
  rows: [
    ["A-1", "Mug", 14, 420, 7.2485],
    ["A-2", "Tray", 10, 615.5, 7.241],
    ["A-3", 'Bracket "L"', 18, null, 7],
  ],
};
const second: J3Sheet = { name: "FX", columns: ["Wire"], rows: [["W12"], ["W14"]] };

const wrappers: VueWrapper[] = [];
function viewer(props: Record<string, unknown> = { sheets: [goods, second] }) {
  const wrapper = mount(J3SheetViewer, { props, global: { plugins: [UI] }, attachTo: document.body });
  wrappers.push(wrapper);
  return wrapper;
}
const selection = (wrapper: VueWrapper) => (wrapper.emitted("select")!.at(-1) as [J3SheetSelection])[0];
const key = (wrapper: VueWrapper, name: string, init: Record<string, unknown> = {}) => wrapper.trigger("keydown", { key: name, ...init });
const cell = (wrapper: VueWrapper, r: number, c: number) => wrapper.get(`tr[data-row="${r}"]`).findAll("td")[c];
const selected = (wrapper: VueWrapper) => wrapper.findAll('td[aria-selected="true"]').map(td => td.text());
async function press(target: { element: Element }, init: PointerEventInit = {}, end = "pointerup") {
  const event = (type: string) => new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: "mouse", ...init });
  target.element.dispatchEvent(event("pointerdown"));
  await nextTick();
  if (end) target.element.dispatchEvent(event(end));
  await nextTick();
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("sheet text", () => {
  it("names columns as a spreadsheet does", () => {
    expect([0, 25, 26, 51, 52, 701, 702].map(columnLetter)).toEqual(["A", "Z", "AA", "AZ", "BA", "ZZ", "AAA"]);
  });

  it("writes tab-separated text, quotes cells that would split and keeps columns aligned", () => {
    const rows = [["a", "b\tc", 3], ["d", 'say "hi"', null], ["line\nbreak", "e", 5]];
    expect(selectionText(rows, [{ top: 0, bottom: 2, left: 0, right: 2 }]))
      .toBe('a\t"b\tc"\t3\nd\t"say ""hi"""\t\n"line\nbreak"\te\t5');
    expect(selectionText(rows, [{ top: 0, bottom: 0, left: 0, right: 0 }, { top: 2, bottom: 2, left: 2, right: 2 }])).toBe("a\n\t\t5");
    // Overlapping blocks copy each cell once.
    expect(selectionText(rows, [{ top: 0, bottom: 0, left: 0, right: 0 }, { top: 0, bottom: 0, left: 0, right: 0 }])).toBe("a");
    expect(sheetText(sheetGrid(second)!)).toBe("Wire\nW12\nW14");
  });
});

describe("sheet decimals", () => {
  it("gives four places to the word rate only, and two to a heading that names a currency", () => {
    const digits = (...columns: string[]) => sheetGrid({ name: "S", columns, rows: [] })!.digits;
    expect(digits("Rate", "Rates", "FX rate", "Rate (CNY)", "fx_rate", "rate2")).toEqual([4, 4, 4, 4, 4, 4]);
    expect(digits("Crates", "Separate", "Operated by")).toEqual([undefined, undefined, undefined]);
    expect(digits("Crates (USD)")).toEqual([2]);
  });
});

describe("J3SheetViewer", () => {
  it("draws the grid with letters, row numbers, right-aligned numbers and the active cell", () => {
    const wrapper = viewer({ title: "Goods.xlsx", sheets: [goods, second] });
    expect(wrapper.attributes()).toMatchObject({ role: "group", tabindex: "0", "aria-label": "Goods.xlsx", "data-j3-cmp": "J3SheetViewer" });
    const table = wrapper.get("table");
    expect(table.attributes()).toMatchObject({ role: "grid", "aria-label": "Goods", "aria-multiselectable": "true" });
    expect(table.findAll("thead th").map(th => th.text())).toEqual(["#", "A SKU", "B Name", "C Cartons", "D Unit (CNY)", "E Rate"]);
    expect(table.findAll("tbody th").map(th => th.text())).toEqual(["1", "2", "3"]);
    expect(table.findAll('tr[data-row="1"] td').map(td => td.text())).toEqual(["A-2", "Tray", "10", "615.50", "7.2410"]);
    expect(cell(wrapper, 2, 3).text()).toBe("—");
    expect(cell(wrapper, 0, 2).classes()).toContain("j3-sheet-viewer-number");
    expect(cell(wrapper, 0, 1).classes()).not.toContain("j3-sheet-viewer-number");
    expect(table.findAll("thead th")[3].classes()).toContain("j3-sheet-viewer-number");
    expect(wrapper.get(".j3-chip").text()).toBe("A1");
    expect(wrapper.get(".j3-sheet-viewer-value").text()).toBe("A-1");
    expect(wrapper.attributes("aria-activedescendant")).toBe(cell(wrapper, 0, 0).attributes("id"));
    expect(wrapper.find('[aria-rowcount]').exists()).toBe(false);
  });

  it("selects by click, Shift, Ctrl or Cmd, heading, row number and corner", async () => {
    const wrapper = viewer();
    await press(cell(wrapper, 0, 2));
    expect(document.activeElement).toBe(wrapper.element);
    expect(selection(wrapper)).toEqual({ sheet: "Goods", row: 0, col: 2, ref: "C1", value: 14, ranges: [{ top: 0, bottom: 0, left: 2, right: 2 }] });
    await press(cell(wrapper, 1, 3), { shiftKey: true });
    expect(selected(wrapper)).toEqual(["14", "420.00", "10", "615.50"]);
    expect(wrapper.get(".j3-sheet-viewer-summary").text()).toBe("Count 4Sum 1,059.5Average 264.88");
    await press(cell(wrapper, 2, 0), { ctrlKey: true });
    expect(selection(wrapper).ranges).toHaveLength(2);
    expect(selected(wrapper)).toHaveLength(5);
    await press(cell(wrapper, 2, 1), { metaKey: true });
    expect(selection(wrapper).ranges).toHaveLength(3);
    await press(wrapper.findAll("thead th")[2]);
    expect(selected(wrapper)).toEqual(["Mug", "Tray", 'Bracket "L"']);
    await press(wrapper.findAll("tbody th")[1]);
    expect(selected(wrapper)).toEqual(["A-2", "Tray", "10", "615.50", "7.2410"]);
    await press(wrapper.findAll("thead th")[0]);
    expect(selected(wrapper)).toHaveLength(15);
    await press(cell(wrapper, 0, 0), { button: 2 });
    expect(selected(wrapper)).toHaveLength(15);
  });

  it("follows the one table look: lines under 6 rows, stripes on every second row from 6 (decision 195)", () => {
    const rows = (count: number) => Array.from({ length: count }, (_, i) => [`R${i + 1}`]);
    const look = (count: number) => {
      const wrapper = viewer({ sheets: [{ name: "S", columns: ["A"], rows: rows(count) }] });
      return [
        wrapper.get("table").classes("j3-sheet-viewer-table--lines"),
        wrapper.findAll(".j3-sheet-viewer-row--zebra").map(row => Number(row.attributes("data-row"))),
      ];
    };
    expect(look(5)).toEqual([true, []]);
    expect(look(6)).toEqual([false, [1, 3, 5]]);
    expect(look(400)[1]).toSatisfy((striped: number[]) => striped.length > 2 && striped.every(row => row % 2 === 1));
  });

  it("puts the selection back when a drag is cancelled", async () => {
    const wrapper = viewer();
    await press(cell(wrapper, 1, 1), {}, "pointercancel");
    expect(wrapper.emitted("select")).toBeUndefined();
    expect(selected(wrapper)).toEqual(["A-1"]);
  });

  it("copies the selection on show after a key and then a cancelled press", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", Object.create(navigator, { clipboard: { value: { writeText }, configurable: true } }));
    try {
      const wrapper = viewer();
      await press(cell(wrapper, 1, 1), {}, "");
      await key(wrapper, "ArrowRight");
      expect(selection(wrapper).ref).toBe("C2");
      cell(wrapper, 1, 1).element.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1 }));
      await nextTick();
      await key(wrapper, "c", { ctrlKey: true });
      // The key finished a selection, so cancelling the press keeps it: shown, reported and copied alike.
      expect(writeText.mock.lastCall).toEqual(selected(wrapper));
      expect(selected(wrapper)).toEqual(["10"]);
      expect(wrapper.get(".j3-chip").text()).toBe(selection(wrapper).ref);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("returns to A1 when a cancelled press would put back cells the sheet no longer has", async () => {
    const wrapper = viewer();
    await press(cell(wrapper, 2, 1));
    await press(cell(wrapper, 0, 0), {}, "");
    // The pressed cell still fits, so the press goes on; the selection before it does not.
    await wrapper.setProps({ sheets: [{ ...goods, rows: goods.rows.slice(0, 1) }, second] });
    cell(wrapper, 0, 0).element.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1 }));
    await nextTick();
    expect(wrapper.get(".j3-chip").text()).toBe("A1");
    expect(selected(wrapper)).toEqual(["A-1"]);
    expect(wrapper.get(".j3-sheet-viewer-value").text()).toBe("A-1");
  });

  it("ends a press when loading takes the grid away, so later presses still select", async () => {
    const wrapper = viewer();
    await press(cell(wrapper, 0, 0), {}, "");
    await wrapper.setProps({ loading: true });
    await wrapper.setProps({ loading: false });
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    document.body.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(false);
    await press(cell(wrapper, 1, 1));
    expect(selection(wrapper)).toMatchObject({ ref: "B2", value: "Tray" });
    expect(selected(wrapper)).toEqual(["Tray"]);
  });

  it("ignores a second finger, so a pinch puts the first selection back", async () => {
    const wrapper = viewer();
    await press(cell(wrapper, 2, 1));
    const count = wrapper.emitted("select")!.length;
    const touch = (target: { element: Element }, type: string, pointerId: number) =>
      target.element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId, pointerType: "touch" }));
    touch(cell(wrapper, 0, 0), "pointerdown", 5);
    touch(cell(wrapper, 1, 0), "pointerdown", 6);
    touch(cell(wrapper, 0, 0), "pointercancel", 5);
    touch(cell(wrapper, 1, 0), "pointercancel", 6);
    await nextTick();
    expect(wrapper.get(".j3-chip").text()).toBe("B3");
    expect(selected(wrapper)).toEqual(['Bracket "L"']);
    expect(wrapper.emitted("select")).toHaveLength(count);
    await press(cell(wrapper, 0, 1));
    expect(selection(wrapper).ref).toBe("B1");
  });

  it("moves with spreadsheet keys and extends with Shift", async () => {
    const wrapper = viewer();
    const at = async (name: string, init = {}) => { await key(wrapper, name, init); return selection(wrapper).ref; };
    expect(await at("ArrowRight")).toBe("B1");
    expect(await at("ArrowDown")).toBe("B2");
    expect(await at("End")).toBe("E2");
    expect(await at("Tab")).toBe("A3");
    expect(await at("Tab", { shiftKey: true })).toBe("E2");
    expect(await at("Home")).toBe("A2");
    expect(await at("Enter")).toBe("A3");
    expect(await at("Enter", { shiftKey: true })).toBe("A2");
    expect(await at("ArrowRight", { ctrlKey: true })).toBe("E2");
    expect(await at("ArrowUp", { metaKey: true })).toBe("E1");
    expect(await at("End", { ctrlKey: true })).toBe("E3");
    expect(await at("ArrowDown")).toBe("E3");
    expect(await at("Home", { ctrlKey: true })).toBe("A1");
    expect(await at("End", { ctrlKey: true, shiftKey: true })).toBe("E3");
    expect(selected(wrapper)).toHaveLength(15);
    expect(await at("Escape")).toBe("E3");
    expect(selected(wrapper)).toHaveLength(1);
    await key(wrapper, "a", { ctrlKey: true });
    expect(selected(wrapper)).toHaveLength(15);
  });

  it("leaves the grid with Tab past the last cell, or with Escape then Tab, and ignores Alt", async () => {
    const wrapper = viewer({ sheets: [second] });
    const prevented = (name: string, init = {}) => {
      const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
      wrapper.element.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(prevented("Tab", { shiftKey: true })).toBe(false);
    expect(prevented("ArrowLeft", { altKey: true })).toBe(false);
    expect(prevented("Tab")).toBe(true);
    expect(prevented("Tab")).toBe(false);
    expect(prevented("Home", { ctrlKey: true })).toBe(true);
    // One cell: Escape stays with the page.
    expect(prevented("Escape")).toBe(false);
    expect(prevented("Tab")).toBe(false);
    expect(prevented("Tab")).toBe(true);
  });

  it("copies the finished selection with Ctrl or Cmd+C and with its button, and the whole sheet", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", Object.create(navigator, { clipboard: { value: { writeText }, configurable: true } }));
    try {
      const wrapper = viewer();
      await key(wrapper, "ArrowRight", { shiftKey: true });
      await key(wrapper, "ArrowDown", { shiftKey: true });
      await key(wrapper, "c", { ctrlKey: true });
      expect(writeText).toHaveBeenLastCalledWith("A-1\tMug\nA-2\tTray");
      const [selectionButton, sheetButton] = wrapper.findAll(".j3-copy-button button");
      expect(sheetButton.text()).toBe("Copy sheet");
      await sheetButton.trigger("click");
      expect(writeText).toHaveBeenLastCalledWith('SKU\tName\tCartons\tUnit (CNY)\tRate\nA-1\tMug\t14\t420\t7.2485\nA-2\tTray\t10\t615.5\t7.241\nA-3\t"Bracket ""L"""\t18\t\t7');
      expect(selectionButton.text()).toBe("Copy selection");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("toggles full screen with F and its button, and Escape leaves it before touching the selection", async () => {
    const wrapper = viewer();
    await key(wrapper, "f", { ctrlKey: true });
    expect(wrapper.classes()).not.toContain("j3-sheet-viewer--full");
    await key(wrapper, "f");
    expect(wrapper.classes()).toContain("j3-sheet-viewer--full");
    expect(wrapper.get(".j3-sheet-viewer-full").attributes("aria-pressed")).toBe("true");
    expect(wrapper.get(".j3-sheet-viewer-full").text()).toBe("Exit");
    await key(wrapper, "a", { ctrlKey: true });
    await key(wrapper, "Escape");
    expect(wrapper.classes()).not.toContain("j3-sheet-viewer--full");
    expect(selected(wrapper)).toHaveLength(15);
    await wrapper.get(".j3-sheet-viewer-full").trigger("click");
    expect(wrapper.classes()).toContain("j3-sheet-viewer--full");
  });

  it.each([{ loading: true }, { error: "The file could not be read." }])("stays out of full screen after %o", async (state) => {
    const wrapper = viewer();
    await key(wrapper, "f");
    expect(wrapper.classes()).toContain("j3-sheet-viewer--full");
    await wrapper.setProps(state);
    await wrapper.setProps({ loading: false, error: undefined });
    expect(wrapper.find('tr[data-row="0"]').exists()).toBe(true);
    expect(wrapper.classes()).not.toContain("j3-sheet-viewer--full");
  });

  const help = (wrapper: VueWrapper) => wrapper.get<HTMLDialogElement>("dialog.j3-shortcuts-dialog");
  const send = async (target: Element, name: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await nextTick();
    return event.defaultPrevented;
  };

  it("opens the shortcuts sheet from its button and with ?, and closes it with ? and Close", async () => {
    const wrapper = viewer();
    const button = wrapper.get<HTMLElement>("button.j3-sheet-viewer-help");
    expect(button.text()).toBe("?");
    expect(button.attributes()).toMatchObject({ "aria-label": "Keyboard shortcuts", "aria-haspopup": "dialog", "aria-keyshortcuts": "?" });
    expect(help(wrapper).find(".j3-dialog-content").exists()).toBe(false);
    button.element.focus();
    await button.trigger("click");
    await vi.waitFor(() => expect(help(wrapper).element.contains(document.activeElement)).toBe(true));
    expect(help(wrapper).findAll(".j3-shortcuts-dialog-row").map(row => [
      row.get(".j3-shortcuts-dialog-label").text(), ...row.findAll("kbd").map(item => item.text()),
    ])).toEqual([
      ["Move cell selection", "↑", "↓", "←", "→"], ["Extend a selection", "Shift", "→"], ["Move across or down", "Tab", "Enter"],
      ["Select all cells", "Ctrl", "A"], ["Copy selection as TSV", "Ctrl", "C"], ["Toggle full screen", "F"], ["Show keyboard shortcuts", "?"],
    ]);
    expect(await send(document.activeElement!, "?")).toBe(true);
    await vi.waitFor(() => expect(help(wrapper).element.open).toBe(false));
    expect(document.activeElement).toBe(button.element);
    expect(await send(wrapper.element, "?", { ctrlKey: true })).toBe(false);
    expect(await send(wrapper.element, "?", { shiftKey: true })).toBe(true);
    await vi.waitFor(() => expect(help(wrapper).element.open).toBe(true));
    await send(document.activeElement!, "?", { repeat: true });
    expect(help(wrapper).element.open).toBe(true);
    await help(wrapper).get(".j3-dialog-close").trigger("click");
    await vi.waitFor(() => expect(help(wrapper).element.open).toBe(false));
  });

  it("keeps the grid still behind the shortcuts sheet", async () => {
    const wrapper = viewer();
    await send(wrapper.element, "?");
    await vi.waitFor(() => expect(help(wrapper).element.contains(document.activeElement)).toBe(true));
    for (const [name, init] of [["ArrowDown"], ["End"], ["Enter"], ["f"], ["a", { ctrlKey: true }], ["c", { ctrlKey: true }]] as [string, KeyboardEventInit?][]) {
      expect(await send(document.activeElement!, name, init), name).toBe(false);
    }
    expect(wrapper.get(".j3-chip").text()).toBe("A1");
    expect(selected(wrapper)).toEqual(["A-1"]);
    expect(wrapper.emitted("select")).toBeUndefined();
    expect(wrapper.classes()).not.toContain("j3-sheet-viewer--full");
  });

  it("does not bring the shortcuts sheet back when the grid goes away and returns", async () => {
    for (const gone of [{ loading: true }, { error: "Failed" }, { sheets: [] }]) {
      const wrapper = viewer();
      await send(wrapper.element, "?");
      await vi.waitFor(() => expect(help(wrapper).element.open).toBe(true));
      await wrapper.setProps(gone);
      await wrapper.setProps({ loading: false, error: undefined, sheets: [goods, second] });
      expect(help(wrapper).find(".j3-dialog-content").exists()).toBe(false);
      expect(document.documentElement.style.getPropertyValue("overflow")).toBe("");
    }
  });

  it("switches sheets from the tabs, back at A1, and keeps the selection when the same sheet refreshes", async () => {
    const wrapper = viewer({ sheets: [goods, { ...goods, rows: [["B-1"]] }, second] });
    await key(wrapper, "ArrowDown");
    await wrapper.setProps({ sheets: [{ ...goods, rows: [...goods.rows] }, { ...goods, rows: [["B-1"]] }, second] });
    expect(wrapper.get(".j3-chip").text()).toBe("A2");
    await wrapper.setProps({ sheets: [{ ...goods, rows: goods.rows.slice(0, 1) }, { ...goods, rows: [["B-1"]] }, second] });
    expect(wrapper.get(".j3-chip").text()).toBe("A1");
    // Two sheets with one name stay separate tabs.
    await wrapper.findAll('[role="tab"]')[1].trigger("click");
    expect(cell(wrapper, 0, 0).text()).toBe("B-1");
    await wrapper.findAll('[role="tab"]')[2].trigger("click");
    expect(wrapper.get("table").attributes("aria-label")).toBe("FX");
    await key(wrapper, "ArrowDown");
    expect(selection(wrapper)).toMatchObject({ sheet: "FX", ref: "A2", value: "W14" });
    // The same cell exists on the next sheet, but a new sheet starts at A1.
    const twins = viewer({ sheets: [goods, { ...goods, name: "Copy" }] });
    await key(twins, "ArrowDown");
    await twins.findAll('[role="tab"]')[1].trigger("click");
    expect(twins.get(".j3-chip").text()).toBe("A1");
    expect(viewer({ sheets: [goods] }).find('[role="tablist"]').exists()).toBe(false);
  });

  it("shows handles after a long press on touch, and not after a scroll", async () => {
    vi.useFakeTimers();
    const wrapper = viewer();
    // Vue ignores an event dated the same millisecond as its listener, and this clock stands still.
    vi.advanceTimersByTime(1);
    const touch = { pointerType: "touch" };
    await press(cell(wrapper, 1, 1), touch, "");
    vi.advanceTimersByTime(420);
    await nextTick();
    expect(wrapper.findAll("[data-edge]")).toHaveLength(2);
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    cell(wrapper, 1, 1).element.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    cell(wrapper, 1, 1).element.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
    await press(cell(wrapper, 0, 0), touch, "");
    expect(wrapper.find("[data-edge]").exists()).toBe(false);
    wrapper.get("table").element.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 1, clientY: 20 }));
    vi.advanceTimersByTime(420);
    await nextTick();
    expect(wrapper.find("[data-edge]").exists()).toBe(false);
  });

  it("draws only part of a long sheet, with its real row count and an exact sum", async () => {
    const rows = Array.from({ length: 10_000 }, (_, i) => [`L-${i + 1}`, i * 1.25, 7.2485]);
    const wrapper = viewer({ sheets: [{ name: "Long", columns: ["Ref", "Amount", "Rate"], rows }] });
    expect(wrapper.findAll("tr[data-row]").length).toBeLessThan(60);
    expect(wrapper.get("table").attributes("aria-rowcount")).toBe("10001");
    expect(wrapper.get('tr[data-row="0"]').attributes("aria-rowindex")).toBe("2");
    expect(wrapper.get(".j3-sheet-viewer-gap").attributes("aria-hidden")).toBe("true");
    await key(wrapper, "a", { ctrlKey: true });
    expect(wrapper.get(".j3-sheet-viewer-summary").text()).toBe("Count 30,000Sum 62,566,235Average 3,128.31");
  });

  it("shows loading, error with Retry and the empty card", async () => {
    const loading = viewer({ loading: true });
    expect(loading.findAll(".j3-skeleton-line, .j3-skeleton [class*=line]").length).toBeGreaterThan(0);
    expect(loading.attributes("tabindex")).toBeUndefined();
    const error = viewer({ error: "Spreadsheet preview failed." });
    expect(error.text()).toContain("Workbook unavailable");
    expect(error.text()).toContain("Spreadsheet preview failed.");
    await error.get("button").trigger("click");
    expect(error.emitted("retry")).toHaveLength(1);
    expect(viewer({}).text()).toContain("No sheets found in this file.");
  });

  it("accepts missing and untyped data without throwing", async () => {
    for (const sheets of [null, undefined, "x", [], [null], [{}], [{ name: null, columns: null, rows: null }], [{ name: "x", columns: ["A"], rows: [] }]]) {
      const wrapper = viewer({ sheets });
      await key(wrapper, "ArrowDown");
      await key(wrapper, "c", { ctrlKey: true });
      expect(wrapper.emitted("select")).toBeUndefined();
    }
    const ragged = viewer({ title: null, sheets: [{ name: 5, columns: ["Only"], rows: [null, ["a", "b", { x: 1 }], 7] }] });
    expect(ragged.findAll("thead th")).toHaveLength(4);
    await key(ragged, "End", { ctrlKey: true });
    expect(selection(ragged).ref).toBe("C3");
  });

  it("renders on the server with the grid in the markup", async () => {
    const html = await renderToString(createSSRApp({ render: () => h(J3SheetViewer, { title: "Goods.xlsx", sheets: [goods, second] }) }).use(UI));
    expect(html).toContain('role="grid"');
    expect(html).toContain("Bracket");
  });
});
