// Prepare a local release from the same committed files as setup.mjs.
// Updates root orca-catalog.json (main + source.path ports/orca/dist for
// catalog and Orca community directory indexing).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { repoRoot, sha256, stableJson } from "../../scripts/lib/fs.mjs";
import { newer } from "../../scripts/lib/host-install/source.mjs";
import { buildPlan, runCommand } from "../../scripts/lib/port-setup.mjs";

const write = process.argv[2] === "--write";
assert(process.argv.length === (write ? 3 : 2), "Usage: node ports/orca/package.mjs [--write]");
const plan = buildPlan({ ports: ["orca"] });
const defaultCli = process.platform === "linux" ? "orca-ide" : "orca";
const orca = process.env.ORCA_CLI_COMMAND || (process.env.ORCA_DEV_REPO_ROOT ? "orca-dev" : defaultCli);
const pluginPath = "ports/orca/dist";
const catalog = join(repoRoot, "orca-catalog.json");
const files = new Map(plan.targets[0].files.map(file => [file.name, file.bytes]));
const names = [...files.keys()].filter(name => name !== "config.ghostty" && name !== "agnoster.zsh").sort();
const plugin = JSON.parse(files.get("orca-plugin.json"));

function git(args) {
  return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8", windowsHide: true }).trim();
}

function pluginCommand(action, path) {
  const result = JSON.parse(runCommand(orca, ["plugin", action, path, "--json"], plan, true));
  assert(result.ok, JSON.stringify(result.error));
  return result.result;
}

const theme = JSON.parse(git(["show", `${plan.revision}:theme.json`]));
assert.equal(plugin.version, theme.version);
assert.equal(plugin.repository, "https://github.com/j3w1/theme");
assert.equal(plugin.execution, "data");
assert.equal(plugin.id, "theme");
assert.equal(plugin.contributes.themes[0].id, "j3w1-dark");
assert.equal(plugin.contributes.terminalThemes[0].id, "j3w1-terminal");
assert.equal(plugin.contributes.fonts[0].family, "Hack Nerd Font");

const activeId = `j3w1.${plugin.id}`;
const legacyId = "j3w1.j3w1-theme";
const allowedIds = new Set([activeId, legacyId]);

const previous = existsSync(catalog) ? readFileSync(catalog, "utf8") : null;
const existing = previous && JSON.parse(previous);
if (existing) {
  assert(Array.isArray(existing.plugins) && existing.plugins.length >= 1 && existing.plugins.length <= 2, "Review additional catalog entries before replacing this file.");
  const seen = new Set();
  for (const item of existing.plugins) {
    assert(allowedIds.has(item.id), `Unexpected catalog plugin entry: ${item.id}`);
    assert(!seen.has(item.id), `Duplicate catalog plugin entry: ${item.id}`);
    seen.add(item.id);
    assert.equal(item.source?.ref, "main", "Catalog source.ref must be main.");
    assert.equal(item.source?.path, pluginPath, `Catalog source.path must be ${pluginPath}.`);
  }
  assert(pluginCommand("validate", catalog).valid);
}
const existingActive = existing?.plugins.find(item => item.id === activeId) ?? null;
const existingLegacy = existing?.plugins.find(item => item.id === legacyId) ?? null;
const history = existingActive?.releases ?? [];
const last = history[0];
if (last && last.version !== plugin.version) {
  assert(newer(plugin.version, last.version), "The catalog already lists a newer release.");
}
if (!last && existingLegacy?.releases?.[0]?.version) {
  assert(newer(plugin.version, existingLegacy.releases[0].version), "The catalog already lists a newer release under the legacy plugin ID.");
}

const distCommit = git(["rev-list", "-1", plan.revision, "--", pluginPath]);
assert(distCommit, `No committed history found for ${pluginPath}.`);

function makeCatalog(entry) {
  if (last?.version === plugin.version) {
    assert.deepEqual(entry, last, "Existing release pin or metadata changed.");
  }
  const activePlugin = {
    id: activeId,
    source: { kind: "git", url: `${plugin.repository}.git`, ref: "main", path: pluginPath },
    description: plugin.description,
    categories: ["themes", "terminal-themes"],
    releases: [entry, ...history.filter(item => item.version !== entry.version)].slice(0, 32),
  };
  return stableJson({
    $schema: "https://raw.githubusercontent.com/stablyai/orca/main/docs/schemas/plugins/orca-catalog.v2.schema.json",
    catalogVersion: 2,
    name: "j3w1",
    owner: "j3w1",
    plugins: existingLegacy ? [activePlugin, existingLegacy] : [activePlugin],
  });
}

function withDetachedWorktree(folder, targetCommit, fn) {
  let added = false;
  let primaryError = null;
  try {
    git(["-c", "core.autocrlf=false", "worktree", "add", "--quiet", "--detach", folder, targetCommit]);
    added = true;
    return fn();
  } catch (error) {
    primaryError = error;
    throw error;
  } finally {
    if (added || existsSync(folder)) {
      try {
        git(["worktree", "remove", "--force", folder]);
      } catch (removeError) {
        try {
          rmSync(folder, { recursive: true, force: true });
          git(["worktree", "prune"]);
        } catch (fallbackError) {
          if (!primaryError) throw fallbackError;
          console.error(`Warning: failed to clean up worktree ${folder}: ${removeError.message}; ${fallbackError.message}`);
        }
      }
    }
  }
}

// Orca reads the committed HEAD of the plugin directory for release-entry.
// Use a detached worktree so the developer's checkout and index stay in place.
const scratch = mkdtempSync(join(repoRoot, ".orca-release-"));
const distWorktree = join(scratch, "dist");
try {
  withDetachedWorktree(distWorktree, distCommit, () => {
    const distFolder = join(distWorktree, pluginPath);
    for (const name of names) {
      assert(readFileSync(join(distFolder, name)).equals(files.get(name)), `Dist file mismatch: ${name}`);
      console.log(`${name} ${sha256(files.get(name))}`);
    }
    const distInspection = pluginCommand("inspect", distFolder);
    assert(distInspection.valid && !distInspection.plugin.needsApproval);
    const { entry, sourcePath } = pluginCommand("release-entry", distFolder);
    assert.equal(sourcePath, pluginPath);
    assert.equal(entry.version, plugin.version);
    assert.equal(entry.commit, distCommit);
    assert.equal(entry.contentHash, distInspection.contentHash);
    const output = makeCatalog(entry);
    const candidate = join(distWorktree, "orca-catalog.json");
    writeFileSync(candidate, output);
    assert(pluginCommand("validate", candidate).valid);
    if (write) {
      assert.equal(git(["rev-parse", "HEAD"]), plan.revision, "Source changed during packaging.");
      assert.equal(existsSync(catalog) ? readFileSync(catalog, "utf8") : null, previous, "Catalog changed during packaging.");
      if (previous !== output) renameSync(candidate, catalog);
    }
    assert.equal(readFileSync(catalog, "utf8"), output, "Catalog is stale. Prepare it with --write.");
    console.log(`j3w1.${plugin.id} ${entry.version}  main:${pluginPath} ${distCommit}  content ${entry.contentHash}`);
  });
} finally {
  try {
    rmdirSync(scratch);
  } catch {
    // Preserve any primary error thrown above.
  }
}
