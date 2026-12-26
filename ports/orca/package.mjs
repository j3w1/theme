// Prepare a local release from the same committed files as setup.mjs.
// A separate Git tree keeps the rest of the theme out of Orca's install.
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
const history = existing ? existing.plugins[0].releases : [];
const last = history[0];
const tip = git(["for-each-ref", "--format=%(objectname)", ref]);
const parent = tip || last?.commit;
if (last && last.version !== plugin.version) {
  assert(newer(plugin.version, last.version), "The catalog already lists a newer release.");
  if (tip && tip !== last.commit) {
    // A previous run may have advanced the branch just before the catalog write.
    assert.equal(git(["rev-parse", `${tip}^`]), last.commit, "Review the divergent plugin history.");
  }
}
const entries = names.map(name => {
  const blob = git(["rev-parse", `${plan.revision}:ports/orca/dist/${name}`]);
  return `100644 blob ${blob}\t${name}\n`;
});
const tree = git(["mktree"], entries.join(""));
let commit = parent;
if (!parent || git(["rev-parse", `${parent}^{tree}`]) !== tree) {
  assert(write, "Plugin branch is stale. Prepare the release with --write.");
  assert.equal(parent, last?.commit, "Branch and catalog diverged. Review the plugin branch first.");
  assert(last?.version !== plugin.version, "Changed plugin files require a newer theme version.");
  const parents = parent ? ["-p", parent] : [];
  const message = `chore: package j3w1 ${plugin.version} from ${plan.revision}`;
  commit = git(["commit-tree", tree, ...parents, "-m", message]);
}

function makeCatalog(entry) {
  if (last?.version === plugin.version) {
    assert.deepEqual(entry, last, "Existing release pin or metadata changed.");
  }
  return stableJson({
    catalogVersion: 2,
    name: "j3w1",
    owner: "j3w1",
    plugins: [{
      id: `j3w1.${plugin.id}`,
      source: { kind: "git", url: `${plugin.repository}.git`, ref: branch },
      description: plugin.description,
      categories: ["themes"],
      releases: [entry, ...history.filter(item => item.version !== entry.version)].slice(0, 32),
    }],
  });
}

// Orca reads the committed HEAD of the plugin directory for release-entry.
// Use a detached worktree so the developer's checkout and index stay in place.
const scratch = mkdtempSync(join(repoRoot, ".orca-release-"));
const folder = join(scratch, "plugin");
const candidate = join(scratch, "orca-catalog.json");
try {
  git(["-c", "core.autocrlf=false", "worktree", "add", "--quiet", "--detach", folder, commit]);
  try {
    for (const name of names) {
      assert(readFileSync(join(folder, name)).equals(files.get(name)), `File mismatch: ${name}`);
      console.log(`${name} ${sha256(files.get(name))}`);
    }
    const inspection = pluginCommand("inspect", folder);
    assert(inspection.valid && !inspection.plugin.needsApproval);
    assert.equal(inspection.fileCount, names.length);
    const { entry } = pluginCommand("release-entry", folder);
    assert.equal(entry.version, plugin.version);
    assert.equal(entry.commit, commit);
    assert.equal(entry.contentHash, inspection.contentHash);
    const output = makeCatalog(entry);
    writeFileSync(candidate, output);
    assert(pluginCommand("validate", candidate).valid);
    if (write) {
      assert.equal(git(["rev-parse", "HEAD"]), plan.revision, "Source changed during packaging.");
      assert.equal(existsSync(catalog) ? readFileSync(catalog, "utf8") : null, previous, "Catalog changed during packaging.");
      if (tip !== commit) {
        const worktrees = git(["worktree", "list", "--porcelain"]).split(/\r?\n/);
        assert(!worktrees.includes(`branch ${ref}`), "The plugin branch is checked out.");
        git(["update-ref", ref, commit, tip || "0".repeat(40)]);
      }
      if (previous !== output) renameSync(candidate, catalog);
    }
    assert.equal(git(["rev-parse", ref]), commit);
    assert.equal(readFileSync(catalog, "utf8"), output, "Catalog is stale. Prepare it with --write.");
    console.log(`j3w1.${plugin.id} ${entry.version}  ${branch} ${commit}  content ${entry.contentHash}`);
  } finally {
    git(["worktree", "remove", folder]);
  }
} finally {
  rmSync(candidate, { force: true });
  rmdirSync(scratch);
}
