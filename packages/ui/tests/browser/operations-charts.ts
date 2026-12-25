import "../../../../fonts/fonts.css";
import { createApp, h } from "vue";
import UI, {
  J3Funnel,
  J3Gantt,
  J3Heatmap,
  J3MilestoneTrack,
  J3Provider,
  J3Stack,
  J3UptimeBar,
  type J3FunnelItem,
  type J3GanttItem,
  type J3HeatmapItem,
  type J3MilestoneTrackItem,
  type J3UptimeBarItem,
} from "../../src/index";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ACTIVITY: J3HeatmapItem[] = Array.from({ length: 7 * 24 }, (_, i) => ({
  label: `${DAYS[i % 7]} ${String(Math.floor(i / 7)).padStart(2, "0")}:00`,
  value: Math.round(
    (i % 7 < 5 ? 28 : 9) *
      Math.max(0.08, Math.sin(((Math.floor(i / 7) - 6) * Math.PI) / 15)) *
      (0.35 + ((i * 13) % 23) / 30),
  ),
}));

const CALENDAR: J3HeatmapItem[] = Array.from({ length: 14 }, (_, i) => ({
  label: `Apr ${i + 1}`,
  day: i + 1,
  value: i % 4 === 0 ? -120 - i * 10 : 180 + i * 25,
}));

const CARGO: J3FunnelItem[] = [
  { label: "Quoted", value: 240 },
  { label: "Confirmed", value: 186 },
  { label: "Packed", value: 143 },
  { label: "In transit", value: 102 },
  { label: "Delivered", value: 84 },
];

const SCHEDULE: J3GanttItem[] = [
  { label: "Production", start: 0, end: 8, range: "Apr 1–8", progress: 1 },
  { label: "Inspection", start: 7, end: 11, range: "Apr 8–11", progress: 1 },
  { label: "Load container", start: 10, end: 15, range: "Apr 11–15", progress: 0.6 },
  { label: "Port transfer", start: 15, end: 20, range: "Apr 16–20", progress: 0 },
  { label: "Ocean transit", start: 19, end: 30, range: "Apr 20–30", progress: 0 },
];

const STOPS: J3MilestoneTrackItem[] = [
  { label: "Supplier pickup", planned: "Apr 2", actual: "Apr 2", state: "ok" },
  { label: "Port arrival", planned: "Apr 4", actual: "Apr 5", delay: 1, state: "warning" },
  { label: "Vessel departure", planned: "Apr 7", actual: "Apr 7", state: "ok" },
  { label: "Destination port", planned: "Apr 26", eta: "Apr 27", delay: 1, state: "warning" },
  { label: "Delivery", planned: "Apr 30", eta: "Apr 30", state: "idle" },
];

const HEALTH: J3UptimeBarItem[] = Array.from({ length: 36 }, (_, i) => ({
  label: `Check ${i + 1}`,
  state: i === 12 ? "down" : [11, 13, 25].includes(i) ? "degraded" : "up",
  value: i === 12 ? 0 : 65 + ((i * 43) % 38),
}));

const events = { selected: [] as string[], retried: 0 };
(window as unknown as { operationsChartEvents: typeof events }).operationsChartEvents = events;

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "operations-charts";
host.style.cssText = "padding: 16px; max-width: 720px; width: 100%; box-sizing: border-box";

createApp(() =>
  h(J3Provider, null, () =>
    h(J3Stack, { gap: 20 }, () => [
      // Populated specimens
      h(J3Heatmap, {
        id: "hm-populated",
        label: "Deploys by hour",
        items: ACTIVITY,
        columns: 24,
        onSelect: (item: J3HeatmapItem, index: number) => {
          events.selected.push(`hm:${index}:${typeof item === "object" && item ? item.label ?? "" : item}`);
        },
      }),
      h(J3Heatmap, {
        id: "hm-calendar",
        label: "Daily net P&L",
        items: CALENDAR,
        calendar: true,
        offset: 2,
      }),
      h(J3Funnel, {
        id: "fn-populated",
        label: "Order pipeline",
        items: CARGO,
        onSelect: (item: J3FunnelItem, index: number) => {
          events.selected.push(`fn:${index}:${item.label ?? ""}`);
        },
      }),
      h(J3Gantt, {
        id: "gn-populated",
        label: "April schedule",
        items: SCHEDULE,
        today: 13,
        max: 30,
        onSelect: (item: J3GanttItem, index: number) => {
          events.selected.push(`gn:${index}:${item.label ?? ""}`);
        },
      }),
      h(J3MilestoneTrack, {
        id: "mt-populated",
        label: "Container route",
        items: STOPS,
        onSelect: (item: J3MilestoneTrackItem, index: number) => {
          events.selected.push(`mt:${index}:${item.label ?? ""}`);
        },
      }),
      h(J3UptimeBar, {
        id: "ub-populated",
        label: "Dispatch API · last 36 checks",
        items: HEALTH,
        onSelect: (item: J3UptimeBarItem, index: number) => {
          events.selected.push(`ub:${index}:${item.label ?? ""}`);
        },
      }),
      // Delegated states
      h(J3Funnel, { id: "fn-loading", loading: true }),
      h(J3Gantt, { id: "gn-empty", items: [] }),
      h(J3UptimeBar, {
        id: "ub-error",
        error: "Could not load the report.",
        onRetry: () => {
          events.retried += 1;
        },
      }),
      // Long-label narrow reflow stress specimens
      h(J3UptimeBar, {
        id: "ub-dense",
        label: "Dispatch API · 24 hours",
        items: Array.from({ length: 288 }, (_, i) => ({
          label: `${String(Math.floor(i / 12)).padStart(2, "0")}:${String((i % 12) * 5).padStart(2, "0")}`,
          state: i === 0 ? "unknown" : HEALTH[i % HEALTH.length].state,
        })),
      }),
      h(J3Funnel, {
        id: "fn-long",
        label: "Long-label enterprise customs clearance conversion pipeline",
        items: [
          { label: "Initial customs pre-declaration documentation submitted", value: 12400 },
          { label: "Final destination warehouse inspection and sign-off", value: 4180 },
        ],
      }),
      h(J3MilestoneTrack, {
        id: "mt-long",
        label: "Long-label intermodal route",
        items: [
          {
            label: "Shenzhen Yantian Consolidated Container Terminal Gate 14",
            planned: "Apr 04",
            eta: "Apr 09",
            delay: 5,
            state: "warning",
          },
        ],
      }),
      // RTL specimen
      h("div", { id: "ops-rtl-host", dir: "rtl" }, [
        h(J3Gantt, {
          id: "gn-rtl",
          label: "April schedule (RTL)",
          items: SCHEDULE.slice(0, 2),
          today: 5,
          max: 12,
        }),
      ]),
    ]),
  ),
)
  .use(UI)
  .mount(host);
