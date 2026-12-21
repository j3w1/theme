/* Live example registry for Theme 5.0 component pages (D2-09, #375).
   Resolves every shipped packages/ui/examples/<Name>.vue SFC and supplies
   safe default props for examples that declare required props. */

import type { Component } from "vue";

interface ExampleModule {
  default: Component;
}

const modules = import.meta.glob<ExampleModule>("../../../packages/ui/examples/*.vue", {
  eager: true,
});

const EXAMPLE_COMPONENTS: Record<string, Component> = {};
for (const [filePath, mod] of Object.entries(modules)) {
  const match = filePath.match(/\/([A-Za-z0-9]+)\.vue$/);
  if (match && mod?.default) {
    EXAMPLE_COMPONENTS[match[1]] = mod.default;
  }
}

export interface ExampleContext {
  markdown?: string;
}

/** Return the live Vue SFC component for a shipped component name (e.g. "J3Button"). */
export function resolveExampleComponent(name: string): Component | null {
  return Object.hasOwn(EXAMPLE_COMPONENTS, name) ? EXAMPLE_COMPONENTS[name] : null;
}

/** Supply safe default props for examples with required props (e.g. J3CopyButton). */
export function examplePropsFor(name: string, context: ExampleContext = {}): Record<string, unknown> {
  if (name === "J3CopyButton") {
    return {
      markdown: context.markdown ?? "# J3CopyButton\n\nCopy a value or Markdown snippet.\n",
    };
  }
  return {};
}
