// The J3Text kit side of the v1.38 parity tool (scripts/tooling/parity.mjs), owned by C2; no spec imports it. The
// tool passes one set of props for every state, so each state's tone comes from the v1.38 specimen it is compared
// with: the description copies that specimen's class as v138Class, and this fixture turns the one v1.38 tone class
// (j3-text normal, bright or violet) into J3Text's tone prop, then mounts it with the shared parity fixture.
const TONES = ["normal", "bright", "violet", "ok", "warn", "danger", "info", "quiet"];
const input = (window as unknown as { parityInput: { props: Record<string, unknown>; inputs: { v138Class?: string } } }).parityInput;
const { v138Class } = input.inputs;
const classes = String(v138Class ?? "").split(/\s+/).filter(Boolean);
const tones = classes.filter(name => TONES.includes(name));
if (!classes.includes("j3-text") || tones.length !== 1) throw new Error(`No single v1.38 J3Text tone in "${String(v138Class)}"`);
input.props = { ...input.props, tone: tones[0] };
await import("./parity.ts");

// The one input this fixture takes (scripts/tooling/parity-lib.mjs reads it); the tool passes it in input.inputs.
export const parityInputs = ["v138Class"];
