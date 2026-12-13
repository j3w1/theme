import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { inventory, prune } from '../scripts/windows/retention.mjs';

function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'theme-retention-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'backups'));
  fs.mkdirSync(path.join(root, 'releases'));
  const revision = 'a'.repeat(40);
  const id = randomUUID();
  const backup = path.join(root, 'backups', id + '-test-styler.json');
  fs.writeFileSync(backup, '{}');
  const mod = { id: 'local@test-styler', sourceId: 'test-styler', backup,
    backupSha256: createHash('sha256').update('{}').digest('hex'), reused: true, unchanged: true };
  const tx = { id, revision, mode: 'Full', status: 'applied', mods: [mod] };
  const save = () => fs.writeFileSync(path.join(root, 'journal.json'),
    JSON.stringify({ schemaVersion: 2, lifecycleRevision: revision, transactions: [tx] }));
  save();
  fs.writeFileSync(path.join(root, 'current.json'), JSON.stringify({ revision, mode: 'Full' }));
  return { root, mod, tx, save };
}

test('report preserves modified exports, unknown files and rollback dependencies', t => {
  const { root, mod, save } = fixture(t);
  fs.writeFileSync(path.join(root, 'backups', 'foreign.json'), 'owned elsewhere');
  assert.equal(inventory(root).eligibleBytes, 2);
  mod.unchanged = false;
  save();
  assert.equal(inventory(root).eligibleBytes, 0);
  mod.unchanged = true;
  save();
  fs.writeFileSync(mod.backup, 'edited');
  assert.equal(inventory(root).eligibleBytes, 0);
  assert.equal(fs.readFileSync(mod.backup, 'utf8'), 'edited');
});

test('refuse unsettled and ambiguous journals', t => {
  const { root, mod, tx, save } = fixture(t);
  tx.status = 'restore-conflict';
  save();
  assert.throws(() => inventory(root), /Unsettled/);
  tx.status = 'applied';
  tx.mods.push(mod);
  save();
  assert.throws(() => inventory(root), /Duplicate/);
});

test('pruning preserves the journal, obeys locking and resumes after partial cleanup', t => {
  const { root, tx, mod, save } = fixture(t);
  function add(sourceId, unchanged) {
    const backup = path.join(root, 'backups', tx.id + '-' + sourceId + '.json');
    fs.copyFileSync(mod.backup, backup);
    tx.mods.push({ ...mod, id: 'local@' + sourceId, sourceId, backup, unchanged });
    return backup;
  }
  const required = add('original', false);
  const extra = add('extra', true);
  save();
  const { journalSha256 } = inventory(root);
  const lock = path.join(root, 'lifecycle.lock');
  fs.writeFileSync(lock, 'busy');
  assert.throws(() => prune(root, journalSha256), /EEXIST/);
  fs.unlinkSync(lock);
  assert.throws(() => prune(root, '0'.repeat(64)), /Journal changed/);
  fs.unlinkSync(extra);
  assert.equal(prune(root, journalSha256).removedBytes, 2);
  assert.equal(prune(root, journalSha256).removedBytes, 0);
  assert.equal(fs.readFileSync(required, 'utf8'), '{}');
  assert.equal(inventory(root).journalSha256, journalSha256);
});
