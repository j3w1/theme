// Optional docs-kit subpath (@j3w1/ui/docs, RULEBOOK §18).
// Keep docs-kit components out of the main @j3w1/ui entry so app bundles never pay for them.
import J3ApiTable from "./components/J3ApiTable.vue";
import J3Callout from "./components/J3Callout.vue";
import J3DocsLayout from "./components/J3DocsLayout.vue";
import J3DocsOutline from "./components/J3DocsOutline.vue";
import J3DosAndDonts from "./components/J3DosAndDonts.vue";
import J3ExampleFrame from "./components/J3ExampleFrame.vue";
import J3Pager from "./components/J3Pager.vue";

export {
  J3ApiTable,
  J3Callout,
  J3DocsLayout,
  J3DocsOutline,
  J3DosAndDonts,
  J3ExampleFrame,
  J3Pager,
};

export type {
  J3ApiTableProps,
  J3ApiTableRow,
  J3CalloutKind,
  J3CalloutProps,
  J3CalloutSlots,
  J3DocsLayoutProps,
  J3DocsLayoutSlots,
  J3DocsOutlineEvents,
  J3DocsOutlineItem,
  J3DocsOutlineMarker,
  J3DocsOutlineProps,
  J3DocsOutlineSlots,
  J3DosAndDontsProps,
  J3PagerLink,
  J3PagerProps,
} from "./metadata/docs-kit";

export type {
  J3ExampleFrameEvents,
  J3ExampleFrameProps,
  J3ExampleFrameSlots,
} from "./components/J3ExampleFrame.vue";
