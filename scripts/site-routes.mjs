#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRouteTable } from "../site/lib/routes.mjs";

export function parseArgs(argv) {
  let asJson = false;
  let outPath = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") {
      asJson = true;
    } else if (arg === "--out") {
      if (outPath !== null) {
        throw new Error("Duplicate --out option");
      }
      const next = argv[i + 1];
      if (!next || next.startsWith("-") || !next.trim()) {
        throw new Error("Missing or invalid path after --out");
      }
      outPath = next;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { asJson, outPath };
}

async function main(argv) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  const report = await buildRouteTable();
  const jsonText = `${JSON.stringify(report, null, 2)}\n`;

  if (options.outPath) {
    const resolved = path.resolve(process.cwd(), options.outPath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, jsonText, "utf8");
  }

  if (options.asJson) {
    process.stdout.write(jsonText);
    return;
  }

  const lines = [
    `${report.package.name} ${report.package.version} canonical route table (${report.site.base})`,
    `Total: ${report.counts.total} (docs: ${report.counts.docs}, components: ${report.counts.components}, app themes: ${report.counts.appThemes})`,
    "",
    ...report.routes.map(
      (route) => `${route.fullPath} -> ${route.outputHtml} (twin: ${route.markdownFullPath})`,
    ),
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2));
}
