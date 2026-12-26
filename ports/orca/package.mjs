// Prepare a local release from the same committed files as setup.mjs.
// Updates both the plugin-only orca-plugin branch (direct Git install) and
// root orca-catalog.json (main + source.path ports/orca/dist for catalog and
// Orca community directory indexing).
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
const branch = "orca-plugin";
const ref = `refs/heads/${branch}`;
const pluginPath = "ports/orca/dist";
const catalog = join(repoRoot, "orca-catalog.json");
const names = ["app-theme.json", "orca-plugin.json", "terminal-theme.json"];
const files = new Map(plan.targets[0].files.map(file => [file.name, file.bytes]));
const plugin = JSON.parse(files.get("orca-plugin.json"));

function git(args, input) {
  return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8", input, windowsHide: true }).trim();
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
assert.equal(plugin.id, "j3w1-theme");
assert.equal(plugin.contributes.themes[0].id, "j3w1-dark");
assert.equal(plugin.contributes.terminalThemes[0].id, "j3w1-terminal");

const previous = existsSync(catalog) ? readFileSync(catalog, "utf8") : null;
const existing = previous && JSON.parse(previous);
if (existing) {
  assert.equal(existing.plugins.length, 1, "Review additional catalog entries before replacing this file.");
  assert.equal(existing.plugins[0].id, `j3w1.${plugin.id}`);
  assert(pluginCommand("validate", catalog).valid);
}
const sameSource = existing?.plugins[0]?.source?.path === pluginPath;
const history = sameSource ? existing.plugins[0].releases : [];
const last = history[0];
if (last && last.version !== plugin.version) {
  assert(newer(plugin.version, last.version), "The catalog already lists a newer release.");
}

const tip = git(["for-each-ref", "--format=%(objectname)", ref]);
const remoteTip = git(["for-each-ref", "--format=%(objectname)", `refs/remotes/origin/${branch}`]);
const parent = tip || remoteTip;
if (tip && remoteTip && tip !== remoteTip) {
  // A previous run may have advanced the local branch ahead of origin/orca-plugin.
  assert.equal(git(["rev-parse", `${tip}^`]), remoteTip, "Review the divergent plugin history.");
}
const entries = names.map(name => {
  const blob = git(["rev-parse", `${plan.revision}:${pluginPath}/${name}`]);
  return `100644 blob ${blob}\t${name}\n`;
});
const tree = git(["mktree"], entries.join(""));
let branchCommit = parent;
if (!parent || git(["rev-parse", `${parent}^{tree}`]) !== tree) {
  assert(write, "Plugin branch is stale. Prepare the release with --write.");
  if (parent) {
    const parentManifest = JSON.parse(git(["show", `${parent}:orca-plugin.json`]));
    assert(parentManifest.version !== plugin.version, "Changed plugin files require a newer theme version.");
    assert(newer(plugin.version, parentManifest.version), "The plugin branch already lists a newer release.");
  }
  const parents = parent ? ["-p", parent] : [];
  const message = `chore: package j3w1 ${plugin.version} from ${plan.revision}`;
  branchCommit = git(["commit-tree", tree, ...parents, "-m", message]);
}

const distCommit = git(["rev-list", "-1", plan.revision, "--", pluginPath]);
assert(distCommit, `No committed history found for ${pluginPath}.`);

function makeCatalog(entry) {
  if (last?.version === plugin.version) {
    assert.deepEqual(entry, last, "Existing release pin or metadata changed.");
  }
  return stableJson({
    $schema: "https://raw.githubusercontent.com/stablyai/orca/main/docs/schemas/plugins/orca-catalog.v2.schema.json",
    catalogVersion: 2,
    name: "j3w1",
    owner: "j3w1",
    plugins: [{
      id: `j3w1.${plugin.id}`,
      source: { kind: "git", url: `${plugin.repository}.git`, ref: "main", path: pluginPath },
      description: plugin.description,
      categories: ["themes", "terminal-themes"],
      releases: [entry, ...history.filter(item => item.version !== entry.version)].slice(0, 32),
    }],
  });
}

// Orca reads the committed HEAD of the plugin directory for release-entry.
// Use detached worktrees so the developer's checkout and index stay in place.
const scratch = mkdtempSync(join(repoRoot, ".orca-release-"));
const branchFolder = join(scratch, "branch");
const distWorktree = join(scratch, "dist");
const candidate = join(scratch, "orca-catalog.json");
try {
  git(["-c", "core.autocrlf=false", "worktree", "add", "--quiet", "--detach", branchFolder, branchCommit]);
  try {
    for (const name of names) {
      assert(readFileSync(join(branchFolder, name)).equals(files.get(name)), `File mismatch: ${name}`);
      console.log(`${name} ${sha256(files.get(name))}`);
    }
    const branchInspection = pluginCommand("inspect", branchFolder);
    assert(branchInspection.valid && !branchInspection.plugin.needsApproval);
    assert.equal(branchInspection.fileCount, names.length);
  } finally {
    git(["worktree", "remove", branchFolder]);
  }

  git(["-c", "core.autocrlf=false", "worktree", "add", "--quiet", "--detach", distWorktree, distCommit]);
  try {
    const distFolder = join(distWorktree, pluginPath);
    for (const name of names) {
      assert(readFileSync(join(distFolder, name)).equals(files.get(name)), `Dist file mismatch: ${name}`);
    }
    const distInspection = pluginCommand("inspect", distFolder);
    assert(distInspection.valid && !distInspection.plugin.needsApproval);
    const { entry, sourcePath } = pluginCommand("release-entry", distFolder);
    assert.equal(sourcePath, pluginPath);
    assert.equal(entry.version, plugin.version);
    assert.equal(entry.commit, distCommit);
    assert.equal(entry.contentHash, distInspection.contentHash);
    const output = makeCatalog(entry);
    writeFileSync(candidate, output);
    assert(pluginCommand("validate", candidate).valid);
    if (write) {
      assert.equal(git(["rev-parse", "HEAD"]), plan.revision, "Source changed during packaging.");
      assert.equal(existsSync(catalog) ? readFileSync(catalog, "utf8") : null, previous, "Catalog changed during packaging.");
      if (tip !== branchCommit) {
        const worktrees = git(["worktree", "list", "--porcelain"]).split(/\r?\n/);
        assert(!worktrees.includes(`branch ${ref}`), "The plugin branch is checked out.");
        git(["update-ref", ref, branchCommit, tip || "0".repeat(40)]);
      }
      if (previous !== output) renameSync(candidate, catalog);
    }
    const verifiedBranchTip = write
      ? git(["for-each-ref", "--format=%(objectname)", ref])
      : (tip || remoteTip);
    assert.equal(verifiedBranchTip, branchCommit);
    assert.equal(readFileSync(catalog, "utf8"), output, "Catalog is stale. Prepare it with --write.");
    console.log(`j3w1.${plugin.id} ${entry.version}  main:${pluginPath} ${distCommit}  content ${entry.contentHash}  ${branch} ${branchCommit}`);
  } finally {
    git(["worktree", "remove", distWorktree]);
  }
} finally {
  rmSync(candidate, { force: true });
  rmdirSync(scratch);
}
