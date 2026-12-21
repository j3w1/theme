// Isolated J3Menu adapter for @j3w1/ui/docs navigation components (C6-03, #298).
// Kept behind one import boundary so any upstream J3Menu (#274 / PR #465) API revision
// touches only this module.
import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import J3Menu from "../components/J3Menu.vue";
import { resolvePlaygroundHref } from "../metadata/example-frame";
import type { J3MenuEntry, J3MenuItem } from "../metadata/menu";
import { linkAttrs, type J3LinkAttrs } from "./url";

export { J3Menu };
export type { J3MenuEntry, J3MenuItem };

const RAW_CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const NETWORK_PATH = /^[\\/]{2}/;

export interface DocsMenuOption {
  id?: string;
  value?: string | number;
  label: string;
  icon?: string;
  href?: string;
  disabled?: boolean;
  checked?: boolean;
}

/** Maps a docs-kit option into a J3MenuItem while keeping a deterministic lookup value. */
export function toDocsMenuItem(option: DocsMenuOption): J3MenuItem {
  return {
    label: option.label,
    value: option.id ?? option.value ?? option.label,
    icon: option.icon,
    href: option.href,
    disabled: option.disabled,
    checked: option.checked,
  };
}

/** Validates any docs link raw input against C0/C1 controls first, then applies the shared safe URL allowlist. */
export function resolveDocsLink(raw: unknown): J3LinkAttrs | null {
  if (typeof raw !== "string" || RAW_CONTROL.test(raw)) return null;
  return linkAttrs(raw);
}

/** Validates editHref via the shared safe URL rule, rejecting raw C0/C1 controls and refused schemes. */
export function resolveEditLink(raw: string | undefined): J3LinkAttrs | null {
  return resolveDocsLink(raw);
}

/** Validates a version option href at the wrapper boundary, returning undefined for unsafe destinations. */
export function resolveVersionHref(raw: string | undefined): string | undefined {
  return resolveDocsLink(raw)?.href;
}

/** Resolves a safe playground destination using the shared J3ExampleFrame and URL allowlist rules. */
export function resolvePagePlaygroundLink(raw: string | undefined): J3LinkAttrs | null {
  if (typeof raw !== "string" || RAW_CONTROL.test(raw)) return null;
  const trimmed = raw.trim();
  if (!trimmed || NETWORK_PATH.test(trimmed)) return null;
  const resolved = resolvePlaygroundHref(trimmed);
  if (!resolved) return null;
  return resolveDocsLink(resolved);
}

/** Convenience string helper for callers that need only the validated playground href. */
export function resolvePagePlaygroundHref(raw: string | undefined): string {
  return resolvePagePlaygroundLink(raw)?.href ?? "";
}

const COARSE_POINTER_QUERY = "(pointer: coarse)";

function isCoarsePointer(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(COARSE_POINTER_QUERY).matches
    : false;
}

/** Reactive (pointer: coarse) detector matching v1.38 mobile.js usePhone(), SSR-safe. */
export function usePhone(): Ref<boolean> {
  const active = ref(false);
  let query: MediaQueryList | null = null;
  const refresh = () => {
    active.value = query ? query.matches : isCoarsePointer();
  };
  onMounted(() => {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      query = window.matchMedia(COARSE_POINTER_QUERY);
      active.value = query.matches;
      query.addEventListener("change", refresh);
    }
  });
  onBeforeUnmount(() => {
    query?.removeEventListener("change", refresh);
    query = null;
  });
  return active;
}
