#!/usr/bin/env node
// A61.1 parity allowances gate: lists every machine-data allow entry, fails while any trigger issue is open,
// and writes exports/parity/permanent-differences.md for j3w1 sign-off.
import { pathToFileURL } from "node:url";
import { Refusal } from "./parity-lib.mjs";
import { parseAllowancesArgs, runAllowances } from "./parity-allowances-lib.mjs";

function formatReport(result) {
  const lines = [
    `Parity allowances (A61.1, @j3w1/ui ${result.version}): ${result.summary.total} entries across ${result.filesChecked} files (${result.summary.permanent} permanent, ${result.summary.temporary} temporary).`,
  ];
  const triggerMap = new Map(result.triggers.map(t => [t.issue, t]));
  for (const entry of result.entries) {
    const triggerLabel = entry.removalTrigger === "permanent"
      ? "permanent"
      : `#${entry.removalTrigger} (${triggerMap.get(entry.removalTrigger)?.state ?? "UNKNOWN"})`;
    const missing = entry.missingV138Sha256Count
      ? ` [missing v138Sha256 on ${entry.missingV138Sha256Count} pin${entry.missingV138Sha256Count === 1 ? "" : "s"}, tracked by #${entry.removalTrigger}]`
      : "";
    lines.push(`- ${entry.id} | ${entry.kind} | ${entry.ruling} | trigger: ${triggerLabel} | count: ${entry.count}${missing}`);
  }
  if (result.outPath) {
    lines.push(`Wrote permanent differences: ${result.outPath}`);
  }
  if (result.problems.length) {
    lines.push("Gate FAILED:");
    for (const problem of result.problems) lines.push(`  - ${problem}`);
  } else {
    lines.push("Gate PASSED: zero open temporary allowance triggers.");
  }
  return lines.join("\n") + "\n";
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseAllowancesArgs(argv);
  const result = await runAllowances(options);
  if (options.json) {
    const { markdown, ...rest } = result;
    void markdown;
    process.stdout.write(JSON.stringify(rest, null, 2) + "\n");
  } else {
    process.stdout.write(formatReport(result));
  }
  return result.pass ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().then(code => { process.exitCode = code; }, error => {
    process.stderr.write(`parity-allowances: ${error.message}\n`);
    process.exitCode = error instanceof Refusal ? 2 : 1;
  });
}
