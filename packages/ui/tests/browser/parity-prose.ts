// The J3Prose kit side of the v1.38 parity tool (packages/ui/tests/parity/j3prose.mjs); no spec imports it. The tool
// passes one set of props for every state, so the v1.38 specimen's class is copied in and turned into the compact
// prop here: v1.38 draws its Compact state with the unscoped .held-compact rule. Then the shared fixture mounts it.
type Input = { props: Record<string, unknown> };
const input = (window as unknown as { parityInput: Input }).parityInput;
const { v138Class, ...props } = input.props;
input.props = { ...props, compact: String(v138Class ?? "").split(/\s+/).includes("held-compact") };
export {};
await import("./parity");
