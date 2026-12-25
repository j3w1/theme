import type { ComputedRef, InjectionKey, ShallowRef } from "vue";
import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";

// J3AppBar: keep identity, workspace context and global actions in one header (inventory C2 row 9, v1.38 appbar source).

export type J3AppBarFit =
  | "full"
  | "compact"
  | "tight"
  | "more"
  | "dense"
  | "fallback"
  | "fallback-dense";

export interface J3AppBarVersionContext {
  readonly menu: ShallowRef<HTMLElement | null>;
  readonly text: ComputedRef<string>;
}

/** Injection key provided by J3AppBar so an inline overflow menu (J3Menu) can append the full version note. */
export const J3_APP_BAR_VERSION_KEY: InjectionKey<J3AppBarVersionContext> = Symbol("j3-app-bar-version");

/** Formats the kit's theme version string from the package version. */
export function appBarThemeVersion(packageVersion: string): string {
  return `theme ${packageVersion}`;
}

/** Compact stamp segment: after the last middle dot when present, otherwise the version without a leading "theme " prefix. */
export function appBarShortVersion(themeVersion: string): string {
  const parts = String(themeVersion).split("·");
  const tail = (parts.at(-1) ?? "").trim();
  return parts.length > 1 ? tail : tail.replace(/^theme\s+/i, "");
}

/** Strips legacy theme segments from the version prop, preserving only app-specific segments (v1.38 appbar source). */
export function appBarAppPart(version?: string): string {
  const parts = String(version ?? "")
    .split(/\s*·\s*/)
    .map((part) => part.trim());
  const result: string[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (/^theme\b/i.test(part)) {
      if (/^v\d+(?:\.\d+)+(?:-[\w.-]+)?$/i.test(parts[i + 1] ?? "")) i += 1;
    } else if (part && !/^v1\.\d+(?:-[a-z]+\d*(?:\.\d+)*)?$/i.test(part)) {
      result.push(part);
    }
  }
  return result.join(" · ");
}

/** Combines the kit's theme version with the optional app version suffix (appVersion takes precedence over legacy version). */
export function appBarFullVersion(
  release: string,
  version?: string,
  appVersion?: string,
): string {
  const suffix = appVersion == null ? appBarAppPart(version) : String(appVersion).trim();
  return [release, suffix].filter(Boolean).join(" · ");
}

export interface J3AppBarProps {
  /** Workspace or application brand name shown at the leading edge when the #brand slot is not provided. */
  brand?: string;
  /** Places the #tabs slot inside a sticky bottom navigation landmark on coarse-pointer phones. */
  bottomTabs?: boolean;
  /** Legacy app version string; theme tokens are ignored and only app-specific segments are appended. */
  version?: string;
  /** Explicit app version suffix appended after the kit's theme version; outer spaces are trimmed. */
  appVersion?: string;
  /** Shows the version stamp and moves it into the More menu when the bar narrows; false renders none of it. */
  stamp?: boolean;
  selectable?: J3Selectable;
}

export interface J3AppBarSlots {
  brand?: () => unknown;
  default?: () => unknown;
  actions?: () => unknown;
  place?: () => unknown;
  tabs?: () => unknown;
  agents?: () => unknown;
  route?: () => unknown;
}

export const appBarDefaults = {
  brand: undefined,
  bottomTabs: false,
  version: undefined,
  appVersion: undefined,
  stamp: true,
  selectable: undefined,
} as const satisfies Partial<J3AppBarProps>;

export const appBarMetadata = {
  props: {
    brand: { required: false, type: "string" },
    bottomTabs: { required: false, type: "boolean", default: appBarDefaults.bottomTabs },
    version: { required: false, type: "string" },
    appVersion: { required: false, type: "string" },
    stamp: { required: false, type: "boolean", default: appBarDefaults.stamp },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {
    brand: { props: [] },
    default: { props: [] },
    actions: { props: [] },
    place: { props: [] },
    tabs: { props: [] },
    agents: { props: [] },
    route: { props: [] },
  },
  events: {},
  methods: {},
} satisfies ComponentMetadata<J3AppBarProps, J3AppBarSlots, Record<never, never>>;
