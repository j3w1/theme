import type { Component } from "vue";
import type { J3Motion, J3Selectable, ResolvedJ3Config } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3ProviderProps {
  selectable?: J3Selectable;
  motion?: J3Motion;
  locale?: string;
  timeZone?: string;
  icons?: Readonly<Record<string, Component>>;
  dev?: boolean;
}

interface J3ProviderSlots {
  default?(): unknown;
}

export const DEFAULT_J3_CONFIG: Readonly<ResolvedJ3Config> = Object.freeze({
  selectable: true,
  motion: "auto",
  locale: "en",
  dev: false,
});

export const providerMetadata = {
  props: {
    selectable: { required: false, type: 'boolean | "all"', inherits: true, fallback: DEFAULT_J3_CONFIG.selectable },
    motion: { required: false, type: '"auto" | "reduce"', inherits: true, fallback: DEFAULT_J3_CONFIG.motion },
    locale: { required: false, type: "string", inherits: true, fallback: DEFAULT_J3_CONFIG.locale },
    timeZone: { required: false, type: "string" },
    icons: { required: false, type: "Readonly<Record<string, Component>>" },
    dev: { required: false, type: "boolean", inherits: true, fallback: DEFAULT_J3_CONFIG.dev },
  },
  slots: { default: { props: [] } },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3ProviderProps, J3ProviderSlots, Record<never, never>>;
