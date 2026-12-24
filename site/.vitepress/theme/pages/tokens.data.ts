/* The tokens a page or app can use, each with its value and the components that read it. */

import { defineLoader } from "vitepress";
import { contrastHex } from "../../../../scripts/lib/contrast.mjs";
import { readJson } from "../../../../scripts/lib/fs.mjs";
import { loadRetired } from "../../../../scripts/lib/release-scan.mjs";

export interface Token {
  name: string;
  value: string;
  group: string;
  /** The token this one takes its value from. */
  alias?: string;
  /** Contrast on black, for a solid colour. */
  ratio?: string;
  /** Names of the components that read it. */
  users: string[];
}

export interface TokenData {
  /** The roles of the kit. */
  bundle: Token[];
  /** The longer semantic names, for ports and existing pages. */
  reference: Token[];
}

declare const data: TokenData;
export { data };

const GROUPS: Record<string, string> = { color: "colour", font: "type" };
const KNOWN = ["space", "density", "motion", "focus", "radius", "border", "shadow"];
const cssName = (path: string) => `--${path.replaceAll(".", "-")}`;
// Font sizes are kept in rem and read in px, at 16 px to the rem.
const readable = (css: string) =>
  /^[\d.]+rem$/.test(css) ? `${Number((Number.parseFloat(css) * 16).toFixed(1))}px` : css;

export default defineLoader({
  async load(): Promise<TokenData> {
    const { defaultProfile, profiles } = await readJson("exports/tokens.resolved.json");
    const tokens: [string, { css: string; aliasOf: string | null }][] = Object.entries(profiles[defaultProfile].tokens);

    const users = new Map<string, string[]>();
    const { components }: { components: { name: string; tokens: string[] }[] } = await readJson("exports/ui/components.json");
    for (const component of components) {
      for (const name of component.tokens) users.set(name, [...(users.get(name) ?? []), component.name]);
    }

    // The site names no colour that 5.0 has retired, so an old name that still holds one is left out.
    const retired = Object.keys((await loadRetired()).colours);
    const isCurrent = (css: string) => !retired.some((colour) => css.toLowerCase().includes(colour));

    const token = (path: string, css: string, aliasOf: string | null, group: string): Token => ({
      name: cssName(path),
      value: readable(css),
      group,
      ...(aliasOf ? { alias: cssName(aliasOf) } : {}),
      ...(/^#[0-9a-f]{6}$/i.test(css) ? { ratio: (contrastHex(css, "#000000") as number).toFixed(2) } : {}),
      users: users.get(cssName(path)) ?? [],
    });

    const isBundle = (path: string) => path.startsWith("color.v5.") || path.startsWith("v5.");
    return {
      bundle: tokens.filter(([path]) => isBundle(path)).map(([path, { css, aliasOf }]) =>
        token(path, css, aliasOf, path.startsWith("color.") ? "color" : path.split(".")[1])),
      reference: tokens.filter(([path, { css }]) => !isBundle(path) && !path.startsWith("color.primitive.") && isCurrent(css)).map(([path, { css, aliasOf }]) => {
        const [first] = path.split(".");
        return token(path, css, aliasOf, GROUPS[first] ?? (KNOWN.includes(first) ? first : "other"));
      }),
    };
  },
});
