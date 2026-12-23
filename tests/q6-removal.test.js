import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { readJson, repoRoot } from "../scripts/lib/fs.mjs";
import { safeKitPath } from "../schemas/safe-path.mjs";
import { digestLedger } from "../scripts/lib/digest-ledger.mjs";
import { GENERATORS } from "../scripts/lib/generators.mjs";
import { VALIDATORS } from "../scripts/lib/validators.mjs";

const REMOVED_PATHS = [
  "scripts/lib/form-builder.mjs",
  "scripts/lib/form-fields.mjs",
  "scripts/lib/form-model.mjs",
  "scripts/lib/patterns.mjs",
  "scripts/lib/validation-recovery.mjs",
  "scripts/lib/task-inputs-generator.mjs",
  "schemas/form-schema.mjs",
  "schemas/pattern.mjs",
  "schemas/task-kit.mjs",
  "schemas/json/form-definition.schema.json",
  "schemas/json/form-pattern.schema.json",
  "schemas/json/task-inputs.schema.json",
  "schemas/json/task-kit-request.schema.json",
  "spec/form-patterns.md",
  "spec/patterns/validation-recovery.json",
  "spec/components/form-builder.md",
  "spec/components/form-builder.demo.html",
  "site/src/styles/components/form-builder.css",
  "site/src/styles/form-tools.css",
  "exports/forms",
  "exports/patterns",
  "exports/task-inputs.json",
  "exports/components/form-builder.json",
  "exports/components/form-builder.brief.txt",
  "tests/form-builder.test.js",
  "tests/form-model.test.js",
  "tests/browser/validation-recovery.spec.js",
];

test("Q6 deletes all 4.x form-builder, form-pattern and task-kit files and exports", () => {
  const remaining = REMOVED_PATHS.filter((rel) => existsSync(path.join(repoRoot, rel)));
  assert.deepEqual(remaining, [], `Expected Q6 files to be removed: ${remaining.join(", ")}`);
});

test("Q6 unhooks form-builder and task-kit from inventory, coverage, digests, validators and generators", async () => {
  const inventory = await readJson("spec/inventory.json");
  assert.equal(inventory.components.some((entry) => entry.id === "form-builder"), false);

  const coverage = await readJson("exports/coverage.json");
  assert.equal(Object.hasOwn(coverage.components, "form-builder"), false);

  const digests = await digestLedger(await readJson("theme.json"), { release: true });
  const strayDigests = Object.keys(digests.files).filter((file) =>
    file.startsWith("exports/forms/")
    || file.startsWith("exports/patterns/")
    || file === "exports/task-inputs.json"
    || file.startsWith("exports/components/form-builder."),
  );
  assert.deepEqual(strayDigests, []);

  assert.equal(Object.hasOwn(VALIDATORS, "patterns"), false);
  const generatorNames = GENERATORS.map((g) => g.name);
  assert.equal(generatorNames.includes("form patterns"), false);
  assert.equal(generatorNames.includes("task kit dependency inputs"), false);
});

test("port-owned safeKitPath survives task-kit removal", () => {
  assert.equal(safeKitPath("dist/j3w1.theme"), true);
  assert.equal(safeKitPath("evidence/import.json"), true);
  assert.equal(safeKitPath("../secret"), false);
  assert.equal(safeKitPath("/etc/passwd"), false);
  assert.equal(safeKitPath("dist\\backslashes"), false);
});
