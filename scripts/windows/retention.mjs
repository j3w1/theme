import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { validateUnchangedAdapters } from './unchanged-adapter.mjs';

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
  if (!Array.isArray(journal.transactions)) throw Error('Missing transactions');
  const bindings = ['lifecycleRuntimeSha256', 'lifecycleManifestSha256'];
  if (journal.schemaVersion === 1 &&
      [...bindings, 'lifecycleRevision', 'lockscreenAcceptances'].some(key => Object.hasOwn(journal, key))) {
    throw Error('Unexpected schema one lifecycle fields');
  }
  if (journal.schemaVersion === 2) {
    for (const field of bindings) {
      if (typeof journal[field] !== 'string' || !/^[a-f0-9]{64}$/.test(journal[field])) {
        throw Error('Invalid recovery digest: ' + field);
      }
    }
    if (!Array.isArray(journal.lockscreenAcceptances)) throw Error('Missing lock-screen acceptance history');
    for (const receipt of journal.lockscreenAcceptances) {
      if (!['committed', 'rolledback'].includes(receipt?.status)) {
        throw Error('Invalid or pending lock-screen receipt status');
      }
    }
  }
  const active = journal.transactions.filter(tx => tx.status === 'applied').at(-1);
  if (![1, 2].includes(journal.schemaVersion) || !active || current.mode !== 'Full' ||
      active.mode !== current.mode || active.revision !== current.revision ||
      (journal.schemaVersion === 2 && journal.lifecycleRevision !== current.revision) || !/^[a-f0-9]{40}$/.test(current.revision) ||
      journal.transactions.some(tx => !['applied', 'restored'].includes(tx.status))) {
    throw Error('Unsettled or unsupported recovery state');
  }
  const directory = path.join(root, 'backups');
  if (!fs.existsSync(directory)) throw Error('Missing backups directory');
  checked(directory, true);
  const owners = new Map();
  validateUnchangedAdapters(journal.transactions, root, { accounting: true });
  for (const tx of journal.transactions) {
    for (const mod of tx.mods) {
      if (mod.backup === null) continue;
      if (typeof mod?.backup !== 'string' || !mod.backup) throw Error('Missing required backup');
      if (!path.isAbsolute(mod.backup) || path.dirname(mod.backup) !== directory) {
        throw Error('Export reference outside recovery directory');
      }
      const key = path.resolve(mod.backup).toLowerCase();
      const owner = owners.get(key);
      if (owner && (owner.tx === tx || owner.mod.id !== mod.id ||
          !mod.backupSha256 || owner.mod.backupSha256 !== mod.backupSha256)) {
        throw Error('Duplicate export reference with ambiguous ownership');
      }
      owners.set(key, { tx, mod, references: (owner?.references ?? 0) + 1 });
    }
  }
  const names = fs.readdirSync(directory);
  const present = new Set(names.map(name => path.join(directory, name).toLowerCase()));
  for (const [key, owner] of owners) {
    if (!present.has(key)) throw Error('Missing referenced export: ' + path.basename(owner.mod.backup));
  }
  const files = names.sort().map(name => {
    const file = path.join(directory, name);
    const { size } = checked(file);
    const owner = owners.get(file.toLowerCase());
    if (!owner) return { name, size, reason: 'unknown owner' };
    const { mod } = owner;
    if (!mod.backupSha256) return { name, size, reason: 'unverified recovery' };
    if (digest(fs.readFileSync(file)) !== mod.backupSha256) {
      return { name, size, reason: 'content changed' };
    }
    if (owner.references > 1) return { name, size, reason: 'shared recovery', references: owner.references };
    return { name, size, reason: mod.unchanged === true ? 'referenced unchanged export' : 'preserve recovery' };
  });
  const releases = path.join(root, 'releases');
  checked(releases, true);
  return {
    scope: 'file accounting only; journal and receipt validity is established only by the official installer Test',
    revision: current.revision,
    journalSha256: digest(snapshot),
    transactions: journal.transactions.length,
    releases: fs.readdirSync(releases).map(revision => ({
      revision, reason: revision === current.revision ? 'active installer' :
        journal.transactions.some(tx => tx.revision === revision) ? 'transaction history' : 'unknown owner'
    })),
    files,
    eligibleBytes: 0,
    unchangedBytes: files.filter(item => item.reason === 'referenced unchanged export')
      .reduce((sum, item) => sum + item.size, 0)
  };
}

if (import.meta.main) {
  const root = path.join(process.env.LOCALAPPDATA, 'j3w1-theme', 'windows');
  console.log(JSON.stringify(inventory(root), null, 2));
}
