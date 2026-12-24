import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, provide, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3AllocationSplit,
  J3Budget,
  J3CashFlow,
  J3PnLCalendar,
  J3Provider,
  J3_PRIVACY_KEY,
  type J3AllocationSplitItem,
  type J3CashFlowPeriod,
  type J3PnLDay,
} from "../src/index";
import { resetPrivacyMode, usePrivacyMode } from "../src/primitives/money";

afterEach(() => {
  vi.restoreAllMocks();
  resetPrivacyMode();
  document.body.innerHTML = "";
});

const ALLOCATION_ITEMS: readonly J3AllocationSplitItem[] = [
  { id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" },
  { id: "freight", label: "Ocean freight", amount: 18400, color: "gold" },
  { id: "customs", label: "Duties & customs", amount: 9850, color: "violet" },
  { id: "fx", label: "FX reserve buffer", amount: 6100, color: "rose" },
  { id: "fees", label: "Bank & desk fees", amount: 1450, color: "accent" },
];

const CASHFLOW_PERIODS: readonly J3CashFlowPeriod[] = [
  { label: "Jul", in: 42100, out: 31400 },
  { label: "Aug", in: 48900, out: 35200 },
  { label: "Sep", in: 39400, out: 41800 },
  { label: "Oct", in: 56200, out: 38900 },
  { label: "Nov", in: 61800, out: 44100 },
  { label: "Dec", in: 53400, out: 32700 },
];

const PNL_DAYS: readonly J3PnLDay[] = [
  { day: 1, amount: 1420 },
  { day: 2, amount: -380 },
  { day: 3, amount: 920 },
  { day: 4, amount: 2150 },
  { day: 5, amount: 0 },
  { day: 6, amount: 0 },
  { day: 7, amount: 640 },
  { day: 8, amount: -1120 },
];

it("suppresses mixed-currency aggregates and keeps each displayed row in its original unit", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const allocation = mount(J3AllocationSplit, {
    props: { currency: "USD", items: [{ label: "Foreign settlement", amount: 123, currency: " eur " }] },
  });
  const cash = mount(J3CashFlow, {
    props: { currency: "USD", periods: [{ label: "May", in: 200, out: 75, currency: "EUR" }] },
  });
  const calendar = mount(J3PnLCalendar, {
    props: { currency: "USD", days: [{ day: 1, amount: -120, currency: "EUR" }] },
  });
  for (const wrapper of [allocation, cash, calendar]) {
    expect(wrapper.get('[aria-label="Mixed currencies"]').text()).toBe("—");
    await wrapper.get("button.j3-plot-toggle").trigger("click");
    expect(wrapper.get("table").text()).toContain("EUR");
    expect(wrapper.get("table").text()).not.toContain("USD");
    wrapper.unmount();
  }
  expect(warn).toHaveBeenCalledTimes(3);
});

it("keeps a peak calendar loss at 32% and above the text contrast floor", () => {
  const wrapper = mount(J3PnLCalendar, { props: { days: [{ day: 1, amount: -100 }] } });
  const style = wrapper.get<HTMLElement>(".j3-heat-cell").element.style;
  const level = parseFloat(style.getPropertyValue("--_j3-pnl-level"));
  expect(level).toBe(32);

  const resolved = JSON.parse(
    readFileSync(resolve(import.meta.dirname, "../../../exports/tokens.resolved.json"), "utf8"),
  ) as { profiles: { default: { tokens: Record<string, { value: { components: number[] } }> } } };
  const tokens = resolved.profiles.default.tokens;
  const ink = tokens["color.v5.money-out"]!.value.components;
  const canvas = tokens["color.v5.canvas"]!.value.components;
  const fill = ink.map((channel, index) => (channel * level + canvas[index]! * (100 - level)) / 100);
  const weights = [0.2126, 0.7152, 0.0722];
  const luminance = (channels: number[]) => channels.reduce((sum, channel, index) => {
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return sum + linear * weights[index]!;
  }, 0);
  expect((luminance(ink) + 0.05) / (luminance(fill) + 0.05)).toBeGreaterThanOrEqual(4.5);
  wrapper.unmount();
});

it("guards clear finance SSR surfaces and resolves them on client hydration", async () => {
  const App = defineComponent({
    setup: () => () => h("div", [
      h(J3CashFlow, { periods: [{ label: "May", in: 2417, out: 37 }] }),
      h(J3Budget, { spent: 561, limit: 1811, variant: "bar" }),
      h(J3PnLCalendar, { days: [{ day: 1, amount: -827 }] }),
    ]),
  });
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(App));
  expect(host.querySelector(".j3-cash-flow-col.j3-private-until-hydrated")?.getAttribute("aria-label"))
    .toContain("2,417");
  expect(host.querySelector('[role="meter"].j3-private-until-hydrated')?.getAttribute("aria-valuemax")).toBe("1811");
  expect(host.querySelector('[role="slider"].j3-private-until-hydrated')?.getAttribute("aria-valuetext"))
    .toContain("827");
  expect(host.querySelector("[data-j3-hydrated]")).toBeNull();

  sessionStorage.setItem("j3-privacy", "1");
  document.documentElement.dataset.j3Privacy = "1";
  const app = createSSRApp(App);
  app.mount(host);
  await nextTick();
  expect(host.querySelector(".j3-cash-flow-col")?.getAttribute("aria-label")).toContain("amounts hidden");
  expect(host.querySelector('[role="meter"]')?.getAttribute("aria-valuemax")).toBe("100");
  expect(host.querySelector('[role="slider"]')?.getAttribute("aria-valuetext")).toContain("••••");
  expect(host.querySelector(".j3-private-until-hydrated")).toBeNull();
  expect(host.innerHTML).not.toMatch(/2,417|1811|827/);
  app.unmount();
  sessionStorage.removeItem("j3-privacy");
});

describe("J3AllocationSplit", () => {
  it("renders total, proportional segments, tabular rows, hover highlight, and select emission", async () => {
    const wrapper = mount(J3AllocationSplit, {
      props: { title: "December settlement split", currency: "USD", items: ALLOCATION_ITEMS },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3AllocationSplit");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.classes()).toContain("j3-allocation-split");
    expect(wrapper.find(".j3-plot-title").text()).toBe("December settlement split");

    // Total: 64200 + 18400 + 9850 + 6100 + 1450 = 100,000.00
    const headMoney = wrapper.find('.j3-allocation-split-head [data-j3-cmp="J3Money"]');
    expect(headMoney.find(".j3-money-num").text()).toBe("$100,000.00");

    const bar = wrapper.find('.j3-allocation-split-bar[role="img"]');
    expect(bar.attributes("aria-label")).toBe("December settlement split breakdown across 5 items");
    const segs = wrapper.findAll(".j3-allocation-split-seg");
    expect(segs).toHaveLength(5);
    expect(segs[0]!.attributes("style")).toContain("64.20%");
    expect(segs[0]!.attributes("style")).toContain("var(--color-v5-money-in)");

    const rows = wrapper.findAll("button.j3-allocation-split-row");
    expect(rows).toHaveLength(5);
    expect(rows[0]!.find(".j3-allocation-split-name").text()).toBe("Inventory goods");
    expect(rows[0]!.find(".j3-allocation-split-pct").text()).toBe("64.2%");
    expect(rows[1]!.find(".j3-allocation-split-pct").text()).toBe("18.4%");

    // Pointer hover dims other segments and marks hovered row hot
    await rows[1]!.trigger("pointerenter");
    expect(segs[0]!.classes()).toContain("j3-allocation-split-seg--dim");
    expect(segs[1]!.classes()).not.toContain("j3-allocation-split-seg--dim");
    expect(rows[1]!.classes()).toContain("j3-allocation-split-row--hot");

    await rows[1]!.trigger("pointerleave");
    expect(segs[0]!.classes()).not.toContain("j3-allocation-split-seg--dim");

    // Clicking a segment or row emits select with the original item
    await segs[2]!.trigger("click");
    await rows[0]!.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[ALLOCATION_ITEMS[2]], [ALLOCATION_ITEMS[0]]]);
  });

  it("keeps signed allocations in the total and table while sizing positive segment widths", async () => {
    const wrapper = mount(J3AllocationSplit, {
      props: { items: [
        { label: "Settlement", amount: 100 },
        { label: "Adjustment", amount: -35 },
      ] },
    });
    expect(wrapper.get(".j3-allocation-split-head .j3-money-num").text()).toBe("$65.00");
    expect(wrapper.findAll(".j3-allocation-split-row")[1]!.get(".j3-money-num").text()).toBe("−$35.00");
    expect(wrapper.findAll(".j3-allocation-split-seg")[1]!.attributes("style")).toContain("25.93%");
    await wrapper.get("button.j3-plot-toggle").trigger("click");
    expect(wrapper.findAll("tbody tr")[1]!.text()).toContain("−35");
    wrapper.unmount();
  });

  it("keeps the v1.38 allocation share formatting in the chart and table", async () => {
    const wrapper = mount(J3AllocationSplit, { props: { items: ALLOCATION_ITEMS } });
    expect(wrapper.findAll(".j3-allocation-split-pct")[2]!.text()).toBe("9.8%");
    await wrapper.get("button.j3-plot-toggle").trigger("click");
    expect(wrapper.findAll("tbody tr")[2]!.text()).toContain("9.9%");
    wrapper.unmount();
  });

  it("enforces the v1.38 color role allowlist and rejects arbitrary CSS color injection", () => {
    const items: J3AllocationSplitItem[] = [
      { id: "1", label: "Allowed gold", amount: 100, color: "gold" },
      { id: "2", label: "Injected blue", amount: 100, color: "blue" as never },
      { id: "3", label: "Injected hex", amount: 100, color: "#0000ff" as never },
      { id: "4", label: "Injected url", amount: 100, color: "red; background-image: url(https://evil.example)" as never },
      { id: "5", label: "Injected sky token", amount: 100, color: "var(--color-v5-sky)" as never },
      { id: "6", label: "Default heading cycle", amount: 100 },
      { id: "7", label: "Wrap to money-in", amount: 100 },
    ];
    const wrapper = mount(J3AllocationSplit, { props: { items } });
    const segs = wrapper.findAll(".j3-allocation-split-seg");
    const dots = wrapper.findAll(".j3-allocation-split-dot");

    const expected = [
      "var(--color-v5-gold)",
      "var(--color-v5-gold)",
      "var(--color-v5-violet)",
      "var(--color-v5-rose)",
      "var(--color-v5-accent)",
      "var(--color-v5-heading)",
      "var(--color-v5-money-in)",
    ];
    expected.forEach((token, idx) => {
      expect(segs[idx]!.attributes("style")).toContain(token);
      expect(dots[idx]!.attributes("style")).toContain(token);
      expect(segs[idx]!.attributes("style")).not.toContain("blue");
      expect(segs[idx]!.attributes("style")).not.toContain("#0000ff");
      expect(segs[idx]!.attributes("style")).not.toContain("evil.example");
      expect(segs[idx]!.attributes("style")).not.toContain("sky");
    });
  });

  it("supports keyboard arrow/Home/End navigation across category rows and View as table toggle", async () => {
    const wrapper = mount(J3AllocationSplit, {
      attachTo: document.body,
      props: { title: "Split", currency: "USD", items: ALLOCATION_ITEMS },
    });
    const rows = wrapper.findAll("button.j3-allocation-split-row");
    (rows[0]!.element as HTMLButtonElement).focus();

    await rows[0]!.trigger("keydown", { key: "ArrowDown" });
    expect(document.activeElement).toBe(rows[1]!.element);

    await rows[1]!.trigger("keydown", { key: "End" });
    expect(document.activeElement).toBe(rows[4]!.element);

    await rows[4]!.trigger("keydown", { key: "ArrowDown" });
    expect(document.activeElement).toBe(rows[0]!.element);

    await rows[0]!.trigger("keydown", { key: "Home" });
    expect(document.activeElement).toBe(rows[0]!.element);

    // Toggle to table view
    const toggle = wrapper.find("button.j3-plot-toggle");
    expect(toggle.text()).toBe("View as table");
    expect(toggle.attributes("aria-pressed")).toBe("false");
    await toggle.trigger("click");
    expect(toggle.text()).toBe("View as chart");
    expect(toggle.attributes("aria-pressed")).toBe("true");
    expect(wrapper.find('[data-j3-cmp="J3Table"]').exists()).toBe(true);
    expect(wrapper.find("table").text()).toContain("Inventory goods");
    expect(wrapper.find("table").text()).toContain("64,200");
    wrapper.unmount();
  });

  it("masks amounts in table view, DOM, and SSR under privacy mode", async () => {
    const masked = ref(true);
    const Wrapper = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, masked);
        return () => h(J3AllocationSplit, { title: "Secret split", currency: "USD", items: ALLOCATION_ITEMS });
      },
    });
    const mounted = mount(Wrapper);
    expect(mounted.text()).not.toContain("64,200");
    expect(mounted.text()).not.toContain("100,000");

    // Table view also masks amounts
    await mounted.find("button.j3-plot-toggle").trigger("click");
    expect(mounted.find("table").text()).toContain("••••");
    expect(mounted.find("table").text()).not.toContain("64,200");
    expect(mounted.find("table").text()).not.toContain("64200");

    // SSR with scoped J3_PRIVACY_KEY leaks no raw digits
    const SsrApp = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, ref(true));
        return () => h(J3Provider, null, () => h(J3AllocationSplit, { title: "Secret split", currency: "USD", items: ALLOCATION_ITEMS }));
      },
    });
    const html = await renderToString(createSSRApp(SsrApp).use(UI));
    expect(html).not.toContain("64,200");
    expect(html).not.toContain("64200");
    expect(html).not.toContain("100,000");
  });

  it("renders loading, error with retry, and empty states", async () => {
    const loading = mount(J3AllocationSplit, { props: { loading: true } });
    expect(loading.classes()).toContain("j3-allocation-split--loading");
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(4);

    const errored = mount(J3AllocationSplit, { props: { error: "Allocation breakdown unavailable." } });
    expect(errored.classes()).toContain("j3-allocation-split--error");
    expect(errored.text()).toContain("Split unavailable");
    await errored.find("button.j3-error-state-retry").trigger("click");
    expect(errored.emitted("retry")).toHaveLength(1);

    const empty = mount(J3AllocationSplit, { props: { title: "December settlement split", items: [] } });
    expect(empty.classes()).toContain("j3-allocation-split--empty");
    expect(empty.find(".j3-allocation-split-zero").text()).toBe("0");
    expect(empty.find(".j3-empty-hairline").exists()).toBe(true);
    expect(empty.find(".j3-allocation-split-cap").text()).toBe("No allocation yet");
  });

  it("renders via SSR and hydrates cleanly without warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const App = defineComponent({
      render: () =>
        h(J3Provider, null, () =>
          h(J3AllocationSplit, { title: "December settlement split", currency: "USD", items: ALLOCATION_ITEMS }),
        ),
    });
    const html = await renderToString(createSSRApp(App).use(UI));
    expect(html).toContain('data-j3-cmp="J3AllocationSplit"');
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(App).use(UI);
    app.mount(host);
    expect(host.querySelectorAll("button.j3-allocation-split-row")).toHaveLength(5);
    expect(warnSpy).not.toHaveBeenCalled();
    app.unmount();
  });
});

describe("J3CashFlow", () => {
  it("renders totals, grouped bars, inspect readout, keyboard nav, table toggle, and select event", async () => {
    const wrapper = mount(J3CashFlow, {
      attachTo: document.body,
      props: { title: "6-month cash flow", currency: "USD", periods: CASHFLOW_PERIODS },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3CashFlow");
    expect(wrapper.classes()).toContain("j3-cash-flow");
    expect(wrapper.find(".j3-plot-title").text()).toBe("6-month cash flow");

    // Totals: in = 301,800, out = 224,100, net = +77,700
    const totals = wrapper.findAll('.j3-cash-flow-tot [data-j3-cmp="J3Money"]');
    expect(totals).toHaveLength(3);
    expect(totals[0]!.find(".j3-money-num").text()).toBe("+$301,800.00");
    expect(totals[1]!.find(".j3-money-num").text()).toBe("−$224,100.00");
    expect(totals[2]!.find(".j3-money-num").text()).toBe("+$77,700.00");

    const cols = wrapper.findAll("button.j3-cash-flow-col");
    expect(cols).toHaveLength(6);
    expect(cols[0]!.attributes("aria-label")).toBe("Jul: in 42,100, out 31,400 USD");

    // Focusing a period shows the inspect status readout; ArrowRight moves to next period
    (cols[0]!.element as HTMLButtonElement).focus();
    await cols[0]!.trigger("focus");
    expect(wrapper.find('.j3-cash-flow-inspect[role="status"]').text()).toContain("Jul");

    await cols[0]!.trigger("keydown", { key: "ArrowRight" });
    expect(document.activeElement).toBe(cols[1]!.element);

    // Clicking emits select with the period
    await cols[2]!.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[CASHFLOW_PERIODS[2]]]);

    // Table view
    await wrapper.find("button.j3-plot-toggle").trigger("click");
    expect(wrapper.find('[data-j3-cmp="J3Table"]').exists()).toBe(true);
    expect(wrapper.find("table").text()).toContain("42,100");
    expect(wrapper.find("table").text()).toContain("−31,400");
    wrapper.unmount();
  });

  it("packs the periods at their own width on touch, as v1.38's coarse-pointer rule does", () => {
    const css = readFileSync(resolve(import.meta.dirname, "../src/styles/components/j3cashflow.css"), "utf8");
    const coarse = css.slice(css.indexOf("@media (pointer: coarse)"));
    expect(css.indexOf("@media (pointer: coarse)")).toBeGreaterThan(css.indexOf("@container (max-width: 550px)"));
    expect(coarse).toMatch(/\.j3-cash-flow \.j3-cash-flow-bars \{\s*display: flex;\s*gap: var\(--v5-size-space-8\);/);
  });

  it("uses the outflow magnitude consistently for signed and unsigned periods", async () => {
    const wrapper = mount(J3CashFlow, {
      props: { periods: [{ label: "April", in: 50, out: 20 }, { label: "May", in: 3, out: -70 }] },
    });
    expect(wrapper.findAll(".j3-cash-flow-tot .j3-money-num").map((total) => total.text()))
      .toEqual(["+$53.00", "−$90.00", "−$37.00"]);
    const may = wrapper.findAll("button.j3-cash-flow-col")[1]!;
    expect(may.attributes("aria-label")).toBe("May: in 3, out 70 USD");
    expect(may.get(".j3-cash-flow-bar--out").attributes("style")).toContain("100%");
    await wrapper.get("button.j3-plot-toggle").trigger("click");
    expect(wrapper.findAll("tbody tr")[1]!.findAll("td").map((cell) => cell.text()))
      .toEqual(["May", "3", "−70", "−67"]);
    wrapper.unmount();
  });

  it("masks amounts in ARIA labels, table view, inspect readout, and SSR under privacy mode", async () => {
    const masked = ref(true);
    const Wrapper = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, masked);
        return () => h(J3CashFlow, { title: "6-month cash flow", currency: "USD", periods: CASHFLOW_PERIODS });
      },
    });
    const mounted = mount(Wrapper);
    const firstCol = mounted.find("button.j3-cash-flow-col");
    expect(firstCol.attributes("aria-label")).not.toContain("42,100");
    expect(firstCol.attributes("aria-label")).not.toContain("31,400");

    await firstCol.trigger("focus");
    expect(mounted.find(".j3-cash-flow-inspect").text()).not.toContain("42,100");
    expect(mounted.find(".j3-cash-flow-inspect").text()).not.toContain("31,400");

    await mounted.find("button.j3-plot-toggle").trigger("click");
    expect(mounted.find("table").text()).toContain("••••");
    expect(mounted.find("table").text()).not.toContain("42,100");

    const SsrApp = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, ref(true));
        return () => h(J3Provider, null, () => h(J3CashFlow, { title: "6-month cash flow", currency: "USD", periods: CASHFLOW_PERIODS }));
      },
    });
    const html = await renderToString(createSSRApp(SsrApp).use(UI));
    expect(html).not.toContain("42,100");
    expect(html).not.toContain("301,800");
    expect(html).not.toContain("31,400");
  });

  it("renders loading, error with retry, and empty states", async () => {
    const loading = mount(J3CashFlow, { props: { loading: true } });
    expect(loading.classes()).toContain("j3-cash-flow--loading");
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(3);

    const errored = mount(J3CashFlow, { props: { error: "Cash flow data timed out." } });
    expect(errored.classes()).toContain("j3-cash-flow--error");
    expect(errored.text()).toContain("Cash flow unavailable");
    await errored.find("button.j3-error-state-retry").trigger("click");
    expect(errored.emitted("retry")).toHaveLength(1);

    const empty = mount(J3CashFlow, { props: { periods: [] } });
    expect(empty.classes()).toContain("j3-cash-flow--empty");
    expect(empty.find(".j3-fin-empty-title").text()).toBe("No cash flow recorded");
  });

  it("renders via SSR and hydrates cleanly without warnings", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const App = defineComponent({
      render: () =>
        h(J3Provider, null, () =>
          h(J3CashFlow, { title: "6-month cash flow", currency: "USD", periods: CASHFLOW_PERIODS }),
        ),
    });
    const html = await renderToString(createSSRApp(App).use(UI));
    expect(html).toContain('data-j3-cmp="J3CashFlow"');
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(App).use(UI);
    app.mount(host);
    expect(host.querySelectorAll("button.j3-cash-flow-col")).toHaveLength(6);
    expect(warnSpy).not.toHaveBeenCalled();
    app.unmount();
  });
});

describe("J3Budget", () => {
  it("states no budget, limit or period that the app did not give (#903)", async () => {
    const wrapper = mount(J3Budget);
    const html = await renderToString(createSSRApp(J3Budget));
    for (const text of [wrapper.text(), html.replace(/<[^>]*>/g, " ")]) {
      expect(text).toContain("No budget cap set");
      expect(text).not.toMatch(/logistics|1,000|2026|As of|undefined/);
    }
    await wrapper.setProps({ limit: 400 });
    expect(wrapper.get(".j3-budget-title").text()).toBe("Budget");
    expect(wrapper.find(".j3-budget-title small").exists()).toBe(false);
    expect(wrapper.get('[role="meter"]').attributes("aria-label")).toBe("Budget");
    wrapper.unmount();
  });

  it("renders On track, Near limit (with pacePct and default threshold), and Over budget variants", () => {
    const onTrack = mount(J3Budget, {
      props: { label: "Monthly freight budget", spent: 13200, limit: 26000, currency: "USD", pacePct: 55 },
    });
    expect(onTrack.attributes("data-j3-cmp")).toBe("J3Budget");
    expect(onTrack.classes()).toContain("j3-budget--both");
    expect(onTrack.find('[data-j3-cmp="J3Status"]').text()).toBe("On track");
    expect(onTrack.find(".j3-budget-ring-pct").text()).toBe("51%");
    expect(onTrack.find(".j3-budget-pace-mark").exists()).toBe(true);
    expect(onTrack.find(".j3-budget-bar-track").attributes("role")).toBe("meter");
    expect(onTrack.find(".j3-budget-bar-track").attributes("aria-valuenow")).toBe("13200");
    expect(onTrack.find(".j3-budget-bar-track").attributes("aria-valuemax")).toBe("26000");
    expect(onTrack.find(".j3-budget-rem").text()).toContain("left");
    // Ring track uses approved v5 token, never literal hex
    const circles = onTrack.findAll("svg.j3-budget-ring circle");
    expect(circles[0]!.attributes("stroke")).toBe("var(--color-v5-track)");
    expect(circles[1]!.attributes("stroke")).toBe("var(--color-v5-money-in)");

    const nearLimit = mount(J3Budget, {
      props: { label: "Customs brokerage", spent: 8400, limit: 9500, currency: "USD", variant: "bar", pacePct: 60 },
    });
    expect(nearLimit.classes()).toContain("j3-budget--bar");
    expect(nearLimit.find(".j3-budget-ring-wrap").exists()).toBe(false);
    expect(nearLimit.find(".j3-budget-bar-wrap").exists()).toBe(true);
    expect(nearLimit.find('[data-j3-cmp="J3Status"]').text()).toBe("Near limit");

    const overBudget = mount(J3Budget, {
      props: { label: "Urgent air courier", spent: 5400, limit: 4500, currency: "USD", variant: "ring" },
    });
    expect(overBudget.classes()).toContain("j3-budget--ring");
    expect(overBudget.find(".j3-budget-ring-wrap").exists()).toBe(true);
    expect(overBudget.find(".j3-budget-bar-wrap").exists()).toBe(false);
    expect(overBudget.find('[data-j3-cmp="J3Status"]').text()).toBe("Over budget");
    expect(overBudget.find(".j3-budget-ring-pct").text()).toBe("120%");

    const overBar = mount(J3Budget, {
      props: { label: "Air freight", spent: 5400, limit: 4500, currency: "USD", variant: "bar" },
    });
    expect(overBar.find(".j3-budget-rem").text()).toContain("over");
    expect(overBar.find(".j3-budget-rem").text()).toContain("$900.00");
  });

  it("keeps the over-budget meter within its range while announcing actual usage", async () => {
    const masked = ref(false);
    const Wrapper = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, masked);
        return () => h(J3Budget, { spent: 5400, limit: 4500, variant: "bar" });
      },
    });
    const wrapper = mount(Wrapper);
    const meter = wrapper.get('[role="meter"]');
    expect(meter.attributes()).toMatchObject({
      "aria-valuemin": "0",
      "aria-valuemax": "4500",
      "aria-valuenow": "4500",
      "aria-valuetext": "120% used, Over budget",
    });

    masked.value = true;
    await nextTick();
    expect(meter.attributes()).toMatchObject({
      "aria-valuemin": "0",
      "aria-valuemax": "100",
      "aria-valuenow": "100",
      "aria-valuetext": "120% used, Over budget",
    });
    wrapper.unmount();
  });

  it("masks spent and limit amounts in DOM, ARIA meter attributes, and SSR under privacy mode", async () => {
    const Wrapper = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, ref(true));
        return () => h(J3Budget, { label: "Monthly freight", spent: 13200, limit: 26000, currency: "USD", pacePct: 55 });
      },
    });
    const mounted = mount(Wrapper);
    const meter = mounted.find('[role="meter"]');
    expect(meter.attributes("aria-valuenow")).not.toBe("13200");
    expect(meter.attributes("aria-valuemax")).not.toBe("26000");
    expect(mounted.text()).not.toContain("13,200");
    expect(mounted.text()).not.toContain("26,000");

    const SsrApp = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, ref(true));
        return () =>
          h(J3Provider, null, () =>
            h(J3Budget, { label: "Monthly freight", spent: 13200, limit: 26000, currency: "USD", pacePct: 55 }),
          );
      },
    });
    const html = await renderToString(createSSRApp(SsrApp).use(UI));
    expect(html).not.toContain("13,200");
    expect(html).not.toContain("13200");
    expect(html).not.toContain("26,000");
    expect(html).not.toContain("26000");
  });

  it("renders loading and empty states and hydrates cleanly via SSR", async () => {
    const loading = mount(J3Budget, { props: { loading: true } });
    expect(loading.classes()).toContain("j3-budget--loading");
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(3);

    const empty = mount(J3Budget, { props: { limit: 0 } });
    expect(empty.classes()).toContain("j3-budget--empty");
    expect(empty.find(".j3-fin-empty-title").text()).toBe("No budget cap set");

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const App = defineComponent({
      render: () =>
        h(J3Provider, null, () =>
          h(J3Budget, { label: "Monthly freight", spent: 13200, limit: 26000, currency: "USD", pacePct: 55 }),
        ),
    });
    const html = await renderToString(createSSRApp(App).use(UI));
    expect(html).toContain('data-j3-cmp="J3Budget"');
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(App).use(UI);
    app.mount(host);
    expect(host.querySelectorAll(".j3-budget-ring")).toHaveLength(1);
    expect(warnSpy).not.toHaveBeenCalled();
    app.unmount();
  });
});

describe("J3PnLCalendar", () => {
  it("states no month that the app did not give, and starts day 1 under Sunday (#903)", async () => {
    const wrapper = mount(J3PnLCalendar);
    const html = await renderToString(createSSRApp(J3PnLCalendar));
    for (const text of [wrapper.text(), html.replace(/<[^>]*>/g, " ")]) {
      expect(text).not.toMatch(/2026|As of|undefined/);
    }
    await wrapper.setProps({ days: [{ day: 1, amount: 72 }] });
    expect(wrapper.find(".j3-pnl-cal-head > strong").exists()).toBe(false);
    // The seven weekday names come first.
    const grid = wrapper.get(".j3-heat-calendar").element;
    expect(Array.from(grid.children).indexOf(wrapper.get(".j3-heat-cell").element)).toBe(7);
    const slider = wrapper.get('[role="slider"]');
    expect(slider.attributes("aria-valuetext")).toBe("1 · Value 72");
    await slider.trigger("keydown", { key: "Enter" });
    expect(wrapper.get(".j3-pnl-cal-detail > span").text()).toBe("1");
    await wrapper.get("button.j3-plot-toggle").trigger("click");
    expect(wrapper.text()).not.toMatch(/2026|undefined/);
    wrapper.unmount();
  });

  it("renders month net, calendar heat cells with approved v5 tokens, keyboard slider, detail readout, and table view", async () => {
    const wrapper = mount(J3PnLCalendar, {
      props: { month: "Dec 2026", currency: "USD", days: PNL_DAYS, startOffset: 2 },
    });

    expect(wrapper.attributes("data-j3-cmp")).toBe("J3PnLCalendar");
    expect(wrapper.classes()).toContain("j3-pnl-calendar");
    expect(wrapper.find(".j3-pnl-cal-head strong").text()).toBe("Dec 2026");

    // Net: 1420 - 380 + 920 + 2150 + 0 + 0 + 640 - 1120 = +3,630.00
    expect(wrapper.find('.j3-pnl-cal-net [data-j3-cmp="J3Money"] .j3-money-num').text()).toBe("+$3,630.00");

    const cells = wrapper.findAll(".j3-heat-cell");
    expect(cells).toHaveLength(8);
    // Flat day (index 4, amount 0) uses flat state (var(--color-v5-track) in CSS)
    expect(cells[4]!.attributes("data-pnl")).toBe("flat");
    expect(cells[4]!.attributes("style")).toBeUndefined();
    // Gain day uses in state with computed mix percentage
    expect(cells[0]!.attributes("data-pnl")).toBe("in");
    expect(cells[0]!.attributes("style")).toContain("--_j3-pnl-level: 30%");
    // Loss day uses out state with computed mix percentage
    expect(cells[1]!.attributes("data-pnl")).toBe("out");
    expect(cells[1]!.attributes("style")).toContain("--_j3-pnl-level: 14%");

    // Keyboard slider navigation and Enter selection
    const slider = wrapper.find('.j3-plot-body[role="slider"]');
    expect(slider.attributes("aria-valuemin")).toBe("1");
    expect(slider.attributes("aria-valuemax")).toBe("8");
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "ArrowRight" });
    expect(slider.attributes("aria-valuenow")).toBe("2");
    expect(wrapper.find(".j3-plot-tip").text()).toContain("Dec 2026 · 2");
    await slider.trigger("keydown", { key: "Enter" });

    expect(wrapper.emitted("select")).toHaveLength(1);
    expect(wrapper.emitted("select")![0]![0]).toMatchObject({ day: 2, amount: -380 });
    expect(wrapper.find('.j3-pnl-cal-detail[role="status"]').text()).toContain("Dec 2026 2");
    expect(wrapper.find('.j3-pnl-cal-detail .j3-money-num').text()).toBe("−$380.00");

    // View as table
    await wrapper.find("button.j3-plot-toggle").trigger("click");
    expect(wrapper.find('[data-j3-cmp="J3Table"]').exists()).toBe(true);
    expect(wrapper.find("table").text()).toContain("1,420");
  });

  it("resolves a selected date from the current data and clears it when the date disappears", async () => {
    const wrapper = mount(J3PnLCalendar, { props: { month: "Jan 2027", days: [{ day: 1, amount: 510 }] } });
    const slider = wrapper.get('[role="slider"]');
    await slider.trigger("keydown", { key: "Enter" });
    expect(wrapper.get(".j3-pnl-cal-detail .j3-money-num").text()).toBe("+$510.00");
    await wrapper.setProps({ days: [{ day: 1, amount: 120 }] });
    expect(wrapper.get(".j3-pnl-cal-detail .j3-money-num").text()).toBe("+$120.00");
    await wrapper.setProps({ month: "Feb 2027", days: [{ day: 1, amount: -35 }] });
    expect(wrapper.find(".j3-pnl-cal-detail").exists()).toBe(false);
    await slider.trigger("keydown", { key: "Enter" });
    expect(wrapper.get(".j3-pnl-cal-detail .j3-money-num").text()).toBe("−$35.00");
    await wrapper.setProps({ days: [{ day: 2, amount: -45 }] });
    expect(wrapper.find(".j3-pnl-cal-detail").exists()).toBe(false);
    wrapper.unmount();
  });

  it("adds up entries for the same day in the cell, month net, tooltip, ARIA text, detail, event and table (#599)", async () => {
    const days = [{ day: 3, amount: 100 }, { day: 5, amount: 18 }, { day: 3, amount: -40 }];
    const wrapper = mount(J3PnLCalendar, { props: { month: "Dec 2026", currency: "USD", days } });
    expect(wrapper.get(".j3-pnl-cal-net .j3-money-num").text()).toBe("+$78.00");
    const cells = wrapper.findAll(".j3-heat-cell");
    expect(cells).toHaveLength(2);
    expect(cells[0]!.get("small").text()).toBe("+60");

    const slider = wrapper.get('[role="slider"]');
    await slider.trigger("focus");
    expect(slider.attributes("aria-valuetext")).toBe("Dec 2026 · 3 · Value 60");
    expect(wrapper.get(".j3-plot-tip").text()).toBe("Dec 2026 · 3 · Value 60");
    await slider.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("select")).toEqual([[{ day: 3, amount: 60 }]]);
    expect(wrapper.get(".j3-pnl-cal-detail .j3-money-num").text()).toBe("+$60.00");
    expect(days[0]).toEqual({ day: 3, amount: 100 });

    await wrapper.get("button.j3-plot-toggle").trigger("click");
    const rows = wrapper.findAll("tbody tr");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.text()).toContain("60");
    wrapper.unmount();
  });

  it("shows a same-day sum of decimals without floating-point noise (#599)", async () => {
    const wrapper = mount(J3PnLCalendar, { props: { days: [{ day: 3, amount: 100.1 }, { day: 3, amount: 200.2 }] } });
    expect(wrapper.get(".j3-heat-cell small").text()).toBe("+300.3");
    await wrapper.get('[role="slider"]').trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("select")).toEqual([[{ day: 3, amount: 300.3 }]]);
    wrapper.unmount();
  });

  it("never adds different currencies on one day together (#599)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const days = [
      { day: 3, amount: 100 },
      { day: 3, amount: 25, currency: "EUR" },
      { day: 3, amount: -40, currency: "usd" },
    ];
    const wrapper = mount(J3PnLCalendar, { props: { month: "Dec 2026", currency: "USD", days } });
    expect(wrapper.get('.j3-pnl-cal-net [aria-label="Mixed currencies"]').text()).toBe("—");
    expect(wrapper.findAll(".j3-heat-cell")).toHaveLength(1);
    expect(wrapper.get(".j3-heat-cell small").text()).toBe("—");

    const slider = wrapper.get('[role="slider"]');
    await slider.trigger("focus");
    expect(slider.attributes("aria-valuemax")).toBe("1");
    expect(wrapper.get(".j3-plot-tip").text()).toBe("Dec 2026 · 3 · Value 60 USD, 25 EUR");
    await slider.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("select")).toHaveLength(1);
    expect(wrapper.findAll(".j3-pnl-cal-detail .j3-money-num").map((n) => n.text())).toEqual(["+$60.00", "+€25.00"]);

    await wrapper.get("button.j3-plot-toggle").trigger("click");
    const rows = wrapper.findAll("tbody tr").map((row) => row.text());
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("60.00 USD");
    expect(rows[1]).toContain("25.00 EUR");
    wrapper.unmount();
  });

  it("keeps the active day within the current days when they shrink, so the tooltip is never empty (#599)", async () => {
    const all = Array.from({ length: 28 }, (_, index) => ({ day: index + 1, amount: 10 * (index + 1) }));
    const wrapper = mount(J3PnLCalendar, { props: { month: "Dec 2026", days: all } });
    const slider = wrapper.get('[role="slider"]');
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "End" });
    expect(wrapper.get(".j3-plot-tip").text()).toContain("Dec 2026 · 28");
    await wrapper.setProps({ days: all.slice(0, 5) });
    expect(wrapper.get(".j3-plot-tip").text()).toBe("Dec 2026 · 5 · Value 50");
    expect(wrapper.get(".j3-heat-cell--hot span").text()).toBe("5");
    expect(slider.attributes("aria-valuenow")).toBe("5");
    await wrapper.setProps({ days: [] });
    await wrapper.setProps({ days: all.slice(0, 5) });
    expect(wrapper.find(".j3-plot-tip").exists()).toBe(false);
    wrapper.unmount();
  });

  it("places sparse days in their weekday slots and ignores a tap on a blank slot", async () => {
    const days = [{ day: 3, amount: 72 }, { day: 5, amount: 18 }];
    const wrapper = mount(J3PnLCalendar, { props: { days, startOffset: 2 } });
    const slider = wrapper.get('[role="slider"]');
    const grid = wrapper.get(".j3-heat-calendar");
    const cells = grid.findAll(".j3-heat-cell");
    expect(Array.from(grid.element.children).indexOf(cells[0]!.element)).toBe(11);
    expect(Array.from(grid.element.children).indexOf(cells[1]!.element)).toBe(13);

    vi.spyOn(slider.element, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 700, 100));
    const blank = grid.get("span[aria-hidden='true']");
    await blank.trigger("pointerdown", { button: 0, pointerId: 1, clientX: 25 });
    await slider.trigger("pointerup", { pointerId: 1 });
    expect(wrapper.emitted("select")).toBeUndefined();

    await cells[0]!.trigger("pointerdown", { button: 0, pointerId: 2 });
    await blank.trigger("pointermove", { pointerId: 2, clientX: 690 });
    await blank.trigger("pointerup", { pointerId: 2 });
    expect(wrapper.emitted("select")).toEqual([[days[0]]]);
    wrapper.unmount();
  });

  it("masks daily values in cells, ARIA valuetext, tooltip, table view, detail readout, and SSR under privacy mode", async () => {
    const Wrapper = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, ref(true));
        return () => h(J3PnLCalendar, { month: "Dec 2026", currency: "USD", days: PNL_DAYS, startOffset: 2 });
      },
    });
    const mounted = mount(Wrapper);
    expect(mounted.text()).not.toContain("1,420");
    expect(mounted.text()).not.toContain("3,630");
    expect(mounted.text()).not.toContain("1,120");

    const slider = mounted.find('.j3-plot-body[role="slider"]');
    await slider.trigger("focus");
    expect(slider.attributes("aria-valuetext")).toContain("••••");
    expect(slider.attributes("aria-valuetext")).not.toContain("1,420");
    expect(mounted.find(".j3-plot-tip").text()).toContain("••••");
    expect(mounted.find(".j3-plot-tip").text()).not.toContain("1,420");

    await slider.trigger("keydown", { key: "Enter" });
    expect(mounted.find(".j3-pnl-cal-detail").text()).not.toContain("1,420");

    await mounted.find("button.j3-plot-toggle").trigger("click");
    expect(mounted.find("table").text()).toContain("••••");
    expect(mounted.find("table").text()).not.toContain("1,420");

    // Session privacy mode also masks reactively
    const { set } = usePrivacyMode();
    set(true);
    await nextTick();
    const sessionMounted = mount(J3PnLCalendar, { props: { month: "Dec 2026", currency: "USD", days: PNL_DAYS } });
    await nextTick();
    expect(sessionMounted.text()).not.toContain("1,420");

    // SSR with scoped J3_PRIVACY_KEY
    const SsrApp = defineComponent({
      setup() {
        provide(J3_PRIVACY_KEY, ref(true));
        return () =>
          h(J3Provider, null, () =>
            h(J3PnLCalendar, { month: "Dec 2026", currency: "USD", days: PNL_DAYS, startOffset: 2 }),
          );
      },
    });
    const html = await renderToString(createSSRApp(SsrApp).use(UI));
    expect(html).not.toContain("1,420");
    expect(html).not.toContain("1420");
    expect(html).not.toContain("3,630");
  });

  it("renders loading and empty states and hydrates cleanly via SSR", async () => {
    const loading = mount(J3PnLCalendar, { props: { loading: true } });
    expect(loading.classes()).toContain("j3-pnl-calendar--loading");
    expect(loading.attributes("aria-busy")).toBe("true");
    expect(loading.findAll(".j3-skeleton-line")).toHaveLength(2);

    const empty = mount(J3PnLCalendar, { props: { month: "Dec 2026", days: [] } });
    expect(empty.classes()).toContain("j3-pnl-calendar--empty");
    expect(empty.find(".j3-fin-empty-title").text()).toBe("No daily P&L yet");

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const App = defineComponent({
      render: () =>
        h(J3Provider, null, () =>
          h(J3PnLCalendar, { month: "Dec 2026", currency: "USD", days: PNL_DAYS, startOffset: 2 }),
        ),
    });
    const html = await renderToString(createSSRApp(App).use(UI));
    expect(html).toContain('data-j3-cmp="J3PnLCalendar"');
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    const app = createSSRApp(App).use(UI);
    app.mount(host);
    expect(host.querySelectorAll(".j3-heat-cell")).toHaveLength(8);
    expect(warnSpy).not.toHaveBeenCalled();
    app.unmount();
  });
});
