/* The contrast of each colour pair the page text names, measured from the tokens when the site is built. */

import { defineLoader } from "vitepress";
import { contrastHex } from "../../../../scripts/lib/contrast.mjs";
import { readJson } from "../../../../scripts/lib/fs.mjs";
import { getDocPageText, loadPageText } from "../../../../scripts/lib/ui-page-text.mjs";

export interface ContrastData {
  /** Role, ink, surface, ratio and result. */
  pairs: string[][];
  /** Role, colour and ratio on black. */
  thumbs: string[][];
}

declare const data: ContrastData;
export { data };

export default defineLoader({
  async load(): Promise<ContrastData> {
    const { defaultProfile, profiles } = await readJson("exports/tokens.resolved.json");
    const tokens: Record<string, { css: string }> = profiles[defaultProfile].tokens;
    const role = (name: string) => tokens[`color.v5.${name}`].css;
    const { sections } = getDocPageText(await loadPageText(), "contrast");
    const rowsOf = (id: string): string[][] => sections.find((section: { id: string }) => section.id === id).tables[0].rows;
    return {
      pairs: rowsOf("pairs").map(([name, ink, surface]) => {
        const ratio: number = contrastHex(role(ink), role(surface));
        // Body text needs 7 to 1, all other text 4.5 to 1.
        const least = ink === "text" ? 7 : 4.5;
        return [name, role(ink), role(surface), `${ratio.toFixed(2)}:1`, ratio >= least ? `Meets ${least}` : "Review"];
      }),
      thumbs: rowsOf("exceptions").map(([name, surface]) => [
        name, role(name), `${(contrastHex(role(name), role(surface)) as number).toFixed(2)}:1`,
      ]),
    };
  },
});
