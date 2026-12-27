import { createApp, h } from "vue";
import UI, {
  J3DescriptionList,
  J3Provider,
  J3Stat,
  J3StatList,
  type J3StatListItem,
} from "../../src/index";

const TREASURY_ITEMS: readonly J3StatListItem[] = [
  { label: "Available cash", amount: 84240.5, currency: "USD", kind: "balance", code: true, group: "liquidity" },
  { label: "Pending inbound", amount: 12950, currency: "USD", kind: "in", signed: true, group: "liquidity" },
  { label: "Pending outbound", amount: 10000, currency: "USD", kind: "out", signed: true, group: "liquidity" },
  { label: "Weighted FX cost", value: "7.2410 CNY/USD", group: "fx" },
  { label: "30-day desk fees", amount: 318.5, currency: "USD", kind: "fee", group: "fx" },
  { label: "Open reconciliations", value: "2 awaiting · 1 partial", tone: "warn", group: "ops" },
];

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "stats";

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { id: "stats-body", style: "padding: 24px; display: grid; gap: 20px; max-width: 100%; box-sizing: border-box" }, [
      // J3Stat inventory states (C3 row 4) + tones, status, deltas, money.
      h("div", { id: "stat-states", style: "display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 12px; max-width: 100%" }, [
        h(J3Stat, { id: "s-loaded", framed: true, label: "Components", value: 70 }),
        h(J3Stat, { id: "s-loading", framed: true, label: "Components", loading: true }),
        h(J3Stat, { id: "s-error", framed: true, error: "Unavailable" }),
        h(J3Stat, { id: "s-gain", framed: true, label: "Throughput", value: "14.2 ms", detail: "+12% vs last week" }),
        h(J3Stat, { id: "s-loss", framed: true, label: "Render p95", value: "14.2 ms", detail: "▼ 12% vs last week" }),
        h(J3Stat, { id: "s-neutral", framed: true, label: "Bundle gzip", value: "41.2 KB", detail: "68% of 60 KB budget" }),
        h(J3Stat, { id: "s-info", framed: true, label: "Workers", value: 4, tone: "info" }),
        h(J3Stat, { id: "s-status-warn", framed: true, label: "Queue", value: 12, status: "warn" }),
        h(J3Stat, { id: "s-money", framed: true, label: "Treasury", value: 84240.5, currency: "USD", moneyKind: "balance" }),
      ]),
      // Reduced-motion provider subtree for skeleton sweep check.
      h(J3Provider, { motion: "reduce" }, () =>
        h("div", { id: "stats-reduced", style: "display: grid; gap: 12px; max-width: 100%" }, [
          h(J3Stat, { id: "s-loading-reduced", framed: true, loading: true }),
          h(J3StatList, { id: "sl-loading-reduced", loading: true }),
          h(J3DescriptionList, { id: "dl-loading-reduced", loading: true }),
        ]),
      ),
      // Long framed error and 63-char unbroken metric identifier for 412 px / 200% reflow coverage (a2.3).
      h("div", { id: "stat-reflow-stress", style: "display: grid; gap: 12px; width: 100%; min-width: 0" }, [
        h(J3Stat, {
          id: "s-error-long",
          framed: true,
          label: "Settlement feed",
          error: "The settlement feed could not be reached. Refresh to try again.",
        }),
        h(J3Stat, {
          id: "s-value-long",
          framed: true,
          label: "Batch identifier",
          value: "tx_20261220_settlement_clearing_batch_9f8e7d6c5b4a3210fedcba987",
        }),
      ]),
      // J3StatList inventory states (C3 row 5).
      h("div", { id: "stat-list-states", style: "display: grid; gap: 16px; max-width: 480px; width: 100%" }, [
        h(J3StatList, { id: "sl-grouped", title: "Treasury snapshot", items: TREASURY_ITEMS }),
        h(J3StatList, { id: "sl-loading", loading: true }),
        h(J3StatList, { id: "sl-empty", items: [] }),
        h(J3StatList, {
          id: "sl-long",
          title: "Settlement and clearing figures with long labels",
          items: [
            { label: "International container deposit settlement reserve balance", amount: 9876543.21, currency: "USD", kind: "balance", code: true, group: "a" },
            { label: "Cross-border intermediary clearing adjustment", value: "14 pending approvals · 2 escalations", tone: "warn", group: "b" },
          ],
        }),
      ]),
      // J3DescriptionList inventory states (C3 row 9).
      h("div", { id: "dl-states", style: "display: grid; gap: 16px; max-width: 480px; width: 100%" }, [
        h(J3DescriptionList, {
          id: "dl-default",
          items: {
            Commit: "cd721daf9e2a4b6c8d0e1f2a3b4c5d6e7f8a9b0c",
            Status: "✓ verified",
            Reference: "R14",
          },
          selectable: "all",
        }),
        h(J3DescriptionList, { id: "dl-loading", loading: true }),
        h(J3DescriptionList, {
          id: "dl-label-tones",
          items: [
            { label: "Why", value: "Show the reason", labelTone: "violet" },
            { label: "How", value: "Show the steps", labelTone: "sky" },
            { label: "Never", value: "Show the limit", labelTone: "link" },
            { label: "Updated", value: "Today" },
          ],
        }),
      ]),
    ]),
  ),
).use(UI).mount(target);
