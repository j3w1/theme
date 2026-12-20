#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRouteTable } from "../site/lib/routes.mjs";

async function main(argv) {
  const asJson = argv.includes("--json");
  const outIdx = argv.indexOf("--out");
  const outPath = outIdx >= 0 ? argv[outIdx + 1] : null;
  if (outIdx >= 0 && !outPath) {
    console.error("Missing path after --out");
    process.exit(1);
  }

  const report = await buildRouteTable();
  const jsonText = `${JSON.stringify(report, null, 2)}\n`;

  if (outPath) {
    const resolved = path.resolve(process.cwd(), outPath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, jsonText, "utf8");
  }

  if (asJson) {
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
