import { createApp, defineComponent, h, ref } from "vue";
import UI, {
  J3Button,
  J3Card,
  J3CommandPalette,
  J3FilterBar,
  J3Gauge,
  J3Provider,
  J3Stack,
  type J3CommandPaletteItem,
  type J3CommandPaletteScope,
  type J3FilterBarOption,
  type J3GaugeMode,
} from "../../src/index";

const FILTER_OPTIONS: readonly J3FilterBarOption[] = [
  {
    key: "group",
    label: "Group by",
    defaultValue: "status",
    choices: [
      { value: "status", label: "Status" },
      { value: "owner", label: "Owner" },
      { value: "priority", label: "Priority" },
    ],
  },
  {
    key: "supplier",
    label: "Supplier",
    defaultValue: "north",
    choices: [
      { value: "north", label: "North Pier" },
      { value: "alder", label: "Alder Quay" },
      { value: "pine", label: "Pine Basin" },
      { value: "cedar", label: "Cedar Dock" },
      { value: "maple", label: "Maple Wharf" },
    ],
  },
  {
    key: "needsYou",
    label: "Needs you only",
    kind: "toggle",
    defaultValue: false,
  },
];

const PALETTE_SCOPES: readonly J3CommandPaletteScope[] = [
  { id: "orders", label: "Orders" },
  { id: "chats", label: "Chats" },
  { id: "files", label: "Files" },
];

const INITIAL_PALETTE_ITEMS: readonly J3CommandPaletteItem[] = [
  { id: "file-1", label: "Packing list.pdf", group: "Files", scope: "files", details: "Supplier docs" },
  { id: "chat-1", label: "North Pier quote", group: "Chats", scope: "chats", details: "2 unread", recent: 3 },
  { id: "need-1", label: "Approve payout #402", scope: "orders", details: "Waiting on you", needsYou: true, recent: 1 },
  { id: "order-1", label: "Order #402", group: "Orders", scope: "orders", details: "In transit", recent: 5 },
];

const FIXED_NOW = Date.UTC(2027, 0, 2, 12, 0, 0);

const App = defineComponent({
  setup() {
    const query = ref("");
    const active = ref<string | number | undefined>("All");
    const filterValues = ref<Record<string, string | number | boolean>>({
      group: "status",
      supplier: "north",
      needsYou: false,
    });

    const paletteOpen = ref(false);
    const paletteItems = ref<J3CommandPaletteItem[]>([...INITIAL_PALETTE_ITEMS]);
    const lastAction = ref("");

    const gaugeMode = ref<J3GaugeMode>("used");
    const refreshCount = ref(0);

    const mutateLiveItems = () => {
      paletteItems.value = [
        { id: "file-1", label: "Packing list.pdf (live)", group: "Files", scope: "files", details: "Updated", needsYou: true },
        { id: "chat-1", label: "North Pier quote", group: "Chats", scope: "chats", details: "2 unread", recent: 3 },
        { id: "need-1", label: "Approve payout #402", scope: "orders", details: "Waiting on you", needsYou: true, recent: 1 },
        { id: "order-1", label: "Order #402", group: "Orders", scope: "orders", details: "In transit", recent: 5 },
      ];
    };

    return () =>
      h(J3Provider, null, () =>
        h("main", { id: "orca-find-fixture", style: { padding: "16px", background: "var(--color-v5-canvas)" } }, [
          h(J3Stack, { gap: "16px" }, () => [
            h(J3Card, { title: "Phone filter sheet" }, () =>
              h(J3FilterBar, {
                modelValue: query.value,
                filters: ["All", "Waiting", "Done"],
                active: active.value,
                options: FILTER_OPTIONS,
                values: filterValues.value,
                label: "Find work",
                "onUpdate:modelValue": (v: string) => { query.value = v; },
                "onUpdate:active": (v: string | number | undefined) => { active.value = v; },
                "onUpdate:values": (v: Record<string, string | number | boolean>) => { filterValues.value = v; },
              }),
            ),
            h(J3Card, { title: "Smarter search palette" }, () =>
              h("div", { style: { display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" } }, [
                h(J3Button, {
                  id: "open-smart-palette",
                  variant: "primary",
                  onClick: () => { paletteOpen.value = true; },
                }, () => "Open search"),
                h(J3Button, {
                  id: "mutate-palette-items",
                  variant: "secondary",
                  onClick: mutateLiveItems,
                }, () => "Simulate live update"),
                h("span", { id: "palette-result" }, lastAction.value),
                h(J3CommandPalette, {
                  id: "smart-palette",
                  open: paletteOpen.value,
                  title: "Jump to",
                  items: paletteItems.value,
                  scopes: PALETTE_SCOPES,
                  digitShortcuts: true,
                  createLabel: "Create",
                  "onUpdate:open": (v: boolean) => { paletteOpen.value = v; },
                  onSelect: (item: J3CommandPaletteItem) => {
                    lastAction.value = `select:${typeof item === "object" ? item.label : String(item)}`;
                  },
                  onCreate: (q: string) => {
                    lastAction.value = `create:${q}`;
                  },
                }),
              ]),
            ),
            h(J3Card, { title: "Usage meter" }, () =>
              h("div", { id: "smart-gauge-wrap" }, [
                h(J3Gauge, {
                  id: "smart-gauge",
                  mode: gaugeMode.value,
                  modeToggle: true,
                  updatedAt: FIXED_NOW - 5 * 60_000,
                  now: FIXED_NOW,
                  refreshable: true,
                  items: [
                    {
                      label: "5-hour window",
                      value: 72,
                      max: 100,
                      resetAt: FIXED_NOW + (2 * 60 + 14) * 60_000,
                    },
                    {
                      label: "Weekly window",
                      value: 44,
                      max: 100,
                      resetAt: FIXED_NOW + (26 * 60) * 60_000,
                    },
                    {
                      label: "Offline provider",
                      value: null,
                      max: 100,
                      unavailable: "Unavailable",
                    },
                  ],
                  "onUpdate:mode": (next: J3GaugeMode) => { gaugeMode.value = next; },
                  onRefresh: () => { refreshCount.value += 1; },
                }),
                h("span", { id: "gauge-refresh-count" }, String(refreshCount.value)),
              ]),
            ),
          ]),
        ]),
      );
  },
});

const host = document.getElementById("app")!;
createApp(App).use(UI).mount(host);
