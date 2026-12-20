#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CheckError, formatCheckReport, runCheck } from "./check.mjs";
import { loadCliMetadata } from "./metadata.mjs";

const USAGE = `j3w1-ui — CLI for @j3w1/ui consumers

Usage:
  j3w1-ui check [paths...] [--dir <path>] [--strict] [--json]
  j3w1-ui --help | --version

Exit codes:
  0  Success (or check passed with no errors)
  1  Check found errors (or warnings with --strict)
  2  CLI usage error, invalid input, or I/O failure
`;

function writeChunk(stream, text) {
  return new Promise((resolve, reject) => {
    const ok = stream.write(text, (error) => {
      if (error) reject(error);
      else resolve();
    });
    if (ok) return;
    stream.once("error", reject);
  });
}

async function printUsage(stream = process.stdout) {
  await writeChunk(stream, USAGE);
}

export async function main(argv = process.argv.slice(2), io = { stdout: process.stdout, stderr: process.stderr }) {
  const metadata = loadCliMetadata();
  if (argv.length === 0 || argv[0] === "-h" || argv[0] === "--help" || argv[0] === "help") {
    await printUsage(io.stdout);
    return 0;
  }
  if (argv[0] === "-v" || argv[0] === "--version") {
    await writeChunk(io.stdout, `${metadata.package.name} ${metadata.package.version}\n`);
    return 0;
  }

  const command = argv[0];
  const rest = argv.slice(1);

  if (command === "kit") {
    await writeChunk(io.stderr, "j3w1-ui: copy mode and `j3w1-ui kit` were removed in 5.0. Use `j3w1-ui check`.\n");
    return 2;
  }

  if (command === "check") {
    let parsed;
    try {
      parsed = parseArgs({
        args: rest,
        allowPositionals: true,
        options: {
          dir: { type: "string" },
          strict: { type: "boolean", default: false },
          json: { type: "boolean", default: false },
          help: { type: "boolean", short: "h", default: false },
        },
      });
    } catch (error) {
      await writeChunk(io.stderr, `j3w1-ui check: ${error.message}\n`);
      return 2;
    }

    if (parsed.values.help) {
      await printUsage(io.stdout);
      return 0;
    }

    try {
      const result = await runCheck({
        dir: parsed.values.dir,
        paths: parsed.positionals,
        strict: parsed.values.strict,
      });
      if (parsed.values.json) {
        await writeChunk(io.stdout, `${JSON.stringify(result, null, 2)}\n`);
      } else {
        await writeChunk(io.stdout, formatCheckReport(result));
      }
      return result.exitCode;
    } catch (error) {
      const message = error instanceof CheckError ? error.message : `Unexpected error: ${error.message}`;
      await writeChunk(io.stderr, `j3w1-ui check: ${message}\n`);
      return 2;
    }
  }

  await writeChunk(io.stderr, `j3w1-ui: unknown command "${command}". Run \`j3w1-ui --help\` for usage.\n`);
  return 2;
}

const isDirectRun = (() => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (isDirectRun) {
  process.exitCode = await main(process.argv.slice(2));
}
