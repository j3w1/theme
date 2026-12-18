import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3IconProps {
  name: string;
  size?: number;
  tone?: "default" | "secondary" | "active";
  selectable?: J3Selectable;
}

export const iconDefaults = {
  tone: "default",
  selectable: undefined,
} as const satisfies Partial<J3IconProps>;

export const iconMetadata = {
  props: {
    name: { required: true, type: "string" },
    size: { required: false, type: "number" },
    tone: { required: false, type: '"default" | "secondary" | "active"', default: iconDefaults.tone },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3IconProps, {}, Record<never, never>>;
