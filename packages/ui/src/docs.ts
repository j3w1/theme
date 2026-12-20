// Optional docs-kit subpath (@j3w1/ui/docs, RULEBOOK §18).
// Keep docs-kit components out of the main @j3w1/ui entry so app bundles never pay for them.
import J3ExampleFrame from "./components/J3ExampleFrame.vue";

export { J3ExampleFrame };
export type {
  J3ExampleFrameEvents,
  J3ExampleFrameProps,
  J3ExampleFrameSlots,
} from "./components/J3ExampleFrame.vue";
