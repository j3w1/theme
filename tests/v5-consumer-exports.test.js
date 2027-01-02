import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { z } from "zod";
import { readJson, readText, repoRoot, sha256, sha256File, stableJson } from "../scripts/lib/fs.mjs";
import { digestLedger } from "../scripts/lib/digest-ledger.mjs";

function keys(record, expected) {
  assert.deepEqual(Object.keys(record).sort(), expected.split(" ").sort());
}

test("a pinned CSS consumer can read the compact role table, verify digests and write a lock", async () => {
  const paths = ["exports/tokens.css", "exports/theme.compact.md", "exports/digests.json"];
  const [css, compact] = await Promise.all(paths.slice(0, 2).map(readText));
  const digestBytes = stableJson(await digestLedger(await readJson("theme.json"), { release: true })); // what a release tag carries
  const digestIndex = JSON.parse(digestBytes);
  keys(digestIndex, "algorithm files schemaVersion theme version");
  assert.equal(digestIndex.schemaVersion, 1);
  assert.equal(digestIndex.algorithm, "sha256 over the file bytes with LF line endings, base64");

  const textRole = compact.split("\n").find(line => line.startsWith("| `color.v5.text` |"));
  const [role, value, alias, use] = textRole.slice(1, -1).split("|").map(cell => cell.trim());
  assert.equal(role, "`color.v5.text`");
  assert.equal(alias, "`{color.primitive.ramp.rose-350}`");
  assert.equal(value, "`#e99499`");
  assert.match(use, /; use$/);
  assert.match(compact, /^\| Role \| Value \| Alias of \| Use \|$/m);
  assert.match(css, /--color-v5-text: #e99499;/);
  assert.equal(digestIndex.files[paths[0]], sha256(css));
  assert.equal(digestIndex.files[paths[1]], sha256(compact));

  const schema = await readJson("schemas/json/theme.lock.schema.json");
  const consumerLock = {
    schemaVersion: 1,
    theme: "j3w1-theme",
    version: digestIndex.version,
    ref: `v${digestIndex.version}`,
    revision: "a".repeat(40),
    profile: "default",
    integration: { id: "css-consumer", version: "1", kind: "css-vars" },
    resolvedAt: "2025-01-01T00:00:00Z",
    exports: { [paths[0]]: digestIndex.files[paths[0]], [paths[2]]: sha256(digestBytes) },
    components: ["button"],
    deviations: [],
  };
  assert.deepEqual(schema.required.toSorted(), Object.keys(consumerLock).sort());
  const lockValidator = z.fromJSONSchema(schema);
  assert.equal(lockValidator.safeParse(consumerLock).success, true);
  assert.equal(lockValidator.safeParse({ ...consumerLock, revision: "main" }).success, false);
  assert.equal(lockValidator.safeParse({
    ...consumerLock, exports: { [paths[0]]: "unverified" },
  }).success, false);
});

test("a native port consumer can resolve aliases, units, the CJK stack and artifact digests", async () => {
  const resolvedPath = "exports/tokens.resolved.json";
  const cataloguePath = "exports/port-capabilities.json";
  const [resolvedBytes, catalogueBytes, digests, winManifest, settings] = await Promise.all([
    readText(resolvedPath),
    readText(cataloguePath),
    digestLedger(await readJson("theme.json"), { release: true }),
    readJson("ports/windows/port.json"),
    readJson("ports/windows/dist/windows-settings.json"),
  ]);
  const resolved = JSON.parse(resolvedBytes);
  const catalogue = JSON.parse(catalogueBytes);
  keys(resolved, "defaultProfile profiles release schemaVersion theme tokenFormat version");
  keys(catalogue, "ports schemaVersion sourcePolicy theme version");
  assert.equal(resolved.schemaVersion, 1);
  assert.equal(catalogue.schemaVersion, 1);
  assert.equal(catalogue.theme, resolved.theme);
  assert.equal(catalogue.version, resolved.version);
  assert.equal(resolved.defaultProfile, "default");
  assert.equal(digests.files[resolvedPath], sha256(resolvedBytes));
  assert.equal(digests.files[cataloguePath], sha256(catalogueBytes));
  assert.equal(winManifest.tokenDigest, digests.files[resolvedPath]);

  const profile = resolved.profiles.default;
  keys(profile, "default status tokens");
  const { tokens } = profile;
  const danger = tokens["color.v5.danger"];
  keys(danger, "aliasOf css decisionId deprecated description eligibility status type value");
  assert.equal(danger.type, "color");
  assert.equal(danger.aliasOf, "color.primitive.ramp.red-300");
  assert.equal(tokens[danger.aliasOf].css, "#f07178");
  assert.equal(danger.css, tokens[danger.aliasOf].css);

  const touch = tokens["v5.size.touch-size"];
  assert.equal(touch.type, "dimension");
  assert.deepEqual(touch.value, { value: 24, unit: "px" });
  const quick = tokens["v5.motion.quick"];
  assert.equal(quick.type, "duration");
  assert.equal(quick.aliasOf, "v5.motion.motion-fast");
  assert.deepEqual(tokens[quick.aliasOf].value, { value: 100, unit: "ms" });

  const mono = tokens["v5.type.mono"];
  const cjk = tokens["v5.type.font-cjk"].value;
  assert.equal(cjk[0], "J3 CJK");
  assert.deepEqual(mono.value, ["Hack Nerd Font", "Hack Nerd Font Mono", ...cjk, "monospace"]);
  for (const [name, token] of Object.entries(tokens)) {
    if (/^(color\.(v5|primitive\.(ramp|brand))|v5)\./.test(name)) {
      assert.equal(token.status, "approved", name);
      const decision = name === "color.v5.icon" ? "D-051"
        : name === "color.v5.key-legend-pressed" ? "D-053"
        : name === "color.v5.cap" ? "D-090"
        : name === "color.v5.backdrop" ? "D-055"
        : name === "color.v5.skeleton" ? "D-057"
        : name === "color.v5.title-line" ? "D-058"
        : name === "color.v5.time-rule" ? "D-059"
        : name === "color.v5.strip" ? "D-060"
        : name === "color.v5.on-hover" || name === "color.v5.on-press" ? "D-062"
        : name === "color.v5.print-surface" ? "D-064"
        : name === "color.v5.aliwangwang" ? "D-065"
        : name === "color.v5.diff-remove-text" ? "D-066"
        : name === "color.v5.diff-word-add" ? "D-067"
        : name === "color.v5.diff-word-remove" ? "D-068"
        : ["color.v5.diff-word-add-shared", "color.v5.diff-word-remove-shared"].includes(name) ? "D-091"
        : name === "color.v5.message-own-app" ? "D-093"
        : ["color.v5.quote-bar-app", "color.v5.peer-name-app"].includes(name) ? "D-094"
        : name === "color.v5.terminal-text" ? "D-069"
        : name === "color.v5.typing-pill" ? "D-070"
        : name === "color.v5.latest-count" ? "D-071"
        : name === "color.v5.media-scrim" ? "D-072"
        : name === "color.v5.data-rule" ? "D-073"
        : name === "color.v5.toggle-rest" ? "D-074"
        : name === "color.v5.tool-frame" ? "D-075"
        : name === "color.v5.device-bezel" ? "D-077"
        : name === "color.v5.remote-scrim" ? "D-078"
        : name === "color.v5.explorer-selected" ? "D-079"
        : name === "color.v5.explorer-selected-border" ? "D-080"
        : name === "color.v5.optical-white" ? "D-081"
        : /^color\.v5\.danger-fill(-border|-hover)?$/.test(name) ? "D-083"
        : name === "color.v5.busy-ring" ? "D-085"
        : ["color.primitive.ramp.rose-125", "color.v5.text", "color.v5.muted", "color.v5.subtle", "color.v5.hint", "color.v5.money-label", "color.v5.money-note", "color.v5.item-title"].includes(name) ? "D-102"
        : ["color.v5.raised", "color.v5.code-surface", "color.v5.inline-tint", "color.v5.document-page", "color.v5.message-other"].includes(name) ? "D-103"
        : ["color.v5.status-attention", "color.v5.orange-solid", "color.v5.status-merged", "color.v5.merged-solid"].includes(name) ? "D-105"
        : name.startsWith("color.") ? "D-048" : "D-049";
      assert.equal(token.decisionId, decision, name);
      assert.equal(token.eligibility.action, name.startsWith("color.primitive.") ? "blocked" : "use", name);
      assert.deepEqual(token.eligibility.decisionIds, [], name);
    }
  }

  const windows = catalogue.ports.find(port => port.id === "windows");
  keys(windows, "declaredStatus displayName evidencePath files format id integrationKind mappings os profile readme rollback subjectDigest surfaces targetVersions testedVersions themeRevision themeVersion verification");
  const binding = windows.mappings.find(entry => entry.role === "v5.type.mono");
  keys(binding, "eligibility nativeKeys reason role source spec state surface value");
  assert.ok(binding.nativeKeys.includes("font.family"));
  assert.equal(binding.state, "mapped");
  assert.equal(binding.value, mono.css);
  assert.equal(settings.values["font.family"], mono.css);
  const artifact = windows.files.find(file => file.path === "dist/windows-settings.json");
  keys(artifact, "digest install path source");
  assert.equal(artifact.source, "ports/windows/dist/windows-settings.json");
  assert.equal(artifact.digest, await sha256File(path.join(repoRoot, artifact.source)));
});

test("every 5.0 role is ready to use and reports no open decision; primitives stay blocked", async () => {
  const { profiles } = await readJson("exports/tokens.resolved.json");
  for (const [name, token] of Object.entries(profiles.default.tokens)) {
    assert.ok(["approved", "observed"].includes(token.status), `${name}: ${token.status}`);
    assert.equal(token.deprecated, false, name);
    assert.equal(token.eligibility.action, name.startsWith("color.primitive.") ? "blocked" : "use", name);
    assert.deepEqual(token.eligibility.decisionIds, [], name);
  }
});
