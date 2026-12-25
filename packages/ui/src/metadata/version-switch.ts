import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

export interface J3VersionOptionObject {
  /** Stable identifier for the documentation release (e.g. "current", "previous", "5.0.0"). */
  id?: string;
  /** Optional value alias used when id is omitted. */
  value?: string | number;
  /** Visible release label shown in the menu (e.g. "2.3 · current", "2.2 · archive"). */
  label: string;
  /** Optional safe destination URL; unsafe schemes are refused by J3Menu. */
  href?: string;
  /** Disables selecting this release. */
  disabled?: boolean;
  /** Marks the currently active release in the menu. */
  checked?: boolean;
}

export type J3VersionOption = string | J3VersionOptionObject;

export interface J3VersionSwitchProps {
  /** Current version label displayed on the compact trigger button (e.g. "5.0.0", "2.2"). */
  label?: string;
  /** Available documentation releases listed in the switch menu. */
  options?: readonly J3VersionOption[];
  /** Controlled open state (supports v-model:open); left unset, the menu keeps its own state. */
  open?: boolean;
  /** Disables the version switch trigger. */
  disabled?: boolean;
  /** Controls text selection (chrome defaults to off). */
  selectable?: J3Selectable;
}

export interface J3VersionSwitchEvents {
  /** Emitted with the selected release option when the reader chooses a version. */
  select: [option: J3VersionOptionObject];
  /** Emitted when the version menu opens or closes. */
  "update:open": [open: boolean];
}

export interface J3VersionSwitchSlots {
  /** Optional custom renderer for each version option inside the menu. */
  option?(scope: { option: J3VersionOptionObject; disabled: boolean }): unknown;
}

export function normalizeVersionOption(entry: J3VersionOption): J3VersionOptionObject {
  if (typeof entry === "string") {
    return { id: entry, value: entry, label: entry };
  }
  const id = entry.id ?? (entry.value != null ? String(entry.value) : entry.label);
  return {
    ...entry,
    id,
    value: entry.value ?? id,
  };
}

export const versionSwitchDefaults = {
  label: undefined,
  options: undefined,
  open: undefined,
  disabled: false,
  selectable: undefined,
} as const satisfies Partial<J3VersionSwitchProps>;

export const versionSwitchMetadata = {
  props: {
    label: { required: false, type: "string" },
    options: { required: false, type: "readonly J3VersionOption[]" },
    open: { required: false, type: "boolean" },
    disabled: { required: false, type: "boolean", default: versionSwitchDefaults.disabled },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    option: { props: ["scope: { option: J3VersionOptionObject; disabled: boolean }"] },
  },
  events: {
    select: { payload: ["option: J3VersionOptionObject"] },
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {},
} satisfies ComponentMetadata<J3VersionSwitchProps, J3VersionSwitchSlots, J3VersionSwitchEvents>;
