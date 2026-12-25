import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { CAPTURES, verifyManifest } from "../scripts/readme/capture.mjs";

test("README follows readme.style, A13, and A37 requirements with no broken local links", () => {
  const readme = readFileSync("README.md", "utf8");
  assert.match(readme, /packages\/ui\/src\/icons\/j3w1-mark\.svg/, "README opens with j3w1 mark");
  assert.match(readme, /img\.shields\.io\/badge\/.*-c81a1a\?style=flat-square&labelColor=000000/, "README uses #c81a1a on black shield badges");
  assert.match(readme, /pnpm add @j3w1\/ui/, "README quick start installs from npm");
  const { version } = JSON.parse(readFileSync("packages/ui/package.json", "utf8"));
  assert.ok(readme.includes(`pnpm add @j3w1/ui@${version} --save-exact`), "README pins the package's own version");
  assert.match(readme, /import "@j3w1\/ui\/styles\.css";/, "README quick start imports styles.css once");
  assert.match(readme, /AGENTS\.md/, "README links AGENTS.md");
  assert.match(readme, /exports\/llms\.txt/, "README links llms.txt");
  assert.match(readme, /exports\/ui\/components\.json/, "README links components.json");
  assert.doesNotMatch(readme, /^##\s+Ports\b/m, "README must not have a Ports section");
  assert.match(readme, /^##\s+License\b/m, "README includes a License section");

  const imgs = [...readme.matchAll(/<img\b[^>]*>/g)];
  assert.ok(imgs.length >= 3, "README includes mark, badges, and showcase images");
  for (const [tag] of imgs) {
    assert.match(tag, /\balt="[^"]+"/, `Every image needs non-empty alt text: ${tag}`);
  }
  for (const [, target] of readme.matchAll(/(?:\]\(|src="|href=")([^)"]+)/g)) {
    if (/^(?:https?:|mailto:|#)/.test(target)) continue;
    assert.ok(existsSync(target), `README local link/image does not exist: ${target}`);
  }
  for (const capture of CAPTURES) {
    assert.ok(readme.includes(`docs/assets/readme/${capture.file}`), `README embeds ${capture.file}`);
  }
  const names = [...readme.matchAll(/<img src="docs\/assets\/readme\/([^"]+)" alt="([^"]+)"/g)].map(([, file, alt]) => [file, alt]);
  assert.deepEqual(names, CAPTURES.map((c) => [c.file, c.alt]), "each picture's text is the one its capture was made for");
  assert.ok(CAPTURES.every((c) => !/harness/.test(c.route)), "the pictures show real docs pages");
  assert.ok(CAPTURES.some((c) => c.viewport.width <= 430), "Capture list includes a phone-width viewport");
});

test("committed README screenshots match docs/assets/readme/manifest.json SHA-256 hashes", () => {
  const manifest = verifyManifest();
  assert.equal(manifest.captures.length, CAPTURES.length);
});
