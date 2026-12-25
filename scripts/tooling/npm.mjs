/* What this repository needs from the package manager that launched it. */

import { execFileSync, spawn, spawnSync } from "node:child_process";
import path from "node:path";

/* The absolute path of the package manager CLI that runs the current script,
   when passed via npm_execpath; null when started some other way. */
export const npmExecPath = (env = process.env) => (env.npm_execpath && path.isAbsolute(env.npm_execpath) ? env.npm_execpath : null);

/* Quote one argument for Windows cmd.exe /d /s /c invocation. Control bytes
   are rejected so command lines cannot be split. */
const quoteCmdArg = (arg) => {
  const value = String(arg);
  if (/[\r\n\0]/.test(value)) {
    throw new Error(`Refusing control character in Windows cmd argument: ${JSON.stringify(value)}`);
  }
  if (value === "" || /[\s"&|<>^();,=]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
};

/* Build a Windows-safe launch specification for pnpm without triggering
   Node 24+ EINVAL on direct .cmd execution (CVE-2024-27980) or DEP0190 from
   shell: true with separate argv.
   - Non-win32: run `pnpm` directly with unchanged args.
   - win32 with npm_execpath pointing to pnpm's JS CLI (e.g. pnpm.cjs): run it
     directly with process.execPath (no shell needed).
   - win32 otherwise: launch `pnpm.cmd` via ComSpec/cmd.exe /d /s /c with
     windowsVerbatimArguments. */
export const pnpmLaunch = (
  args,
  { platform = process.platform, env = process.env, execPath = process.execPath } = {},
) => {
  const list = args.map(String);
  if (platform !== "win32") {
    return { command: "pnpm", args: list, options: {} };
  }
  const execpath = env.npm_execpath;
  if (
    execpath &&
    path.win32.isAbsolute(execpath) &&
    /^pnpm[^\\/]*\.(?:c|m)?js$/i.test(path.win32.basename(execpath))
  ) {
    return { command: execPath, args: [execpath, ...list], options: {} };
  }
  const comspec = env.ComSpec || env.COMSPEC || "cmd.exe";
  const commandLine = ["pnpm.cmd", ...list.map(quoteCmdArg)].join(" ");
  return {
    command: comspec,
    args: ["/d", "/s", "/c", `"${commandLine}"`],
    options: { windowsVerbatimArguments: true },
  };
};

export const execPnpmSync = (args, options = {}, launchContext) => {
  const launch = pnpmLaunch(args, launchContext);
  return execFileSync(launch.command, launch.args, { ...launch.options, ...options });
};

export const execPnpmAsync = (args, options = {}, launchContext) => new Promise((resolve, reject) => {
  const launch = pnpmLaunch(args, launchContext);
  const child = spawn(launch.command, launch.args, { ...launch.options, ...options });
  child.on("error", reject);
  child.on("close", (code, signal) => {
    if (code === 0) resolve();
    else reject(new Error(`Command failed: pnpm ${args.join(" ")} (exit ${code ?? signal})`));
  });
});

export const spawnPnpmSync = (args, options = {}, launchContext) => {
  const launch = pnpmLaunch(args, launchContext);
  return spawnSync(launch.command, launch.args, { ...launch.options, ...options });
};

/* The description of one packed package from `pnpm pack --json` or `npm pack --json`.
   pnpm prints a single package object (whose filename may be absolute); npm 11
   prints an array; npm 12 prints an object keyed by package name. */
export const packedPackage = (json, name) => {
  const packed = JSON.parse(json);
  const result = Array.isArray(packed)
    ? packed.find((entry) => entry.name === name) ?? packed[0]
    : packed?.filename
      ? packed
      : packed?.[name] ?? Object.values(packed)[0];
  if (!result?.filename) throw new Error(`pack --json did not describe the packed ${name} tarball`);
  return result;
};
