import { computed, inject, type Component, type ComputedRef, type InjectionKey } from "vue";
import { DEFAULT_J3_CONFIG } from "./metadata/provider";

export { DEFAULT_J3_CONFIG };

export type J3Selectable = boolean | "all";
export type J3Motion = "auto" | "reduce";

interface DisplayOptions {
  icons?: Readonly<Record<string, Component>>;
  timeZone?: string;
}

export interface J3Config extends DisplayOptions {
  selectable?: J3Selectable;
  motion?: J3Motion;
  locale?: string;
  dev?: boolean;
}

export interface ResolvedJ3Config extends DisplayOptions {
  selectable: J3Selectable;
  motion: J3Motion;
  locale: string;
  dev: boolean;
}

export const J3_CONFIG_KEY: InjectionKey<ComputedRef<ResolvedJ3Config>> = Symbol("j3-config");

export function useJ3Config(): ComputedRef<ResolvedJ3Config> {
  return inject(
    J3_CONFIG_KEY,
    computed(() => ({ ...DEFAULT_J3_CONFIG })),
  );
}

export function resolveConfig(parent: ResolvedJ3Config, options: J3Config): ResolvedJ3Config {
  return {
    selectable: options.selectable ?? parent.selectable,
    motion: options.motion ?? parent.motion,
    locale: options.locale ?? parent.locale,
    dev: options.dev ?? parent.dev,
    timeZone: options.timeZone ?? parent.timeZone,
    icons: options.icons ?? parent.icons,
  };
}
