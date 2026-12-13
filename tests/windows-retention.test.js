import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { inventory } from '../scripts/windows/retention.mjs';

function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'theme-retention-')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'backups'));
  fs.mkdirSync(path.join(root, 'releases'));
  const revision = 'a'.repeat(40);
  const id = randomUUID();
  const backup = path.join(root, 'backups', id + '-test-styler.json');
  fs.writeFileSync(backup, '{}');
  const mod = { id: 'local@test-styler', sourceId: 'test-styler', backup, before: { id: 'local@test-styler', version: '1.0', config: {} },
    backupSha256: createHash('sha256').update('{}').digest('hex'), reused: true, unchanged: true };
  const tx = { id, revision, mode: 'Full', status: 'applied', mods: [mod], operations: [], documents: [] };
  const history = { schemaVersion: 1, transactions: [tx] };
  const save = () => fs.writeFileSync(path.join(root, 'journal.json'),
    JSON.stringify(history));
  save();
  fs.writeFileSync(path.join(root, 'current.json'), JSON.stringify({ revision, mode: 'Full' }));
  return { root, mod, tx, save, history };
}

// Accounting only. The installer-backed fixture lives in windows-port.test.js.
function schemaTwo(t) {
  const f = fixture(t);
  Object.assign(f.history, {
    schemaVersion: 2,
    lifecycleRevision: f.tx.revision,
    lifecycleRuntimeSha256: 'b'.repeat(64),
    lifecycleManifestSha256: 'c'.repeat(64),
    lockscreenAcceptances: [{ status: 'committed' }, { status: 'rolledback' }]
  });
  f.save();
  return f;
}

test('schema two reports settled transactions with valid accounting fields', t => {
  const f = schemaTwo(t);
  const report = inventory(f.root);
  assert.equal(report.revision, f.tx.revision);
  assert.equal(report.unchangedBytes, 2);
});

for (const [label, damage, expected] of [
  ['missing runtime digest', h => delete h.lifecycleRuntimeSha256, /lifecycleRuntimeSha256/],
  ['invalid runtime digest', h => h.lifecycleRuntimeSha256 = 'g'.repeat(64), /lifecycleRuntimeSha256/],
  ['missing manifest digest', h => delete h.lifecycleManifestSha256, /lifecycleManifestSha256/],
  ['invalid manifest digest', h => h.lifecycleManifestSha256 = 'c'.repeat(63), /lifecycleManifestSha256/],
  ['missing history', h => delete h.lockscreenAcceptances, /acceptance history/],
  ['non-array history', h => h.lockscreenAcceptances = {}, /acceptance history/],
  ['invalid status', h => h.lockscreenAcceptances[0].status = 'other', /receipt status/],
  ['pending status', h => h.lockscreenAcceptances[0].status = 'pending', /receipt status/],
  ['wrong lifecycle revision', h => h.lifecycleRevision = 'd'.repeat(40), /Unsettled/]
]) {
  test('schema two rejects ' + label, t => {
    const f = schemaTwo(t);
    damage(f.history);
    f.save();
    assert.throws(() => inventory(f.root), expected);
  });
}

test('inventory refuses redirected releases before listing them', t => {
  const { root } = fixture(t);
  const directory = path.join(root, 'releases');
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'other-releases-'));
  t.after(() => fs.rmdirSync(outside));
  fs.rmdirSync(directory);
  fs.symlinkSync(outside, directory, 'junction');
  assert.throws(() => inventory(root), /Unexpected path or link/);
});

for (const [label, damage, reason] of [
  ['missing mods', f => delete f.tx.mods, /mods array/],
  ['null mods', f => f.tx.mods = null, /mods array/],
  ['invalid mods', f => f.tx.mods = {}, /mods array/],
  ['missing backup', f => delete f.mod.backup, /required backup/],
  ['null backup', f => f.mod.backup = null, /required backup/]
]) {
  test('inventory rejects ' + label, t => {
    const f = fixture(t);
    damage(f);
    f.save();
    assert.throws(() => inventory(f.root), reason);
  });
}

test('a first installation has no previous export', t => {
  const { tx, root, save } = fixture(t);
  tx.mods.push({ id: 'local@new', before: null, backup: null, backupSha256: null });
  save();
  assert.match(inventory(root).scope, /file accounting only.*official installer Test/);
});

test('report preserves modified exports, unknown files and rollback dependencies', t => {
  const { root, mod, save } = fixture(t);
  fs.writeFileSync(path.join(root, 'backups', 'foreign.json'), 'owned elsewhere');
  assert.equal(inventory(root).unchangedBytes, 2);
  const reason = file => inventory(root).files.find(item => item.name === path.basename(file)).reason;
  assert.equal(reason('foreign.json'), 'unknown owner');
  mod.unchanged = false;
  save();
  assert.equal(reason(mod.backup), 'preserve recovery');
  mod.unchanged = true;
  save();
  fs.writeFileSync(mod.backup, 'edited');
  assert.equal(reason(mod.backup), 'content changed');
  assert.equal(fs.readFileSync(mod.backup, 'utf8'), 'edited');
});

test('missing exports and a missing backup directory both fail inventory', t => {
  const { root, mod } = fixture(t);
  fs.unlinkSync(mod.backup);
  assert.throws(() => inventory(root), /Missing referenced export/);
  fs.rmdirSync(path.dirname(mod.backup));
  assert.throws(() => inventory(root), /Missing backups directory/);
});

test('missing backups directory is explicit even without any references', t => {
  const { root, mod, tx, save } = fixture(t);
  tx.mods = [];
  save();
  fs.unlinkSync(mod.backup);
  fs.rmdirSync(path.dirname(mod.backup));
  assert.throws(() => inventory(root), /Missing backups directory/);
});

test('corrupt paths and absent digests cannot pass as verified recovery', t => {
  const { root, mod, save } = fixture(t);
  delete mod.backupSha256;
  save();
  assert.equal(inventory(root).files[0].reason, 'unverified recovery');
  mod.backup = path.join(root, 'current.json');
  save();
  assert.throws(() => inventory(root), /outside recovery directory/);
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

test('ordinary schema one Full installations keep referenced exports', t => {
  const { root, tx } = fixture(t);
  fs.writeFileSync(path.join(root, 'journal.json'), JSON.stringify({ schemaVersion: 1, transactions: [tx] }));
  const report = inventory(root);
  assert.equal(report.eligibleBytes, 0);
  assert.equal(report.unchangedBytes, 2);
  assert.equal(report.files[0].reason, 'referenced unchanged export');
});
