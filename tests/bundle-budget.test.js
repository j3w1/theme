import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  assertComponentBudget,
  BASELINE_CORE_GZIP_BYTES,
  BASELINE_STYLES_GZIP_BYTES,
  COMPONENT_GZIP_BUDGET_BYTES,
  componentCoarseCeiling,
  formatCoreSizeReport,
  formatSingleImportTotalReport,
  formatStylesSizeReport,
  reportCoreGzipSize,
  reportStylesGzipSize,
  STYLES_STAR16_TARGET_BYTES,
  SUBPATH_EXPORTS,
} from "../scripts/verify-clean-install.mjs";
import { focusRings } from "../packages/ui/src/metadata/focus.ts";

test("whole-entry core JS size report prints bytes and delta (with clean-checkout baseline fallback) without gating even above 60 KiB (A46)", () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-budget-report-"));
  try {
    const stateFile = path.join(tmpDir, "core-size-last.json");
    const printed = [];
    reportCoreGzipSize(68_000, stateFile, (msg) => printed.push(msg));
    reportCoreGzipSize(70_500, stateFile, (msg) => printed.push(msg));
    reportCoreGzipSize(69_250, stateFile, (msg) => printed.push(msg));
    assert.deepEqual(printed, [
      `Core dist/index.js size (report-only, A46): 68000 B gzip (delta +${68_000 - BASELINE_CORE_GZIP_BYTES} B vs previous ${BASELINE_CORE_GZIP_BYTES} B)`,
      "Core dist/index.js size (report-only, A46): 70500 B gzip (delta +2500 B vs previous 68000 B)",
      "Core dist/index.js size (report-only, A46): 69250 B gzip (delta -1250 B vs previous 70500 B)",
    ]);
    assert.equal(
      formatCoreSizeReport(65_000, 65_000),
      "Core dist/index.js size (report-only, A46): 65000 B gzip (delta +0 B vs previous 65000 B)",
    );
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("reporting-state persistence is best-effort and never aborts the proof on unwritable paths (A46)", () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-budget-ro-"));
  const readOnlyDir = path.join(tmpDir, "readonly");
  mkdirSync(readOnlyDir, { recursive: true });
  chmodSync(readOnlyDir, 0o555);
  try {
    const printed = [];
    assert.doesNotThrow(() => {
      reportCoreGzipSize(68_000, path.join(readOnlyDir, "nested", "core-size-last.json"), (msg) => printed.push(msg));
    });
    assert.equal(printed.length, 1);
    assert.match(printed[0], /68000 B gzip \(delta \+/);
  } finally {
    chmodSync(readOnlyDir, 0o755);
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("per-component single-import budgets are strict on releases and report deltas with a coarse ceiling on PRs (A46, D-105)", () => {
  const statusBudget = COMPONENT_GZIP_BUDGET_BYTES.J3Status;
  assert.equal(statusBudget, 3072);
  assert.doesNotThrow(() => assertComponentBudget("J3Status", statusBudget, statusBudget, { strict: true }));
  assert.throws(
    () => assertComponentBudget("J3Status", statusBudget + 1, statusBudget, { strict: true }),
    /J3Status single-import size 3073 B gzip exceeds its 3072 B budget/,
  );
  // PR mode (strict: false) reports deltas over budget and fails only above the coarse ceiling (+20 % or +4 KiB).
  const ceiling = componentCoarseCeiling(statusBudget);
  assert.equal(ceiling, statusBudget + 4096);
  assert.doesNotThrow(() => assertComponentBudget("J3Status", statusBudget + 100, statusBudget, { strict: false }));
  assert.doesNotThrow(() => assertComponentBudget("J3Status", ceiling, statusBudget, { strict: false }));
  assert.throws(
    () => assertComponentBudget("J3Status", ceiling + 1, statusBudget, { strict: false }),
    /exceeds its PR coarse ceiling/,
  );
});

test("whole-file styles.css size report prints bytes and delta without gating or dead star-16 flag (A51, D-105)", () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "j3w1-styles-report-"));
  try {
    const stateFile = path.join(tmpDir, "styles-size-last.json");
    const printed = [];
    reportStylesGzipSize(22_000, stateFile, (msg) => printed.push(msg));
    reportStylesGzipSize(24_500, stateFile, (msg) => printed.push(msg));
    reportStylesGzipSize(STYLES_STAR16_TARGET_BYTES + 100, stateFile, (msg) => printed.push(msg));
    assert.deepEqual(printed, [
      `Styles dist/styles.css size (A51): 22000 B gzip (delta +${22_000 - BASELINE_STYLES_GZIP_BYTES} B vs previous ${BASELINE_STYLES_GZIP_BYTES} B)`,
      "Styles dist/styles.css size (A51): 24500 B gzip (delta +2500 B vs previous 22000 B)",
      `Styles dist/styles.css size (A51): ${STYLES_STAR16_TARGET_BYTES + 100} B gzip (delta +${STYLES_STAR16_TARGET_BYTES + 100 - 24_500} B vs previous 24500 B)`,
    ]);
    assert.equal(
      formatStylesSizeReport(20_500, 20_500),
      "Styles dist/styles.css size (A51): 20500 B gzip (delta +0 B vs previous 20500 B)",
    );
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("single-import total report prints styles.css plus each component single-import JS without gating (A51)", () => {
  const line = formatSingleImportTotalReport(19_633, { J3Button: 7222, J3Status: 2297 });
  assert.equal(
    line,
    'Component single-import totals (styles.css + JS, report-only, A51): {"J3Button":26855,"J3Status":21930}',
  );
});

test("every focus-table component has a numeric budget in COMPONENT_GZIP_BUDGET_BYTES and SUBPATH_EXPORTS maps only string subpath names (a6.1)", () => {
  assert.deepEqual(
    Object.keys(COMPONENT_GZIP_BUDGET_BYTES).sort(),
    Object.keys(focusRings).sort(),
    "COMPONENT_GZIP_BUDGET_BYTES must match focusRings exactly",
  );
  for (const [name, budget] of Object.entries(COMPONENT_GZIP_BUDGET_BYTES)) {
    assert.equal(typeof budget, "number", `${name} budget must be a number`);
    assert.ok(budget > 0, `${name} budget must be positive`);
  }
  assert.equal(typeof COMPONENT_GZIP_BUDGET_BYTES.J3MessageBubble, "number");
  assert.equal(typeof COMPONENT_GZIP_BUDGET_BYTES.J3MessageList, "number");
  assert.equal(typeof COMPONENT_GZIP_BUDGET_BYTES.J3ChatRow, "number");
  assert.equal(typeof COMPONENT_GZIP_BUDGET_BYTES.J3Composer, "number");
  assert.equal(SUBPATH_EXPORTS.J3MessageBubble, undefined);
  assert.equal(SUBPATH_EXPORTS.J3MessageList, undefined);
  assert.equal(SUBPATH_EXPORTS.J3ChatRow, undefined);
  assert.equal(SUBPATH_EXPORTS.J3Composer, undefined);
  for (const [name, subpath] of Object.entries(SUBPATH_EXPORTS)) {
    assert.equal(typeof subpath, "string", `SUBPATH_EXPORTS.${name} must be a subpath string`);
    assert.ok(subpath.length > 0, `SUBPATH_EXPORTS.${name} must be non-empty`);
  }
});
