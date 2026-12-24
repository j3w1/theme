/* The component tree with each component's purpose, in the order of the sidebar. */

import { defineLoader } from "vitepress";
import { readJson } from "../../../../scripts/lib/fs.mjs";
import { loadPageText } from "../../../../scripts/lib/ui-page-text.mjs";
import { COMPONENT_TREE } from "../../../lib/routes.mjs";

export interface ComponentGroup {
  /** The id of the group's section. */
  id: string;
  name: string;
  kit: boolean;
  subgroups: { name: string; components: { name: string; path: string; purpose: string }[] }[];
}

declare const data: ComponentGroup[];
export { data };

export default defineLoader({
  async load(): Promise<ComponentGroup[]> {
    const navigation: { id: string; group: string; route: string }[] = await readJson("packages/ui/src/metadata/navigation.json");
    const { components } = await loadPageText();
    return (COMPONENT_TREE as { slug: string; name: string; kit: boolean; subgroups: string[] }[]).map((group) => ({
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
  },
});
