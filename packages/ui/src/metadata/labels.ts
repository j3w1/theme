import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import { baseStatusTone, STATUS_STATES, type J3StatusState } from "./display.ts";

// J3Badge, J3Chip and J3Avatar: labels, chips and user avatars from the frozen v1.38 kit
// (layout.js pill/J3Badge/J3Chip/J3Avatar and parts.js removeChip/tone).

export type J3BadgeTone = "quiet" | "ok" | "warn" | "danger" | "info" | "action";
export type J3BadgeVariant = "default" | "count";

export interface J3BadgeProps {
  /** Text or finite number shown inside the badge. The default slot replaces it. */
  label?: string | number;
  /** Semantic tone or J3Status state; "action" draws the red action badge. */
  tone?: J3BadgeTone | J3StatusState;
  /** Optional variant hook (default or count). */
  variant?: J3BadgeVariant;
  /** Shows a tertiary icon-only J3Button (close icon) that emits remove. */
  removable?: boolean;
  /** Disables an interactive or removable badge. */
  disabled?: boolean;
  /** When boolean, renders a toggle button with aria-pressed. */
  pressed?: boolean;
  selectable?: J3Selectable;
}

export interface J3BadgeSlots {
  default?(): unknown;
}

export interface J3BadgeEvents {
  click: [event: MouseEvent];
  remove: [];
}

export const badgeDefaults = {
  label: undefined,
  tone: "quiet",
  variant: undefined,
  removable: false,
  disabled: false,
  pressed: undefined,
  selectable: undefined,
} as const satisfies Partial<J3BadgeProps>;

export const badgeMetadata = {
  props: {
    label: { required: false, type: "string | number" },
    tone: {
      required: false,
      type: '"quiet" | "ok" | "warn" | "danger" | "info" | "action" | "online" | "away" | "busy" | "offline" | "working" | "review" | "success" | "failed" | "error" | "waiting" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "fail" | "down"',
      default: badgeDefaults.tone,
    },
    variant: { required: false, type: '"default" | "count"' },
    removable: { required: false, type: "boolean", default: badgeDefaults.removable },
    disabled: { required: false, type: "boolean", default: badgeDefaults.disabled },
    pressed: { required: false, type: "boolean" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {
    click: { payload: ["event: MouseEvent"] },
    remove: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3BadgeProps, J3BadgeSlots, J3BadgeEvents>;

export type J3ChipTone = "quiet" | "ok" | "warn" | "danger" | "info" | "violet" | "bright";
export type J3ChipVariant = "code" | "version" | "unit";

export interface J3ChipProps {
  /** Text or finite number shown inside the chip. The default slot replaces it. */
  label?: string | number;
  /** Emphasis or semantic tone, or a J3Status state. */
  tone?: J3ChipTone | J3StatusState;
  /** "code" for identifiers, "version" for release/model labels, "unit" for a non-interactive currency code. */
  variant?: J3ChipVariant;
  /** Shows the 7 px remove cross in a 14 px square with a 24 px hit target. */
  removable?: boolean;
  /** Disables the chip and suppresses hover/press feedback. */
  disabled?: boolean;
  /** When boolean, renders a toggle button with aria-pressed (ignored by variant "unit"). */
  pressed?: boolean;
  selectable?: J3Selectable;
}

export interface J3ChipSlots {
  default?(): unknown;
}

export interface J3ChipEvents {
  click: [event: MouseEvent];
  remove: [];
}

export const chipDefaults = {
  label: undefined,
  tone: "quiet",
  variant: undefined,
  removable: false,
  disabled: false,
  pressed: undefined,
  selectable: undefined,
} as const satisfies Partial<J3ChipProps>;

export const chipMetadata = {
  props: {
    label: { required: false, type: "string | number" },
    tone: {
      required: false,
      type: '"quiet" | "ok" | "warn" | "danger" | "info" | "violet" | "bright" | "online" | "away" | "busy" | "offline" | "working" | "review" | "success" | "failed" | "error" | "waiting" | "blocked" | "idle" | "queued" | "unknown" | "absent" | "warning" | "fail" | "down"',
      default: chipDefaults.tone,
    },
    variant: { required: false, type: '"code" | "version" | "unit"' },
    removable: { required: false, type: "boolean", default: chipDefaults.removable },
    disabled: { required: false, type: "boolean", default: chipDefaults.disabled },
    pressed: { required: false, type: "boolean" },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: { default: { props: [] } },
  events: {
    click: { payload: ["event: MouseEvent"] },
    remove: { payload: [] },
  },
  methods: {},
} satisfies ComponentMetadata<J3ChipProps, J3ChipSlots, J3ChipEvents>;

export type J3AvatarPresence = "online" | "away" | "busy" | "offline";

export interface J3AvatarProps {
  /** Person or entity name; its first two characters form the initials fallback and feed aria-label. */
  name?: string;
  /** Image URL; falls back to initials when unset or when loading fails, resetting when src changes. */
  src?: string;
  /** Diameter in base pixels (default 28), rendered in rem so it scales with root text size. */
  size?: number;
  /** Optional 8 px presence dot at bottom-right (filled, half, bar, or hollow ring). */
  presence?: J3AvatarPresence;
  selectable?: J3Selectable;
}

export const avatarDefaults = {
  name: undefined,
  src: undefined,
  size: 28,
  presence: undefined,
  selectable: undefined,
} as const satisfies Partial<J3AvatarProps>;

export const avatarMetadata = {
  props: {
    name: { required: false, type: "string" },
    src: { required: false, type: "string" },
    size: { required: false, type: "number", default: avatarDefaults.size },
    presence: { required: false, type: '"online" | "away" | "busy" | "offline"' },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3AvatarProps, Record<never, never>, Record<never, never>>;

const BADGE_TONES: ReadonlySet<string> = new Set(["quiet", "ok", "warn", "danger", "info", "action"]);
const CHIP_TONES: ReadonlySet<string> = new Set(["quiet", "ok", "warn", "danger", "info", "violet", "bright"]);
const STATE_ALIASES: Partial<Record<string, keyof typeof STATUS_STATES>> = { warn: "warning", fail: "failed", down: "failed" };

/** Resolves a J3Badge tone or status state into one of the badge's CSS tones (v1.38 parts.js tone). */
export function resolveBadgeTone(value: string | undefined): J3BadgeTone {
  if (!value) return "quiet";
  if (BADGE_TONES.has(value)) return value as J3BadgeTone;
  const state = STATE_ALIASES[value] ?? value;
  return Object.hasOwn(STATUS_STATES, state) ? baseStatusTone(STATUS_STATES[state as keyof typeof STATUS_STATES][2]) : "quiet";
}

/** Resolves a J3Chip tone or status state into one of the chip's CSS tones (v1.38 parts.js tone). */
export function resolveChipTone(value: string | undefined): J3ChipTone {
  if (!value) return "quiet";
  if (CHIP_TONES.has(value)) return value as J3ChipTone;
  const state = STATE_ALIASES[value] ?? value;
  return Object.hasOwn(STATUS_STATES, state) ? baseStatusTone(STATUS_STATES[state as keyof typeof STATUS_STATES][2]) : "quiet";
}

/** Initials shown when J3Avatar has no loaded image (v1.38 layout.js:344). */
export function avatarInitials(name: string | undefined): string {
  return (name || "?").slice(0, 2);
}

/** Accessible name for J3Avatar (v1.38 layout.js:343). */
export function avatarLabel(name: string | undefined, presence: J3AvatarPresence | undefined): string {
  return [name?.trim(), presence].filter(Boolean).join(" · ");
}

/** Recursively extracts trimmed text from Vue slot VNodes, ignoring comment VNodes. */
export function slotText(nodes: unknown, commentType?: symbol): string {
  const parts: string[] = [];
  const visit = (node: unknown): void => {
    if (node == null || typeof node === "boolean") return;
    if (typeof node === "string" || typeof node === "number") {
      parts.push(String(node));
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (typeof node === "object" && "children" in node) {
      const vnode = node as { type?: unknown; children?: unknown };
      if (commentType !== undefined && vnode.type === commentType) return;
      if (typeof vnode.type === "symbol" && vnode.type.description === "v-cmt") return;
      visit(vnode.children);
    }
  };
  visit(nodes);
  return parts.join("").trim();
}

/** D-061 rem size matching v1.38's `size / 13 + 'rem'` on its 13 px root. */
export function avatarSize(size: number | undefined): string {
  const px = typeof size === "number" && Number.isFinite(size) && size > 0 ? size : avatarDefaults.size;
  return `calc(${px / 13}rem * 0.8125)`;
}

/** v1.38 removeChip 7x7 cross path (parts.js:31). */
export const CHIP_REMOVE_PATH = "M.354 .354L6.646 6.646M6.646 .354L.354 6.646";
