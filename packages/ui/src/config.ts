import { computed, inject, type ComputedRef, type InjectionKey } from "vue";

export type J3Selectable = boolean | "all";
export type J3Motion = "auto" | "reduce";

export interface J3Config {
  selectable?: J3Selectable;
  motion?: J3Motion;
  locale?: string;
  dev?: boolean;
}

export interface ResolvedJ3Config {
  selectable: J3Selectable;
  motion: J3Motion;
  locale: string;
  dev: boolean;
}

export const DEFAULT_J3_CONFIG: Readonly<ResolvedJ3Config> = Object.freeze({
  selectable: true,
  motion: "auto",
  locale: "en",
  dev: false,
});

export const J3_CONFIG_KEY: InjectionKey<ComputedRef<ResolvedJ3Config>> = Symbol("j3-config");

export function useJ3Config(): ComputedRef<ResolvedJ3Config> {
  return inject(
    J3_CONFIG_KEY,
    computed(() => ({ ...DEFAULT_J3_CONFIG })),
  );
}
