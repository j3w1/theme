/* Live example registry for Theme 5.0 component pages (D2-09, #375).
   Resolves every shipped packages/ui/examples/<Name>.vue SFC and supplies
   safe default props for examples that declare required props. */

import { defineAsyncComponent, type Component } from "vue";

interface ExampleModule {
  default: Component;
}

// Each example is its own chunk, so a page downloads only the example it shows.
const modules = import.meta.glob<ExampleModule>("../../../packages/ui/examples/*.vue");

// The live content of a page's Examples and States sections, for the components that have it.
const contextModules = import.meta.glob<ExampleModule>("../../../packages/ui/examples/context/*.vue");
const stateModules = import.meta.glob<ExampleModule>("../../../packages/ui/examples/states/*.vue");

// A gallery page's own sample, where it differs from the one on the component's page.
const galleryModules = import.meta.glob<ExampleModule>("../../../packages/ui/examples/gallery/*.vue");

// v1.38's still, open picture beside a page's main example (A357). "Show code" prints the main example only.
const stillModules = import.meta.glob<ExampleModule>("../../../packages/ui/examples/still/*.vue");

function byName(found: Record<string, () => Promise<ExampleModule>>): Record<string, Component> {
  const components: Record<string, Component> = {};
  for (const [filePath, load] of Object.entries(found)) {
    const match = filePath.match(/\/([A-Za-z0-9]+)\.vue$/);
    if (match) components[match[1]] = defineAsyncComponent(async () => (await load()).default);
  }
  return components;
}

const EXAMPLE_COMPONENTS = byName(modules);
const GALLERY_COMPONENTS = byName(galleryModules);
const STILL_COMPONENTS = byName(stillModules);
const SECTION_COMPONENTS = { context: byName(contextModules), states: byName(stateModules) };

export interface ExampleContext {
  markdown?: string;
}

/** Return the live Vue SFC component for a shipped component name (e.g. "J3Button"). */
export function resolveExampleComponent(name: string): Component | null {
  return Object.hasOwn(EXAMPLE_COMPONENTS, name) ? EXAMPLE_COMPONENTS[name] : null;
}

/** Return the live content of a component page's Examples ("context") or States section, if it has any. */
export function resolveSectionExample(name: string, section: "context" | "states"): Component | null {
  const components = SECTION_COMPONENTS[section];
  return Object.hasOwn(components, name) ? components[name] : null;
}

/** Return the still picture beside a component page's main example, if it has one. */
export function resolveStillExample(name: string): Component | null {
  return Object.hasOwn(STILL_COMPONENTS, name) ? STILL_COMPONENTS[name] : null;
}

/** Return the sample a gallery page shows for a component: its own one, or else the component page's. */
export function resolveGalleryExample(name: string): Component | null {
  return Object.hasOwn(GALLERY_COMPONENTS, name) ? GALLERY_COMPONENTS[name] : resolveExampleComponent(name);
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
