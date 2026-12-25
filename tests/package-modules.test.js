import assert from "node:assert/strict";
import test from "node:test";
import { assertSizeLimit, verifyPackageModules } from "../scripts/lib/package-modules.mjs";

const dist = (changes = {}) => new Map(Object.entries({
  "index.js": 'import a from "./components/J3A.vue.js";\nexport { a as J3A };',
  "code.js": 'import { r } from "./primitives/code-registry.js";\nconst load = () => import("shiki");\nr(load);',
  "docs.js": 'import d from "./components/J3Doc.vue.js";\nexport { d as J3Doc };',
  "documents.js": "",
  "docs/vitepress.js": 'import "@j3w1/ui/docs/vitepress.css";\nimport "../index.js";\nimport { useData } from "vitepress";',
  "docs/vitepress-config.js": 'import path from "node:path";',
  "components/J3A.vue.js": 'import { h } from "vue";\nimport { w } from "../metadata/editor.js";\nexport { w as default };',
  "components/J3Doc.vue.js": 'import a from "./J3A.vue.js";\nexport { a as default };',
  "metadata/editor.js": 'var w = () => new Worker(new URL("../regex-worker.js", import.meta.url), { type: "module" });\nexport { w };',
  "primitives/code-registry.js": 'import { shallowRef } from "vue";\nexport var r = shallowRef;',
  "regex-worker.js": "onmessage = () => {};",
  ...changes,
}).filter(([, code]) => code !== null));
const verify = (changes) => verifyPackageModules(dist(changes), ["J3A", "J3Doc"]);

test("the packed package ships one module per component and reports the core module graph (#556)", () => {
  const result = verify();
  assert.equal(result.modules, 11);
  assert.equal(result.coreModules, 3);
  assert.ok(result.coreGzipBytes > 0);
});

test("a component folded into a shared file fails (#556)", () => {
  assert.throws(() => verify({ "components/J3A.vue.js": null, "index.js": "export const J3A = {};", "components/J3Doc.vue.js": "" }),
    /J3A has no module of its own/);
});

test("core must not reach shiki, the code entry or a docs component through any module (#556)", () => {
  assert.throws(() => verify({ "metadata/editor.js": 'export const w = () => import("shiki");' }), /must import only vue, found shiki/);
  assert.throws(() => verify({ "metadata/editor.js": 'import "../primitives/x.js";', "primitives/x.js": 'import "../code.js";' }),
    /must import only vue, found shiki|must not reach dist\/code\.js/);
  assert.throws(() => verify({ "metadata/editor.js": 'import "../docs/vitepress.js";', "docs/vitepress.js": "" }), /must not reach dist\/docs\/vitepress\.js/);
  assert.throws(() => verify({ "metadata/editor.js": 'import d from "../components/J3Doc.vue.js";' }), /must not reach dist\/components\/J3Doc/);
});

test("a missing module or a worker URL that misses the packed worker fails (#556)", () => {
  assert.throws(() => verify({ "metadata/editor.js": null }), /dist\/metadata\/editor\.js is missing/);
  assert.throws(() => verify({ "metadata/editor.js": 'new Worker(new URL("./regex-worker.js", import.meta.url));' }),
    /metadata\/editor\.js loads missing \.\/regex-worker\.js/);
});

test("a worker that is inlined or no longer loaded from the packed file fails (#556)", () => {
  assert.throws(() => verify({ "metadata/editor.js": 'export const w = () => new Worker("data:video/mp2t;base64,AA");' }), /inlines a worker as a data URL/);
  assert.throws(() => verify({ "metadata/editor.js": "export const w = 1;" }), /must load the packed dist\/regex-worker\.js/);
});

test("core cannot hide an import from the check (#556)", () => {
  for (const call of ['import(/* @vite-ignore */ "shiki")', "import(`shiki`)", "import(name)", 'import("shiki", {})']) {
    assert.throws(() => verify({ "components/J3A.vue.js": `export const w = () => ${call};` }), /import\(\) without a plain string specifier/, call);
  }
  assert.throws(() => verify({
    "docs.js": 'import d from "./components/J3Doc2.vue.js";\nexport { d as J3Doc };',
    "components/J3Doc2.vue.js": 'import d from "./J3Doc.vue.js";\nexport { d as default };',
    "components/J3Doc.vue.js": "export default {};",
    "metadata/editor.js": 'import d from "../components/J3Doc.vue.js";\nnew Worker(new URL("../regex-worker.js", import.meta.url));',
  }), /must not reach dist\/components\/J3Doc\.vue\.js/);
});

test("a part of the package passes at its size limit and fails one byte above it (A46, A51)", () => {
  assert.doesNotThrow(() => assertSizeLimit("dist/styles.css", 1000, 1000));
  assert.throws(() => assertSizeLimit("dist/styles.css", 1001, 1000), /dist\/styles\.css is 1001 B gzip, over its limit of 1000 B/);
});
