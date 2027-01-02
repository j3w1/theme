import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, expect, it, vi } from "vitest";
import UI, {
  J3DescriptionList,
  J3Provider,
  J3Stat,
  J3StatList,
  type J3StatListItem,
} from "../src/index";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const TREASURY_ITEMS: readonly J3StatListItem[] = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];

// --- J3Stat ---

it("J3Stat renders all three inventory states: Loaded, Loading skeleton, and Error", () => {
  const loaded = mount(J3Stat, {
    props: { framed: true, label: "Components", value: 70 },
  });
  expect(loaded.attributes("data-j3-cmp")).toBe("J3Stat");
  expect(loaded.attributes("data-j3-selectable")).toBe("true");
  expect(loaded.classes()).toContain("j3-stat");
  expect(loaded.classes()).toContain("j3-stat--framed");
  expect(loaded.find(".j3-stat-label").text()).toBe("Components");
  expect(loaded.find("strong.j3-stat-value").text()).toBe("70");
  expect(loaded.find("strong.j3-stat-value").classes()).toContain("j3-stat-value--normal");

  const loading = mount(J3Stat, {
    props: { framed: true, label: "Components", loading: true },
  });
  expect(loading.attributes("data-j3-cmp")).toBe("J3Stat");
  expect(loading.attributes("aria-busy")).toBe("true");
  expect(loading.classes()).toContain("j3-stat--loading");
  expect(loading.classes()).toContain("j3-stat--framed");
  expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
  expect(loading.findAll(".j3-skeleton-line")).toHaveLength(2);
  expect(loading.find("strong.j3-stat-value").exists()).toBe(false);

  const errored = mount(J3Stat, {
    props: { framed: true, error: "Unavailable" },
  });
  expect(errored.attributes("data-j3-cmp")).toBe("J3Stat");
  expect(errored.attributes("role")).toBe("alert");
  expect(errored.classes()).toContain("j3-stat--error");
  expect(errored.classes()).toContain("j3-stat--framed");
  expect(errored.find(".j3-stat-label").exists()).toBe(false);
  expect(errored.find(".j3-stat-error").text()).toBe("Unavailable");
  expect(errored.find('.j3-stat-error [data-j3-cmp="J3Icon"]').exists()).toBe(true);
  expect(errored.find("strong").exists()).toBe(false);

  const erroredWithLabel = mount(J3Stat, {
    props: { label: "Latency", error: "Feed timed out" },
  });
  expect(erroredWithLabel.find(".j3-stat-label").text()).toBe("Latency");
  expect(erroredWithLabel.find(".j3-stat-error").text()).toBe("Feed timed out");
  expect(erroredWithLabel.classes()).not.toContain("j3-stat--framed");
});

it("J3Stat maps status and tone aliases (warn -> warning, fail -> failed) and renders J3Status inside the label", () => {
  const warnStatus = mount(J3Stat, {
    props: { label: "Queue", value: 12, status: "warn" },
  });
  expect(warnStatus.classes()).toContain("j3-stat--has-status");
  expect(warnStatus.classes()).toContain("j3-stat--tone-warn");
  const statusEl = warnStatus.find('.j3-stat-label [data-j3-cmp="J3Status"]');
  expect(statusEl.exists()).toBe(true);
  expect(statusEl.classes()).toContain("j3-status--warn");
  expect(statusEl.text()).toContain("Queue");

  const failStatus = mount(J3Stat, {
    props: { label: "Sync", value: 0, status: "fail" },
  });
  expect(failStatus.classes()).toContain("j3-stat--has-status");
  expect(failStatus.classes()).toContain("j3-stat--tone-danger");
  expect(failStatus.find('.j3-stat-label [data-j3-cmp="J3Status"]').classes()).toContain("j3-status--danger");

  const infoTone = mount(J3Stat, {
    props: { label: "Workers", value: 4, tone: "info" },
  });
  expect(infoTone.classes()).not.toContain("j3-stat--has-status");
  expect(infoTone.find("strong.j3-stat-value").classes()).toContain("j3-stat-value--info");

  const failTone = mount(J3Stat, {
    props: { label: "Errors", value: 3, tone: "fail" },
  });
  expect(failTone.find("strong.j3-stat-value").classes()).toContain("j3-stat-value--danger");

  const warnTone = mount(J3Stat, {
    props: { label: "Retries", value: 2, tone: "warn" },
  });
  expect(warnTone.find("strong.j3-stat-value").classes()).toContain("j3-stat-value--warn");
});

it("J3Stat integrates J3Money for finite numeric currency values and formats plain numbers via numberText", () => {
  const money = mount(J3Stat, {
    props: { label: "Cash", value: 84240.5, currency: "USD" },
  });
  const moneyEl = money.find('strong.j3-stat-value [data-j3-cmp="J3Money"]');
  expect(moneyEl.exists()).toBe(true);
  expect(moneyEl.attributes("data-money")).toBe("neutral");
  expect(moneyEl.find(".j3-money-num").text()).toBe("$84,240.50");

  const inflow = mount(J3Stat, {
    props: { label: "Inbound", value: 12950, currency: "USD", moneyKind: "in" },
  });
  expect(inflow.find('[data-j3-cmp="J3Money"]').attributes("data-money")).toBe("in");

  const nonFinite = mount(J3Stat, {
    props: { label: "Cash", value: Number.NaN, currency: "USD" },
  });
  expect(nonFinite.find('[data-j3-cmp="J3Money"]').exists()).toBe(false);
  expect(nonFinite.find("strong.j3-stat-value").text()).toBe("NaN");

  const formatted = mount(J3Stat, {
    props: { label: "Delta", value: -1250.5 },
  });
  expect(formatted.find("strong.j3-stat-value").text()).toBe("−1,250.5");

  const emptyVal = mount(J3Stat, {
    props: { label: "Pending" },
  });
  expect(emptyVal.find("strong.j3-stat-value").text()).toBe("—");
});

it("J3Stat classifies detail gain/loss deltas accurately and reacts to dynamic default-slot changes", async () => {
  for (const text of ["+14%", "↑ 2.4%", "▲ 120"]) {
    const w = mount(J3Stat, { props: { label: "Throughput", value: "1.4k", detail: text } });
    expect(w.find(".j3-stat-detail").classes()).toContain("j3-stat-gain");
    expect(w.find(".j3-stat-detail").classes()).not.toContain("j3-stat-loss");
  }
  for (const text of ["−8%", "↓ 12 ms", "▼ 12% vs last week", "-4.5%"]) {
    const w = mount(J3Stat, { props: { label: "Render p95", value: "14.2 ms", detail: text } });
    expect(w.find(".j3-stat-detail").classes()).toContain("j3-stat-loss");
    expect(w.find(".j3-stat-detail").classes()).not.toContain("j3-stat-gain");
  }
  for (const text of ["68% of 60 KB budget", "30-day average"]) {
    const w = mount(J3Stat, { props: { label: "Bundle", value: "41.2 KB", detail: text } });
    expect(w.find(".j3-stat-detail").classes()).not.toContain("j3-stat-gain");
    expect(w.find(".j3-stat-detail").classes()).not.toContain("j3-stat-loss");
  }

  const showTrail = ref(false);
  const Host = defineComponent({
    setup: () => () =>
      h(
        J3Stat,
        { label: "Render p95", value: "14.2 ms", framed: true },
        showTrail.value ? { default: () => h("span", { class: "trail-probe" }, "trend") } : undefined,
      ),
  });
  const wrapper = mount(Host);
  expect(wrapper.find(".trail-probe").exists()).toBe(false);
  showTrail.value = true;
  await nextTick();
  expect(wrapper.find(".trail-probe").text()).toBe("trend");
  showTrail.value = false;
  await nextTick();
  expect(wrapper.find(".trail-probe").exists()).toBe(false);
});

// --- J3StatList ---

it("J3StatList renders grouped figures, group breaks only on group transitions, J3Money rows, and text tones", () => {
  const wrapper = mount(J3StatList, {
    props: { title: "Treasury snapshot", items: TREASURY_ITEMS },
  });
  expect(wrapper.element.tagName).toBe("SECTION");
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3StatList");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.find("header.j3-stat-list-head h2").text()).toBe("Treasury snapshot");

  const list = wrapper.find('[role="list"]');
  expect(list.exists()).toBe(true);
  const rows = list.findAll('[role="listitem"]');
  expect(rows).toHaveLength(6);

  // Group breaks appear only on index 3 (liquidity -> fx) and index 5 (fx -> ops).
  expect(rows.map((r) => r.classes().includes("j3-sl-row--group-break"))).toEqual([
    false,
    false,
    false,
    true,
    false,
    true,
  ]);

  // Row 0: J3Money size="row", kind="balance" (neutral), code=true.
  const cashMoney = rows[0].find('[data-j3-cmp="J3Money"]');
  expect(cashMoney.exists()).toBe(true);
  expect(cashMoney.attributes("data-size")).toBe("row");
  expect(cashMoney.attributes("data-money")).toBe("neutral");
  expect(cashMoney.find(".j3-money-num").text()).toBe("$84,240.50");
  expect(cashMoney.find(".j3-money-code").text()).toBe("USD");

  // Row 1 & 2: signed inflow & outflow.
  expect(rows[1].find('[data-j3-cmp="J3Money"]').attributes("data-money")).toBe("in");
  expect(rows[1].find(".j3-money-num").text()).toBe("+$12,950.00");
  expect(rows[2].find('[data-j3-cmp="J3Money"]').attributes("data-money")).toBe("out");
  expect(rows[2].find(".j3-money-num").text()).toBe("−$10,000.00");

  // Row 3: plain text value.
  expect(rows[3].find('[data-j3-cmp="J3Money"]').exists()).toBe(false);
  expect(rows[3].find(".j3-sl-v").text()).toBe("7.2410 CNY/USD");

  // Row 5: warn tone.
  expect(rows[5].find(".j3-sl-v .j3-sl-tone-warn").text()).toBe("2 awaiting · 1 partial");
});

it("J3StatList handles Loading, Empty, omitted title, item detail, ungrouped items, and numeric/tone rows", () => {
  const loading = mount(J3StatList, { props: { loading: true } });
  expect(loading.classes()).toContain("j3-stat-list--loading");
  expect(loading.attributes("aria-busy")).toBe("true");
  expect(loading.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(true);
  expect(loading.findAll(".j3-skeleton-line")).toHaveLength(3);
  expect(loading.find('[role="list"]').exists()).toBe(false);

  const empty = mount(J3StatList, { props: { items: [] } });
  expect(empty.classes()).toContain("j3-stat-list--empty");
  expect(empty.find(".j3-fin-empty").exists()).toBe(true);
  expect(empty.find(".j3-empty-hairline").attributes("aria-hidden")).toBe("true");
  expect(empty.find(".j3-fin-empty-zero").text()).toBe("0");
  expect(empty.find(".j3-fin-empty-title").text()).toBe("No figures yet");
  expect(empty.find(".j3-fin-empty-cap").text()).toBe("Key-value statistics appear here.");

  const customEmpty = mount(J3StatList, { props: { items: [], empty: "No balances recorded" } });
  expect(customEmpty.find(".j3-fin-empty-title").text()).toBe("No balances recorded");

  const untitled = mount(J3StatList, {
    props: {
      items: [
        { label: "Total orders", value: 1240, detail: "Last 30 days", tone: "in" },
        { label: "Refunds", value: -18, tone: "out", group: "after" },
        { label: "Fee estimate", value: 42.5, money: true, currency: "EUR" },
      ],
    },
  });
  expect(untitled.find("header.j3-stat-list-head").exists()).toBe(false);
  const rows = untitled.findAll('[role="listitem"]');
  // Prev item had no group, so row 1 must NOT trigger a group break.
  expect(rows[1].classes()).not.toContain("j3-sl-row--group-break");
  expect(rows[0].find(".j3-sl-k small").text()).toBe("Last 30 days");
  expect(rows[0].find(".j3-sl-tone-in").text()).toBe("1,240");
  expect(rows[1].find(".j3-sl-tone-out").text()).toBe("−18");
  expect(rows[2].find('[data-j3-cmp="J3Money"] .j3-money-num').text()).toBe("€42.50");
});

// --- J3DescriptionList ---

it("J3DescriptionList renders record and array inputs, selectable='all', Loading skeleton, and #value slot", async () => {
  const record = mount(J3DescriptionList, {
    props: {
      items: { Commit: "cd721daf", Status: "✓ verified", Count: 1240 },
      selectable: "all",
    },
  });
  expect(record.element.tagName).toBe("DL");
  expect(record.classes()).toContain("j3-facts");
  expect(record.attributes("data-j3-cmp")).toBe("J3DescriptionList");
  expect(record.attributes("data-j3-selectable")).toBe("all");
  expect(record.findAll("dt").map((n) => n.text())).toEqual(["Commit", "Status", "Count"]);
  expect(record.findAll("dd").map((n) => n.text())).toEqual(["cd721daf", "✓ verified", "1,240"]);

  const arrayList = mount(J3DescriptionList, {
    props: {
      items: [
        { label: "Package", value: "@j3w1/ui" },
        { title: "Tarball", value: "j3w1-ui-5.0.0.tgz" },
        { name: "Empty", value: undefined },
      ],
    },
  });
  expect(arrayList.findAll("dt").map((n) => n.text())).toEqual(["Package", "Tarball", "Empty"]);
  expect(arrayList.findAll("dd").map((n) => n.text())).toEqual(["@j3w1/ui", "j3w1-ui-5.0.0.tgz", "—"]);

  const loading = mount(J3DescriptionList, {
    props: { loading: true },
  });
  expect(loading.attributes("data-j3-cmp")).toBe("J3DescriptionList");
  expect(loading.attributes("aria-busy")).toBe("true");
  expect(loading.findAll(".j3-skeleton-line")).toHaveLength(3);
  expect(loading.find("dl").exists()).toBe(false);

  const customSlot = ref(true);
  const SlotHost = defineComponent({
    setup: () => () =>
      h(
        J3DescriptionList,
        { items: { SHA: "cd721daf" } },
        customSlot.value
          ? { value: ({ item }: { item: { label: string; value: unknown } }) => h("code", `${item.label}:${item.value}`) }
          : undefined,
      ),
  });
  const slotted = mount(SlotHost);
  expect(slotted.find("dd code").text()).toBe("SHA:cd721daf");
  customSlot.value = false;
  await nextTick();
  expect(slotted.find("dd code").exists()).toBe(false);
  expect(slotted.find("dd").text()).toBe("cd721daf");
});

// --- Selectable inheritance, plugin registration & SSR/hydration ---

it("J3Stat, J3StatList, and J3DescriptionList respect provider selectable and register globally", () => {
  const App = defineComponent({
    template: `
      <J3Provider :selectable="false">
        <J3Stat label="Open" :value="18" />
        <J3StatList :items="[{ label: 'Fee', value: '12' }]" />
        <J3DescriptionList :items="{ Ref: 'R14' }" />
        <J3DescriptionList :items="{ Hash: 'abc123' }" selectable="all" />
      </J3Provider>
    `,
  });
  const wrapper = mount(App, { global: { plugins: [UI] } });
  expect(wrapper.find('[data-j3-cmp="J3Stat"]').attributes("data-j3-selectable")).toBe("false");
  expect(wrapper.find('[data-j3-cmp="J3StatList"]').attributes("data-j3-selectable")).toBe("false");
  const lists = wrapper.findAll('[data-j3-cmp="J3DescriptionList"]');
  expect(lists[0].attributes("data-j3-selectable")).toBe("false");
  expect(lists[1].attributes("data-j3-selectable")).toBe("all");
});

it("J3Stat, J3StatList, and J3DescriptionList render identically on SSR and hydrate without warnings", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});

  const makeApp = () =>
    createSSRApp({
      render: () =>
        h(J3Provider, null, () => [
          h(J3Stat, { framed: true, label: "Components", value: 70, detail: "+12%" }),
          h(J3Stat, { framed: true, loading: true }),
          h(J3Stat, { framed: true, error: "Unavailable" }),
          h(J3StatList, { title: "Treasury snapshot", items: TREASURY_ITEMS }),
          h(J3StatList, { loading: true }),
          h(J3StatList, { items: [] }),
          h(J3DescriptionList, { items: { Commit: "cd721daf", Status: "✓ verified" }, selectable: "all" }),
          h(J3DescriptionList, { loading: true }),
        ]),
    }).use(UI);

  const html = await renderToString(makeApp());
  expect(html).toContain('data-j3-cmp="J3Stat"');
  expect(html).toContain('data-j3-cmp="J3StatList"');
  expect(html).toContain('data-j3-cmp="J3DescriptionList"');
  expect(html).toContain("Treasury snapshot");
  expect(html).toContain("cd721daf");

  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.appendChild(host);
  const client = makeApp();
  client.mount(host);
  await nextTick();

  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  client.unmount();
});

it("J3Stat and J3StatList forward resolved selectable overrides to nested J3Status and J3Money children (a2.1, a2.2)", () => {
  for (const mode of [false, "all"] as const) {
    const stat = mount(J3Stat, {
      props: { label: "Available", status: "ok", value: 120.5, currency: "USD", selectable: mode },
    });
    expect(stat.attributes("data-j3-selectable")).toBe(String(mode));
    expect(stat.get(".j3-status").attributes("data-j3-selectable")).toBe(String(mode));
    expect(stat.get(".j3-money").attributes("data-j3-selectable")).toBe(String(mode));

    const list = mount(J3StatList, {
      props: {
        title: "Treasury",
        items: [{ label: "Cash", amount: 500, currency: "USD", kind: "balance" }],
        selectable: mode,
      },
    });
    expect(list.attributes("data-j3-selectable")).toBe(String(mode));
    expect(list.get(".j3-money").attributes("data-j3-selectable")).toBe(String(mode));
  }
});

it("J3Stat supports heading tone, change badge with explicit semantic changeTone, comparison label and footer slot", () => {
  const w = mount(J3Stat, {
    props: {
      framed: true,
      label: "Delayed orders",
      value: 3,
      tone: "heading",
      change: "▼ 25.0 %",
      changeTone: "gain",
      comparison: "vs last period",
    },
    slots: {
      footer: "<span>Dec 26</span><span>Today</span>",
    },
  });
  expect(w.get("strong.j3-stat-value").classes()).toContain("j3-stat-value--heading");
  expect(w.get(".j3-stat-change").classes()).toContain("j3-stat-change--gain");
  expect(w.get(".j3-stat-change").text()).toBe("▼ 25.0 %");
  expect(w.get(".j3-stat-comparison").text()).toBe("vs last period");
  expect(w.get(".j3-stat-footer").text()).toContain("Dec 26");
  expect(w.get(".j3-stat-footer").text()).toContain("Today");

  // Auto-inferred loss badge when changeTone is omitted.
  const loss = mount(J3Stat, {
    props: { label: "On-time rate", value: "96.4 %", change: "▼ 0.8 pp", comparison: "vs target" },
  });
  expect(loss.get(".j3-stat-change").classes()).toContain("j3-stat-change--loss");
});
