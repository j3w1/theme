import { h } from "vue";
import { J3TextField } from "../../src/index";

// The kit side of J3Field's v1.38 parity (tests/parity/j3field.mjs): v1.38's J3Field States specimens each hold one
// J3TextField, so this puts one in the default slot and hands over to the shared fixture (parity.ts). The field gives the
// control its id, message and disabled state. Only the invalid specimen has another value.
const input = (window as unknown as { parityInput: { props: Record<string, unknown>; slot?: unknown } }).parityInput;
input.slot = h(J3TextField, { label: "Branch", modelValue: input.props.error ? "my branch" : "main" });
await import("./parity.ts");
