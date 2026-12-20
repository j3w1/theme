#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repoRoot } from "./lib/fs.mjs";

export function parseArgs(argv) {
  let asJson = false;
  let distDir = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") {
      if (asJson) {
        throw new Error("Duplicate --json option");
      }
      asJson = true;
    } else if (arg === "--dist") {
      if (distDir !== null) {
        throw new Error("Duplicate --dist option");
      }
      const next = argv[i + 1];
      if (!next || next.startsWith("-") || !next.trim()) {
        throw new Error("Missing or invalid directory after --dist");
      }
      distDir = next;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { asJson, distDir };
}

export async function runSiteChecks(distDir) {
  const { checkAgentDrift, checkAnchors, checkDocsLint } = await import("../site/lib/agent-files.mjs");
  const resolvedDist = distDir ? path.resolve(process.cwd(), distDir) : path.join(repoRoot, "dist");
  const [agentDrift, docsLint, anchors] = await Promise.all([
    checkAgentDrift(resolvedDist),
    checkDocsLint(resolvedDist),
    checkAnchors(resolvedDist),
  ]);
  const ok = agentDrift.ok && docsLint.ok && anchors.ok;
  const errorCount = agentDrift.errors.length + docsLint.errors.length + anchors.errors.length;
  return {
    ok,
    errorCount,
    inheritedD1WarningsCount: docsLint.inheritedD1WarningsCount,
    checks: {
      agentDrift,
      docsLint,
      anchors,
    },
  };
}

async function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  const report = await runSiteChecks(options.distDir);

  if (options.asJson) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    const entries = [
      ["llms-proof (agent-drift)", report.checks.agentDrift],
      ["content.current-only (docs-lint)", report.checks.docsLint],
      ["anchor-check (anchors)", report.checks.anchors],
    ];
    for (const [label, result] of entries) {
      const warningSuffix =
        result.check === "docs-lint"
          ? ` (inheritedD1Warnings: ${result.inheritedD1Warnings.length})`
          : "";
      process.stdout.write(`${result.ok ? "PASS" : "FAIL"} ${label}${warningSuffix}\n`);
      for (const err of result.errors) {
        process.stdout.write(`  - [${err.rule}] ${err.file}: ${err.message}\n`);
      }
    }
  }

  if (!report.ok) {
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
