/* The Telegram credential scan reads every tracked file under scripts/ and schemas/, so it runs
   in linux-core on every change, not only when the Telegram port is selected. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { readText } from "../scripts/lib/fs.mjs";

test("only the Telegram publisher and its CI job read Telegram credentials", async () => {
  // Only the publisher and the opt-in CI job read credentials or load the client.
  const credential = /TELEGRAM_(?:API_ID|API_HASH|SESSION)|teleproto|my\.telegram\.org/;
  const allowed = new Set(["ports/telegram/publish.mjs", ".github/workflows/ci.yml", "ports/telegram/PUBLISHING.md", "ports/telegram/IMPLEMENTATION.md", "package.json", "pnpm-lock.yaml", ".github/dependabot.yml", "scripts/lib/private-material.mjs", "CHANGELOG.md"]);
  const tracked = execFileSync("git", ["ls-files", "scripts", "ports/telegram", "schemas", "package.json", "pnpm-lock.yaml", ".github", "CHANGELOG.md"], { encoding: "utf8" }).split("\n").filter(Boolean);
  const readers = [];
  for (const file of tracked) if (!/\.(?:attheme|tdesktop-theme|png)$/.test(file) && credential.test(await readText(file))) readers.push(file);
  assert.deepEqual(readers.filter(file => !allowed.has(file)), []);
  assert.ok(readers.includes("ports/telegram/publish.mjs"));
});
