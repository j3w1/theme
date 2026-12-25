import { h } from "vue";
import { J3Checkbox } from "../../src/index";

// The kit side of J3Fieldset's v1.38 parity (tests/parity/j3fieldset.mjs): v1.38's J3Fieldset States specimens each
// hold one checked J3Checkbox, so this puts a checked J3Checkbox, labelled with the copied row text, in the default
// slot and hands over to the shared fixture (parity.ts), which mounts and places the J3Fieldset as it does any
// component. An enclosing disabled J3Fieldset disables the checkbox, as v1.38's native fieldset does.
const input = (window as unknown as { parityInput: { slot?: unknown } }).parityInput;
input.slot = h(J3Checkbox, { label: String(input.slot ?? ""), modelValue: true });
await import("./parity.ts");
