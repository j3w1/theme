import { computed, type App, type Plugin } from "vue";
import { DEFAULT_J3_CONFIG, J3_CONFIG_KEY, resolveConfig, type J3Config } from "./config";
import J3Button from "./components/J3Button.vue";
import J3Provider from "./components/J3Provider.vue";

export { J3Button, J3Provider };
export type { J3ButtonProps, J3ButtonVariant } from "./components/J3Button.vue";
export type { J3ProviderProps } from "./components/J3Provider.vue";
export { DEFAULT_J3_CONFIG, J3_CONFIG_KEY, useJ3Config } from "./config";
export type { J3Config, J3Motion, J3Selectable, ResolvedJ3Config } from "./config";

export const VERSION = "5.0.0-alpha.0";

export const components: {
  readonly J3Button: typeof J3Button;
  readonly J3Provider: typeof J3Provider;
} = {
  J3Button,
  J3Provider,
};

export function install(app: App, options?: J3Config): void {
  if (options) app.provide(J3_CONFIG_KEY, computed(() => resolveConfig(DEFAULT_J3_CONFIG, options)));
  for (const [name, component] of Object.entries(components)) {
    app.component(name, component);
  }
}

const J3w1UI: Plugin<[options?: J3Config]> = { install };

export default J3w1UI;

declare module "vue" {
  export interface GlobalComponents {
    J3Button: typeof J3Button;
    J3Provider: typeof J3Provider;
  }
}
