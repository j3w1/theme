#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  assembleVersionedSite,
  assertValidVersion,
  normalizeBase,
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
  let base = null;
  let asJson = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") {
      if (asJson) {
        throw new Error("Duplicate --json option");
      }
      asJson = true;
    } else if (arg === "--releases-dir") {
      if (releasesDir !== null) {
        throw new Error("Duplicate --releases-dir option");
      }
      releasesDir = takeOptionValue(argv, i, "--releases-dir");
      i += 1;
    } else if (arg === "--out") {
      if (outDir !== null) {
        throw new Error("Duplicate --out option");
      }
      outDir = takeOptionValue(argv, i, "--out");
      i += 1;
    } else if (arg === "--current") {
      if (currentVersion !== null) {
        throw new Error("Duplicate --current option");
      }
      currentVersion = takeOptionValue(argv, i, "--current");
      i += 1;
    } else if (arg === "--base") {
      if (base !== null) {
        throw new Error("Duplicate --base option");
      }
      base = takeOptionValue(argv, i, "--base");
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (outDir === null) {
    throw new Error("Missing required --out option");
  }
  if (currentVersion === null) {
    throw new Error("Missing required --current option");
  }
  assertValidVersion(currentVersion, "--current");
  const normalizedBase = base !== null ? normalizeBase(base) : null;

  return {
    releasesDir,
    outDir,
    currentVersion,
    base: normalizedBase,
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
    if (options.releasesDir !== null) {
      const resolvedReleasesDir = path.resolve(process.cwd(), options.releasesDir);
      manifest = await assembleVersionedSite({
        releasesDir: resolvedReleasesDir,
        outDir: resolvedOutDir,
        currentVersion: options.currentVersion,
        ...(options.base !== null ? { base: options.base } : {}),
      });
    } else {
      manifest = await switchCurrentVersion({
        outDir: resolvedOutDir,
        targetVersion: options.currentVersion,
        ...(options.base !== null ? { base: options.base } : {}),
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
    `Versioned site assembled at ${options.outDir} (base: ${manifest.base}, current: ${manifest.current})`,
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
