import ui from "../../packages/ui/package.json" with { type: "json" };
import { buttonMetadata } from "../../packages/ui/src/metadata/button.ts";
import { providerMetadata } from "../../packages/ui/src/metadata/provider.ts";
import { pruneOrphans, stableJson, writeOrCheck } from "./fs.mjs";

const components = [
  { name: "J3Button", import: ui.name, ...buttonMetadata },
  { name: "J3Provider", import: ui.name, ...providerMetadata },
];

const code = (text) => {
  const fence = "`".repeat(1 + Math.max(0, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length)));
  const value = text.replaceAll("|", "\\|").replace(/\r?\n/g, " ");
  return fence + (value.startsWith("`") || value.endsWith("`") ? ` ${value} ` : value) + fence;
};

const parameters = (labels) => labels.length ? code(labels.join(", ")) : "—";

const propDefault = (prop) => {
  if (prop.inherits) return `Inherited (fallback ${code(JSON.stringify(prop.fallback))})`;
  return prop.default === undefined ? "—" : code(JSON.stringify(prop.default));
};

const apiTables = (components, version) => {
  const lines = [`# ${ui.name} ${ui.version} — Component API`, "", `Theme ${version}`, ""];
  const table = (headers, members, cells) => {
    if (!Object.keys(members).length) return;
    const row = (values) => lines.push(`| ${values.join(" | ")} |`);
    row(headers);
    row(headers.map(() => "---"));
    for (const [name, member] of Object.entries(members)) row([code(name), ...cells(member)]);
    lines.push("");
  };
  for (const component of components) {
    lines.push(`## ${component.name}`, "", `Import from ${code(component.import)}.`, "");
    table(["Prop", "Type", "Required", "Default"], component.props,
      (prop) => [code(prop.type), prop.required ? "Yes" : "No", propDefault(prop)]);
    table(["Slot", "Props"], component.slots, (slot) => [parameters(slot.props)]);
    table(["Event", "Payload"], component.events, (event) => [parameters(event.payload)]);
    table(["Method", "Parameters", "Returns"], component.methods,
      (method) => [parameters(method.parameters), code(method.returns)]);
  }
  return lines.join("\n");
};

export const uiMetadataGenerator = {
  name: "ui metadata",
  async run({ manifest, check }) {
    const outputs = {
      "exports/ui/components.json": stableJson({ schemaVersion: 1, package: { name: ui.name, version: ui.version }, version: manifest.version, components }),
      "exports/ui/api.md": apiTables(components, manifest.version),
    };
    const files = Object.keys(outputs);
    const changed = [];
    for (const file of files) {
      if (await writeOrCheck(file, outputs[file], { check })) changed.push(file);
    }
    const orphans = await pruneOrphans("exports/ui", files, { check });
    return { files, changed, orphans };
  },
};
