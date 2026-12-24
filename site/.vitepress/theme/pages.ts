/* The doc pages that draw live content: pages/<page id>.vue. Each file is its own chunk, so a page downloads only
   its own content. Any other doc page is drawn by DocPageTemplate alone. */

import { defineAsyncComponent, type Component } from "vue";

const modules = import.meta.glob<{ default: Component }>("./pages/*.vue");

const PAGES: Record<string, Component> = Object.fromEntries(
  Object.entries(modules).map(([file, load]) => [
    file.slice("./pages/".length, -".vue".length),
    defineAsyncComponent(async () => (await load()).default),
  ]),
);

// The nine app pages share one component.
const APP_THEME = defineAsyncComponent(() => import("./components/AppThemePage.vue"));

/** Return the component of a doc page, or null when DocPageTemplate draws it. */
export function resolveDocPage(id: string): Component | null {
  if (Object.hasOwn(PAGES, id)) return PAGES[id];
  return id.startsWith("app-") ? APP_THEME : null;
}
