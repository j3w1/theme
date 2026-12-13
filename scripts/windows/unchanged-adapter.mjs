import { isDeepStrictEqual as equal } from 'node:util';
import path from 'node:path';

const digest = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// A restored offline import appends its new compiled identity. The original
// observation still describes what was active at the time of the no-op.
function originalObservation(mod) {
  const history = mod.compilationHistory ?? [];
  const receipts = mod.restorationReceipts ?? [];
  if (!Array.isArray(history) || !Array.isArray(receipts) || history.length !== receipts.length) {
    throw Error('Invalid unchanged adapter recompile history');
  }
  for (const [index, receipt] of receipts.entries()) {
    const next = history[index + 1]?.artifact ?? mod.artifact;
    if (history[index].sourceSha256 !== mod.sourceSha256 || receipt.sourceSha256 !== mod.sourceSha256 ||
        !equal(receipt.artifact, next) || !digest(next?.sha256) || next.id !== mod.id ||
        next.version !== mod.version || !object(next.config)) {
      throw Error('Invalid unchanged adapter recompile receipt');
    }
  }
  return history.length ? history[0].artifact : mod.artifact;
}

export function validateUnchangedAdapters(transactions, state, { accounting = false } = {}) {
  const owners = new Map();
  let active;
  for (const tx of transactions) {
    if (!Array.isArray(tx.mods)) throw Error('Missing or invalid mods array');
    for (const mod of tx.mods) {
      if (mod?.backup != null) {
        if (typeof mod.backup !== 'string' || !mod.backup || (!accounting && !digest(mod.backupSha256))) {
          throw Error('Missing required backup or digest');
        }
        if (path.dirname(mod.backup) !== path.join(state, 'backups') ||
            path.basename(mod.backup) !== tx.id + '-' + mod.sourceId + '.json') {
          throw Error('Export reference outside recovery directory or inconsistent owner');
        }
        continue;
      }
      if (mod?.before === null && mod.backup === null && !mod.unchanged) continue;
      const owner = owners.get(mod?.unchangedOwner);
      const prior = owner?.mods.find(entry => entry.id === mod.id);
      const observed = originalObservation(mod);
      const artifacts = prior ? [prior.artifact, ...(prior.compilationHistory ?? []).map(r => r.artifact)] : [];
      const candidates = tx.status === 'restored' ? artifacts : [prior?.artifact];
      if (!prior || !owner.id || (tx.status !== 'restored' && owner !== active) ||
          !object(mod.before) || mod.backup !== null ||
          mod.backupSha256 !== null || mod.beforeSourceSha256 !== null ||
          mod.unchanged !== true || mod.reused !== true ||
          typeof mod.sourceId !== 'string' || !mod.sourceId || mod.id !== 'local@' + mod.sourceId ||
          mod.id !== mod.before.id || mod.id !== observed?.id ||
          !mod.version || mod.version !== mod.before.version || mod.version !== observed.version ||
          !digest(mod.sourceSha256) || mod.sourceSha256 !== prior.sourceSha256 ||
          !digest(observed.sha256) ||
          mod.before.config?.disabled !== false || !mod.before.config.libraryFileName ||
          !equal(mod.before.config, observed.config) ||
          !candidates.some(compiled => object(compiled?.config) &&
            equal(observed, { ...compiled, config: { ...compiled.config, disabled: false } })) ||
          !object(mod.settings) || !equal(mod.settings, mod.beforeSettings) ||
          !equal(mod.settings, prior.settings)) {
        throw Error('Missing required backup or invalid unchanged adapter');
      }
    }
    // Once fully restored the transaction no longer contributes live ownership.
    owners.set(tx.id, tx);
    if (tx.status === 'applied') active = tx;
  }
}
