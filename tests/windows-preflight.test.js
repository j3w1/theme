import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { scratchDirSync } from './helpers/scratch.mjs';
import { preflight } from '../scripts/windows/preflight.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const names = ['install.ps1', 'host.json', 'dist/runtime.cjs'];
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value));

function fixture(t) {
  const state = fs.realpathSync(scratchDirSync(t, 'windows-preflight-'));
  const revision = 'a'.repeat(40);
  const installed = path.join(state, 'releases', revision);
  const candidate = path.join(state, 'candidate');
  const manifest = { schemaVersion: 1, version: '4.0.0', files: names.map(file => ({ path: file, sha256: hash(file) })) };
  const guard = path.join(state, 'startup', 'j3w1-theme-guard.lnk');
  for (const dir of [installed, candidate]) {
    fs.mkdirSync(path.join(dir, 'dist'), { recursive: true });
    for (const name of names) fs.writeFileSync(path.join(dir, name), name);
  }
  write(path.join(installed, 'install-manifest.json'), manifest);
  write(path.join(candidate, 'dist/install-manifest.json'), manifest);
  write(path.join(installed, 'verified.json'), { revision, manifestSha256: hash(JSON.stringify(manifest)) });
  write(path.join(state, 'current.json'), { revision, mode: 'Full' });
  const journal = { schemaVersion: 1, transactions: [{ revision, mode: 'Full', status: 'applied',
    operations: [{ applied: true, kind: 'file', path: guard }] }] };
  write(path.join(state, 'journal.json'), journal);
  const evidence = {
    testExit: 0, planExit: 0, candidateRevision: 'b'.repeat(40),
    test: { result: 'passed', failed: [], revision },
    plan: { action: 'Plan', mode: 'Full', compatible: true, compatibility: { compatible: true },
      operations: [{ kind: 'file', target: guard, changes: true }] }
  };
  const run = () => preflight(state, candidate, evidence);
  return { installed, candidate, state, manifest, journal, evidence, run };
}

test('dependency and documentation changes with identical payload need no new transaction', t => {
  const f = fixture(t);
  write(path.join(f.state, 'package-lock.json'), { updated: true });
  fs.writeFileSync(path.join(f.candidate, 'UPDATE.md'), 'New guidance');
  const before = fs.readFileSync(path.join(f.state, 'journal.json'));
  assert.equal(f.run().result, 'IDENTICAL');
  assert.deepEqual(f.run().differences, []);
  assert.deepEqual(fs.readFileSync(path.join(f.state, 'journal.json')), before);
  assert.ok(!fs.existsSync(path.join(f.state, 'lifecycle.lock')));
});

for (const side of ['installed', 'candidate']) {
  for (const name of names) {
    test(side + ' digest change in ' + name, t => {
      const f = fixture(t);
      fs.writeFileSync(path.join(f[side], name), 'different');
      assert.equal(f.run().result, 'DIFFERENT');
    });
  }
  for (const change of ['missing', 'extra', 'malformed manifest', 'missing manifest', 'junction']) {
    test(side + ' ' + change, t => {
      const f = fixture(t);
      const root = f[side];
      const file = path.join(root, side === 'installed' ? 'install-manifest.json' : 'dist/install-manifest.json');
      if (change === 'missing') fs.unlinkSync(path.join(root, 'host.json'));
      if (change === 'extra') fs.writeFileSync(path.join(root, 'dist/extra.json'), '{}');
      if (change === 'malformed manifest') fs.writeFileSync(file, '{');
      if (change === 'missing manifest') fs.unlinkSync(file);
      if (change === 'junction') {
        const dir = path.join(root, 'dist');
        const moved = path.join(f.state, 'other');
        fs.renameSync(dir, moved);
        fs.symlinkSync(moved, dir, 'junction');
      }
      assert.equal(f.run().result, 'DIFFERENT');
    });
  }
}

test('an unreadable member cannot authorize a skip', t => {
  const f = fixture(t);
  const read = fs.readFileSync;
  t.mock.method(fs, 'readFileSync', (file, ...args) => {
    if (file === path.join(f.installed, 'host.json')) throw Error('Access denied');
    return read(file, ...args);
  });
  assert.equal(f.run().result, 'DIFFERENT');
});

for (const [label, change] of [
  ['failed Test', e => e.test.failed.push('drift')],
  ['unrelated Test', e => e.test.revision = 'c'.repeat(40)],
  ['Test exit', e => e.testExit = 1],
  ['Plan exit', e => e.planExit = 1],
  ['incompatible Plan', e => e.plan.compatible = false],
  ['lock-screen decision', e => e.plan.lockScreenPreservation = {}],
  ['other drift', e => e.plan.operations[0].target = 'other'],
  ['missing operations', e => delete e.plan.operations]
]) {
  test(label + ' requires investigation', t => {
    const f = fixture(t);
    change(f.evidence);
    assert.equal(f.run().result, 'DIFFERENT');
  });
}

test('unknown journal schema blocks reuse', t => {
  const f = fixture(t);
  write(path.join(f.state, 'journal.json'), { ...f.journal, schemaVersion: 3 });
  assert.equal(f.run().result, 'DIFFERENT');
});

test('schema two binds the runtime and manifest to the installed revision', t => {
  const f = fixture(t);
  const journal = { ...f.journal, schemaVersion: 2, lifecycleRevision: f.evidence.test.revision,
    lifecycleManifestSha256: hash(JSON.stringify(f.manifest)), lifecycleRuntimeSha256: hash('dist/runtime.cjs'),
    lockscreenAcceptances: [] };
  write(path.join(f.state, 'journal.json'), journal);
  assert.equal(f.run().result, 'IDENTICAL');
  for (const key of ['lifecycleManifestSha256', 'lifecycleRuntimeSha256', 'lifecycleRevision', 'lockscreenAcceptances']) {
    write(path.join(f.state, 'journal.json'), { ...journal, [key]: undefined });
    assert.equal(f.run().result, 'DIFFERENT');
  }
});

for (const side of ['installed', 'candidate']) {
  test('valid additional manifest member in ' + side + ' changes the set', t => {
    const f = fixture(t);
    const name = 'dist/new.json';
    fs.writeFileSync(path.join(f[side], name), '{}');
    f.manifest.files.push({ path: name, sha256: hash('{}') });
    write(path.join(f[side], side === 'installed' ? 'install-manifest.json' : 'dist/install-manifest.json'), f.manifest);
    assert.ok(f.run().differences.includes('Changed member: ' + name));
  });
}
