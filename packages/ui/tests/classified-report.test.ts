import { describe, expect, it } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateRawSync } from "node:zlib";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptPath = path.join(pkgRoot, "tests/parity/tools/classified-report.mjs");
const fixturesRoot = path.join(pkgRoot, "tests/parity/tools/fixtures");
const sampleReportDir = path.join(fixturesRoot, "sample-report");
const sampleExclusionsPath = path.join(fixturesRoot, "j3sample-exclusions.json");
const staleAllowanceReportDir = path.join(fixturesRoot, "stale-allowance-report");

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

/** Builds a standard deflated ZIP buffer from { name, data } entries without external tools. */
function buildZip(entries: Array<{ name: string; data: Buffer | string }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const raw = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, "utf8");
    const compressed = deflateRawSync(raw);
    const sum = crc32(raw);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(sum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);
    localParts.push(local, compressed);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(sum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);
    centralParts.push(central);

    offset += local.length + compressed.length;
  }
  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralBuf, eocd]);
}

describe("classified-report.mjs (A91(2) / A99)", () => {
  it("enforces the exact A99 closed status label set and counts ONLY pass and raster-only as passing", async () => {
    const mod = await import(/* @vite-ignore */ pathToFileURL(scriptPath).href);
    expect(mod.PARITY_STATUSES).toEqual([
      "pass",
      "raster-only",
      "permanent",
      "temporary",
      "not comparable",
      "not reachable",
      "no v1.38 reference",
      "offline proof",
      "not compared yet",
    ]);
    expect(mod.PASSING_STATUSES).toEqual(["pass", "raster-only"]);

    const result = mod.classifyParityReports({
      component: "j3sample",
      reports: [sampleReportDir],
      exclusionsPath: sampleExclusionsPath,
    });
    expect(result.ok).toBe(true);
    expect(result.unexpectedFailures).toEqual([]);
    expect(result.manifestErrors).toEqual([]);
    expect(result.runnerProblems).toEqual([]);
    expect(result.comparable.failed).toBe(0);
    // ONLY pass (1) + raster-only (1) join passingCount (2); permanent (1), temporary (1), and excluded statuses stay apart.
    expect(result.passingCount).toBe(2);
    expect(result.statusCounts).toEqual({
      pass: 1,
      "raster-only": 1,
      permanent: 1,
      temporary: 1,
      "not comparable": 1,
      "not reachable": 1,
      "no v1.38 reference": 1,
      "offline proof": 1,
      "not compared yet": 2,
    });
    expect(result.temporaryTriggers).toEqual([337]);
  });

  it("reads ZIP parity artifacts identically to directory reports and exits 0 via CLI", () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), "j3-classified-zip-"));
    try {
      const zipPath = path.join(tmp, "sample-report.zip");
      const zipBytes = buildZip([
        { name: "parity-report.json", data: readFileSync(path.join(sampleReportDir, "parity-report.json")) },
        { name: "allowances.json", data: readFileSync(path.join(sampleReportDir, "allowances.json")) },
        { name: "j3sample/summary.json", data: readFileSync(path.join(sampleReportDir, "j3sample/summary.json")) },
      ]);
      writeFileSync(zipPath, zipBytes);

      const dirJson = JSON.parse(execFileSync(process.execPath, [
        scriptPath,
        "--component", "j3sample",
        "--report", sampleReportDir,
        "--exclusions", sampleExclusionsPath,
        "--json",
      ], { encoding: "utf8" }));

      const zipJson = JSON.parse(execFileSync(process.execPath, [
        scriptPath,
        "--component", "j3sample",
        "--report", zipPath,
        "--exclusions", sampleExclusionsPath,
        "--json",
      ], { encoding: "utf8" }));

      expect(zipJson.ok).toBe(true);
      expect(zipJson.statusCounts).toEqual(dirJson.statusCounts);
      expect(zipJson.passingCount).toBe(2);
      expect(zipJson.unexpectedFailures).toEqual([]);

      const md = execFileSync(process.execPath, [
        scriptPath,
        "--component", "j3sample",
        "--report", zipPath,
        "--exclusions", sampleExclusionsPath,
        "--artifact", "run 123 artifact 456",
      ], { encoding: "utf8" });
      expect(md).toContain("run 123 artifact 456");
      expect(md).toContain("temporary (#337)");
      expect(md).toContain("no v1.38 reference");
      expect(md).toContain("not reachable");
      expect(md).toContain("offline proof");
      expect(md).toContain("not comparable");
      expect(md).toContain("not compared yet");
      expect(md).toContain("Unexpected failures (0)");
      expect(md).toContain("Runner problems (0)");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("exits 1 when a raw failure is missing from exclusions or when exclusions use invalid statuses or missing triggers", () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), "j3-classified-fail-"));
    try {
      // 1. Unexpected failure not covered by exclusions
      const summary = JSON.parse(readFileSync(path.join(sampleReportDir, "j3sample/summary.json"), "utf8"));
      summary.captures.push({
        state: "rest",
        profile: { width: 1280, touch: false, dpr: 1, scale: 1 },
        differences: [{ part: "item", property: "color", v138: "rgb(1,1,1)", kit: "rgb(2,2,2)" }],
        pixels: { changed: 5 },
        unexpected: [{ part: "item", property: "color" }],
        allowed: [],
        rasterOnly: false,
        pass: false,
        status: "FAIL",
      });
      const badZip = path.join(tmp, "unexpected.zip");
      writeFileSync(badZip, buildZip([
        { name: "parity-report.json", data: readFileSync(path.join(sampleReportDir, "parity-report.json")) },
        { name: "allowances.json", data: readFileSync(path.join(sampleReportDir, "allowances.json")) },
        { name: "j3sample/summary.json", data: JSON.stringify(summary) },
      ]));

      const res1 = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", badZip, "--exclusions", sampleExclusionsPath, "--json",
      ], { encoding: "utf8" });
      expect(res1.status).toBe(1);
      const parsed1 = JSON.parse(res1.stdout);
      expect(parsed1.ok).toBe(false);
      expect(parsed1.unexpectedFailures).toHaveLength(1);
      expect(parsed1.unexpectedFailures[0].key).toBe("rest@w1280-dpr1-s1");

      // 2. Invalid status label not in the closed A99 list
      const badStatusManifest = JSON.parse(readFileSync(sampleExclusionsPath, "utf8"));
      badStatusManifest.groups[0].status = "waived";
      const badStatusPath = path.join(tmp, "bad-status.json");
      writeFileSync(badStatusPath, JSON.stringify(badStatusManifest));
      const res2 = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", sampleReportDir, "--exclusions", badStatusPath, "--json",
      ], { encoding: "utf8" });
      expect(res2.status).toBe(1);
      expect(JSON.parse(res2.stdout).manifestErrors.length).toBeGreaterThan(0);

      // 3. Exclusion attempting to count as passing or use "pass"
      const badPassManifest = JSON.parse(readFileSync(sampleExclusionsPath, "utf8"));
      badPassManifest.groups[0].status = "pass";
      const badPassPath = path.join(tmp, "bad-pass.json");
      writeFileSync(badPassPath, JSON.stringify(badPassManifest));
      const res3 = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", sampleReportDir, "--exclusions", badPassPath, "--json",
      ], { encoding: "utf8" });
      expect(res3.status).toBe(1);

      // 4. Temporary exclusion without numeric removalTrigger
      const badTempManifest = JSON.parse(readFileSync(sampleExclusionsPath, "utf8"));
      badTempManifest.groups[0].status = "temporary";
      delete badTempManifest.groups[0].removalTrigger;
      const badTempPath = path.join(tmp, "bad-temp.json");
      writeFileSync(badTempPath, JSON.stringify(badTempManifest));
      const res4 = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", sampleReportDir, "--exclusions", badTempPath, "--json",
      ], { encoding: "utf8" });
      expect(res4.status).toBe(1);

      // 5. Duplicate capture across two reports fails closed
      const res5 = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", sampleReportDir, "--report", sampleReportDir, "--exclusions", sampleExclusionsPath, "--json",
      ], { encoding: "utf8" });
      expect(res5.status).toBe(1);
      expect(JSON.parse(res5.stdout).manifestErrors.some((e: string) => /Duplicate capture/.test(e))).toBe(true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("counts captures on profiles a state does not apply to apart (A191), and refuses one that claims a result", async () => {
    const mod = await import(/* @vite-ignore */ pathToFileURL(scriptPath).href);
    const tmp = mkdtempSync(path.join(os.tmpdir(), "j3-classified-pointer-"));
    const classify = (edit: Record<string, unknown> = {}) => {
      const summary = JSON.parse(readFileSync(path.join(sampleReportDir, "j3sample/summary.json"), "utf8"));
      summary.captures.push({
        state: "tap", profile: { width: 1440, touch: false, dpr: 1, scale: 1 }, differences: [], pixels: { changed: 0 },
        unexpected: [], allowed: [], rasterOnly: false, pass: false, status: "not applicable",
        notApplicable: { only: "touch", ruling: "A191" }, ...edit,
      });
      const zip = path.join(tmp, "pointer.zip");
      writeFileSync(zip, buildZip([
        { name: "parity-report.json", data: readFileSync(path.join(sampleReportDir, "parity-report.json")) },
        { name: "allowances.json", data: readFileSync(path.join(sampleReportDir, "allowances.json")) },
        { name: "j3sample/summary.json", data: JSON.stringify(summary) },
      ]));
      return mod.classifyParityReports({ component: "j3sample", reports: [zip], exclusionsPath: sampleExclusionsPath });
    };
    try {
      const plain = mod.classifyParityReports({ component: "j3sample", reports: [sampleReportDir], exclusionsPath: sampleExclusionsPath });
      expect(plain.notApplicable).toBe(0);
      expect(mod.formatMarkdownReport(plain)).not.toContain("Not applicable");
      const result = classify();
      expect(result.ok).toBe(true);
      expect(result.notApplicable).toBe(1);
      expect(result.statusCounts).toEqual(plain.statusCounts);
      expect(result.passingCount).toBe(plain.passingCount);
      expect(result.rawFailures).toBe(plain.rawFailures);
      expect(mod.formatMarkdownReport(result)).toMatch(/\*\*Not applicable .*A191.*:\*\* 1/);
      for (const edit of [
        { pass: true }, { rasterOnly: true }, { status: "pass", pass: true }, { status: "raster-only" }, { notApplicable: undefined },
        { notApplicable: { only: "touch" } }, { notApplicable: { only: "fine", ruling: "A191" } }, { pixels: { changed: 4 } },
        // Everything the tool itself calls a comparison result.
        { rectsAllowed: true }, { record: { kit: {} } }, { record: { v138: {} } }, { rectDeltas: [{}] }, { allowed: [{}] },
        { shiftAttempts: [{}] }, { shifted: { dx: 1 } }, { pixels: { changed: 0, kitSha256: "a" } },
        { error: "failed" }, { differences: [{ part: "root", property: "color", v138: "a", kit: "b" }] },
      ]) {
        const bad = classify(edit);
        expect(bad.ok, JSON.stringify(edit)).toBe(false);
        expect(bad.notApplicable).toBe(0);
        expect(bad.passingCount).toBe(plain.passingCount);
        expect(bad.manifestErrors.some((e: string) => /not applicable/.test(e))).toBe(true);
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("carries runner-level summary.problems, stale allowances, and unexplained runner failures into verdict and report while keeping A91 scoped exclusions", async () => {
    const mod = await import(/* @vite-ignore */ pathToFileURL(scriptPath).href);

    // 1. Stale-allowance report modelled on hosted J3SidebarNav parity-50668251618:
    //    all captures pass, but summary.pass=false, component exitCode=1, and 4 stale allow-list problems.
    const staleResult = mod.classifyParityReports({
      component: "j3sidebarnav",
      reports: [staleAllowanceReportDir],
    });
    expect(staleResult.ok).toBe(false);
    expect(staleResult.passingCount).toBe(2);
    expect(staleResult.statusCounts.permanent).toBe(1);
    expect(staleResult.unexpectedFailures).toEqual([]);
    expect(staleResult.manifestErrors).toEqual([]);
    expect(staleResult.runnerProblems).toHaveLength(4);
    expect(staleResult.runnerProblems.every((p: { kind: string; message: string }) =>
      p.kind === "stale-allowance" && /Stale allow-list entry/.test(p.message))).toBe(true);
    expect(staleResult.reports[0]).toMatchObject({
      summaryPass: false,
      componentPass: false,
      componentExitCode: 1,
      runnerProblems: 4,
    });

    const staleCliJson = spawnSync(process.execPath, [
      scriptPath, "--component", "j3sidebarnav", "--report", staleAllowanceReportDir, "--json",
    ], { encoding: "utf8" });
    expect(staleCliJson.status).toBe(1);
    const parsedStale = JSON.parse(staleCliJson.stdout);
    expect(parsedStale.ok).toBe(false);
    expect(parsedStale.runnerProblems).toHaveLength(4);

    const staleCliMd = spawnSync(process.execPath, [
      scriptPath, "--component", "j3sidebarnav", "--report", staleAllowanceReportDir,
    ], { encoding: "utf8" });
    expect(staleCliMd.status).toBe(1);
    expect(staleCliMd.stdout).toContain("FAIL (exit 1)");
    expect(staleCliMd.stdout).toContain("Runner problems (4)");
    expect(staleCliMd.stdout).toContain("Stale allow-list entry:");

    const tmp = mkdtempSync(path.join(os.tmpdir(), "j3-classified-runner-"));
    try {
      // 2. Scoped A91 exclusions must NEVER mask runner-level summary.problems.
      const summaryWithProblem = JSON.parse(readFileSync(path.join(sampleReportDir, "j3sample/summary.json"), "utf8"));
      summaryWithProblem.problems = [
        "Stale allow-list entry: \"Analyst A89: sample permanent pin\" matched no difference",
      ];
      const problemZip = path.join(tmp, "scoped-plus-problem.zip");
      writeFileSync(problemZip, buildZip([
        { name: "parity-report.json", data: readFileSync(path.join(sampleReportDir, "parity-report.json")) },
        { name: "allowances.json", data: readFileSync(path.join(sampleReportDir, "allowances.json")) },
        { name: "j3sample/summary.json", data: JSON.stringify(summaryWithProblem) },
      ]));
      const resProblem = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", problemZip, "--exclusions", sampleExclusionsPath, "--json",
      ], { encoding: "utf8" });
      expect(resProblem.status).toBe(1);
      const parsedProblem = JSON.parse(resProblem.stdout);
      expect(parsedProblem.ok).toBe(false);
      expect(parsedProblem.unexpectedFailures).toEqual([]);
      expect(parsedProblem.runnerProblems).toHaveLength(1);
      expect(parsedProblem.runnerProblems[0].kind).toBe("stale-allowance");

      // 3. Unexplained summary.pass=false / exitCode=1 when 0 raw capture failures occurred and summary.problems is empty.
      const cleanSummaryFail = {
        component: "j3sidebarnav",
        pass: false,
        problems: [],
        captures: [
          {
            state: "active-row",
            profile: { width: 1440, touch: false, dpr: 1, scale: 1 },
            differences: [],
            pixels: { changed: 0, maxChannelDelta: 0 },
            unexpected: [],
            allowed: [],
            rasterOnly: false,
            pass: true,
            status: "pass",
          },
        ],
      };
      const cleanMetaFail = {
        schemaVersion: 1,
        ok: false,
        scales: ["1"],
        components: [
          {
            component: "j3sidebarnav",
            exitCode: 1,
            pass: false,
            counts: { total: 1, passed: 1, rasterOnly: 0, failed: 0, notComparable: 0, other: 0 },
            summaryPath: "j3sidebarnav/summary.json",
          },
        ],
      };
      const unexplainedZip = path.join(tmp, "unexplained-fail.zip");
      writeFileSync(unexplainedZip, buildZip([
        { name: "parity-report.json", data: JSON.stringify(cleanMetaFail) },
        { name: "j3sidebarnav/summary.json", data: JSON.stringify(cleanSummaryFail) },
      ]));
      const resUnexplained = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sidebarnav", "--report", unexplainedZip, "--json",
      ], { encoding: "utf8" });
      expect(resUnexplained.status).toBe(1);
      const parsedUnexplained = JSON.parse(resUnexplained.stdout);
      expect(parsedUnexplained.ok).toBe(false);
      expect(parsedUnexplained.runnerProblems.some((p: { kind: string }) => p.kind === "runner-verdict")).toBe(true);
      expect(parsedUnexplained.runnerProblems.some((p: { kind: string }) => p.kind === "component-exit")).toBe(true);

      // 4. Component exited non-zero even though summary.pass=true.
      const exitMismatchZip = path.join(tmp, "exit-mismatch.zip");
      writeFileSync(exitMismatchZip, buildZip([
        { name: "parity-report.json", data: JSON.stringify(cleanMetaFail) },
        { name: "j3sidebarnav/summary.json", data: JSON.stringify({ ...cleanSummaryFail, pass: true }) },
      ]));
      const resExitMismatch = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sidebarnav", "--report", exitMismatchZip, "--json",
      ], { encoding: "utf8" });
      expect(resExitMismatch.status).toBe(1);
      const parsedExitMismatch = JSON.parse(resExitMismatch.stdout);
      expect(parsedExitMismatch.ok).toBe(false);
      expect(parsedExitMismatch.runnerProblems.some((p: { kind: string }) => p.kind === "component-exit")).toBe(true);

      // 5. Refusal exitCode=2 fails even when raw capture failures are covered by A91 scoped exclusions.
      const refusalMeta = JSON.parse(readFileSync(path.join(sampleReportDir, "parity-report.json"), "utf8"));
      refusalMeta.components[0].exitCode = 2;
      const refusalZip = path.join(tmp, "refusal-exit.zip");
      writeFileSync(refusalZip, buildZip([
        { name: "parity-report.json", data: JSON.stringify(refusalMeta) },
        { name: "allowances.json", data: readFileSync(path.join(sampleReportDir, "allowances.json")) },
        { name: "j3sample/summary.json", data: readFileSync(path.join(sampleReportDir, "j3sample/summary.json")) },
      ]));
      const resRefusal = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", refusalZip, "--exclusions", sampleExclusionsPath, "--json",
      ], { encoding: "utf8" });
      expect(resRefusal.status).toBe(1);
      const parsedRefusal = JSON.parse(resRefusal.stdout);
      expect(parsedRefusal.ok).toBe(false);
      expect(parsedRefusal.runnerProblems.some((p: { kind: string }) => p.kind === "component-exit")).toBe(true);

      // 6. Hosted allowances gate failure (allowances.ok === false) fails closed.
      const badAllowMeta = JSON.parse(readFileSync(path.join(sampleReportDir, "parity-report.json"), "utf8"));
      badAllowMeta.allowances = {
        ok: false,
        skipped: false,
        exitCode: 1,
        schemaErrors: 1,
        commentOnlyErrors: 0,
        evidenceErrors: 0,
        openTriggers: 0,
        nonOpenProblems: 1,
      };
      const badAllowZip = path.join(tmp, "bad-allowances-gate.zip");
      writeFileSync(badAllowZip, buildZip([
        { name: "parity-report.json", data: JSON.stringify(badAllowMeta) },
        { name: "allowances.json", data: readFileSync(path.join(sampleReportDir, "allowances.json")) },
        { name: "j3sample/summary.json", data: readFileSync(path.join(sampleReportDir, "j3sample/summary.json")) },
      ]));
      const resBadAllow = spawnSync(process.execPath, [
        scriptPath, "--component", "j3sample", "--report", badAllowZip, "--exclusions", sampleExclusionsPath, "--json",
      ], { encoding: "utf8" });
      expect(resBadAllow.status).toBe(1);
      const parsedBadAllow = JSON.parse(resBadAllow.stdout);
      expect(parsedBadAllow.ok).toBe(false);
      expect(parsedBadAllow.runnerProblems.some((p: { kind: string }) => p.kind === "allowances-report")).toBe(true);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
