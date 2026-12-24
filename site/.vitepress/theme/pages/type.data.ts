/* The type sizes and line heights, read from the tokens when the site is built. */

import { defineLoader } from "vitepress";
import { readJson } from "../../../../scripts/lib/fs.mjs";

declare const data: Record<string, string>;
export { data };

export default defineLoader({
  async load(): Promise<Record<string, string>> {
    const { defaultProfile, profiles } = await readJson("exports/tokens.resolved.json");
    const tokens: Record<string, { css: string }> = profiles[defaultProfile].tokens;
    return Object.fromEntries(
      Object.entries(tokens)
        .filter(([name]) => /^v5\.type\.(?:font|leading)-/.test(name))
        // Font sizes are kept in rem and read in px, at 16 px to the rem.
        .map(([name, { css }]) => [
          name.slice("v5.type.".length),
          css.endsWith("rem") ? `${Number((Number.parseFloat(css) * 16).toFixed(1))} px` : css,
        ]),
    );
  },
});
