/* The colour of every syntax role, read from the tokens when the site is built, and where the ports' files are. */

import { defineLoader } from "vitepress";
import { DOCS_SOURCE_BRANCH } from "../../../lib/docs-data.mjs";
import { getDocPageText, loadPageText } from "../../../../scripts/lib/ui-page-text.mjs";

export interface ExportsData {
  roles: Record<string, string>;
  /** The repository folder that file paths start from. */
  sourceUrl: string;
}

declare const data: ExportsData;
export { data };

export default defineLoader({
  async load(): Promise<ExportsData> {
    const { sections } = getDocPageText(await loadPageText(), "editor-colour-scheme");
    const { rows } = sections.find((section: { id: string }) => section.id === "tokens").tables[0];
    return {
      roles: Object.fromEntries(rows.map(([role, colour]: string[]) => [role, colour])),
      sourceUrl: `https://github.com/j3w1/theme/tree/${DOCS_SOURCE_BRANCH}/`,
    };
  },
});
