import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const cliDir = path.dirname(fileURLToPath(import.meta.url));
const metadataPath = path.join(cliDir, "metadata.generated.json");

let cached = null;

export function loadCliMetadata() {
  if (!cached) {
    cached = JSON.parse(readFileSync(metadataPath, "utf8"));
  }
  return cached;
}
