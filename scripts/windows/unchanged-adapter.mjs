import { isDeepStrictEqual as equal } from 'node:util';

const digest = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// A retained export always takes precedence. Only an explicit, verified
// no-mutation record may omit an export for an existing installation.
export function validateUnchangedAdapters(transactions) {
  const owners = new Map();
  let active;
  for (const tx of transactions) {
    if (!Array.isArray(tx.mods)) throw Error('Missing or invalid mods array');
    for (const mod of tx.mods) {
      if (mod?.backup != null) continue;
      if (mod?.before === null && mod.backup === null && !mod.unchanged) continue;
      const owner = owners.get(mod?.unchangedOwner);
      const prior = owner?.mods.find(entry => entry.id === mod.id);
      const artifacts = prior ? [prior.artifact, ...(prior.restorationReceipts ?? []).map(r => r.artifact)] : [];
      const candidates = tx.status === 'restored' ? artifacts : artifacts.slice(-1);
      if (!prior || !owner.id || (tx.status !== 'restored' && owner !== active) ||
          !object(mod.before) || mod.backup !== null ||
          mod.backupSha256 !== null || mod.beforeSourceSha256 !== null ||
          mod.unchanged !== true || mod.reused !== true ||
          typeof mod.sourceId !== 'string' || !mod.sourceId || mod.id !== 'local@' + mod.sourceId ||
          mod.id !== mod.before.id || mod.id !== mod.artifact?.id ||
          !mod.version || mod.version !== mod.before.version || mod.version !== mod.artifact.version ||
          !digest(mod.sourceSha256) || mod.sourceSha256 !== prior.sourceSha256 ||
          !digest(mod.artifact.sha256) ||
          mod.before.config?.disabled !== false || !mod.before.config.libraryFileName ||
          !equal(mod.before.config, mod.artifact.config) ||
          !candidates.some(compiled => object(compiled?.config) &&
            equal(mod.artifact, { ...compiled, config: { ...compiled.config, disabled: false } })) ||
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
