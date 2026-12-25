import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));
const cli = path.join(repo, "scripts/tooling/parity-allowances.mjs");
const libPath = path.join(repo, "scripts/tooling/parity-allowances-lib.mjs");
const parityLibPath = path.join(repo, "scripts/tooling/parity-lib.mjs");

const sha256Hex = buf => createHash("sha256").update(buf).digest("hex");

function makeFixtureDir(files) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "j3-parity-allowances-"));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

function makeFakeGh(binDir, stateByIssue) {
  const script = `#!/usr/bin/env node
const args = process.argv.slice(2);
const map = ${JSON.stringify(stateByIssue)};
if (args[0] !== "issue" || args[1] !== "view") {
  process.stderr.write("unexpected gh args: " + args.join(" ") + "\\n");
  process.exit(2);
}
const num = String(args[2]);
const state = map[num];
if (!state) {
  process.stderr.write("issue not found: " + num + "\\n");
  process.exit(1);
}
process.stdout.write(JSON.stringify({ state, title: "Mock issue #" + num, url: "https://github.com/j3w1/theme/issues/" + num }));
`;
  const ghPath = path.join(binDir, "gh");
  writeFileSync(ghPath, script, "utf8");
  chmodSync(ghPath, 0o755);
  return ghPath;
}

const VALID_V138_BYTES = Buffer.from("fake-v138-png-bytes-for-test-1");
const VALID_KIT_BYTES = Buffer.from("fake-kit-png-bytes-for-test-1");
const VALID_V138_SHA = sha256Hex(VALID_V138_BYTES);
const VALID_KIT_SHA = sha256Hex(VALID_KIT_BYTES);

function parityFileSource({ id = "j3money", component = "J3Money", allow = [], headerComment = "" } = {}) {
  return `${headerComment}export default {
  id: ${JSON.stringify(id)},
  route: ${JSON.stringify(`/components/${id}/`)},
  v138: { hash: ${JSON.stringify(id)} },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: ${JSON.stringify(component)},
    props: { id: "parity-fixture" },
  },
  parts: { root: ":scope" },
  states: {
    rest: { inventory: "Rest", drive: "rest", v138: "#states .a", kit: "#parity-fixture" },
  },
  allow: ${JSON.stringify(allow, null, 2)},
};
`;
}

test("A61.1 CLI gate: fails while a trigger issue is open and passes once closed (#367)", () => {
  assert.ok(existsSync(cli), "scripts/tooling/parity-allowances.mjs must exist");
  const tmp = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a50-temp-syntax",
          kind: "named",
          ruling: "Analyst A50.2: temporary syntax highlight allowance",
          cause: "Syntax glyph colours wait for the Shiki theme.",
          removalTrigger: 999,
          scope: { states: ["rest"] },
          count: 4,
        },
        {
          id: "a42-outflow-contrast",
          ruling: "Analyst A42 / D-048: outflow decimals use 77% mix",
          cause: "Outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38's 75% to meet the 4.5:1 contrast floor.",
          removalTrigger: "permanent",
          state: "rest",
          pixels: {
            "w1440-dpr1-s1": {
              v138Size: "242x28",
              kitSize: "242x28",
              v138Sha256: VALID_V138_SHA,
              kitSha256: VALID_KIT_SHA,
              changed: 84,
            },
          },
        },
      ],
    }),
  });
  try {
    const binOpen = path.join(tmp, "bin-open");
    const binClosed = path.join(tmp, "bin-closed");
    mkdirSync(binOpen, { recursive: true });
    mkdirSync(binClosed, { recursive: true });
    makeFakeGh(binOpen, { 999: "OPEN" });
    makeFakeGh(binClosed, { 999: "CLOSED" });
    const outMd = path.join(tmp, "out/permanent-differences.md");

    const openRun = spawnSync(process.execPath, [cli, "--dir", path.join(tmp, "parity"), "--out", outMd, "--json"], {
      cwd: repo,
      encoding: "utf8",
      env: { ...process.env, PATH: `${binOpen}:${process.env.PATH}` },
    });
    assert.equal(openRun.status, 1, `expected exit 1 while #999 is OPEN; stderr=${openRun.stderr}`);
    const openJson = JSON.parse(openRun.stdout);
    assert.equal(openJson.pass, false);
    assert.equal(openJson.entries.length, 2);
    assert.ok(openJson.openTriggers.some(t => t.issue === 999 && t.state === "OPEN"));
    assert.ok(openJson.problems.some(p => /#999/.test(p)));

    const closedRun = spawnSync(process.execPath, [cli, "--dir", path.join(tmp, "parity"), "--out", outMd, "--json"], {
      cwd: repo,
      encoding: "utf8",
      env: { ...process.env, PATH: `${binClosed}:${process.env.PATH}` },
    });
    assert.equal(closedRun.status, 0, `expected exit 0 once #999 is CLOSED; stdout=${closedRun.stdout} stderr=${closedRun.stderr}`);
    const closedJson = JSON.parse(closedRun.stdout);
    assert.equal(closedJson.pass, true);
    assert.equal(closedJson.openTriggers.length, 0);

    const md = readFileSync(outMd, "utf8");
    assert.match(md, /`@j3w1\/ui` `5\.0\.0` /);
    assert.doesNotMatch(md, /\b4\.0\.0\b/);
    assert.match(md, /a42-outflow-contrast/);
    assert.match(md, /4\.5:1 contrast floor/);
    assert.match(md, new RegExp(VALID_V138_SHA));
    assert.match(md, new RegExp(VALID_KIT_SHA));
    // Temporary entry must NOT appear in permanent-differences.md.
    assert.doesNotMatch(md, /a50-temp-syntax/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("A61.1 validation: rejects permanent entry without cause, missing v138Sha256 on permanent pin, free-text trigger, and comment-only allowances (#367)", async () => {
  const { runAllowances } = await import(libPath);

  // 1. Permanent entry missing cause must fail.
  const noCauseDir = makeFixtureDir({
    "j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a42-no-cause",
          ruling: "Analyst A42: contrast floor",
          removalTrigger: "permanent",
          state: "rest",
          part: "root",
          property: "color",
          v138: "rgb(180, 85, 90)",
          kit: "rgb(185, 87, 92)",
        },
      ],
    }),
  });
  try {
    const res = await runAllowances({ dir: noCauseDir, write: false, checkIssueState: () => ({ state: "CLOSED" }) });
    assert.equal(res.pass, false);
    assert.ok(res.problems.some(p => /cause/i.test(p)), `expected cause error, got: ${res.problems.join("; ")}`);
  } finally {
    rmSync(noCauseDir, { recursive: true, force: true });
  }

  // 2. Permanent pixel pin missing v138Sha256 must fail; open-issue pin missing v138Sha256 is accepted in schema (named with open issue).
  const missingShaPermDir = makeFixtureDir({
    "j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a42-missing-v138-sha",
          ruling: "Analyst A42: contrast floor",
          cause: "Contrast fix on outflow decimals.",
          removalTrigger: "permanent",
          state: "rest",
          pixels: {
            "w1440-dpr1-s1": { v138Size: "242x28", kitSize: "242x28", kitSha256: VALID_KIT_SHA, changed: 84 },
          },
        },
      ],
    }),
  });
  try {
    const res = await runAllowances({ dir: missingShaPermDir, write: false, checkIssueState: () => ({ state: "CLOSED" }) });
    assert.equal(res.pass, false);
    assert.ok(res.problems.some(p => /v138Sha256/.test(p)), `expected v138Sha256 error, got: ${res.problems.join("; ")}`);
  } finally {
    rmSync(missingShaPermDir, { recursive: true, force: true });
  }

  const missingShaOpenIssueDir = makeFixtureDir({
    "j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a18-open-pin",
          ruling: "A18 B2: disabled hover colour",
          cause: "Disabled hover keeps its rest label colour.",
          removalTrigger: 337,
          state: "rest",
          pixels: {
            "w1440-dpr1-s1": { v138Size: "40x40", kitSize: "40x40", kitSha256: VALID_KIT_SHA },
          },
        },
      ],
    }),
  });
  try {
    // While #337 is OPEN, missing v138Sha256 is tolerated in schema and reported with #337 (gate fails because #337 is OPEN).
    const openRes = await runAllowances({ dir: missingShaOpenIssueDir, write: false, checkIssueState: () => ({ state: "OPEN" }) });
    assert.equal(openRes.pass, false);
    assert.equal(openRes.schemaErrors.length, 0);
    assert.equal(openRes.entries[0].missingV138Sha256Count, 1);
    assert.ok(openRes.problems.some(p => /#337/.test(p)));
    // Once #337 is CLOSED, missing v138Sha256 MUST still fail until backfilled.
    const closedRes = await runAllowances({ dir: missingShaOpenIssueDir, write: false, checkIssueState: () => ({ state: "CLOSED" }) });
    assert.equal(closedRes.pass, false);
    assert.ok(closedRes.problems.some(p => /v138Sha256/.test(p) && /#337/.test(p)));
  } finally {
    rmSync(missingShaOpenIssueDir, { recursive: true, force: true });
  }

  // 3. Free-text removalTrigger must fail.
  const badTriggerDir = makeFixtureDir({
    "j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a26-bad-trigger",
          ruling: "Analyst A26.2: antialias edge",
          cause: "One edge pixel differs.",
          removalTrigger: "P5 or raster alignment",
          state: "rest",
          part: "root",
          property: "color",
          v138: "rgb(1, 2, 3)",
          kit: "rgb(4, 5, 6)",
        },
      ],
    }),
  });
  try {
    const res = await runAllowances({ dir: badTriggerDir, write: false, checkIssueState: () => ({ state: "CLOSED" }) });
    assert.equal(res.pass, false);
    assert.ok(res.problems.some(p => /removalTrigger/.test(p)));
  } finally {
    rmSync(badTriggerDir, { recursive: true, force: true });
  }

  // 4. Comment-only allowance with empty allow: [] must fail.
  const commentOnlyDir = makeFixtureDir({
    "j3money.mjs": parityFileSource({
      headerComment: "// Analyst A50 named allowance (removal trigger: C6-01 #296): syntax pixels differ.\n",
      allow: [],
    }),
  });
  try {
    const res = await runAllowances({ dir: commentOnlyDir, write: false, checkIssueState: () => ({ state: "CLOSED" }) });
    assert.equal(res.pass, false);
    assert.ok(res.problems.some(p => /comment-only/i.test(p)), `expected comment-only error, got: ${res.problems.join("; ")}`);
  } finally {
    rmSync(commentOnlyDir, { recursive: true, force: true });
  }
});

test("A255: the permanent list shows both v1.38 checksums of a two-form pin and accepts either as evidence (#261)", async () => {
  const { runAllowances } = await import(libPath);
  const otherForm = Buffer.from("fake-v138-png-bytes-second-form");
  const forms = [VALID_V138_SHA, sha256Hex(otherForm)];
  const shotDir = "j3money/rest/w1440-dpr1-s1";
  const tmp = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [{
        id: "a255-two-forms", ruling: "A255", cause: "v1.38's own picture has two forms.", removalTrigger: "permanent", state: "rest",
        pixels: { "w1440-dpr1-s1": { v138Size: "242x28", kitSize: "242x28", v138Sha256: forms, kitSha256: VALID_KIT_SHA, changed: 84 } },
      }],
    }),
    [`first/${shotDir}/v138.png`]: VALID_V138_BYTES,
    [`first/${shotDir}/kit.png`]: VALID_KIT_BYTES,
    [`second/${shotDir}/v138.png`]: otherForm,
    [`second/${shotDir}/kit.png`]: VALID_KIT_BYTES,
    [`third/${shotDir}/v138.png`]: Buffer.from("fake-v138-png-bytes-third-form"),
    [`third/${shotDir}/kit.png`]: VALID_KIT_BYTES,
  });
  const run = (name, evidence) => runAllowances({
    dir: path.join(tmp, "parity"), out: path.join(tmp, `${name}.md`),
    ...(evidence ? { evidence: path.join(tmp, name), imagesOut: path.join(tmp, `${name}-images`) } : {}),
    checkIssueState: () => ({ state: "CLOSED" }),
  });
  try {
    const listed = await run("listed", false);
    assert.equal(listed.pass, true, listed.problems.join("; "));
    const md = readFileSync(path.join(tmp, "listed.md"), "utf8");
    for (const form of forms) assert.ok(md.includes(form), form);
    for (const name of ["first", "second"]) {
      const verdict = await run(name, true);
      assert.equal(verdict.pass, true, `${name}: ${verdict.problems.join("; ")}`);
    }
    const third = await run("third", true);
    assert.equal(third.pass, false);
    assert.ok(third.problems.some(problem => /v1\.38 PNG SHA-256 mismatch/.test(problem)));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("A61.1 paired images: --evidence verifies exact SHAs, fails on mismatch, copies pairs to --images-out, and refuses --images-out inside exports/ (#367)", async () => {
  const { runAllowances } = await import(libPath);
  const tmp = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a42-outflow-contrast",
          ruling: "Analyst A42 / D-048: outflow decimals use 77% mix",
          cause: "Outflow decimals use 77% mix to meet 4.5:1 contrast.",
          removalTrigger: "permanent",
          state: "rest",
          pixels: {
            "w1440-dpr1-s1": {
              v138Size: "242x28",
              kitSize: "242x28",
              v138Sha256: VALID_V138_SHA,
              kitSha256: VALID_KIT_SHA,
              changed: 84,
            },
          },
        },
      ],
    }),
    "evidence-good/j3money/rest/w1440-dpr1-s1/v138.png": VALID_V138_BYTES,
    "evidence-good/j3money/rest/w1440-dpr1-s1/kit.png": VALID_KIT_BYTES,
    "evidence-bad/j3money/rest/w1440-dpr1-s1/v138.png": VALID_V138_BYTES,
    "evidence-bad/j3money/rest/w1440-dpr1-s1/kit.png": Buffer.from("tampered-kit-png"),
  });
  try {
    const outMd = path.join(tmp, "report/permanent-differences.md");
    const imagesOut = path.join(tmp, "report/images");
    const ok = await runAllowances({
      dir: path.join(tmp, "parity"),
      out: outMd,
      evidence: path.join(tmp, "evidence-good"),
      imagesOut,
      checkIssueState: () => ({ state: "CLOSED" }),
    });
    assert.equal(ok.pass, true, ok.problems.join("; "));
    const md = readFileSync(outMd, "utf8");
    assert.match(md, /!\[v1\.38[^\]]*\]\(images\/j3money\/a42-outflow-contrast-rest-w1440-dpr1-s1-v138\.png\)/);
    assert.match(md, /!\[kit[^\]]*\]\(images\/j3money\/a42-outflow-contrast-rest-w1440-dpr1-s1-kit\.png\)/);
    assert.ok(existsSync(path.join(imagesOut, "j3money/a42-outflow-contrast-rest-w1440-dpr1-s1-v138.png")));
    assert.ok(existsSync(path.join(imagesOut, "j3money/a42-outflow-contrast-rest-w1440-dpr1-s1-kit.png")));

    // Mismatched SHA must fail.
    const bad = await runAllowances({
      dir: path.join(tmp, "parity"),
      out: path.join(tmp, "report-bad/permanent-differences.md"),
      evidence: path.join(tmp, "evidence-bad"),
      imagesOut: path.join(tmp, "report-bad/images"),
      checkIssueState: () => ({ state: "CLOSED" }),
    });
    assert.equal(bad.pass, false);
    assert.ok(bad.problems.some(p => /SHA-256 mismatch/i.test(p)));

    // --images-out inside exports/ must be refused with exit 2.
    const refused = spawnSync(process.execPath, [
      cli,
      "--dir", path.join(tmp, "parity"),
      "--out", outMd,
      "--evidence", path.join(tmp, "evidence-good"),
      "--images-out", path.join(repo, "exports/parity/images"),
    ], { cwd: repo, encoding: "utf8" });
    assert.equal(refused.status, 2);
    assert.match(refused.stderr, /exports/i);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("A61.1 judge safety: kind='named' allowance never auto-passes pixel diffs and never causes false stale failure (#367)", async () => {
  const { judge } = await import(parityLibPath);
  const named = [{
    id: "a50-diff-syntax-pixels",
    kind: "named",
    ruling: "Analyst A50.2: syntax pixels differ until C6-01",
    cause: "Syntax glyph colours wait for C6-01.",
    removalTrigger: 296,
    scope: { states: ["rest"] },
    count: 1,
  }];
  // Capture with unexpected pixel diff MUST STILL FAIL.
  const failing = judge([{
    state: "rest",
    profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
    differences: [],
    pixels: { changed: 12, v138Size: "100x20", kitSize: "100x20", v138Sha256: VALID_V138_SHA, kitSha256: VALID_KIT_SHA },
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 40 },
  }], named, ["rest"]);
  assert.equal(failing.pass, false);
  // Capture with 0 diffs MUST NOT report the named entry as stale.
  const clean = judge([{
    state: "rest",
    profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
    differences: [],
    pixels: { changed: 0, v138Size: "100x20", kitSize: "100x20", v138Sha256: VALID_V138_SHA, kitSha256: VALID_V138_SHA },
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 0 },
  }], named, ["rest"]);
  assert.equal(clean.pass, true);
  assert.equal(clean.stale.length, 0);
});

test("A61.1 repo inventory: every committed packages/ui/tests/parity/*.mjs entry conforms strictly (#367)", async () => {
  const { collectAllowances } = await import(libPath);
  const collected = await collectAllowances();
  assert.equal(collected.schemaErrors.length, 0, collected.schemaErrors.join("\n"));
  assert.equal(collected.commentOnlyErrors.length, 0, collected.commentOnlyErrors.join("\n"));
  assert.ok(!collected.entries.some(e => e.component === "j3diffview" && e.removalTrigger === 296), "j3diffview A50.2 #296 allowance must remain removed now that #296 is closed");
  // A175: the B2 pins are complete and permanent, so nothing waits on #337.
  assert.ok(!collected.entries.some(e => e.component === "j3button" && e.removalTrigger === 337), "no j3button entry may still wait on #337");
  const { default: j3button } = await import("../packages/ui/tests/parity/j3button.mjs");
  for (const state of ["disabled-icon-only-hover", "disabled-secondary-hover", "disabled-danger-hover"]) {
    const pins = j3button.allow.filter(e => e.state === state && e.pixels);
    assert.equal(pins.length, 1, state);
    assert.equal(pins[0].removalTrigger, "permanent", state);
    assert.equal(Object.keys(pins[0].pixels).length, 80, state);
    for (const [profile, pin] of Object.entries(pins[0].pixels)) {
      assert.match(pin.v138Sha256 ?? "", /^[0-9a-f]{64}$/, `${state} ${profile} v138Sha256`);
      assert.match(pin.kitSha256 ?? "", /^[0-9a-f]{64}$/, `${state} ${profile} kitSha256`);
    }
  }
  assert.ok(collected.entries.every(e => e.removalTrigger !== "permanent" || (typeof e.cause === "string" && e.cause.trim().length > 0)));
});

test("the release gate reads the docs frame file: a temporary entry waits on its issue, a broken file fails (A396)", async () => {
  const { DEFAULT_FRAME_FILE, collectAllowances, renderPermanentDifferencesMarkdown, runAllowances } = await import(libPath);
  const { entries } = await collectAllowances();
  const committed = JSON.parse(readFileSync(DEFAULT_FRAME_FILE, "utf8"));
  const frame = entries.filter(({ component }) => component === "docs-page-frame");
  assert.deepEqual(frame.map(({ entryId }) => entryId).sort(), committed.map(({ id }) => id).sort());
  const markdown = renderPermanentDifferencesMarkdown({ entries: frame, version: "5.0.0" });
  for (const { id, ruling } of committed) {
    const place = id === "breadcrumb" ? "breadcrumb" : "top bar";
    assert.match(markdown, new RegExp(`docs-page-frame/${id}\` \\| Docs page ${place} \\| ${ruling} `));
  }

  const dir = makeFixtureDir({
    "parity/.keep": "",
    // The j3w1 mark has two forms of ours, which only a permanent entry may name (A424).
    "frame.json": JSON.stringify([{ ...committed.find(({ id }) => id === "github-mark"), removalTrigger: 999 }]),
    "broken.json": JSON.stringify([{ ...committed[0], cause: "" }]),
  });
  const collect = (name) => collectAllowances({ dir: path.join(dir, "parity"), root: dir, frameFile: path.join(dir, name) });
  assert.deepEqual((await collect("frame.json")).entries.map(({ removalTrigger }) => removalTrigger), [999]);
  assert.match((await collect("broken.json")).schemaErrors.join(), /broken\.json.*requires a cause/);
  assert.deepEqual((await collectAllowances({ dir: path.join(dir, "parity"), root: dir })).entries, [], "another folder has no frame file");

  writeFileSync(path.join(dir, "cut.json"), "[{");
  const gate = (name, state) => runAllowances({
    dir: path.join(dir, "parity"), root: dir, frameFile: path.join(dir, name), write: false, version: "5.0.0",
    checkIssueState: () => ({ state }),
  });
  assert.equal((await gate("frame.json", "OPEN")).pass, false);
  assert.equal((await gate("frame.json", "CLOSED")).pass, true);
  for (const [name, message] of [["broken.json", /broken\.json.*requires a cause/], ["cut.json", /Cannot read cut\.json/]]) {
    const result = await gate(name, "CLOSED");
    assert.equal(result.pass, false);
    assert.match(result.problems.join(), message);
  }
});

test("A61.1 review a1 regressions: mixed comment-only scan, nested symlink guard, scope enforcement in judge, and getter/TOCTOU rejection (#367 a1.1-a1.5)", async () => {
  const { collectAllowances, runAllowances } = await import(libPath);
  const { judge, validateComponent, Refusal } = await import(parityLibPath);

  // a1.1: a comment-only allowance in a file whose allow[] already has an unrelated entry MUST still be caught.
  const mixedCommentDir = makeFixtureDir({
    "j3money.mjs": parityFileSource({
      headerComment: "// Analyst A50.2 named allowance (removal trigger: #296): syntax pixels differ.\n",
      allow: [
        {
          id: "a42-outflow-contrast",
          ruling: "Analyst A42: contrast floor",
          cause: "Outflow decimals use 77% mix to clear 4.5:1.",
          removalTrigger: "permanent",
          state: "rest",
          part: "root",
          property: "color",
          v138: "rgb(180, 85, 90)",
          kit: "rgb(185, 87, 92)",
        },
      ],
    }),
  });
  try {
    const res = await runAllowances({ dir: mixedCommentDir, write: false, checkIssueState: () => ({ state: "CLOSED" }) });
    assert.equal(res.pass, false);
    assert.ok(res.commentOnlyErrors.some(e => /comment-only/i.test(e)), `expected mixed comment-only error, got: ${res.commentOnlyErrors.join("; ")}`);
  } finally {
    rmSync(mixedCommentDir, { recursive: true, force: true });
  }

  // a1.2 & a1.3: nested component-dir symlink or target-file symlink pointing into exports/ must be refused; no copyFileSync re-read.
  const libSrc = readFileSync(libPath, "utf8");
  assert.doesNotMatch(libSrc, /\bcopyFileSync\b/, "resolvePairedImages must write verified in-memory bytes, never re-read via copyFileSync");
  const symlinkTmp = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a42-outflow-contrast",
          ruling: "Analyst A42: contrast floor",
          cause: "Outflow decimals use 77% mix.",
          removalTrigger: "permanent",
          state: "rest",
          pixels: {
            "w1440-dpr1-s1": {
              v138Size: "242x28",
              kitSize: "242x28",
              v138Sha256: VALID_V138_SHA,
              kitSha256: VALID_KIT_SHA,
              changed: 84,
            },
          },
        },
      ],
    }),
    "evidence/j3money/rest/w1440-dpr1-s1/v138.png": VALID_V138_BYTES,
    "evidence/j3money/rest/w1440-dpr1-s1/kit.png": VALID_KIT_BYTES,
    "fake-repo/exports/parity/permanent-differences.md": "# stub\n",
  });
  try {
    const fakeRepo = path.join(symlinkTmp, "fake-repo");
    const fakeExports = path.join(fakeRepo, "exports");
    // Case 1: nested component dir symlink pointing into exports/
    const imgOutDirLink = path.join(symlinkTmp, "images-dir-link");
    mkdirSync(imgOutDirLink, { recursive: true });
    symlinkSync(path.join(fakeExports, "parity"), path.join(imgOutDirLink, "j3money"));
    await assert.rejects(
      () => runAllowances({
        dir: path.join(symlinkTmp, "parity"),
        out: path.join(symlinkTmp, "out1.md"),
        evidence: path.join(symlinkTmp, "evidence"),
        imagesOut: imgOutDirLink,
        root: fakeRepo,
        checkIssueState: () => ({ state: "CLOSED" }),
      }),
      Refusal,
    );
    // Case 2: target file symlink pointing into exports/
    const imgOutFileLink = path.join(symlinkTmp, "images-file-link");
    mkdirSync(path.join(imgOutFileLink, "j3money"), { recursive: true });
    symlinkSync(
      path.join(fakeExports, "escaped.png"),
      path.join(imgOutFileLink, "j3money/a42-outflow-contrast-rest-w1440-dpr1-s1-v138.png"),
    );
    await assert.rejects(
      () => runAllowances({
        dir: path.join(symlinkTmp, "parity"),
        out: path.join(symlinkTmp, "out2.md"),
        evidence: path.join(symlinkTmp, "evidence"),
        imagesOut: imgOutFileLink,
        root: fakeRepo,
        checkIssueState: () => ({ state: "CLOSED" }),
      }),
      Refusal,
    );
    assert.equal(existsSync(path.join(fakeExports, "escaped.png")), false);
  } finally {
    rmSync(symlinkTmp, { recursive: true, force: true });
  }

  // a1.5: getter/accessor on removalTrigger (TOCTOU) must be refused by both validateComponent and collectAllowances.
  const getterDir = makeFixtureDir({
    "j3money.mjs": `let reads = 0;
const entry = {
  id: "a50-toctou",
  ruling: "Analyst A50: getter bypass attempt",
  state: "rest",
  part: "root",
  property: "color",
  v138: "rgb(1, 2, 3)",
  kit: "rgb(4, 5, 6)",
  get removalTrigger() { return ++reads === 1 ? 337 : "permanent"; },
};
export default {
  id: "j3money",
  route: "/components/j3money/",
  v138: { hash: "j3money" },
  kit: { fixture: "/tests/browser/parity.ts", component: "J3Money", props: { id: "parity-fixture" } },
  parts: { root: ":scope" },
  states: { rest: { inventory: "Rest", drive: "rest", v138: "#states .a", kit: "#parity-fixture" } },
  allow: [entry],
};
`,
  });
  try {
    const collected = await collectAllowances({ dir: getterDir });
    assert.equal(collected.entries.length, 0);
    assert.ok(collected.schemaErrors.some(e => /plain data/i.test(e)), `expected accessor refusal, got: ${collected.schemaErrors.join("; ")}`);
    const liveSpec = (await import(path.join(getterDir, "j3money.mjs"))).default;
    assert.throws(() => validateComponent(liveSpec, "j3money", { strictAllowances: true }), Refusal);
  } finally {
    rmSync(getterDir, { recursive: true, force: true });
  }

  // a2.1: getter on spec.allow itself (returning [] on first reads, unvalidated entry later) must be refused by
  // validateComponent and loadComponent, and loadComponent returns a frozen immutable snapshot.
  const specAllowGetterDir = makeFixtureDir({
    "j3money.mjs": `let reads = 0;
export default {
  id: "j3money",
  route: "/components/j3money/",
  v138: { hash: "j3money" },
  kit: { fixture: "/tests/browser/parity.ts", component: "J3Money", props: { id: "parity-fixture" } },
  parts: { root: ":scope" },
  states: { rest: { inventory: "Rest", drive: "rest", v138: "#states .a", kit: "#parity-fixture" } },
  get allow() { return ++reads <= 2 ? [] : [{ ruling: "sneaky", part: "root", property: "color", v138: "a", kit: "b" }]; },
};
`,
  });
  try {
    const { loadComponent } = await import(parityLibPath);
    const liveGetterSpec = (await import(path.join(specAllowGetterDir, "j3money.mjs"))).default;
    assert.throws(() => validateComponent(liveGetterSpec, "j3money"), Refusal);
    await assert.rejects(() => loadComponent("j3money", specAllowGetterDir), Refusal);
    const loadedMoney = await loadComponent("j3money");
    assert.equal(Object.isFrozen(loadedMoney), true);
    assert.equal(Object.isFrozen(loadedMoney.allow), true);
  } finally {
    rmSync(specAllowGetterDir, { recursive: true, force: true });
  }

  // a2.2: scope object is restricted to kind="named" (no overlapping dual scope on value/rectDelta/shift/pixels),
  // and normalizeEntry intersects any scalar + scope dimensions defensively.
  const dualScopeSpec = {
    id: "j3money",
    route: "/components/j3money/",
    v138: { hash: "j3money" },
    kit: { fixture: "/tests/browser/parity.ts", component: "J3Money", props: { id: "parity-fixture" } },
    parts: { root: ":scope" },
    states: { rest: { inventory: "Rest", drive: "rest", v138: "#states .a", kit: "#parity-fixture" } },
    allow: [{
      id: "a44-dual-scope",
      ruling: "Analyst A44: dual scope rejected",
      cause: "Narrow width only.",
      removalTrigger: "permanent",
      width: 412,
      scope: { widths: [412, 1440] },
      part: "root",
      property: "height",
      v138: 16,
      kit: 23,
    }],
  };
  assert.throws(() => validateComponent(dualScopeSpec, "j3money", { strictAllowances: true }), /scope is supported only on kind "named"/);
  const mixedNamedSpec = {
    ...dualScopeSpec,
    allow: [{
      id: "a50-mixed-named",
      kind: "named",
      ruling: "Analyst A50: mixed scalar and scope rejected",
      cause: "Cannot mix scalar width with scope.",
      removalTrigger: 296,
      width: 412,
      scope: { states: ["rest"], widths: [412, 1440] },
    }],
  };
  assert.throws(() => validateComponent(mixedNamedSpec, "j3money", { strictAllowances: true }), /mixes scope with scalar/);
  const { normalizeEntry } = await import(libPath);
  const intersected = normalizeEntry(dualScopeSpec, {
    id: "a44-intersect",
    ruling: "Analyst A44: intersection check",
    cause: "Test intersection.",
    removalTrigger: "permanent",
    state: "rest",
    width: 412,
    scope: { states: ["rest"], widths: [412, 1440] },
    part: "root",
    property: "height",
    v138: 16,
    kit: 23,
  }, "packages/ui/tests/parity/j3money.mjs");
  assert.deepEqual(intersected.scope.widths, [412]);
  assert.equal(intersected.count, 40);

  // a2.3: when any file has schemaErrors or commentOnlyErrors, runAllowances must NOT overwrite an existing --out file.
  const partialDir = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [{
        id: "a42-valid",
        ruling: "Analyst A42: valid permanent",
        cause: "Valid entry.",
        removalTrigger: "permanent",
        state: "rest",
        part: "root",
        property: "color",
        v138: "rgb(1, 2, 3)",
        kit: "rgb(4, 5, 6)",
      }],
    }),
    "parity/j3badge.mjs": parityFileSource({
      id: "j3badge",
      component: "J3Badge",
      allow: [{
        id: "a42-invalid-trigger",
        ruling: "Analyst A42: broken entry",
        cause: "Broken trigger.",
        removalTrigger: "not-a-number",
        state: "rest",
        part: "root",
        property: "color",
        v138: "rgb(1, 2, 3)",
        kit: "rgb(4, 5, 6)",
      }],
    }),
    "existing-out/permanent-differences.md": "# Sentinel existing content — must not be overwritten\n",
  });
  try {
    const outFile = path.join(partialDir, "existing-out/permanent-differences.md");
    const res = await runAllowances({
      dir: path.join(partialDir, "parity"),
      out: outFile,
      checkIssueState: () => ({ state: "CLOSED" }),
    });
    assert.equal(res.pass, false);
    assert.equal(res.outPath, null);
    assert.equal(readFileSync(outFile, "utf8"), "# Sentinel existing content — must not be overwritten\n");
  } finally {
    rmSync(partialDir, { recursive: true, force: true });
  }

  // a3.1: ordinary allowance wording (not only named/temporary/permanent prefixes or trigger: / =) must be caught
  // on both empty allow[] and unrelated populated allow[].
  const { scanCommentOnlyAllowances } = await import(libPath);
  const ordinaryComments = [
    "// A50.2 allowance until #296: syntax pixels differ.\n",
    "// Allowed difference on Back button until #357.\n",
    "// Removal trigger #296 for syntax glyphs.\n",
    "// Interim pin for fractional-DPR edge until #267.\n",
  ];
  const unrelatedSpec = {
    id: "j3money",
    allow: [{
      id: "a42-outflow",
      ruling: "Analyst A42: contrast floor",
      cause: "Outflow decimals use 77% mix.",
      removalTrigger: "permanent",
    }],
  };
  for (const comment of ordinaryComments) {
    assert.ok(
      scanCommentOnlyAllowances(comment, { id: "demo", allow: [] }, "demo.mjs").length > 0,
      `expected comment-only hit on empty allow[] for: ${comment.trim()}`,
    );
    assert.ok(
      scanCommentOnlyAllowances(comment, unrelatedSpec, "j3money.mjs").length > 0,
      `expected comment-only hit on unrelated populated allow[] for: ${comment.trim()}`,
    );
  }
  assert.deepEqual(
    scanCommentOnlyAllowances("// pixels decide, so no allowance is needed for it.\n", { id: "j3splitter", allow: [] }, "j3splitter.mjs"),
    [],
  );

  // a4.1: a comment-only allowance sharing the same Analyst A-number as an existing allow[] entry MUST still fail.
  const sameRulingSpec = {
    id: "j3button",
    allow: [{
      id: "a18-b2-color",
      ruling: "A18 B2: disabled hover colour",
      cause: "Disabled hover keeps rest colour.",
      removalTrigger: "permanent",
    }],
  };
  assert.ok(
    scanCommentOnlyAllowances("// A18 allowance for unrelated icon size difference\n", sameRulingSpec, "j3button.mjs").length > 0,
    "shared ruling A18 must not excuse a comment-only allowance",
  );

  // a4.2: a negation phrase in a block comment must NOT suppress an affirmative allowance later in the same comment.
  assert.ok(
    scanCommentOnlyAllowances("/* No allowance is needed for color.\n A19 allowance for icon size. */\n", { id: "demo", allow: [] }, "demo.mjs").length > 0,
    "negation in block comment must not suppress later affirmative allowance",
  );
});

test("defaultCheckIssueState falls back to Node fetch GitHub REST with GH_TOKEN only when gh is absent (ENOENT) (#421)", async () => {
  const { defaultCheckIssueState } = await import(libPath);

  // 1. When gh is present and succeeds, fetch is never called.
  let fetchCalled = 0;
  const fromGh = await defaultCheckIssueState(296, {
    repoName: "j3w1/theme",
    execFile: () => JSON.stringify({ state: "open", title: "C6-01 J3Code", url: "https://github.com/j3w1/theme/issues/296" }),
    fetchImpl: async () => {
      fetchCalled++;
      throw new Error("fetch must not run when gh succeeds");
    },
    env: { GH_TOKEN: "fake-token-must-not-leak" },
  });
  assert.equal(fetchCalled, 0);
  assert.deepEqual(fromGh, {
    issue: 296,
    state: "OPEN",
    title: "C6-01 J3Code",
    url: "https://github.com/j3w1/theme/issues/296",
  });

  // 2. When gh is present but exits non-zero (non-ENOENT), fetch is NOT called and GH_TOKEN is redacted from stderr.
  fetchCalled = 0;
  const nonEnoent = await defaultCheckIssueState(296, {
    repoName: "j3w1/theme",
    execFile: () => {
      const err = new Error("Command failed");
      err.code = 1;
      err.stderr = "gh auth failed for fake-token-must-not-leak\n";
      throw err;
    },
    fetchImpl: async () => {
      fetchCalled++;
      throw new Error("fetch must not run on non-ENOENT gh error");
    },
    env: { GH_TOKEN: "fake-token-must-not-leak" },
  });
  assert.equal(fetchCalled, 0);
  assert.equal(nonEnoent.state, "ERROR");
  assert.match(nonEnoent.error, /gh auth failed/);
  assert.equal(nonEnoent.error.includes("fake-token-must-not-leak"), false);

  // 3. When gh is absent (ENOENT), falls back to GitHub REST with Bearer GH_TOKEN, redirect:error, and AbortSignal.
  const calls = [];
  const enoentExec = () => {
    const err = new Error("spawnSync gh ENOENT");
    err.code = "ENOENT";
    throw err;
  };
  const fromRestOpen = await defaultCheckIssueState(296, {
    repoName: "j3w1/theme",
    execFile: enoentExec,
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          state: "open",
          title: "Theme 5.0 C6-01: J3Code",
          html_url: "https://github.com/j3w1/theme/issues/296",
        }),
      };
    },
    env: { GH_TOKEN: "fake-test-token-123" },
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.github.com/repos/j3w1/theme/issues/296");
  assert.equal(calls[0].init.redirect, "error");
  assert.equal(calls[0].init.headers.Accept, "application/vnd.github+json");
  assert.equal(calls[0].init.headers["X-GitHub-Api-Version"], "2022-11-28");
  assert.equal(calls[0].init.headers.Authorization, "Bearer fake-test-token-123");
  assert.ok(calls[0].init.signal, "expected AbortSignal timeout on REST fetch");
  assert.deepEqual(fromRestOpen, {
    issue: 296,
    state: "OPEN",
    title: null,
    url: null,
  });

  // 4. CLOSED state and omitted Authorization when GH_TOKEN is absent.
  const unauthCalls = [];
  const fromRestClosed = await defaultCheckIssueState(337, {
    repoName: "j3w1/theme",
    execFile: enoentExec,
    fetchImpl: async (url, init) => {
      unauthCalls.push({ url, init });
      return {
        ok: true,
        status: 200,
        json: async () => ({
          state: "closed",
          title: "Backfill v138Sha256",
          html_url: "https://github.com/j3w1/theme/issues/337",
        }),
      };
    },
    env: {},
  });
  assert.equal(unauthCalls.length, 1);
  assert.equal("Authorization" in unauthCalls[0].init.headers, false);
  assert.equal(fromRestClosed.state, "CLOSED");
  assert.equal(fromRestClosed.title, null);
  assert.equal(fromRestClosed.url, null);

  // 5. HTTP error from REST returns ERROR with status and never leaks GH_TOKEN.
  const secretToken = "fake-secret-token-xyz";
  const httpErr = await defaultCheckIssueState(999999, {
    repoName: "j3w1/theme",
    execFile: enoentExec,
    fetchImpl: async () => ({ ok: false, status: 404, json: async () => ({ message: "Not Found" }) }),
    env: { GH_TOKEN: secretToken },
  });
  assert.equal(httpErr.state, "ERROR");
  assert.match(httpErr.error, /HTTP 404/);
  assert.equal(httpErr.error.includes(secretToken), false);

  // 6. Malformed repoName (including dot-segments and token-bearing strings) is rejected before calling fetch, with token redacted.
  fetchCalled = 0;
  for (const invalid of ["j3w1/theme/../../evil", "j3w1/..", "../theme", "", `bad/${secretToken}/extra`]) {
    const badRepo = await defaultCheckIssueState(296, {
      repoName: invalid,
      execFile: enoentExec,
      fetchImpl: async () => {
        fetchCalled++;
        throw new Error("fetch must not run on invalid repoName");
      },
      env: { GH_TOKEN: secretToken },
    });
    assert.equal(badRepo.state, "ERROR");
    assert.match(badRepo.error, /invalid repo/i);
    assert.equal(JSON.stringify(badRepo).includes(secretToken), false);
  }
  assert.equal(fetchCalled, 0);

  // 6b. Invalid issue numbers (0, negative, float, token-bearing string) are rejected before calling fetch, with whole result sanitized.
  for (const badIssue of [0, -5, 1.5, "296", secretToken]) {
    const badNum = await defaultCheckIssueState(badIssue, {
      repoName: "j3w1/theme",
      execFile: enoentExec,
      fetchImpl: async () => {
        fetchCalled++;
        throw new Error("fetch must not run on invalid issueNumber");
      },
      env: { GH_TOKEN: secretToken },
    });
    assert.equal(badNum.issue, null);
    assert.equal(badNum.state, "ERROR");
    assert.match(badNum.error, /invalid issue number/i);
    assert.equal(JSON.stringify(badNum).includes(secretToken), false);
  }
  assert.equal(fetchCalled, 0);

  // 7. Network failure in fetch returns ERROR without leaking GH_TOKEN.
  const netErr = await defaultCheckIssueState(296, {
    repoName: "j3w1/theme",
    execFile: enoentExec,
    fetchImpl: async () => {
      throw new Error(`network failure with ${secretToken}`);
    },
    env: { GH_TOKEN: secretToken },
  });
  assert.equal(netErr.state, "ERROR");
  assert.equal(netErr.error.includes(secretToken), false);

  // 8. Missing state in REST payload returns ERROR cleanly.
  const malformed = await defaultCheckIssueState(296, {
    repoName: "j3w1/theme",
    execFile: enoentExec,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ title: "No state" }) }),
    env: {},
  });
  assert.equal(malformed.state, "ERROR");
  assert.match(malformed.error, /missing issue state/i);

  // 9. Mixed-case GH_TOKEN in state, title, or url never leaks in either REST or gh responses (state is strictly closed-enum).
  const mixedToken = "FakeMixedCaseToken987";
  const restWithToken = await defaultCheckIssueState(296, {
    repoName: "j3w1/theme",
    execFile: enoentExec,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        state: mixedToken,
        title: `Title leaking ${mixedToken}`,
        html_url: `https://github.com/j3w1/theme/issues/296#${mixedToken}`,
      }),
    }),
    env: { GH_TOKEN: mixedToken },
  });
  assert.equal(restWithToken.state, "UNKNOWN");
  assert.equal(restWithToken.title, null);
  assert.equal(restWithToken.url, null);
  assert.equal(JSON.stringify(restWithToken).toLowerCase().includes(mixedToken.toLowerCase()), false);

  const ghWithToken = await defaultCheckIssueState(296, {
    repoName: "j3w1/theme",
    execFile: () =>
      JSON.stringify({
        state: mixedToken,
        title: `Title leaking ${mixedToken}`,
        url: `https://github.com/j3w1/theme/issues/296#${mixedToken}`,
      }),
    fetchImpl: async () => {
      throw new Error("fetch must not run when gh succeeds");
    },
    env: { GH_TOKEN: mixedToken },
  });
  assert.equal(ghWithToken.state, "UNKNOWN");
  assert.equal(JSON.stringify(ghWithToken).toLowerCase().includes(mixedToken.toLowerCase()), false);
  assert.match(ghWithToken.title, /\[redacted\]/);
});

test("A126: parity-allowances normalizes, renders, and verifies byRunnerClass pixel pin sets (#502)", async () => {
  const { runAllowances } = await import(libPath);
  const altV138Bytes = Buffer.from("alt-v138-png-bytes-for-azure");
  const altKitBytes = Buffer.from("alt-kit-png-bytes-for-azure");
  const altV138Sha = createHash("sha256").update(altV138Bytes).digest("hex");
  const altKitSha = createHash("sha256").update(altKitBytes).digest("hex");

  const tmp = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [
        {
          id: "a126-runner-set",
          ruling: "Analyst A126: runner-class variance",
          cause: "AWS and Azure rasterize one SVG edge differently at DPR 1.",
          removalTrigger: "permanent",
          state: "rest",
          pixels: {
            "w1440-dpr1-s1": {
              byRunnerClass: {
                aws: {
                  v138Size: "242x28",
                  kitSize: "242x28",
                  v138Sha256: VALID_V138_SHA,
                  kitSha256: VALID_KIT_SHA,
                  changed: 6,
                },
                azure: {
                  v138Size: "242x28",
                  kitSize: "242x28",
                  v138Sha256: altV138Sha,
                  kitSha256: altKitSha,
                  changed: 6,
                },
              },
            },
            "w412-touch-dpr1-s1.3": {
              byRunnerClass: {
                aws: { passAtZero: true },
                azure: {
                  v138Size: "242x28",
                  kitSize: "242x28",
                  v138Sha256: altV138Sha,
                  kitSha256: altKitSha,
                  changed: 6,
                },
              },
            },
          },
        },
      ],
    }),
    "evidence-azure/j3money/rest/w1440-dpr1-s1/v138.png": altV138Bytes,
    "evidence-azure/j3money/rest/w1440-dpr1-s1/kit.png": altKitBytes,
    "evidence-azure/j3money/summary.json": JSON.stringify({ environment: { runnerClass: "azure", os: ["Linux", "#1", "7.0.0-1020-azure", "x64", "a"] } }),
    "evidence-wrong-class/j3money/rest/w1440-dpr1-s1/v138.png": altV138Bytes,
    "evidence-wrong-class/j3money/rest/w1440-dpr1-s1/kit.png": altKitBytes,
    "evidence-wrong-class/j3money/summary.json": JSON.stringify({ environment: { runnerClass: "aws", os: ["Linux", "#1", "7.0.0-1018-aws", "x64", "a"] } }),
    "evidence-corrupt/summary.json": JSON.stringify({ environment: { runnerClass: "azure", os: ["Linux", "#1", "7.0.0-1020-azure", "x64", "a"] } }),
    "evidence-corrupt/j3money/rest/w1440-dpr1-s1/v138.png": altV138Bytes,
    "evidence-corrupt/j3money/rest/w1440-dpr1-s1/kit.png": altKitBytes,
    "evidence-corrupt/j3money/summary.json": "{not-json",
    "evidence-null-class/j3money/rest/w1440-dpr1-s1/v138.png": altV138Bytes,
    "evidence-null-class/j3money/rest/w1440-dpr1-s1/kit.png": altKitBytes,
    "evidence-null-class/j3money/summary.json": JSON.stringify({ environment: { runnerClass: null, os: ["Linux", "#1", "", "x64", "a"] } }),
    "evidence-contradiction/j3money/rest/w1440-dpr1-s1/v138.png": altV138Bytes,
    "evidence-contradiction/j3money/rest/w1440-dpr1-s1/kit.png": altKitBytes,
    "evidence-contradiction/j3money/summary.json": JSON.stringify({ environment: { runnerClass: "aws", os: ["Linux", "#1", "7.0.0-1020-azure", "x64", "a"] } }),
    "evidence-bad/j3money/rest/w1440-dpr1-s1/v138.png": VALID_V138_BYTES,
    "evidence-bad/j3money/rest/w1440-dpr1-s1/kit.png": altKitBytes,
  });

  try {
    const noEvidence = await runAllowances({
      dir: path.join(tmp, "parity"),
      write: false,
      checkIssueState: () => ({ state: "CLOSED" }),
    });
    assert.equal(noEvidence.pass, true, `expected byRunnerClass collection to pass, got: ${noEvidence.problems.join("; ")}`);
    assert.equal(noEvidence.entries[0].count, 2);
    assert.equal(noEvidence.entries[0].missingV138Sha256Count, 0);
    assert.match(noEvidence.markdown, /aws:/);
    assert.match(noEvidence.markdown, /azure:/);

    const ok = await runAllowances({
      dir: path.join(tmp, "parity"),
      evidence: path.join(tmp, "evidence-azure"),
      write: false,
      checkIssueState: () => ({ state: "CLOSED" }),
    });
    assert.equal(ok.pass, true, `expected byRunnerClass evidence to pass, got: ${ok.problems.join("; ")}`);
    assert.match(ok.markdown, new RegExp(altV138Sha));
    assert.match(ok.markdown, new RegExp(altKitSha));

    // Cross-class pair (AWS v138 + Azure kit), wrong summary.json runnerClass, corrupt component summary.json (no parent fallback),
    // null runnerClass, and os-vs-runnerClass contradiction MUST all fail closed (a1.3)!
    for (const dirName of ["evidence-bad", "evidence-wrong-class", "evidence-corrupt", "evidence-null-class", "evidence-contradiction"]) {
      const bad = await runAllowances({
        dir: path.join(tmp, "parity"),
        evidence: path.join(tmp, dirName),
        write: false,
        checkIssueState: () => ({ state: "CLOSED" }),
      });
      assert.equal(bad.pass, false, `${dirName} must fail closed`);
      assert.ok(bad.evidenceErrors.length > 0, `${dirName} must report an evidence error`);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("A191: an entry counts only the profiles its states' pointer limits leave", async () => {
  const { normalizeEntry } = await import(libPath);
  const state = only => ({ inventory: "x", drive: "rest", ...(only ? { pointer: { only, ruling: "A191" } } : {}) });
  const spec = { id: "j3x", kit: { component: "J3X" }, states: { rest: state(), tap: state("touch"), anchored: state("fine") } };
  const count = entry => {
    const { scope, count } = normalizeEntry(spec, { id: "a1-x", ruling: "Analyst A1", removalTrigger: "permanent", part: "root", property: "color", v138: "a", kit: "b", ...entry }, "x.mjs");
    return [scope.states.join(), scope.widths.length, scope.touch.join(), count];
  };
  assert.deepEqual(count({ state: "rest" }), ["rest", 5, "false,true", 120]);
  assert.deepEqual(count({ state: "tap" }), ["tap", 1, "true", 20]);
  assert.deepEqual(count({ state: "anchored" }), ["anchored", 5, "false", 100]);
  assert.deepEqual(count({}), ["rest,tap,anchored", 5, "false,true", 240]);
  assert.deepEqual(count({ touch: true }), ["rest,tap", 5, "true", 40]);
  assert.deepEqual(count({ state: "tap", touch: false }), ["", 0, "", 0], "no profile is left");
});

test("A291: the differences list marks an orZero pin as sometimes, and evidence may show either form", async () => {
  const { runAllowances } = await import(libPath);
  const capture = "j3money/rest/w1440-dpr1-s1";
  const tmp = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [{
        id: "a291-two-forms", ruling: "Analyst A291", cause: "The browser smooths one line in two ways.",
        removalTrigger: "permanent", state: "rest",
        pixels: {
          "w1440-dpr1-s1": {
            v138Size: "242x28", kitSize: "242x28", v138Sha256: VALID_V138_SHA, kitSha256: VALID_KIT_SHA,
            changed: 56, maxChannelDelta: 7, orZero: true,
          },
        },
      }],
    }),
    [`second/${capture}/v138.png`]: VALID_V138_BYTES,
    [`second/${capture}/kit.png`]: VALID_KIT_BYTES,
    [`equal/${capture}/v138.png`]: VALID_V138_BYTES,
    [`equal/${capture}/kit.png`]: VALID_V138_BYTES,
    [`third/${capture}/v138.png`]: VALID_V138_BYTES,
    [`third/${capture}/kit.png`]: Buffer.from("a third form"),
  });
  const run = evidence => runAllowances({
    dir: path.join(tmp, "parity"), write: false, checkIssueState: () => ({ state: "CLOSED" }),
    ...(evidence ? { evidence: path.join(tmp, evidence) } : {}),
  });
  try {
    for (const evidence of [undefined, "second", "equal"]) {
      const result = await run(evidence);
      assert.equal(result.pass, true, `${evidence}: ${result.problems.join("; ")}`);
      assert.match(result.markdown, /sometimes \(56 px or 0 px\)/);
    }
    assert.equal((await run("third")).pass, false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("A386: the differences list names both kit forms, and evidence may show either", async () => {
  const { runAllowances } = await import(libPath);
  const capture = "j3money/rest/w1440-dpr1-s1";
  const otherBytes = Buffer.from("the kit's other form");
  const otherSha = sha256Hex(otherBytes);
  const tmp = makeFixtureDir({
    "parity/j3money.mjs": parityFileSource({
      allow: [{
        id: "a386-two-kit-forms", ruling: "Analyst A386", cause: "The browser draws the kit's picture in two ways.",
        removalTrigger: "permanent", state: "rest",
        pixels: {
          "w1440-dpr1-s1": {
            v138Size: "242x28", kitSize: "242x28", v138Sha256: VALID_V138_SHA, kitSha256: [VALID_KIT_SHA, otherSha],
            changed: [56, 37], maxChannelDelta: 7,
          },
        },
      }],
    }),
    [`first/${capture}/v138.png`]: VALID_V138_BYTES,
    [`first/${capture}/kit.png`]: VALID_KIT_BYTES,
    [`second/${capture}/v138.png`]: VALID_V138_BYTES,
    [`second/${capture}/kit.png`]: otherBytes,
    [`third/${capture}/v138.png`]: VALID_V138_BYTES,
    [`third/${capture}/kit.png`]: Buffer.from("a third form"),
  });
  const run = evidence => runAllowances({
    dir: path.join(tmp, "parity"), write: false, checkIssueState: () => ({ state: "CLOSED" }),
    ...(evidence ? { evidence: path.join(tmp, evidence) } : {}),
  });
  try {
    for (const [evidence, shown] of [[undefined, `\`${VALID_KIT_SHA}\` or \`${otherSha}\``], ["first", VALID_KIT_SHA], ["second", otherSha]]) {
      const result = await run(evidence);
      assert.equal(result.pass, true, `${evidence}: ${result.problems.join("; ")}`);
      assert.ok(result.markdown.includes(shown), `${evidence}: the list shows ${shown}`);
    }
    assert.equal((await run("third")).pass, false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
