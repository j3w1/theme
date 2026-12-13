import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function checked(file, directory = false) {
  const stat = fs.lstatSync(file);
  if (stat.isSymbolicLink() || fs.realpathSync.native(file) !== path.resolve(file) ||
      (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1)) {
    throw Error('Unexpected path or link: ' + file);
  }
  return stat;
}

export function inventory(root) {
  checked(root, true);
  const read = name => {
    const file = path.join(root, name);
    checked(file);
    return fs.readFileSync(file);
  };
  const snapshot = read('journal.json');
  const journal = JSON.parse(snapshot);
  const current = JSON.parse(read('current.json'));
  const active = journal.transactions.filter(tx => tx.status === 'applied').at(-1);
  if (journal.schemaVersion !== 2 || !active || current.mode !== 'Full' ||
      active.mode !== current.mode || active.revision !== current.revision ||
      journal.lifecycleRevision !== current.revision || !/^[a-f0-9]{40}$/.test(current.revision) ||
      journal.transactions.some(tx => !['applied', 'restored'].includes(tx.status)) ||
      journal.lockscreenAcceptances?.some(r => r.status === 'pending')) {
    throw Error('Unsettled or unsupported recovery state');
  }
  const directory = path.join(root, 'backups');
  checked(directory, true);
  const owners = new Map();
  for (const tx of journal.transactions) {
    for (const mod of tx.mods) {
      if (!mod.backup) continue;
      const key = path.resolve(mod.backup).toLowerCase();
      if (owners.has(key)) throw Error('Duplicate export reference');
      owners.set(key, { tx, mod });
    }
  }
  const files = fs.readdirSync(directory).sort().map(name => {
    const file = path.join(directory, name);
    const { size } = checked(file);
    const owner = owners.get(file.toLowerCase());
    if (!owner) return { name, size, reason: 'unknown owner' };
    const { tx, mod } = owner;
    if (tx.status !== 'applied' || mod.unchanged !== true || mod.reused !== true ||
        mod.restored || mod.restorePending || mod.id !== 'local@' + mod.sourceId ||
        !/^[a-z0-9-]+$/.test(mod.sourceId) || !/^[a-f0-9-]{36}$/.test(tx.id) ||
        name !== tx.id + '-' + mod.sourceId + '.json' || mod.backup !== file) {
      return { name, size, reason: 'preserve recovery' };
    }
    const sha256 = digest(fs.readFileSync(file));
    if (sha256 !== mod.backupSha256) return { name, size, reason: 'content changed' };
    return { name, size, sha256, reason: 'unchanged adapter' };
  });
  return {
    revision: current.revision,
    journalSha256: digest(snapshot),
    transactions: journal.transactions.length,
    releases: fs.readdirSync(path.join(root, 'releases')).map(revision => ({
      revision, reason: revision === current.revision ? 'active installer' :
        journal.transactions.some(tx => tx.revision === revision) ? 'transaction history' : 'unknown owner'
    })),
    files,
    eligibleBytes: files.reduce((sum, item) => sum + (item.sha256 ? item.size : 0), 0)
  };
}

// The existing journal is the checkpoint. Restore skips unchanged adapters
// before opening any export. A retry enumerates only remaining files.
export function prune(root, expected) {
  checked(root, true);
  const lock = path.join(root, 'lifecycle.lock');
  const fd = fs.openSync(lock, 'wx', 0o600);
  try {
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, action: 'Prune' }));
    const plan = inventory(root);
    if (plan.journalSha256 !== expected) throw Error('Journal changed since inspection');
    let removedBytes = 0;
    for (const entry of plan.files) {
      if (!entry.sha256) continue;
      const file = path.join(root, 'backups', entry.name);
      checked(path.dirname(file), true);
      checked(file);
      if (digest(fs.readFileSync(file)) !== entry.sha256) throw Error('Export changed');
      fs.unlinkSync(file);
      removedBytes += entry.size;
    }
    const after = inventory(root);
    if (after.journalSha256 !== expected || after.eligibleBytes) throw Error('Verify cleanup state');
    return { removedBytes, revision: after.revision, journalSha256: expected };
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

if (import.meta.main) {
  const root = path.join(process.env.LOCALAPPDATA, 'j3w1-theme', 'windows');
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--prune' || !/^[a-f0-9]{64}$/.test(args[1]))) {
    throw Error('Expected --prune followed by the inspected journal SHA-256');
  }
  console.log(JSON.stringify(args.length ? prune(root, args[1]) : inventory(root), null, 2));
}

