/* The notice of the code the package adapts, as the package ships it. */

import { defineLoader } from "vitepress";
import { readText } from "../../../../scripts/lib/fs.mjs";

export interface InstallData {
  jsbarcode: string;
}

declare const data: InstallData;
export { data };

export default defineLoader({
  async load(): Promise<InstallData> {
    const notices: string = await readText("packages/ui/THIRD-PARTY-NOTICES.md");
    const [, block] = notices.match(/\*\*JsBarcode\*\*[\s\S]*?```text\n([\s\S]*?)\n\s*```/) ?? [];
    if (!block) throw new Error("THIRD-PARTY-NOTICES.md has no JsBarcode licence text");
    return { jsbarcode: block.replace(/^ {2}/gm, "") };
  },
});
