import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  assertComponentBudget,
  BASELINE_CORE_GZIP_BYTES,
  COMPONENT_GZIP_BUDGET_BYTES,
  formatCoreSizeReport,
  reportCoreGzipSize,
} from "../scripts/verify-clean-install.mjs";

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

test("per-component single-import budgets still fail when exceeded (A46)", () => {
  const statusBudget = COMPONENT_GZIP_BUDGET_BYTES.J3Status;
  assert.equal(statusBudget, 3072);
  assert.doesNotThrow(() => assertComponentBudget("J3Status", statusBudget));
  assert.throws(
    () => assertComponentBudget("J3Status", statusBudget + 1),
    /J3Status single-import size 3073 B gzip exceeds its 3072 B budget/,
  );
});
