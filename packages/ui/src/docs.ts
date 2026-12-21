// Optional docs-kit subpath (@j3w1/ui/docs, RULEBOOK §18).
// Keep docs-kit components out of the main @j3w1/ui entry so app bundles never pay for them.
import J3DocsSearch from "./components/J3DocsSearch.vue";
import J3ExampleFrame from "./components/J3ExampleFrame.vue";
import J3PageActions from "./components/J3PageActions.vue";
import J3VersionSwitch from "./components/J3VersionSwitch.vue";

export { J3DocsSearch, J3ExampleFrame, J3PageActions, J3VersionSwitch };
export type {
  J3DocsSearchEvents,
  J3DocsSearchProps,
  J3DocsSearchSlots,
} from "./components/J3DocsSearch.vue";
export type {
  J3ExampleFrameEvents,
  J3ExampleFrameProps,
  J3ExampleFrameSlots,
} from "./components/J3ExampleFrame.vue";
export type {
  J3PageActionsEvents,
  J3PageActionsProps,
  J3PageActionsSlots,
} from "./components/J3PageActions.vue";
export type {
  J3VersionOption,
  J3VersionOptionObject,
  J3VersionSwitchEvents,
  J3VersionSwitchProps,
  J3VersionSwitchSlots,
} from "./components/J3VersionSwitch.vue";
