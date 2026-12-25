import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readText, repoRoot } from "../scripts/lib/fs.mjs";

test("published Vue examples type-check against UI source and reject invalid props", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "theme-snippets-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const ui = join(repoRoot, "packages/ui");
  const config = join(root, "tsconfig.json");
  await writeFile(config, JSON.stringify({
    extends: join(ui, "tsconfig.json"),
    include: ["**/*.vue", "**/*.ts"],
    compilerOptions: { paths: {
      "@j3w1/ui": [join(ui, "src/index.ts")],
      "@j3w1/ui/code": [join(ui, "src/code.ts")],
      "@j3w1/ui/docs": [join(ui, "src/docs.ts")],
      vue: [join(ui, "node_modules/vue")],
    } },
    vueCompilerOptions: { strictTemplates: true, dataAttributes: ["data-j3-selectable", "data-j3-motion", "data-window-inactive", "data-j3-cmp"] },
  }));
  // Vite types a picture import as its URL; the examples import their pictures the same way.
  await writeFile(join(root, "env.d.ts"), 'declare module "*.svg" {\n  const src: string;\n  export default src;\n}\n');
  const check = () => spawnSync(process.execPath, [
    join(ui, "node_modules/vue-tsc/bin/vue-tsc.js"), "-p", config, "--noEmit", "--pretty", "false",
  ], { encoding: "utf8" });
  const markdown = await readText("exports/llms-full.txt");
  const examples = [...markdown.matchAll(/^```vue\n([\s\S]*?)^```$/gm)];
  assert.ok(examples.length > 0);
  for (const [index, [, source]] of examples.entries()) {
    await writeFile(join(root, `Example${index}.vue`), source);
  }
  // Gallery-only samples appear on the docs site but not in the agent files, so they are read from the source.
  // They keep their folders, because a sample can import a shared part, its rows (.ts) or the component page's sample.
  for (const folder of ["gallery", "parts"]) {
    const files = (await readdir(join(ui, "examples", folder))).filter((file) => /\.(vue|ts)$/.test(file));
    assert.ok(files.some((file) => file.endsWith(".vue")));
    await mkdir(join(root, folder));
    for (const file of files) {
      const source = await readText(`packages/ui/examples/${folder}/${file}`);
      await writeFile(join(root, folder, file), source);
      for (const [, sample] of source.matchAll(/from "\.\.\/(J3\w+\.vue)"/g)) {
        await writeFile(join(root, sample), await readText(`packages/ui/examples/${sample}`));
      }
    }
  }
  await writeFile(join(root, "SelectKeys.vue"), [
    '<script setup lang="ts">',
    'import { J3Select } from "@j3w1/ui";',
    '</script>',
    `<template><J3Select model-value="Lin" :options="['Lin', { label: 'Chen', disabled: true }]" /></template>`,
  ].join("\n"));
  const valid = check();
  assert.equal(valid.status, 0, valid.stdout + valid.stderr);
  await writeFile(join(root, "Invalid.vue"), [
    '<script setup lang="ts">',
    'import { J3Button } from "@j3w1/ui";',
    '</script>',
    '<template><J3Button variant="unknown">Save</J3Button></template>',
  ].join("\n"));
  await writeFile(join(root, "UnknownMarker.vue"), [
    '<script setup lang="ts">',
    'import { J3Provider } from "@j3w1/ui";',
    '</script>',
    '<template><J3Provider data-j3-unknown="example" /></template>',
  ].join("\n"));
  await writeFile(join(root, "InvalidLayout.vue"), [
    '<script setup lang="ts">',
    'import { J3Cluster } from "@j3w1/ui";',
    '</script>',
    '<template><J3Cluster justify="between" /></template>',
  ].join("\n"));
  await writeFile(join(root, "InvalidSelect.vue"), [
    '<script setup lang="ts">',
    'import { ref } from "vue";',
    'import { J3Select } from "@j3w1/ui";',
    'const supplier = ref(1);',
    '</script>',
    `<template><J3Select v-model="supplier" :options="[{ label: 'Chen' }]" /></template>`,
  ].join("\n"));
  // One in a folder, so that a check that skips the folders fails here.
  await writeFile(join(root, "gallery", "InvalidGallery.vue"), [
    '<script setup lang="ts">',
    'import { J3Button } from "@j3w1/ui";',
    '</script>',
    '<template><J3Button variant="folder">Save</J3Button></template>',
  ].join("\n"));
  const invalid = check();
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stdout, /InvalidLayout\.vue.*TS2322.*between/);
  assert.match(invalid.stdout, /UnknownMarker\.vue.*TS2353.*dataJ3Unknown/);
  assert.match(invalid.stdout, /Invalid\.vue.*TS2322.*unknown/);
  assert.match(invalid.stdout, /gallery\/InvalidGallery\.vue.*TS2322.*folder/);
  assert.match(invalid.stdout, /InvalidSelect\.vue.*TS2322.*label/);
});
