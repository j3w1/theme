import { buttonMetadata } from "../../packages/ui/src/metadata/button.ts";
import { providerMetadata } from "../../packages/ui/src/metadata/provider.ts";
import { pruneOrphans, stableJson, writeOrCheck } from "./fs.mjs";

const components = [
  { name: "J3Button", import: "@j3w1/ui", ...buttonMetadata },
  { name: "J3Provider", import: "@j3w1/ui", ...providerMetadata },
];

export const uiMetadataGenerator = {
  name: "ui metadata",
  async run({ manifest, check }) {
    const file = "exports/ui/components.json";
    const content = stableJson({ schemaVersion: 1, version: manifest.version, components });
    const changed = await writeOrCheck(file, content, { check }) ? [file] : [];
    const orphans = await pruneOrphans("exports/ui", [file], { check });
    return { files: [file], changed, orphans };
  },
};
