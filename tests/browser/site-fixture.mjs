// A browser test on the built docs site: each worker builds the site once and serves it under /theme/ with its real 404 page.
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test as base, expect } from "./evidence-fixture.mjs";
import { repoRoot } from "../../scripts/lib/fs.mjs";
import { send, serveTree } from "../../scripts/tooling/static-server.mjs";
import { withVitePressBuildLock } from "../../site/lib/build-lock.mjs";

export const test = base.extend({
  builtSite: [async ({}, use) => {
    const scratch = await fs.mkdtemp(path.join(tmpdir(), "site-browser-"));
    let server;
    try {
      const dist = path.join(scratch, "dist");
      const built = await withVitePressBuildLock(() =>
        spawnSync("pnpm", ["exec", "vitepress", "build", "site", "--outDir", dist, "--cacheDir", path.join(scratch, "cache")], { cwd: repoRoot, encoding: "utf8" }),
      );
      if (built.status !== 0) throw new Error(`vitepress build failed:\n${built.stdout}\n${built.stderr}`);
      const missing = await fs.readFile(path.join(dist, "404.html"));
      server = serveTree({ root: dist, base: "/theme/", notFound: (res) => send(res, 404, "text/html; charset=utf-8", missing) });
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      await use(`http://127.0.0.1:${server.address().port}/theme/`);
    } finally {
      if (server) await new Promise((resolve) => server.close(resolve));
      await fs.rm(scratch, { recursive: true, force: true });
    }
  }, { scope: "worker", timeout: 180_000 }],
  baseURL: async ({ builtSite }, use) => use(builtSite),
});
export { expect };
