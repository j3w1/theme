import assert from "node:assert/strict";
import test from "node:test";
import { parse } from "vue/compiler-sfc";
import { buildControls, findTag, playgroundPlugin, readAttributes, templateOf, writeProps } from "../site/lib/playground.mjs";
import { listFiles, readJson, readText } from "../scripts/lib/fs.mjs";

const SOURCE = `<script setup lang="ts">
import { J3Sample } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Sample
      v-model="on"
      label="Track > trace"
      :height="240"
      :items="items"
      cursor
      @select="(item) => pick(item)"
    />
    <J3Sample label="Second" />
  </J3Stack>
</template>
`;
const contract = {
  name: "J3Sample",
  props: {
    modelValue: { type: "boolean" },
    size: { type: '"sm" | "md"', default: "md" },
    label: { type: "string" },
    height: { type: "number", default: 200 },
    max: { type: "number" },
    badge: { type: "string | number" },
    items: { type: "readonly string[]" },
    cursor: { type: "boolean", default: false },
    selectable: { type: 'boolean | "all"' },
  },
};

test("the Playground reads the props an example sets and skips the ones it cannot change", () => {
  const attributes = readAttributes(findTag(SOURCE, "J3Sample").text);
  assert.deepEqual([...attributes.keys()], ["modelValue", "label", "height", "items", "cursor"]);
  assert.equal(attributes.get("label").value, "Track > trace");
  assert.deepEqual(
    buildControls(contract, SOURCE).map(({ name, kind, initial }) => [name, kind, initial]),
    [
      ["label", "text", "Track > trace"],
      ["height", "number", 240],
      ["cursor", "switch", true],
      ["size", "select", "md"],
      ["badge", "text", undefined],
      ["selectable", "select", undefined],
    ],
  );
});

test("the Playground writes changed props into the component's first tag only", () => {
  const code = writeProps(SOURCE, "J3Sample", { label: 'Say "hi"', height: 90, cursor: false, size: "sm" });
  assert.match(code, /      label="Say &quot;hi&quot;"\n      :height="90"\n/);
  assert.match(code, /      :cursor="false"\n/);
  assert.match(code, /pick\(item\)"\n      size="sm"\n    \/>/);
  assert.match(code, /<J3Sample label="Second" \/>/);
  // A new value may hold the text of the next attribute.
  const field = '\n<template>\n  <J3Sample label="Postcode" required />\n</template>';
  assert.match(
    writeProps(field, "J3Sample", { label: "Postcode required", required: false }),
    /<J3Sample label="Postcode required" :required="false" \/>/,
  );
  assert.equal(writeProps(SOURCE, "J3Sample", {}), SOURCE);
  assert.match(writeProps("\n<template>\n  <J3Sample />\n</template>", "J3Sample", { cursor: true }), /<J3Sample cursor \/>/);
  assert.ok(templateOf(SOURCE).startsWith("<J3Stack>\n  <J3Sample\n"));
});

test("every shipped example opens its component to the Playground", async () => {
  const { transform } = playgroundPlugin();
  const files = (await listFiles("packages/ui/examples")).filter((file) => /examples\/J3\w+\.vue$/.test(file));
  assert.ok(files.length > 150);
  for (const file of files) {
    const name = file.match(/(J3\w+)\.vue$/)[1];
    const source = await readText(file);
    const { component } = await readJson(`exports/ui/contracts/${name.toLowerCase()}.json`);
    const changed = transform(source, `/repo/${file}`);
    assert.equal(changed?.code.split(':="$playground"').length, 2, name);
    assert.equal(changed.code.replace(' :="$playground"', ""), source, name);
    assert.deepEqual(parse(changed.code, { filename: file }).errors, [], name);
    assert.ok(Array.isArray(buildControls(component, source)), name);
  }
  assert.equal(transform(SOURCE, "/repo/packages/ui/examples/gallery/J3Sample.vue"), undefined);
  assert.equal(transform(SOURCE, "/repo/packages/ui/examples/J3Sample.vue?raw"), undefined);
});
