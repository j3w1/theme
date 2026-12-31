/* Live example registry for Theme 5.0 component pages (D2-09, #375).
   Resolves every shipped packages/ui/examples/<Name>.vue SFC and supplies
   safe default props for examples that declare required props. */

import { defineAsyncComponent, hydrateOnInteraction, type Component, type HydrationStrategy } from "vue";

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

// Examples and States sections sit below the fold; hydrate them in their own task once scrolled into view or interacted with.
const hydrateWhenReached: HydrationStrategy = (hydrate, forEachElement) => {
  let started = false;
  let watcher: IntersectionObserver | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopInteraction: (() => void) | void;

  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
    watcher?.disconnect();
    watcher = undefined;
    stopInteraction?.();
    stopInteraction = undefined;
  };

  const start = () => {
    if (started) return;
    started = true;
    stop();
    hydrate();
  };

  stopInteraction = hydrateOnInteraction(["pointerdown", "click", "focusin", "keydown"])(start, forEachElement);

  if (typeof IntersectionObserver !== "function") {
    start();
    return stop;
  }

  const observed: Element[] = [];
  forEachElement((el) => observed.push(el));
  if (!observed.length) {
    start();
    return stop;
  }

  const root = observed[0].closest(".j3-scroll-area-viewport");
  watcher = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        watcher?.disconnect();
        watcher = undefined;
        timer = setTimeout(start);
      }
    },
    { root },
  );
  for (const el of observed) watcher.observe(el);
  return stop;
};

// Section examples that register page-wide listeners (useHotkeys) or hover-only triggers (pointerenter)
// must hydrate on load so a first hotkey or immediate hover after scrolling is never missed.
const EAGER_CONTEXT_EXAMPLES = new Set([
  "J3AllocationSplit",
  "J3AppBar",
  "J3CashFlow",
  "J3DocumentViewer",
  "J3HoverCard",
  "J3IconButton",
  "J3PriceChart",
  "J3ScrollArea",
  "J3ShortcutsDialog",
  "J3Tabs",
  "J3Tooltip",
]);
const EAGER_STATE_EXAMPLES = new Set([
  "J3AllocationSplit",
  "J3CashFlow",
  "J3DocumentViewer",
  "J3HoverCard",
  "J3PriceChart",
  "J3ScrollArea",
]);

function byName(
  found: Record<string, () => Promise<ExampleModule>>,
  hydrate?: HydrationStrategy,
  eager?: ReadonlySet<string>,
): Record<string, Component> {
  const components: Record<string, Component> = {};
  for (const [filePath, load] of Object.entries(found)) {
    const match = filePath.match(/\/([A-Za-z0-9]+)\.vue$/);
    if (match) {
      const strategy = eager?.has(match[1]) ? undefined : hydrate;
      components[match[1]] = defineAsyncComponent({
        loader: async () => (await load()).default,
        ...(strategy ? { hydrate: strategy } : {}),
      });
    }
  }
  return components;
}

const EXAMPLE_COMPONENTS = byName(modules);
const GALLERY_COMPONENTS = byName(galleryModules);
const STILL_COMPONENTS = byName(stillModules);
const SECTION_COMPONENTS = {
  context: byName(contextModules, hydrateWhenReached, EAGER_CONTEXT_EXAMPLES),
  states: byName(stateModules, hydrateWhenReached, EAGER_STATE_EXAMPLES),
};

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
