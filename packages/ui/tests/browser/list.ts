import { createApp, h, ref } from "vue";
import UI, { J3Icon, J3List, J3ListRow, J3Provider, J3ScrollArea } from "../../src/index";

const host = document.body.appendChild(document.createElement("section"));
host.id = "list-fixture";
host.style.cssText = "padding: 24px; max-width: 640px";
document.getElementById("app")?.setAttribute("hidden", "");

interface ProfileItem {
  id: string;
  label: string;
  meta?: string;
  locked?: boolean;
}

const sortableProfiles = ref<ProfileItem[]>([
  { id: "default", label: "default", meta: "the profile in use" },
  { id: "extended", label: "extended", meta: "two more colours" },
  { id: "high-contrast", label: "high-contrast" },
  { id: "print", label: "print", locked: true },
]);
const selectedProfile = ref("default");
const stringItems = ref(["Alpha", "Beta", "Gamma"]);
const reorderLog = ref<Array<{ from: number; to: number }>>([]);
const dragItems = ref([
  { id: "d1", label: "First" },
  { id: "d2", label: "Second" },
  { id: "d3", label: "Third" },
]);
const dragReorders = ref<Array<{ from: number; to: number }>>([]);
const longItems = ref([
  {
    id: "long-1",
    label: "SupercalifragilisticexpialidociousProfileIdentifierWithoutSpaces_2026_ReleaseCandidate",
    meta: "Long unbroken secondary description https://example.invalid/profiles/super-long-segment-that-must-wrap",
  },
  {
    id: "long-2",
    label: "SecondVeryLongContinuousIdentifierNameForReflowVerificationAt412pxAnd200PercentScale",
  },
]);
// eslint-disable-next-line no-sparse-arrays
const sparseItems = [, { id: "sp-1", label: "Sparse surviving entry" }, , { id: "sp-2", label: "Second entry" }];

(window as unknown as Record<string, unknown>).__listFixture = {
  sortableProfiles,
  selectedProfile,
  stringItems,
  reorderLog,
  dragItems,
  dragReorders,
  mutateDragItems: () => {
    dragItems.value = [
      { id: "d9", label: "External" },
      { id: "d1", label: "First" },
      { id: "d2", label: "Second" },
      { id: "d3", label: "Third" },
    ];
  },
};

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { id: "list-root", style: "display: grid; gap: 24px" }, [
      // 1. Sortable J3List (matches v1.38 #j3list example)
      h(
        J3List,
        {
          id: "list-sortable",
          style: "max-width: 340px",
          sortable: true,
          items: sortableProfiles.value,
          "onUpdate:items": (next: unknown[]) => {
            sortableProfiles.value = next as ProfileItem[];
          },
          onReorder: ({ from, to }: { from: number; to: number }) => {
            reorderLog.value.push({ from, to });
          },
        },
        {
          item: ({ item }: { item: unknown }) => {
            const entry = item as ProfileItem;
            return h(
              J3ListRow,
              {
                title: entry.label,
                meta: entry.meta,
                interactive: true,
                disabled: Boolean(entry.locked),
                active: selectedProfile.value === entry.label,
                onActivate: () => {
                  selectedProfile.value = entry.label;
                },
              },
              { leading: () => h(J3Icon, { name: entry.locked ? "lock" : "file" }) },
            );
          },
        },
      ),

      // 2. Empty J3List
      h(J3List, { id: "list-empty", items: [], empty: "No profiles yet" }),

      // 3. String-array sortable J3List with in-place splice mutation
      h(J3List, {
        id: "list-strings",
        sortable: true,
        items: stringItems.value,
        onReorder: ({ from, to }: { from: number; to: number }) => {
          const [moved] = stringItems.value.splice(from, 1);
          stringItems.value.splice(to, 0, moved);
        },
      }),

      // 4. Dedicated pointer-drag target list
      h(J3List, {
        id: "list-drag",
        style: "max-width: 340px",
        sortable: true,
        items: dragItems.value,
        "onUpdate:items": (next: unknown[]) => {
          dragItems.value = next as typeof dragItems.value;
        },
        onReorder: ({ from, to }: { from: number; to: number }) => {
          dragReorders.value.push({ from, to });
        },
      }),

      // 5. J3List inside J3ScrollArea with gutter (verifies 12 px padding-inline-end)
      h(
        J3ScrollArea,
        { id: "list-scroll", label: "Profiles scroll", style: "height: 80px; max-width: 340px" },
        () =>
          h(J3List, {
            id: "list-in-scroll",
            items: Array.from({ length: 8 }, (_, idx) => ({ id: `s-${idx}`, label: `Scroll item ${idx + 1}` })),
          }),
      ),

      // 6. Long unbroken labels for narrow 412 px / 200 % reflow test
      h(J3List, {
        id: "list-long",
        sortable: true,
        items: longItems.value,
      }),

      // 7. Sparse array list
      h(J3List, {
        id: "list-sparse",
        items: sparseItems,
      }),

      // 8. Bounded scroll sortable list that rejects drops (verifies origin reveal on Escape & rejected drop)
      h(
        "div",
        { id: "list-bounded-scroll", style: "height: 60px; max-width: 340px; overflow: auto" },
        [
          h(J3List, {
            id: "list-bounded-reject",
            sortable: true,
            items: Array.from({ length: 8 }, (_, idx) => ({ id: `b-${idx}`, label: `Bounded item ${idx + 1}` })),
            onReorder: () => {
              // Intentionally reject reorder to verify origin grip is revealed back into view.
            },
          }),
        ],
      ),
    ]),
  ),
)
  .use(UI)
  .mount(host);
