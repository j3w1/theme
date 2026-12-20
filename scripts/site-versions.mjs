#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  assembleVersionedSite,
  assertValidVersion,
  exportVersionedSite,
  switchCurrentVersion,
} from "../site/lib/versions.mjs";

function takeOptionValue(argv, index, flag) {
  const next = argv[index + 1];
  if (!next || next.startsWith("-") || !next.trim()) {
    throw new Error(`Missing or invalid value after ${flag}`);
  }
  return next;
}

export function parseArgs(argv) {
  let releasesDir = null;
  let outDir = null;
  let currentVersion = null;
  let switchVersion = null;
  let exportDir = null;
  let asJson = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") {
      if (asJson) throw new Error("Duplicate --json option");
      asJson = true;
    } else if (arg === "--releases-dir") {
      if (releasesDir !== null) throw new Error("Duplicate --releases-dir option");
      releasesDir = takeOptionValue(argv, i, "--releases-dir");
      i += 1;
    } else if (arg === "--out") {
      if (outDir !== null) throw new Error("Duplicate --out option");
      outDir = takeOptionValue(argv, i, "--out");
      i += 1;
    } else if (arg === "--current") {
      if (currentVersion !== null) throw new Error("Duplicate --current option");
      currentVersion = takeOptionValue(argv, i, "--current");
      i += 1;
    } else if (arg === "--switch") {
      if (switchVersion !== null) throw new Error("Duplicate --switch option");
      switchVersion = takeOptionValue(argv, i, "--switch");
      i += 1;
    } else if (arg === "--export") {
      if (exportDir !== null) throw new Error("Duplicate --export option");
      exportDir = takeOptionValue(argv, i, "--export");
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (outDir === null) {
    throw new Error("Missing required --out option");
  }
  if (currentVersion !== null && switchVersion !== null) {
    throw new Error("Cannot combine --current and --switch");
  }
  if (releasesDir !== null && switchVersion !== null) {
    throw new Error("Cannot combine --releases-dir and --switch");
  }
  if (releasesDir !== null && currentVersion === null) {
    throw new Error("Missing required --current option");
  }
  if (currentVersion === null && switchVersion === null && exportDir === null) {
    throw new Error("Missing required --current or --switch option");
  }
  if (currentVersion !== null) {
    assertValidVersion(currentVersion, "--current");
  }
  if (switchVersion !== null) {
    assertValidVersion(switchVersion, "--switch");
  }

  return {
    releasesDir,
    outDir,
    currentVersion,
    switchVersion,
    exportDir,
    asJson,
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

  let manifest;
  try {
    const resolvedOutDir = path.resolve(process.cwd(), options.outDir);
    const resolvedExportDir = options.exportDir !== null ? path.resolve(process.cwd(), options.exportDir) : null;
    if (options.releasesDir !== null) {
      const resolvedReleasesDir = path.resolve(process.cwd(), options.releasesDir);
      manifest = await assembleVersionedSite({
        releasesDir: resolvedReleasesDir,
        outDir: resolvedOutDir,
        currentVersion: options.currentVersion,
        exportDir: resolvedExportDir,
      });
    } else if (options.switchVersion !== null || options.currentVersion !== null) {
      manifest = await switchCurrentVersion({
        outDir: resolvedOutDir,
        targetVersion: options.switchVersion ?? options.currentVersion,
        exportDir: resolvedExportDir,
      });
    } else if (resolvedExportDir !== null) {
      manifest = await exportVersionedSite({
        outDir: resolvedOutDir,
        exportDir: resolvedExportDir,
      });
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  const jsonText = `${JSON.stringify(manifest, null, 2)}\n`;
  if (options.asJson) {
    process.stdout.write(jsonText);
    return;
  }

  const lines = [
    `Versioned site published at ${options.outDir} (base: ${manifest.base}, current: ${manifest.current})`,
    ...manifest.versions.map(
      (entry) =>
        `${entry.isCurrent ? "*" : " "} ${entry.version} -> ${entry.path} (${entry.routesCount} routes)`,
    ),
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
