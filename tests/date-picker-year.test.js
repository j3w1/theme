import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { repoRoot } from "../scripts/lib/fs.mjs";

// Regression proof for #1108: date-picker unit tests must not depend on the real year
// or on UTC-vs-local timezone offsets across the New Year boundary.
for (const tz of ["Pacific/Kiritimati", "America/Los_Angeles"]) {
  test(`date-picker unit tests pass in 2027 with TZ=${tz} (#1108)`, () => {
    const res = spawnSync("pnpm", ["--filter", "@j3w1/ui", "exec", "vitest", "run", "tests/date-picker.test.ts"], {
      cwd: repoRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        TZ: tz,
        J3W1_TEST_NOW: "2027-06-15T12:00:00",
      },
      timeout: 60_000,
    });
    assert.equal(res.status, 0, `vitest failed in 2027 with TZ=${tz}:\n${res.stdout}\n${res.stderr}`);
  });
}
