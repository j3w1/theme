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
  const { checkSiteOutput } = await import("../site/lib/site-output.mjs");
  const resolvedDist = distDir ? path.resolve(process.cwd(), distDir) : path.join(repoRoot, "dist");
  const [agentDrift, docsLint, anchors, siteOutput] = await Promise.all([
    checkAgentDrift(resolvedDist),
    checkDocsLint(resolvedDist),
    checkAnchors(resolvedDist),
    checkSiteOutput(resolvedDist),
  ]);
  // Component texts are clean since 5.0.0: a banned word taken over from one fails like any other.
  const inherited = docsLint.inheritedD1WarningsCount;
  docsLint.ok = docsLint.ok && inherited === 0;
  const ok = agentDrift.ok && docsLint.ok && anchors.ok && siteOutput.ok;
  const errorCount = agentDrift.errors.length + docsLint.errors.length + inherited + anchors.errors.length + siteOutput.errors.length;
  return {
    ok,
    errorCount,
    inheritedD1WarningsCount: inherited,
    checks: {
      agentDrift,
      docsLint,
      anchors,
      siteOutput,
    },
  };
}

export function formatTextReport(report) {
  const lines = [];
  const entries = [
    ["llms-proof (agent-drift)", report.checks.agentDrift],
    ["content.current-only (docs-lint)", report.checks.docsLint],
    ["anchor-check (anchors)", report.checks.anchors],
    ["site-output (hosts, data: links, script paths, ids, .nojekyll)", report.checks.siteOutput],
  ].filter(([, result]) => result);
  for (const [label, result] of entries) {
    const warningSuffix =
      result.check === "docs-lint"
        ? ` (inheritedD1Warnings: ${result.inheritedD1Warnings.length})`
        : "";
    lines.push(`${result.ok ? "PASS" : "FAIL"} ${label}${warningSuffix}`);
    for (const err of result.errors) {
      const location = Number.isInteger(err.line) && err.line >= 1 ? `${err.file}:${err.line}` : err.file;
      lines.push(`  - [${err.rule}] ${location}: ${err.message}`);
    }
    if (result.check === "docs-lint" && result.inheritedD1Warnings.length > 0) {
      for (const warn of result.inheritedD1Warnings) {
        lines.push(`  ! [${warn.rule}] ${warn.file}:${warn.line}: ${warn.message}`);
      }
    }
  }
  return `${lines.join("\n")}\n`;
}

async function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }

  const report = await runSiteChecks(options.distDir);

  if (options.asJson) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(formatTextReport(report));
  }

  if (!report.ok) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
