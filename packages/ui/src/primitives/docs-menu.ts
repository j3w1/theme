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

/** Validates editHref via the shared safe URL rule, returning null for empty or refused schemes. */
export function resolveEditLink(raw: string | undefined): J3LinkAttrs | null {
  return linkAttrs(raw);
}

/** Resolves a safe playground href using the shared J3ExampleFrame rule, also refusing protocol-relative //host and control chars. */
export function resolvePagePlaygroundHref(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed || /^\/\//.test(trimmed) || /[\u0000-\u001F\u007F]/.test(trimmed)) return "";
  return resolvePlaygroundHref(trimmed);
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
