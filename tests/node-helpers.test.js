import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { rgb, rgbToHex, rgbCssToHex, colorValue } from "../scripts/lib/color.mjs";
import { hexToColor, TokenError } from "../scripts/lib/tokens.mjs";
import { escapeHtml } from "../scripts/lib/markup.mjs";
import { pnpmLaunch } from "../scripts/tooling/npm.mjs";
import { scratchDirSync, withScratch } from "./helpers/scratch.mjs";
import { readJsonWithBom } from "./helpers/json.mjs";

test("byte colour conversion and analytical precision remain distinct from token authoring", () => {
  assert.deepEqual(rgb("#a3676b"), [163, 103, 107]);
  assert.equal(rgbToHex(rgb("#a3676b")), "#a3676b");
  assert.equal(rgbCssToHex("rgba(163, 103, 107, 0.5)"), "#a3676b");
  assert.equal(colorValue("#a3676b").components[0], 163 / 255);
  assert.equal(hexToColor("#A3676B").components[0], 0.6392);
  assert.throws(() => hexToColor("bad"), TokenError);
  assert.equal(escapeHtml(`<a x="'">&`), "&lt;a x=&quot;&#39;&quot;&gt;&amp;");
});

test("scratch cleanup covers rejection and synchronous fixture teardown", async () => {
  let root;
  await assert.rejects(withScratch("node-helper-", async dir => { root = dir; throw new Error("fixture failed"); }), /fixture failed/);
  assert.equal(existsSync(root), false);
  let teardown;
  const sync = scratchDirSync({ after: callback => { teardown = callback; } }, "node-helper-");
  const file = path.join(sync, "bom.json");
  writeFileSync(file, '\uFEFF{"value":1}');
  assert.deepEqual(readJsonWithBom(file), { value: 1 });
  teardown();
  assert.equal(existsSync(sync), false);
});

test("pnpmLaunch keeps direct pnpm on Linux and uses Windows-safe paths on win32", () => {
  const linux = pnpmLaunch(["install", "--frozen-lockfile"], { platform: "linux", env: {} });
  assert.deepEqual(linux, {
    command: "pnpm",
    args: ["install", "--frozen-lockfile"],
    options: {},
  });

  // win32 without npm_execpath launches pnpm.cmd through ComSpec /d /s /c (never bare pnpm.cmd).
  const winFallback = pnpmLaunch(
    ["--filter", "@j3w1/ui", "pack", "--pack-destination", "C:\\My Dir\\packages", "--json"],
    { platform: "win32", env: { ComSpec: "C:\\Windows\\System32\\cmd.exe" } },
  );
  assert.equal(winFallback.command, "C:\\Windows\\System32\\cmd.exe");
  assert.deepEqual(winFallback.args, [
    "/d",
    "/s",
    "/c",
    '"pnpm.cmd --filter @j3w1/ui pack --pack-destination "C:\\My Dir\\packages" --json"',
  ]);
  assert.deepEqual(winFallback.options, { windowsVerbatimArguments: true });

  // win32 with npm_execpath pointing to pnpm's JS CLI invokes node directly without cmd.exe.
  const winPnpmCjs = pnpmLaunch(["run", "telegram:publish", "--help"], {
    platform: "win32",
    execPath: "C:\\Program Files\\nodejs\\node.exe",
    env: { npm_execpath: "C:\\Users\\dev\\AppData\\Local\\pnpm\\pnpm.cjs" },
  });
  assert.deepEqual(winPnpmCjs, {
    command: "C:\\Program Files\\nodejs\\node.exe",
    args: ["C:\\Users\\dev\\AppData\\Local\\pnpm\\pnpm.cjs", "run", "telegram:publish", "--help"],
    options: {},
  });

  // win32 with npm_execpath pointing to npm-cli.js must NOT run npm; it falls back to cmd.exe + pnpm.cmd.
  const winNpmExec = pnpmLaunch(["install", "--ignore-workspace"], {
    platform: "win32",
    execPath: "C:\\Program Files\\nodejs\\node.exe",
    env: { npm_execpath: "C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js" },
  });
  assert.equal(winNpmExec.command, "cmd.exe");
  assert.deepEqual(winNpmExec.args, ["/d", "/s", "/c", '"pnpm.cmd install --ignore-workspace"']);
  assert.deepEqual(winNpmExec.options, { windowsVerbatimArguments: true });

  // Control characters in Windows cmd arguments are rejected.
  assert.throws(
    () => pnpmLaunch(["run", "bad\narg"], { platform: "win32", env: {} }),
    /control character/,
  );
});
