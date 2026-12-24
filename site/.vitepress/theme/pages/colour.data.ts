/* The colour ramps, and the contrast of each text role, read from the tokens when the site is built. */

import { defineLoader } from "vitepress";
import { readJson } from "../../../../scripts/lib/fs.mjs";
import { getDocPageText, loadPageText } from "../../../../scripts/lib/ui-page-text.mjs";

export interface ColourData {
  /** The steps of each ramp, dark to light, with their contrast on black. */
  ramps: Record<string, { name: string; hex: string; ratio: string }[]>;
  /** The value of each surface and text role. */
  hex: Record<string, string>;
  /** Each text role's contrast on the canvas and on an own message. */
  contrast: Record<string, { canvas: string; own: string }>;
}

declare const data: ColourData;
export { data };

const RAMP = "color.primitive.ramp.";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(one: string, two: string) {
  const [dark, light] = [luminance(one), luminance(two)].sort((a, b) => a - b);
  return ((light + 0.05) / (dark + 0.05)).toFixed(2);
}

export default defineLoader({
  async load(): Promise<ColourData> {
    const { defaultProfile, profiles } = await readJson("exports/tokens.resolved.json");
    const tokens: Record<string, { css: string }> = profiles[defaultProfile].tokens;
    const role = (name: string) => tokens[`color.v5.${name}`].css;
    const { sections } = getDocPageText(await loadPageText(), "colour");
    const rowsOf = (id: string): string[][] => sections.find((section: { id: string }) => section.id === id).tables[0].rows;
    const canvas = role("canvas");
    const own = role("message-own");
    return {
      ramps: Object.fromEntries(rowsOf("ramps").map(([hue]) => {
        const prefix = `${RAMP}${hue.toLowerCase()}-`;
        return [hue, Object.entries(tokens)
          .filter(([name]) => name.startsWith(prefix))
          .map(([name, { css }]) => ({ name: name.slice(RAMP.length), hex: css, ratio: ratio(css, canvas) }))];
      })),
      hex: Object.fromEntries(rowsOf("surfaces").map(([, name]) => [name, role(name)])),
      contrast: Object.fromEntries(rowsOf("contrast").map(([, name]) => [
        name,
        { canvas: ratio(role(name), canvas), own: ratio(role(name), own) },
      ])),
    };
  },
});
