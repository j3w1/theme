import { createApp, h, ref } from "vue";
import UI, {
  J3AllocationSplit,
  J3Budget,
  J3CashFlow,
  J3PnLCalendar,
  J3Provider,
  type J3AllocationSplitItem,
  type J3CashFlowPeriod,
  type J3PnLDay,
} from "../../src/index";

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
  { day: 9, amount: 1890 },
  { day: 10, amount: 740 },
  { day: 11, amount: 1310 },
  { day: 12, amount: -260 },
  { day: 13, amount: 0 },
  { day: 14, amount: 2480 },
  { day: 15, amount: 510 },
  { day: 16, amount: -690 },
  { day: 17, amount: 1190 },
  { day: 18, amount: 830 },
  { day: 19, amount: 0 },
  { day: 20, amount: 0 },
  { day: 21, amount: 1640 },
  { day: 22, amount: -410 },
  { day: 23, amount: 980 },
  { day: 24, amount: 1520 },
  { day: 25, amount: 0 },
  { day: 26, amount: 420 },
  { day: 27, amount: -890 },
  { day: 28, amount: 2110 },
];

const events = ref<string[]>([]);
(window as unknown as { __fpEvents?: () => string[]; __clearFpEvents?: () => void }).__fpEvents = () => [...events.value];
(window as unknown as { __clearFpEvents?: () => void }).__clearFpEvents = () => {
  events.value = [];
};

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "finance-planning";

createApp(() =>
  h(J3Provider, null, () =>
    h(
      "div",
      {
        id: "fp-body",
        style: "padding: 24px; display: grid; gap: 24px; max-width: 100%; box-sizing: border-box",
      },
      [
        h(J3AllocationSplit, {
          id: "alloc-populated",
          title: "December settlement split",
          currency: "USD",
          items: ALLOCATION_ITEMS,
          onSelect: (item: J3AllocationSplitItem) => events.value.push(`alloc:${item.id}`),
        }),
        h(J3AllocationSplit, { id: "alloc-loading", loading: true }),
        h(J3AllocationSplit, { id: "alloc-empty", title: "December settlement split", items: [] }),
        h(J3AllocationSplit, {
          id: "alloc-error",
          error: "Allocation breakdown unavailable.",
          onRetry: () => events.value.push("alloc:retry"),
        }),

        h(J3CashFlow, {
          id: "cf-populated",
          title: "6-month cash flow",
          currency: "USD",
          periods: CASHFLOW_PERIODS,
          onSelect: (period: J3CashFlowPeriod) => events.value.push(`cf:${period.label}`),
        }),
        h(J3CashFlow, { id: "cf-loading", loading: true }),
        h(J3CashFlow, { id: "cf-empty", title: "6-month cash flow", periods: [] }),
        h(J3CashFlow, {
          id: "cf-error",
          error: "Cash flow data timed out.",
          onRetry: () => events.value.push("cf:retry"),
        }),

        h(J3Budget, {
          id: "bgt-on-track",
          label: "Monthly freight budget",
          spent: 13200,
          limit: 26000,
          period: "Dec 2026 · day 14 of 31",
          currency: "USD",
          pacePct: 55,
        }),
        h(J3Budget, {
          id: "bgt-near-limit",
          label: "Customs brokerage",
          spent: 8400,
          limit: 9500,
          period: "Dec 2026 · day 14 of 31",
          currency: "USD",
          variant: "bar",
          pacePct: 60,
        }),
        h(J3Budget, {
          id: "bgt-over-budget",
          label: "Urgent air courier",
          spent: 5400,
          limit: 4500,
          period: "Dec 2026 · day 14 of 31",
          currency: "USD",
          variant: "ring",
        }),
        h(J3Budget, { id: "bgt-loading", loading: true }),
        h(J3Budget, { id: "bgt-empty", limit: 0 }),

        h(J3PnLCalendar, {
          id: "pnl-populated",
          month: "Dec 2026",
          currency: "USD",
          days: PNL_DAYS,
          startOffset: 2,
          onSelect: (day: J3PnLDay) => events.value.push(`pnl:${day.day}`),
        }),
        h(J3PnLCalendar, { id: "pnl-loading", loading: true }),
        h(J3PnLCalendar, { id: "pnl-empty", month: "Dec 2026", days: [] }),
      ],
    ),
  ),
)
  .use(UI)
  .mount(target);
