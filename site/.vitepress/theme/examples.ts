/* Live example registry for Theme 5.0 component pages (D2-09, #375).
   Resolves every shipped packages/ui/examples/<Name>.vue SFC and supplies
   safe default props for examples that declare required props. */

import { defineAsyncComponent, type Component } from "vue";

interface ExampleModule {
  default: Component;
}

// Each example is its own chunk, so a page downloads only the example it shows.
const modules = import.meta.glob<ExampleModule>("../../../packages/ui/examples/*.vue");

const EXAMPLE_COMPONENTS: Record<string, Component> = {};
for (const [filePath, load] of Object.entries(modules)) {
  const match = filePath.match(/\/([A-Za-z0-9]+)\.vue$/);
  if (match) {
    EXAMPLE_COMPONENTS[match[1]] = defineAsyncComponent(async () => (await load()).default);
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
