/* The component names, with one contract ready so the page shows it before anything loads. */

import { defineLoader } from "vitepress";
import { readJson } from "../../../../scripts/lib/fs.mjs";

export interface Contract {
  name: string;
}

export interface AgentsData {
  names: string[];
  first: Contract;
}

declare const data: AgentsData;
export { data };

export default defineLoader({
  async load(): Promise<AgentsData> {
    const { components }: { components: Contract[] } = await readJson("exports/ui/components.json");
    const first = components.find(({ name }) => name === "J3NumberField");
    if (!first) throw new Error("components.json has no J3NumberField");
    return { names: components.map(({ name }) => name).sort(), first };
  },
});
