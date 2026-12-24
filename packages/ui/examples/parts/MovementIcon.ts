import type { FunctionalComponent } from "vue";
import { finIcon } from "../../src/primitives/money";

/* The kit's own round finance icon. It is a private helper, so only the docs samples reach for it (A371). */
const MovementIcon: FunctionalComponent<{ kind: string; tone: "in" | "out" | "neutral" }> = ({ kind, tone }) => finIcon(kind, 32, tone);
MovementIcon.props = ["kind", "tone"];

export default MovementIcon;
