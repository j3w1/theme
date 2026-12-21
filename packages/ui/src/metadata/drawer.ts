import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3DialogEvents, J3DialogMethods, J3DialogSlots, J3DialogWidth } from "./dialog";

/** Edge from which J3Drawer opens on desktop viewports ("right" default, or "left"). */
export type J3DrawerSide = "right" | "left";

export interface J3DrawerProps {
  /** Controls drawer visibility (v-model:open). */
  open?: boolean;
  /** Heading text shown in the header and referenced by aria-labelledby (defaults to "Details"). */
  title?: string;
  /** Viewport edge: right (default, becomes a bottom sheet on phones) or left (full-height side panel). */
  side?: J3DrawerSide;
  /** Width preset on desktop: sm (320 px), md or lg (480 px). */
  width?: J3DialogWidth;
  /** Prevents Escape, backdrop presses, and header swipes from closing the drawer. */
  persistent?: boolean;
  /** Marks the drawer as busy: prevents dismissal while an async action runs. */
  busy?: boolean;
  selectable?: J3Selectable;
}

export type J3DrawerSlots = J3DialogSlots;
export type J3DrawerEvents = J3DialogEvents;
export type J3DrawerMethods = J3DialogMethods;

export const drawerDefaults = {
  open: false,
  title: undefined,
  side: "right" as J3DrawerSide,
  width: "sm" as J3DialogWidth,
  persistent: false,
  busy: false,
  selectable: undefined,
} as const satisfies Partial<J3DrawerProps>;

export const drawerMetadata = {
  props: {
    open: { required: false, type: "boolean", default: drawerDefaults.open },
    title: { required: false, type: "string" },
    side: { required: false, type: '"right" | "left"', default: drawerDefaults.side },
    width: { required: false, type: '"sm" | "md" | "lg"', default: drawerDefaults.width },
    persistent: { required: false, type: "boolean", default: drawerDefaults.persistent },
    busy: { required: false, type: "boolean", default: drawerDefaults.busy },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    default: { props: [] },
    "header-actions": { props: ["scope: { close: () => void }"] },
    footer: { props: ["scope: { close: () => void }"] },
  },
  events: {
    "update:open": { payload: ["open: boolean"] },
  },
  methods: {
    open: { parameters: [], returns: "void" },
    close: { parameters: [], returns: "void" },
  },
} satisfies ComponentMetadata<J3DrawerProps, J3DrawerSlots, J3DrawerEvents, J3DrawerMethods>;
