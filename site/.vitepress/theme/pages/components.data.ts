/* The component tree with each component's purpose, in the order of the sidebar, and the kit's own tokens. */

import { defineLoader } from "vitepress";
import { readJson } from "../../../../scripts/lib/fs.mjs";
import { loadPageText } from "../../../../scripts/lib/ui-page-text.mjs";
import { buildApiTableRows, buildInterface } from "../../../lib/api-rows.mjs";
import { COMPONENT_TREE } from "../../../lib/routes.mjs";
import type { ComponentPageModel } from "../types";
import tokenLoader, { type Token } from "./tokens.data";

export interface ComponentGroup {
  /** The id of the group's section. */
  id: string;
  name: string;
  kit: boolean;
  subgroups: { name: string; components: { name: string; path: string; purpose: string }[] }[];
}

export interface OverviewData {
  tree: ComponentGroup[];
  tokens: Pick<Token, "name" | "value" | "group" | "ratio">[];
  /** The API table the page starts with. Another component's table is read when it is chosen. */
  first: { name: string; rows: ComponentPageModel["api"]["rows"] };
  /** The second API table of the components that have one. */
  interfaces: Record<string, ComponentPageModel["api"]["contract"]>;
}

declare const data: OverviewData;
export { data };

export default defineLoader({
  async load(): Promise<OverviewData> {
    const navigation: { id: string; group: string; route: string }[] = await readJson("packages/ui/src/metadata/navigation.json");
    const { components } = await loadPageText();
    const { bundle } = await tokenLoader.load([]);
    const tree = (COMPONENT_TREE as { slug: string; name: string; kit: boolean; subgroups: string[] }[]).map((group) => ({
      id: group.slug,
      name: group.name,
      kit: group.kit,
      subgroups: group.subgroups.map((name) => ({
        name,
        components: navigation
          .filter((entry) => entry.group === `${group.name} > ${name}`)
          .map(({ id, route }) => ({ name: components[id].name, path: route, purpose: components[id].purpose })),
      })).filter((subgroup) => subgroup.components.length),
    }));
    const interfaces = Object.fromEntries((Object.values(components) as { name: string; apiContract?: Parameters<typeof buildInterface>[0] }[])
      .flatMap(({ name, apiContract }) => (apiContract ? [[name, buildInterface(apiContract)]] : [])));
    const { component: first } = await readJson("exports/ui/contracts/j3button.json");
    return { tree, interfaces, first: { name: first.name, rows: buildApiTableRows(first) as OverviewData["first"]["rows"] }, tokens: bundle.map(({ name, value, group, ratio }) => ({ name, value, group, ratio })) };
  },
});
