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

if (import.meta.main) {
  const root = path.join(process.env.LOCALAPPDATA, 'j3w1-theme', 'windows');
  console.log(JSON.stringify(inventory(root), null, 2));
}

