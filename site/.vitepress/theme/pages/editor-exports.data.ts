/* The colour of every syntax role, read from the tokens when the site is built. */

import { defineLoader } from "vitepress";
import { getDocPageText, loadPageText } from "../../../../scripts/lib/ui-page-text.mjs";

declare const data: Record<string, string>;
export { data };

export default defineLoader({
  async load(): Promise<Record<string, string>> {
    const { sections } = getDocPageText(await loadPageText(), "editor-colour-scheme");
    const { rows } = sections.find((section: { id: string }) => section.id === "tokens").tables[0];
    return Object.fromEntries(rows.map(([role, colour]: string[]) => [role, colour]));
  },
});
