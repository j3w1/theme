/* The motion durations, read from the tokens when the site is built. */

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
        .filter(([name]) => name.startsWith("v5.motion."))
        .map(([name, { css }]) => [name.slice("v5.motion.".length), css.replace(/^(\d+)ms$/, (_, ms) => `${Number(ms).toLocaleString("en-US")} ms`)]),
    );
  },
});
