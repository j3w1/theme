import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Ledger, J3Provider, type J3LedgerEntry, type J3LedgerItem } from "../src/index";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const SAMPLE_ITEMS: readonly J3LedgerItem[] = [
  {
    id: "mv-1",
    day: "Today · Dec 14",
    title: "Container deposit settlement",
    counterparty: "Bramblequay Freight Ltd",
    time: "14:08",
    kind: "out",
    amount: 18400,
    currency: "USD",
    status: "matched",
    statusLabel: "Matched · R12",
    evidence: "Wire #W12",
    showCode: false,
  },
  {
    id: "mv-2",
    day: "Today · Dec 14",
    title: "Inbound retail sweep",
    counterparty: "Larkspur Port Clearing",
    time: "11:42",
    kind: "in",
    amount: 26500,
    currency: "USD",
    status: "settled",
    statusLabel: "Settled",
    evidence: "Receipt #R09",
    showCode: false,
  },
  {
    id: "mv-3",
    day: "Today · Dec 14",
    title: "FX conversion USD → CNY",
    counterparty: "Alderstone Treasury Desk",
    time: "09:15",
    kind: "exchange",
    amount: 10000,
    currency: "USD",
    status: "pending",
    statusLabel: "Pending",
    initials: "MT",
    showCode: true,
  },
  {
    id: "mv-4",
    day: "Yesterday · Dec 13",
    title: "Carton printing balance",
    counterparty: "Tallowbox Packaging Co",
    time: "17:20",
    kind: "out",
    amount: 4320.5,
    currency: "USD",
    status: "matched",
    statusLabel: "Matched",
    evidence: "Inv #SP-441",
    showCode: false,
  },
  {
    id: "mv-5",
    day: "Yesterday · Dec 13",
    title: "Customs brokerage hold",
    counterparty: "Pacific Basin Agency",
    time: "15:05",
    kind: "fee",
    amount: 640,
    currency: "USD",
    status: "declined",
    statusLabel: "Declined",
    initials: "PB",
    showCode: false,
  },
];

it("J3Ledger renders grouped day headers, net totals (excluding declined), and rows", () => {
  const wrapper = mount(J3Ledger, {
    props: { items: SAMPLE_ITEMS, currency: "USD", grouped: true },
  });

  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Ledger");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.classes()).toContain("j3-ledger");

  const list = wrapper.find('.j3-ledger-groups[role="list"]');
  expect(list.exists()).toBe(true);
  expect(list.attributes("aria-label")).toBe("Ledger movements");

  const groups = wrapper.findAll(".j3-ledger-day-group");
  expect(groups).toHaveLength(2);

  // Day 1 net: -18400 + 26500 + 10000 = +18,100.00
  expect(groups[0]!.find(".j3-ledger-day-label").text()).toBe("Today · Dec 14");
  const day1Money = groups[0]!.find('.j3-ledger-day-head [data-j3-cmp="J3Money"]');
  expect(day1Money.attributes("data-money")).toBe("in");
  expect(day1Money.find(".j3-money-num").text()).toBe("+$18,100.00");

  // Day 2 net: -4320.50 (declined mv-5 excluded)
  expect(groups[1]!.find(".j3-ledger-day-label").text()).toBe("Yesterday · Dec 13");
  const day2Money = groups[1]!.find('.j3-ledger-day-head [data-j3-cmp="J3Money"]');
  expect(day2Money.attributes("data-money")).toBe("out");
  expect(day2Money.find(".j3-money-num").text()).toBe("−$4,320.50");

  const rows = wrapper.findAll('.j3-ledger-row[role="listitem"]');
  expect(rows).toHaveLength(5);
  expect(rows[0]!.classes()).toContain("j3-ledger-row--clickable");
  expect(rows[0]!.classes()).not.toContain("j3-ledger-row--muted");
  expect(rows[0]!.find(".j3-ledger-title").text()).toBe("Container deposit settlement");
  expect(rows[0]!.find(".j3-ledger-meta").text()).toContain("Bramblequay Freight Ltd");
  expect(rows[0]!.find(".j3-ledger-meta").text()).toContain("14:08");
  expect(rows[0]!.find('[data-j3-cmp="J3Status"]').text()).toBe("Matched · R12");
});

it("J3Ledger shows no status and no day header that the app did not give (#382)", () => {
  const wrapper = mount(J3Ledger, {
    props: {
      items: [
        { id: "d-1", day: "Today", title: "Wire", amount: 5, status: "settled" },
        { id: "d-2", title: "Fee", amount: -1 },
        { id: "d-3", title: "Note", amount: 2, statusLabel: "In review" },
      ],
    },
  });
  expect(wrapper.text()).not.toMatch(/Recorded|Recent/);

  // Rows without a day come first, so they never read as part of Today.
  const groups = wrapper.findAll(".j3-ledger-day-group");
  expect(groups.map((group) => group.findAll(".j3-ledger-title").map((title) => title.text()))).toEqual([["Fee", "Note"], ["Wire"]]);
  expect(groups[0]!.find(".j3-ledger-day-head").exists()).toBe(false);
  expect(wrapper.findAll(".j3-ledger-day-label").map((label) => label.text())).toEqual(["Today"]);

  const status = (index: number) => wrapper.findAll(".j3-ledger-row")[index]!.find('[data-j3-cmp="J3Status"]');
  expect(status(0).exists()).toBe(false);
  expect(status(1).text()).toBe("In review");
  expect(status(2).text()).toBe("Settled");
});

it("J3Ledger renders flat list when grouped is false or no items carry a day", () => {
  const flatByProp = mount(J3Ledger, {
    props: { items: SAMPLE_ITEMS.slice(0, 2), grouped: false, label: "Recent wires" },
  });
  expect(flatByProp.find(".j3-ledger-groups").exists()).toBe(false);
  const flatList = flatByProp.find('.j3-ledger-list[role="list"]');
  expect(flatList.exists()).toBe(true);
  expect(flatList.attributes("aria-label")).toBe("Recent wires");
  expect(flatByProp.findAll(".j3-ledger-day-head")).toHaveLength(0);
  expect(flatByProp.findAll(".j3-ledger-row")).toHaveLength(2);

  const flatNoDay = mount(J3Ledger, {
    props: {
      items: [{ id: "u-1", title: "Wire fee", amount: -15, currency: "USD", status: "settled" }],
      grouped: true,
    },
  });
  expect(flatNoDay.find(".j3-ledger-list").exists()).toBe(true);
  expect(flatNoDay.find(".j3-ledger-day-head").exists()).toBe(false);
});

it("J3Ledger styles pending and declined rows as muted and disables declined amounts", () => {
  const wrapper = mount(J3Ledger, {
    props: { items: SAMPLE_ITEMS, grouped: false },
  });
  const rows = wrapper.findAll(".j3-ledger-row");

  // Pending row (mv-3): muted, neutral money, showCode=true, initials="MT"
  const pendingRow = rows[2]!;
  expect(pendingRow.classes()).toContain("j3-ledger-row--muted");
  expect(pendingRow.find(".j3-fin-icon--initials").text()).toBe("MT");
  const pendingMoney = pendingRow.find('[data-j3-cmp="J3Money"]');
  expect(pendingMoney.attributes("data-money")).toBe("neutral");
  expect(pendingMoney.attributes("aria-disabled")).toBeUndefined();
  expect(pendingMoney.find(".j3-money-code").text()).toBe("USD");
  expect(pendingRow.find('[data-j3-cmp="J3Status"]').text()).toBe("Pending");

  // Declined row (mv-5): muted, disabled money (data-money="note", aria-disabled="true")
  const declinedRow = rows[4]!;
  expect(declinedRow.classes()).toContain("j3-ledger-row--muted");
  expect(declinedRow.find(".j3-fin-icon--initials").text()).toBe("PB");
  const declinedMoney = declinedRow.find('[data-j3-cmp="J3Money"]');
  expect(declinedMoney.attributes("data-money")).toBe("note");
  expect(declinedMoney.attributes("aria-disabled")).toBe("true");
  expect(declinedRow.find('[data-j3-cmp="J3Status"]').text()).toBe("Declined");
});

it("J3Ledger derives initials from counterparty or title when avatar is set and renders circular kind icon otherwise", () => {
  const wrapper = mount(J3Ledger, {
    props: {
      grouped: false,
      items: [
        { id: "a-1", title: "Payout", counterparty: "Larkspur Clearing", avatar: true, amount: 500, kind: "in", status: "confirmed" },
        { id: "a-2", title: "Treasury Sweep", avatar: true, amount: 250, kind: "transfer", status: "awaiting" },
        { id: "a-3", title: "Wire out", amount: 1200, kind: "out", status: "unmatched" },
        { id: "a-4", title: "Partial settle", amount: 300, kind: "in", status: "partial" },
        { id: "a-5", title: "Custom status", amount: 100, kind: "fee", status: "custom" },
      ],
    },
  });

  const rows = wrapper.findAll(".j3-ledger-row");
  expect(rows[0]!.find(".j3-fin-icon--initials").text()).toBe("LC");
  expect(rows[1]!.find(".j3-fin-icon--initials").text()).toBe("TS");
  expect(rows[2]!.find(".j3-fin-icon--out svg").exists()).toBe(true);
  expect(rows[2]!.find('[data-j3-cmp="J3Status"]').text()).toBe("Unmatched");
  expect(rows[3]!.find('[data-j3-cmp="J3Status"]').text()).toBe("Partial");
  expect(rows[4]!.find('[data-j3-cmp="J3Status"]').text()).toBe("custom");
});

it("J3Ledger validates evidenceHref through row-url.ts and emits evidence without bubbling select", async () => {
  const items: readonly J3LedgerItem[] = [
    { id: "e-1", title: "No address", amount: 100, evidence: "Wire #W12" },
    { id: "e-2", title: "External safe href", amount: 200, evidence: "Receipt #R09", evidenceHref: "https://example.invalid/receipts/r09" },
    { id: "e-3", title: "Relative safe href", amount: 300, evidence: "Inv #441", evidenceHref: "/docs/inv-441" },
    { id: "e-4", title: "Unsafe javascript href", amount: 400, evidence: "Bad link", evidenceHref: "javascript:alert(1)" },
    { id: "e-5", title: "Unsafe protocol-relative href", amount: 500, evidence: "Evil host", evidenceHref: "//evil.example/x" },
  ];
  const wrapper = mount(J3Ledger, { props: { items, grouped: false, onEvidence: () => {} } });
  const rows = wrapper.findAll(".j3-ledger-row");

  const ev0 = rows[0]!.find(".j3-ledger-ev");
  expect(ev0.element.tagName).toBe("BUTTON");
  expect(ev0.attributes("href")).toBeUndefined();
  expect(ev0.attributes("target")).toBeUndefined();

  const ev1 = rows[1]!.find(".j3-ledger-ev");
  expect(ev1.element.tagName).toBe("A");
  expect(ev1.attributes("href")).toBe("https://example.invalid/receipts/r09");
  expect(ev1.attributes("target")).toBe("_blank");
  expect(ev1.attributes("rel")).toBe("noopener noreferrer");

  const ev2 = rows[2]!.find(".j3-ledger-ev");
  expect(ev2.element.tagName).toBe("A");
  expect(ev2.attributes("href")).toBe("/docs/inv-441");
  expect(ev2.attributes("target")).toBeUndefined();

  // Unsafe URLs must never emit an href attribute
  const ev3 = rows[3]!.find(".j3-ledger-ev");
  expect(ev3.element.tagName).toBe("BUTTON");
  expect(ev3.attributes("href")).toBeUndefined();
  expect(wrapper.html()).not.toContain("javascript:");

  const ev4 = rows[4]!.find(".j3-ledger-ev");
  expect(ev4.element.tagName).toBe("BUTTON");
  expect(ev4.attributes("href")).toBeUndefined();

  // Clicking evidence emits evidence and stops propagation so select does not fire
  await ev0.trigger("click");
  await ev3.trigger("click");
  expect(wrapper.emitted("evidence")).toHaveLength(2);
  expect(wrapper.emitted("evidence")![0]).toEqual([items[0]]);
  expect(wrapper.emitted("evidence")![1]).toEqual([items[3]]);
  expect(wrapper.emitted("select")).toBeUndefined();
});

it("J3Ledger keeps listitem non-focusable and exposes a named native row select button independent of evidence", async () => {
  const items = SAMPLE_ITEMS.slice(0, 2);
  const wrapper = mount(J3Ledger, { props: { items, grouped: false, onEvidence: () => {} } });
  const row0 = wrapper.findAll(".j3-ledger-row")[0]!;

  expect(row0.attributes("role")).toBe("listitem");
  expect(row0.attributes("tabindex")).toBeUndefined();

  const selectBtn = row0.find("button.j3-ledger-select");
  expect(selectBtn.exists()).toBe(true);
  expect(selectBtn.attributes("type")).toBe("button");
  expect(selectBtn.attributes("aria-label")).toBe("Container deposit settlement — Bramblequay Freight Ltd");

  // No nested interactive controls: evidence is a sibling branch, never a descendant of the select button
  const ev0 = row0.find(".j3-ledger-ev");
  expect(ev0.exists()).toBe(true);
  expect(selectBtn.element.contains(ev0.element)).toBe(false);

  await selectBtn.trigger("click");
  expect(wrapper.emitted("select")).toHaveLength(1);
  expect(wrapper.emitted("select")![0]).toEqual([items[0]]);

  // Clicking evidence does not trigger row select
  await ev0.trigger("click");
  expect(wrapper.emitted("evidence")).toHaveLength(1);
  expect(wrapper.emitted("select")).toHaveLength(1);
});

it("J3Ledger evidence without a listener is an ordinary link, or plain text without an allowed address (A401)", async () => {
  const items: readonly J3LedgerItem[] = [
    { id: "p-1", title: "External", amount: 1, evidence: "Receipt #R09", evidenceHref: "https://example.invalid/r09" },
    { id: "p-2", title: "Local", amount: 1, evidence: "Inv #441", evidenceHref: "#inv-441" },
    { id: "p-3", title: "None", amount: 1, evidence: "Wire #W12" },
    { id: "p-4", title: "Refused", amount: 1, evidence: "Bad link", evidenceHref: "javascript:alert(1)" },
  ];
  const wrapper = mount(J3Ledger, { props: { items, grouped: false }, attachTo: document.body });
  const evidence = () => wrapper.findAll(".j3-ledger-ev");
  const click = (el: Element, init: MouseEventInit = {}) => {
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
    // Read what the component decided, then stop the page from following the link.
    let native = false;
    const onDocument = (e: MouseEvent) => { native = !e.defaultPrevented; e.preventDefault(); };
    document.addEventListener("click", onDocument);
    el.dispatchEvent(event);
    document.removeEventListener("click", onDocument);
    return !native && event.defaultPrevented;
  };

  expect(evidence().map((ev) => ev.element.tagName)).toEqual(["A", "A", "SPAN", "SPAN"]);
  expect(evidence().map((ev) => ev.text())).toEqual(["Receipt #R09 (opens in a new tab)", "Inv #441", "Wire #W12", "Bad link"]);
  expect(evidence().map((ev) => ev.find("svg.j3-ledger-ev-out").exists())).toEqual([true, false, false, false]);
  expect(evidence()[0]!.attributes()).toMatchObject({ href: "https://example.invalid/r09", target: "_blank", rel: "noopener noreferrer" });
  expect(evidence()[2]!.attributes("tabindex")).toBeUndefined();
  expect(wrapper.html()).not.toContain("j3documentviewer");
  for (const ev of evidence()) expect(click(ev.element)).toBe(false);
  expect(wrapper.emitted("evidence")).toBeUndefined();
  expect(wrapper.emitted("select")).toBeUndefined();

  // A listener added later makes every row clickable: a plain click is the event, a modified one stays the browser's.
  await wrapper.setProps({ onEvidence: () => {} } as Record<string, unknown>);
  expect(evidence().map((ev) => ev.element.tagName)).toEqual(["A", "A", "BUTTON", "BUTTON"]);
  expect(evidence()[0]!.find("svg.j3-ledger-ev-out").exists()).toBe(false);
  for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) expect(click(evidence()[0]!.element, init)).toBe(false);
  expect(wrapper.emitted("evidence")).toBeUndefined();
  expect(click(evidence()[0]!.element)).toBe(true);
  expect(wrapper.emitted("evidence")).toEqual([[items[0]]]);
  expect(wrapper.emitted("select")).toBeUndefined();

  // Removed again, the rows go back; a listener for one event (@evidence.once) counts too.
  await wrapper.setProps({ onEvidence: undefined } as Record<string, unknown>);
  expect(evidence().map((ev) => ev.element.tagName)).toEqual(["A", "A", "SPAN", "SPAN"]);
  await wrapper.setProps({ onEvidenceOnce: () => {} } as Record<string, unknown>);
  expect(evidence().map((ev) => ev.element.tagName)).toEqual(["A", "A", "BUTTON", "BUTTON"]);
  wrapper.unmount();
});

it("J3Ledger separates mixed-currency day totals by normalized currency in first-appearance order (DOM and SSR)", async () => {
  const mixedItems: readonly J3LedgerItem[] = [
    { id: "mx-1", day: "Today · Dec 14", title: "US wire receipt", kind: "in", amount: 100, currency: " usd ", status: "settled" },
    { id: "mx-2", day: "Today · Dec 14", title: "CNY supplier rebate", kind: "in", amount: 100, currency: "cny", status: "settled" },
    { id: "mx-3", day: "Yesterday · Dec 13", title: "Single currency fee", kind: "out", amount: 25, status: "matched" },
  ];
  const wrapper = mount(J3Ledger, {
    props: { items: mixedItems, currency: " usd ", grouped: true },
  });

  const groups = wrapper.findAll(".j3-ledger-day-group");
  expect(groups).toHaveLength(2);

  // Mixed-currency day renders separate per-currency totals ordered USD then CNY (never +$200.00)
  const mixedHead = groups[0]!.find(".j3-ledger-day-head");
  expect(mixedHead.find(".j3-ledger-day-totals").exists()).toBe(true);
  const mixedTotals = mixedHead.findAll('[data-j3-cmp="J3Money"]');
  expect(mixedTotals).toHaveLength(2);
  expect(mixedTotals[0]!.find(".j3-money-num").text()).toBe("+$100.00");
  expect(mixedTotals[0]!.find(".j3-money-code").text()).toBe("USD");
  expect(mixedTotals[1]!.find(".j3-money-num").text()).toBe("+¥100.00");
  expect(mixedTotals[1]!.find(".j3-money-code").text()).toBe("CNY");
  expect(mixedHead.text()).not.toContain("200");

  // Single-currency day renders one direct J3Money total identically to v1.38 (no wrapper, no code chip)
  const singleHead = groups[1]!.find(".j3-ledger-day-head");
  expect(singleHead.find(".j3-ledger-day-totals").exists()).toBe(false);
  const singleTotals = singleHead.findAll('[data-j3-cmp="J3Money"]');
  expect(singleTotals).toHaveLength(1);
  expect(singleTotals[0]!.find(".j3-money-num").text()).toBe("−$25.00");
  expect(singleTotals[0]!.find(".j3-money-code").exists()).toBe(false);

  // SSR output also separates +100 USD and +100 CNY without summing across currencies
  const App = defineComponent({
    render: () => h(J3Provider, null, () => h(J3Ledger, { items: mixedItems, currency: "USD", grouped: true })),
  });
  const html = await renderToString(createSSRApp(App).use(UI));
  expect(html).toContain("j3-ledger-day-totals");
  expect(html).toContain("plus 100.00 US dollars");
  expect(html).toContain('<span class="j3-money-code">USD</span>');
  expect(html).toContain("plus 100.00 Chinese yuan");
  expect(html).toContain('<span class="j3-money-code">CNY</span>');
  expect(html).not.toContain("200.00");
});

it("J3Ledger wraps content in J3ScrollArea when height is set", () => {
  const withoutHeight = mount(J3Ledger, { props: { items: SAMPLE_ITEMS } });
  expect(withoutHeight.find('[data-j3-cmp="J3ScrollArea"]').exists()).toBe(false);

  const withHeight = mount(J3Ledger, { props: { items: SAMPLE_ITEMS, height: 320 } });
  const scrollArea = withHeight.find('[data-j3-cmp="J3ScrollArea"]');
  expect(scrollArea.exists()).toBe(true);
  expect(scrollArea.attributes("style")).toContain("height: 320px");
  expect(scrollArea.find(".j3-scroll-area-viewport").attributes("aria-label")).toBe("Ledger movements");
});

it("J3Ledger renders loading, error with retry, and empty states", async () => {
  const loading = mount(J3Ledger, { props: { loading: true } });
  expect(loading.classes()).toContain("j3-ledger--loading");
  expect(loading.attributes("aria-busy")).toBe("true");
  expect(loading.findAll('[data-j3-cmp="J3Skeleton"]')).toHaveLength(3);
  expect(loading.findAll(".j3-skeleton--avatar")).toHaveLength(3);

  const errored = mount(J3Ledger, { props: { error: "Ledger service unavailable." } });
  expect(errored.classes()).toContain("j3-ledger--error");
  const errorState = errored.find('[data-j3-cmp="J3ErrorState"]');
  expect(errorState.exists()).toBe(true);
  expect(errorState.text()).toContain("Could not load movements");
  expect(errorState.text()).toContain("Ledger service unavailable.");
  await errorState.find("button.j3-error-state-retry").trigger("click");
  expect(errored.emitted("retry")).toHaveLength(1);

  const emptyDefault = mount(J3Ledger, { props: { items: [] } });
  expect(emptyDefault.classes()).toContain("j3-ledger--empty");
  expect(emptyDefault.find(".j3-empty-hairline").exists()).toBe(true);
  expect(emptyDefault.find(".j3-fin-empty-zero").text()).toBe("0");
  expect(emptyDefault.find(".j3-fin-empty-title").text()).toBe("No movements yet");
  expect(emptyDefault.find(".j3-fin-empty-cap").text()).toBe("Transfers, fees and settlements appear here.");

  const emptyCustom = mount(J3Ledger, { props: { items: [], empty: "No settlements recorded yet" } });
  expect(emptyCustom.find(".j3-fin-empty-title").text()).toBe("No settlements recorded yet");
});

it("J3Ledger renders via SSR and hydrates cleanly without warnings", async () => {
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const App = defineComponent({
    render: () =>
      h(J3Provider, null, () =>
        h(J3Ledger, {
          items: SAMPLE_ITEMS.slice(0, 3),
          currency: "USD",
          grouped: true,
          height: 240,
        }),
      ),
  });

  const html = await renderToString(createSSRApp(App).use(UI));
  expect(html).toContain('data-j3-cmp="J3Ledger"');
  expect(html).toContain("Container deposit settlement");
  expect(html).toContain("Today · Dec 14");

  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.appendChild(host);

  const app = createSSRApp(App).use(UI);
  app.mount(host);
  expect(host.querySelectorAll(".j3-ledger-row")).toHaveLength(3);
  expect(warnSpy).not.toHaveBeenCalled();
  app.unmount();
});

it("J3Ledger renders quiet and warn gap entries between day groups and in flat mode without affecting totals or emitting events (#1178)", async () => {
  const withGap: readonly J3LedgerEntry[] = [
    SAMPLE_ITEMS[0]!,
    SAMPLE_ITEMS[1]!,
    { id: "gap-1", kind: "gap", label: "Dec 11–13 · 3 days with no movements" },
    { ...SAMPLE_ITEMS[3]!, day: "Dec 10" },
    { id: "gap-2", kind: "gap", tone: "warn", days: 21 },
    { ...SAMPLE_ITEMS[4]!, day: "Nov 18" },
  ];

  const grouped = mount(J3Ledger, {
    props: { items: withGap, currency: "USD", grouped: true },
  });

  const children = [...grouped.find(".j3-ledger-groups").element.children];
  expect(children.map((el) => el.classList[0])).toEqual([
    "j3-ledger-day-group",
    "j3-ledger-gap",
    "j3-ledger-day-group",
    "j3-ledger-gap",
    "j3-ledger-day-group",
  ]);

  const gaps = grouped.findAll(".j3-ledger-gap");
  expect(gaps).toHaveLength(2);

  const quietGap = gaps[0]!;
  expect(quietGap.classes()).not.toContain("j3-ledger-gap--warn");
  expect(quietGap.attributes("role")).toBe("listitem");
  expect(quietGap.attributes("tabindex")).toBeUndefined();
  expect(quietGap.find(".j3-ledger-gap-label").text()).toBe("Dec 11–13 · 3 days with no movements");
  expect(quietGap.find(".j3-ledger-gap-icon").exists()).toBe(false);
  expect(quietGap.find("button.j3-ledger-select").exists()).toBe(false);
  expect(quietGap.find('[data-j3-cmp="J3Money"]').exists()).toBe(false);
  expect(quietGap.find('[data-j3-cmp="J3Status"]').exists()).toBe(false);
  expect(quietGap.find(".j3-fin-icon").exists()).toBe(false);

  const warnGap = gaps[1]!;
  expect(warnGap.classes()).toContain("j3-ledger-gap--warn");
  expect(warnGap.attributes("role")).toBe("listitem");
  expect(warnGap.attributes("tabindex")).toBeUndefined();
  expect(warnGap.find(".j3-ledger-gap-label").text()).toBe("21 days missing from the records");
  expect(warnGap.find('.j3-ledger-gap-icon[data-j3-cmp="J3Icon"] svg').exists()).toBe(true);
  expect(warnGap.find("button.j3-ledger-select").exists()).toBe(false);
  expect(warnGap.find('[data-j3-cmp="J3Money"]').exists()).toBe(false);

  // Day totals exclude gap entries: Day 1 = -18400 + 26500 = +8,100.00; Day 2 = -4,320.50; Day 3 = $0.00 (declined)
  const dayHeads = grouped.findAll(".j3-ledger-day-head");
  expect(dayHeads).toHaveLength(3);
  expect(dayHeads[0]!.find(".j3-money-num").text()).toBe("+$8,100.00");
  expect(dayHeads[1]!.find(".j3-money-num").text()).toBe("−$4,320.50");
  expect(dayHeads[2]!.find(".j3-money-num").text()).toBe("$0.00");

  await quietGap.trigger("click");
  await warnGap.trigger("click");
  expect(grouped.emitted("select")).toBeUndefined();
  expect(grouped.emitted("evidence")).toBeUndefined();

  // Same day on both sides of a gap stays split around the gap
  const splitSameDay = mount(J3Ledger, {
    props: {
      items: [
        SAMPLE_ITEMS[0]!,
        { id: "gap-split", kind: "gap", label: "Missing hours" },
        SAMPLE_ITEMS[1]!,
      ],
      grouped: true,
    },
  });
  expect([...splitSameDay.find(".j3-ledger-groups").element.children].map((el) => el.classList[0])).toEqual([
    "j3-ledger-day-group",
    "j3-ledger-gap",
    "j3-ledger-day-group",
  ]);

  // Flat mode renders default days text (including singular 1 day) and omits the label span when blank or invalid
  const flat = mount(J3Ledger, {
    props: {
      items: [
        SAMPLE_ITEMS[0]!,
        { id: "gap-flat", kind: "gap", days: 3 },
        { id: "gap-one-quiet", kind: "gap", days: 1 },
        { id: "gap-one-warn", kind: "gap", tone: "warn", days: 1 },
        { id: "gap-zero", kind: "gap", days: 0 },
        { id: "gap-blank", kind: "gap", label: "   " },
        SAMPLE_ITEMS[3]!,
      ],
      grouped: false,
    },
  });
  const flatChildren = [...flat.find(".j3-ledger-list").element.children];
  expect(flatChildren.map((el) => el.classList[0])).toEqual([
    "j3-ledger-row",
    "j3-ledger-gap",
    "j3-ledger-gap",
    "j3-ledger-gap",
    "j3-ledger-gap",
    "j3-ledger-gap",
    "j3-ledger-row",
  ]);
  const flatGaps = flat.findAll(".j3-ledger-gap");
  expect(flatGaps[0]!.find(".j3-ledger-gap-label").text()).toBe("3 days with no movements");
  expect(flatGaps[1]!.find(".j3-ledger-gap-label").text()).toBe("1 day with no movements");
  expect(flatGaps[2]!.find(".j3-ledger-gap-label").text()).toBe("1 day missing from the records");
  expect(flatGaps[3]!.find(".j3-ledger-gap-label").exists()).toBe(false);
  expect(flatGaps[4]!.find(".j3-ledger-gap-label").exists()).toBe(false);

  // SSR renders both quiet and warn gap dividers cleanly and hydrates without warnings
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const App = defineComponent({
    render: () => h(J3Provider, null, () => h(J3Ledger, { items: withGap, currency: "USD", grouped: true })),
  });
  const html = await renderToString(createSSRApp(App).use(UI));
  expect(html).toContain('class="j3-ledger-gap" role="listitem"');
  expect(html).toContain('class="j3-ledger-gap j3-ledger-gap--warn" role="listitem"');
  expect(html).toContain("Dec 11–13 · 3 days with no movements");
  expect(html).toContain("21 days missing from the records");
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.appendChild(host);
  const app = createSSRApp(App).use(UI);
  app.mount(host);
  expect(host.querySelectorAll(".j3-ledger-gap")).toHaveLength(2);
  expect(host.querySelectorAll(".j3-ledger-gap--warn")).toHaveLength(1);
  expect(warnSpy).not.toHaveBeenCalled();
  app.unmount();
});
