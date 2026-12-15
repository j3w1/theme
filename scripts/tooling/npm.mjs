/* What this repository needs from the package manager that launched it. */

import path from "node:path";

/* The absolute path of the package manager CLI that runs the current script,
   when passed via npm_execpath; null when started some other way. */
export const npmExecPath = (env = process.env) => (env.npm_execpath && path.isAbsolute(env.npm_execpath) ? env.npm_execpath : null);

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
