import { lstat } from "node:fs/promises";
import { join } from "node:path";
import ui from "../../packages/ui/package.json" with { type: "json" };
import { pruneOrphans, readJson, repoRoot, writeOrCheck } from "./fs.mjs";
import { SHORT_START, UI_CHECK, UI_REUSE } from "./ui-rules.mjs";

const buildSkill = (manifest, navigation) => {
  const raw = manifest.sourceRevision.rawBase.replace("{rev}", `v${manifest.version}`);
  return [
    "---",
    "name: j3w1-ui",
    `description: Build or update Vue interfaces with ${ui.name} using the shipped components, layouts, sidebars and theme colours. Use for j3w1 web UI work, not native theme installation.`,
    "---", "",
    `# ${ui.name} ${ui.version}`, "",
    SHORT_START, "",
    UI_REUSE, "",
    "Soft warm grey (`color.v5.text`, #c4bbbb) is the default text colour, and bold rose (`color.v5.item-title`, #e99499) names item titles (D-101). Near-white is a signal, not a text colour. All text and icons MUST use a soft-grey text role (or bold rose for item titles, buttons and toggles) unless listed here.",
    "`color.v5.heading` (#f4eeee) is allowed only for:", "",
    "1. page, section and dialog titles",
    "2. the current, selected or active item",
    "3. an item while it is hovered or pressed",
    "4. text on a filled surface where no text or rose role reaches 4.5:1 contrast", "",
    "It MUST NOT be used for body text, labels, links, inactive navigation or tabs, parent folders in a path, table cells, metadata, or icons at rest. If unsure, use `color.v5.text`.",
    "Check before finishing: look at the screen with nothing hovered. Every near-white element must be a title, a current or selected item, or a contrast exception. Change everything else to soft grey (or bold rose for item titles and controls).", "",
    "For other roles defined by the spec (`colour.text-roles` in `spec/rules/colour.md` and `spec/foundations.md`), use the role assigned to links (`color.v5.link`), labels beside text (`color.v5.violet`, `color.v5.sky`, `color.v5.link`), status (`color.v5.status-*`) and syntax tokens.", "",
    "Choose the closest shipped component before writing markup. Use semantic colour tokens for the intended role. If the kit lacks a layout or sidebar, report the gap before creating a substitute.", "",
    `Start with the [theme index](${raw}exports/llms.txt) and check the [component catalogue](${raw}exports/ui/components.json) for imports, props and events.`, "",
    ...navigation.map(({ id }) => `- [${id} brief](${raw}exports/ui/briefs/${id}.md)`),
    "", UI_CHECK, "",
  ].join("\n");
};

export const uiSkillGenerator = {
  name: "UI skill",
  async run({ manifest, check }) {
    const navigation = await readJson("packages/ui/src/metadata/navigation.json");
    const bytes = Buffer.from(buildSkill(manifest, navigation));
    const dirs = ["skills/j3w1-ui", "packages/ui/skills/j3w1-ui"];
    const files = dirs.map((dir) => `${dir}/SKILL.md`);
    // Neither generated copy may redirect writes or pruning to another skill.
    for (const file of files) {
      let path = repoRoot;
      for (const part of file.split("/")) {
        path = join(path, part);
        const stat = await lstat(path).catch((error) => {
          if (error.code !== "ENOENT") throw error;
        });
        if (stat?.isFile() && stat.nlink > 1) throw new Error(`Refusing hard link in generated skill path: ${path}`);
        if (stat?.isSymbolicLink()) throw new Error(`Refusing symlink in generated skill path: ${path}`);
      }
    }
    const changed = [];
    const orphans = [];
    for (const file of files) if (await writeOrCheck(file, bytes, { check })) changed.push(file);
    for (const dir of dirs) orphans.push(...await pruneOrphans(dir, files, { check }));
    return { files, changed, orphans };
  },
};
