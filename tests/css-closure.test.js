import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import test from "node:test";
import { cssSourceClosure } from "../scripts/lib/css-closure.mjs";
import { scopeRecipeCss } from "../scripts/lib/recipe-css.mjs";
import { scratchDir } from "./helpers/scratch.mjs";

test("CSS dependency closure preserves container rules and rejects external or cyclic imports", async (t) => {
  const root = await scratchDir(t, "j3w1-css-closure-");
  await fs.writeFile(path.join(root, "base.css"), ".control {color:var(--color-text-default)}");
  await fs.writeFile(path.join(root, "entry.css"), '@import "./base.css"; @container (width < 400px) { .control {display:block} }');
  const closure = await cssSourceClosure(root, ["entry.css"]);
  assert.deepEqual([...closure.keys()], ["base.css", "entry.css"]);
  const scoped = [...closure.values()].map((source) => scopeRecipeCss(source)).join("\n");
  assert.match(scoped, /@container/);
  assert.match(scoped, /\.j3w1-recipe \.control/);
  assert.doesNotMatch(scoped, /@import/);
  await fs.writeFile(path.join(root, "entry.css"), '@import "https://example.test/external.css";');
  await assert.rejects(cssSourceClosure(root, ["entry.css"]));
  await fs.writeFile(path.join(root, "entry.css"), '@import "./base.css";');
  await fs.writeFile(path.join(root, "base.css"), '@import "./entry.css";');
  await assert.rejects(cssSourceClosure(root, ["entry.css"]), /Circular CSS dependency/);
});
