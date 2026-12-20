import { createApp, h, ref } from "vue";
import UI, { J3ActivityRow, J3Button, J3Icon, J3List, J3ListRow, J3Provider } from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "lists";
target.style.cssText = "padding: 24px; max-width: 780px";
document.getElementById("app")?.setAttribute("hidden", "");

interface ProfileItem {
  id: string;
  label: string;
  meta?: string;
  locked?: boolean;
}

createApp({
  setup() {
    const profiles = ref<ProfileItem[]>([
      { id: "default", label: "default", meta: "the profile in use" },
      { id: "extended", label: "extended", meta: "two more colours" },
      { id: "high-contrast", label: "high-contrast" },
      { id: "print", label: "print", locked: true },
    ]);
    const activeProfile = ref("default");
    const lastEvent = ref("none");
    const rowActive = ref(false);
    const activityState = ref<"failed" | "ok">("failed");

    return () =>
      h(J3Provider, null, () => [
        h("div", { id: "lists-event", "data-event": lastEvent.value }, lastEvent.value),
        h("div", { id: "lists-order" }, profiles.value.map((p) => p.id).join(",")),

        // 1. Sortable J3List (matches v1.38 #j3list example)
        h(
          "div",
          { style: "max-width: 340px; margin-bottom: 16px" },
          h(
            J3List,
            {
              id: "list-sortable",
              sortable: true,
              items: profiles.value,
              "onUpdate:items": (next: unknown[]) => {
                profiles.value = next as ProfileItem[];
              },
              onReorder: (payload: { from: number; to: number }) => {
                lastEvent.value = `reorder:${payload.from}->${payload.to}`;
              },
            },
            {
              item: ({ item }: { item: unknown }) => {
                const entry = item as ProfileItem;
                return h(
                  J3ListRow,
                  {
                    id: `list-item-${entry.id}`,
                    title: entry.label,
                    meta: entry.meta,
                    interactive: true,
                    disabled: Boolean(entry.locked),
                    active: activeProfile.value === entry.label,
                    onActivate: () => {
                      activeProfile.value = entry.label;
                      lastEvent.value = `activate:${entry.label}`;
                    },
                  },
                  {
                    leading: () => h(J3Icon, { name: entry.locked ? "lock" : "file" }),
                  },
                );
              },
            },
          ),
        ),

        // 2. Empty J3List
        h(J3List, { id: "list-empty", items: [], empty: "No profiles yet" }),

        // 3. Standalone J3ListRow variants (interactive, active, unread, disabled, safe href, refused href, actions)
        h(J3ListRow, {
          id: "row-interactive",
          title: "Order R14",
          meta: "18 labels · Today",
          value: "$84",
          interactive: true,
          active: rowActive.value,
          onSelect: () => {
            rowActive.value = !rowActive.value;
            lastEvent.value = `row-select:${rowActive.value}`;
          },
        }),
        h(J3ListRow, {
          id: "row-disabled",
          title: "Locked batch",
          meta: "Read-only archive",
          value: "$0",
          interactive: true,
          disabled: true,
          onActivate: () => {
            lastEvent.value = "disabled-activated";
          },
        }),
        h(J3ListRow, {
          id: "row-unread",
          title: "Incoming manifest",
          meta: "2 minutes ago",
          unread: true,
          count: 4,
        }),
        h(J3ListRow, {
          id: "row-link-safe",
          title: "External docs",
          meta: "Opens in new tab",
          href: "https://example.com/theme",
        }),
        h(J3ListRow, {
          id: "row-link-refused",
          title: "Refused destination",
          meta: "Never renders anchor",
          href: "javascript:alert(1)",
        }),
        h(J3ListRow, {
          id: "row-link-disabled",
          title: "Disabled link",
          href: "https://example.com/disabled",
          disabled: true,
        }),
        h(
          J3ListRow,
          {
            id: "row-with-actions",
            title: "Container W12",
            meta: "Swipe or tap actions on touch",
            interactive: true,
            onActivate: () => {
              lastEvent.value = "row-with-actions-activate";
            },
          },
          {
            actions: () =>
              h(
                J3Button,
                {
                  id: "row-action-btn",
                  onClick: () => {
                    lastEvent.value = "nested-action";
                  },
                },
                () => "Inspect",
              ),
          },
        ),

        // 4. J3ActivityRow variants (failed + Retry, unread, hoverable, disabled)
        h(
          J3ActivityRow,
          {
            id: "activity-failed",
            title: "Packing list",
            meta: "Last sync",
            time: "14:25",
            state: activityState.value,
          },
          {
            actions: () =>
              activityState.value === "failed"
                ? h(
                    J3Button,
                    {
                      id: "activity-retry",
                      onClick: () => {
                        activityState.value = "ok";
                        lastEvent.value = "activity-retry";
                      },
                    },
                    () => "Retry",
                  )
                : null,
          },
        ),
        h(J3ActivityRow, {
          id: "activity-unread",
          title: "Customs clearance",
          meta: "Lima port",
          time: "14:30",
          state: "working",
          unread: true,
          interactive: true,
          onActivate: () => {
            lastEvent.value = "activity-unread-activate";
          },
        }),
        h(J3ActivityRow, {
          id: "activity-disabled",
          title: "Archived sync",
          meta: "Closed job",
          time: "09:00",
          state: "idle",
          interactive: true,
          disabled: true,
          onActivate: () => {
            lastEvent.value = "activity-disabled-activate";
          },
        }),
      ]);
  },
})
  .use(UI)
  .mount(target);
