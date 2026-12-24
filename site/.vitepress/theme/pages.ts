/* The doc pages that draw live content: pages/<page id>.vue. Each file is its own chunk, so a page downloads only
   its own content. Any other doc page is drawn by DocPageTemplate alone. A page opened by a link is read before it is
   shown, so a link to one of its sections finds that section. */

import { defineAsyncComponent, type Component } from "vue";
import { withBase } from "vitepress";

const modules = import.meta.glob<{ default: Component }>("./pages/*.vue");

const PAGES: Record<string, Component> = Object.fromEntries(
  Object.entries(modules).map(([file, load]) => [
    file.slice("./pages/".length, -".vue".length),
    defineAsyncComponent(async () => (await load()).default),
  ]),
);

// The nine app pages share one component.
const loadAppTheme = () => import("./components/AppThemePage.vue");
const APP_THEME = defineAsyncComponent(loadAppTheme);

// The pages read ahead, by page id.
const loaded = new Map<string, Component>();

/** Read the content of the doc page at an address on this site. A failed read is left to the page, which tries again. */
export async function loadDocPage(href: string): Promise<void> {
  const [section = "home", name] = new URL(href, "http://site").pathname.slice(withBase("/").length).split("/").filter(Boolean);
  const id = name ? (section === "app-themes" ? `app-${name}` : "") : section.replace(/\.html$/, "");
  const load = name ? loadAppTheme : modules[`./pages/${id}.vue`];
  if (!id || !load || loaded.has(id)) return;
  await load().then((page) => loaded.set(id, page.default), () => undefined);
}

/** Return the component of a doc page, or null when DocPageTemplate draws it. */
export function resolveDocPage(id: string): Component | null {
  const ready = loaded.get(id);
  if (ready) return ready;
  if (Object.hasOwn(PAGES, id)) return PAGES[id];
  return id.startsWith("app-") ? APP_THEME : null;
}
