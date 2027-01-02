import "../../../../fonts/fonts.css";
import { createApp, h } from "vue";
import UI, {
  J3Gauge,
  J3Latency,
  J3Provider,
  J3Stack,
  J3StackBar,
  type J3StackBarItem,
} from "../../src/index";

const CAPACITY: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];

const events = { selected: [] as string[] };
(window as unknown as { statusChartEvents: typeof events }).statusChartEvents = events;

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "status-charts";
host.style.cssText = "padding: 16px; max-width: 720px";

createApp(() =>
  h(J3Provider, null, () =>
    h(J3Stack, { gap: 20 }, () => [
      // J3StackBar states
      h(J3StackBar, {
        id: "sb-populated",
        label: "Capacity",
        items: CAPACITY,
        onSelect: (item: J3StackBarItem) => {
          events.selected.push(typeof item === "number" ? String(item) : item.label ?? "");
        },
      }),
      h(J3StackBar, {
        id: "sb-empty",
        label: "Capacity",
        items: [],
      }),
      h(J3StackBar, {
        id: "sb-loading",
        label: "Capacity",
        loading: true,
      }),
      // J3Gauge states
      h(J3Gauge, {
        id: "gauge-under",
        label: "Disk storage",
        caption: "Resets monthly",
        value: 48,
        max: 100,
        marker: 70,
        markerLabel: "Limit",
      }),
      h(J3Gauge, {
        id: "gauge-at",
        label: "Worker quota",
        caption: "Resets Thu 04:00",
        value: 71,
        max: 100,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
      }),
      h(J3Gauge, {
        id: "gauge-ahead",
        label: "Weekly compute",
        caption: "Resets Thu 04:00",
        value: 73,
        max: 100,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
        paceWarning: "At this pace it runs out Wed 22:00",
      }),
      h(J3Gauge, {
        id: "gauge-full",
        label: "Export cap",
        caption: "Limit reached",
        value: 100,
        max: 100,
        marker: 85,
      }),
      h(J3Gauge, {
        id: "gauge-tone-ok",
        label: "Disk headroom",
        caption: "Healthy",
        value: 38,
        max: 100,
        tone: "ok",
      }),
      h(J3Gauge, {
        id: "gauge-tone-warn",
        label: "Queue pressure",
        caption: "Watch level",
        value: 76,
        max: 100,
        tone: "warn",
      }),
      h(J3Gauge, {
        id: "gauge-tone-danger",
        label: "Error budget",
        caption: "Critical",
        value: 92,
        max: 100,
        tone: "danger",
      }),
      h(J3Gauge, {
        id: "gauge-stacked",
        items: [
          { label: "CPU", caption: "Daily", value: 42, max: 100, marker: 60, markerLabel: "Target" },
          { label: "Memory", caption: "Daily", value: 84, max: 100, marker: 75, markerLabel: "Cap" },
        ],
      }),
      // Reduced motion provider
      h(J3Provider, { motion: "reduce" }, () =>
        h(J3Gauge, {
          id: "gauge-reduced-motion",
          label: "Reduced motion",
          value: 60,
          max: 100,
          marker: 50,
        }),
      ),
      // J3Latency
      h(J3Latency, {
        id: "latency-full",
        label: "Sync API",
        value: 148,
        max: 500,
        items: [122, 135, 181, 115, 152, 142, 148],
      }),
      h(J3Latency, {
        id: "latency-bare",
        label: "Fallback API",
        value: 92,
        max: 500,
      }),
      // Layout & reflow regression specimens (a2.6, a2.7, a2.8)
      h(J3Gauge, {
        id: "gauge-long-val",
        label: "Request throughput",
        caption: "Rolling window",
        value: 64,
        max: 100,
        valueText: "999,999,999,999 / 1,000,000,000,000 requests per minute",
      }),
      h(J3Gauge, {
        id: "gauge-end-cap",
        label: "Monthly quota",
        caption: "Resets monthly",
        value: 72,
        max: 100,
        marker: 92,
        markerLabel: "Projected monthly enterprise budget threshold limit",
      }),
      h(J3Gauge, {
        id: "gauge-center-cap",
        label: "Early pace",
        caption: "Resets weekly",
        value: 14,
        max: 100,
        marker: 16,
        markerLabel: "Expected weekly allocation checkpoint label",
      }),
      h(J3Gauge, {
        id: "gauge-stacked-mixed",
        items: [
          { label: "Short reading", caption: "Daily", value: 5, max: 100 },
          { label: "Wide reading", caption: "Daily", value: 50, max: 100, valueText: "9,999,999%" },
        ],
      }),
      h(J3StackBar, {
        id: "sb-long-legend",
        label: "Long legend allocation",
        items: [
          { label: "Enterprise compliance archive storage bucket snapshots", value: 48 },
          { label: "Realtime telemetry indices", value: 52 },
        ],
      }),
      // RTL gauge specimen (a6.3)
      h("div", { id: "gauge-rtl-host", dir: "rtl" }, [
        h(J3Gauge, {
          id: "gauge-rtl",
          label: "Disk storage",
          caption: "Resets monthly",
          value: 48,
          max: 100,
          marker: 70,
          markerLabel: "Limit",
        }),
      ]),
    ]),
  ),
)
  .use(UI)
  .mount(host);
