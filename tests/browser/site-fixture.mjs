// Serve the built docs under /theme/ with the real 404 page.
import fs from "node:fs/promises";
import path from "node:path";
import { test as base, expect } from "./evidence-fixture.mjs";
import { send, serveTree } from "../../scripts/tooling/static-server.mjs";
import { cleanupSharedSiteDist, getSharedSiteDist } from "../helpers/site-dist.mjs";

export const test = base.extend({
  builtSite: [async ({}, use) => {
    let server;
    try {
      const dist = await getSharedSiteDist();
      const missing = await fs.readFile(path.join(dist, "404.html"));
      server = serveTree({ root: dist, base: "/theme/", notFound: (res) => send(res, 404, "text/html; charset=utf-8", missing) });
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      await use(`http://127.0.0.1:${server.address().port}/theme/`);
    } finally {
      if (server) await new Promise((resolve) => server.close(resolve));
      await cleanupSharedSiteDist();
    }
  }, { scope: "worker", timeout: 180_000 }],
  baseURL: async ({ builtSite }, use) => use(builtSite),
});
export { expect };
