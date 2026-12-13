import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const revision = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const parse = bytes => JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));

function advice(differences) {
  return differences.length
    ? { result: 'DIFFERENT', differences, advice: 'Resolve differences and use the official Update if admitted.' }
    : { result: 'IDENTICAL', differences, advice: 'Keep the tested installation and continue visual checks.' };
}

function check(file, directory = false) {
  for (let parent = path.dirname(file); parent !== path.dirname(parent); parent = path.dirname(parent)) {
    if (fs.lstatSync(parent).isSymbolicLink()) throw Error('Linked ancestor: ' + parent);
  }
  const stat = fs.lstatSync(file);
  if (stat.isSymbolicLink() || fs.realpathSync.native(file) !== path.resolve(file) ||
      (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1)) {
    throw Error('Unsafe path: ' + file);
  }
}

function read(file) {
  check(file);
  return fs.readFileSync(file);
}

function inspect(root, installed, differences) {
  check(root, true);
  check(path.join(root, 'dist'), true);
  const manifest = installed ? 'install-manifest.json' : 'dist/install-manifest.json';
  const bytes = read(path.join(root, manifest));
  const data = parse(bytes);
  if (data.schemaVersion !== 1 || typeof data.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(data.version) ||
      !Array.isArray(data.files) || !data.files.length) throw Error('Invalid install manifest');
  const files = new Map();
  for (const entry of data.files) {
    if (typeof entry.path !== 'string' || !/^(dist\/)?[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(entry.path) ||
        typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256) || files.has(entry.path.toLowerCase())) {
      throw Error('Invalid manifest member');
    }
    files.set(entry.path.toLowerCase(), entry.sha256);
    const actual = sha256(read(path.join(root, entry.path)));
    if (actual !== entry.sha256) differences.push((installed ? 'Installed' : 'Candidate') + ' digest: ' + entry.path);
  }
  const names = fs.readdirSync(path.join(root, 'dist')).map(name => 'dist/' + name);
  for (const name of fs.readdirSync(root)) {
    if (name === 'dist' || (installed && name === 'verified.json')) continue;
    if (!installed && (name.endsWith('.md') || ['src', 'mapping.json', 'capabilities.json', 'port.json'].includes(name))) continue;
    names.push(name);
  }
  for (const name of names) {
    if (name !== manifest && !files.has(name.toLowerCase())) differences.push('Extra file: ' + name);
  }
  return { files, digest: sha256(bytes) };
}

export function preflight(state, candidate, evidence) {
  const differences = [];
  try {
    check(state, true);
    if (['lifecycle.lock', 'setup.lock', 'bootstrap.lock'].some(name => fs.existsSync(path.join(state, name)))) {
      throw Error('Installer busy');
    }
    check(path.join(state, 'releases'), true);
    const current = parse(read(path.join(state, 'current.json')));
    const journal = parse(read(path.join(state, 'journal.json')));
    const { test, plan } = evidence;
    if (!revision(current.revision) || current.mode !== 'Full') throw Error('Unknown installation');
    if (![1, 2].includes(journal.schemaVersion) || !Array.isArray(journal.transactions) ||
        journal.transactions.some(tx => !['restored', 'applied'].includes(tx.status))) {
      throw Error('Unknown or unsettled journal');
    }
    const active = journal.transactions.filter(tx => tx.status === 'applied');
    const latest = active.at(-1);
    if (latest?.revision !== current.revision || latest.mode !== current.mode ||
        (journal.schemaVersion === 2 && journal.lifecycleRevision !== current.revision)) {
      throw Error('Inconsistent installation receipt');
    }
    const cache = path.join(state, 'releases', current.revision);
    const installed = inspect(cache, true, differences);
    const reviewed = inspect(candidate, false, differences);
    const marker = parse(read(path.join(cache, 'verified.json')));
    if (marker.revision !== current.revision || marker.manifestSha256?.toLowerCase() !== installed.digest ||
        (journal.schemaVersion === 2 && (journal.lifecycleManifestSha256 !== installed.digest ||
          !installed.files.has('dist/runtime.cjs') ||
          journal.lifecycleRuntimeSha256 !== installed.files.get('dist/runtime.cjs') ||
          !Array.isArray(journal.lockscreenAcceptances) ||
          journal.lockscreenAcceptances.some(r => !['committed', 'rolledback'].includes(r?.status))))) {
      differences.push('Unverified installation manifest');
    }
    if (installed.digest !== reviewed.digest) differences.push('Manifest differs');
    for (const name of new Set([...installed.files.keys(), ...reviewed.files.keys()])) {
      if (installed.files.get(name) !== reviewed.files.get(name)) differences.push('Changed member: ' + name);
    }
    if (evidence.testExit !== 0 || test?.revision !== current.revision || test.result !== 'passed' ||
        !Array.isArray(test.failed) || test.failed.length) differences.push('Official Test did not pass');
    if (evidence.planExit !== 0 || plan?.action !== 'Plan' || plan.mode !== 'Full' ||
        plan.compatible !== true || plan.compatibility?.compatible !== true ||
        plan.lockScreenPreservation || !Array.isArray(plan.operations) || !plan.operations.length) {
      differences.push('Full Plan missing, incompatible or requires lock-screen review');
    } else {
      const guard = active.flatMap(tx => tx.operations).findLast(op =>
        op.applied && op.kind === 'file' && path.basename(op.path) === 'j3w1-theme-guard.lnk');
      for (const op of plan.operations) {
        if (typeof op.kind !== 'string' || !op.kind || typeof op.target !== 'string' || !op.target || typeof op.changes !== 'boolean') {
          throw Error('Malformed Plan operation');
        }
        if (op.changes && !(op.kind === 'file' && op.target === guard?.path &&
            evidence.candidateRevision !== current.revision)) differences.push('Plan drift: ' + op.target);
      }
    }
    if (!revision(evidence.candidateRevision)) differences.push('Missing candidate revision');
  } catch (error) {
    differences.push(error.message);
  }
  return advice(differences);
}

if (import.meta.main) {
  try {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], { cwd: root, encoding: 'utf8' }).trim();
    const evidence = parse(fs.readFileSync(0));
    if (git('rev-parse', 'HEAD') !== evidence.candidateRevision || git('status', '--porcelain', '--', 'ports/windows')) {
      throw Error('Candidate is not the clean reviewed checkout');
    }
    const state = path.join(process.env.LOCALAPPDATA, 'j3w1-theme', 'windows');
    console.log(JSON.stringify(preflight(state, path.join(root, 'ports/windows'), evidence)));
  } catch (error) {
    console.log(JSON.stringify(advice([error.message])));
  }
}
