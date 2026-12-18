import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { repoRoot } from "../scripts/lib/fs.mjs";

test("UI API tables and catalogue regenerate together and report drift without writing", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "theme-ui-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const file of ["scripts/lib/fs.mjs", "scripts/lib/ui-metadata.mjs", "packages/ui/src/metadata"]) {
    await cp(join(repoRoot, file), join(root, file), { recursive: true });
  }
  const pkg = { name: "@j3w1/ui", version: "5.1.0-test.1" };
  await writeFile(join(root, "packages/ui/package.json"), JSON.stringify({ ...pkg, type: "module" }));
  const { uiMetadataGenerator } = await import(pathToFileURL(join(root, "scripts/lib/ui-metadata.mjs")));
  const run = (check) => uiMetadataGenerator.run({ manifest: { version: "1.0.0" }, check });
  const api = "exports/ui/api.md";
  const json = "exports/ui/components.json";
  const orphan = "exports/ui/old.md";
  assert.deepEqual((await run(true)).changed.sort(), [api, json]);
  await run(false);
  const read = (file) => readFile(join(root, file), "utf8");
  const tables = await read(api);
  assert.ok(tables.startsWith(`# ${pkg.name} ${pkg.version} `));
  assert.deepEqual(JSON.parse(await read(json)).package, pkg);
  assert.ok(tables.includes("Theme 1.0.0"));
  assert.ok(tables.includes('| `variant` | `"primary" \\| "secondary" \\| "tertiary" \\| "danger"` | No | `"secondary"` |'));
  assert.ok(tables.includes('| `disabled` | `boolean` | No | `false` |'));
  assert.ok(tables.includes('| `click` | `event: MouseEvent` |'));
  assert.ok(tables.includes('| `default` | — |'));
  assert.ok(tables.split("## J3Provider")[1].includes('| `dev` | `boolean` | No | Inherited (fallback `false`) |'));
  assert.deepEqual((await run(true)).changed, []);

  await writeFile(join(root, api), "stale");
  await writeFile(join(root, orphan), "extra");
  const drift = await run(true);
  assert.deepEqual(drift.changed, [api]);
  assert.deepEqual(drift.orphans, [orphan]);
  assert.equal(await read(api), "stale");
  assert.equal(await read(orphan), "extra");
  await run(false);
  assert.equal(await read(api), tables);
  assert.deepEqual((await run(true)).orphans, []);
});
