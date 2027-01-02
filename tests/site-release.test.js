import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { assembleSites, currentRelease, packSite, siteAsset } from "../scripts/ci/site-release.mjs";
import { SITE_URL } from "../site/lib/routes.mjs";
import { checkSiteOutput } from "../site/lib/site-output.mjs";
import { leavesRelease, versionOptions, versionsRoot } from "../site/lib/version-links.mjs";

const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>T</title></head><body><main id="main">${body}</main></body></html>`;

async function scratch(t) {
  const dir = await fs.mkdtemp(path.join(tmpdir(), "site-release-test-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return dir;
}

async function site(dir, { body = "", js = "", css = "", marker = true } = {}) {
  await fs.mkdir(path.join(dir, "components"), { recursive: true });
  await fs.mkdir(path.join(dir, "assets"), { recursive: true });
  await fs.writeFile(path.join(dir, "index.html"), page(`<a href="/theme/components/">Components</a>${body}`));
  await fs.writeFile(path.join(dir, "components/index.html"), page('<a href="/theme/">Home</a>'));
  await fs.writeFile(path.join(dir, "assets/app.js"), js);
  await fs.writeFile(path.join(dir, "assets/style.css"), css);
  if (marker) await fs.writeFile(path.join(dir, ".nojekyll"), "");
  return dir;
}

test("site-output passes listed hosts, page routes and code text, and names each fault by its rule", async (t) => {
  const root = await scratch(t);
  const good = await site(path.join(root, "good"), {
    body: '<a href="https://github.com/j3w1/theme">GitHub</a><a href="https://www.1688.com/">Sample</a><a href="https://vuejs.org/guide/quick-start.html">Vue</a><a href="https://example.com/catalogo">Sample</a><a href="https://j3w1.github.io/theme/">Site</a><code>https://unpkg.com/x</code><img src="data:image/svg+xml,%3Csvg/%3E" alt="">',
    js: 'const a = "/theme/assets/x.js", b = "/components/", c = JSON.parse("{\\"p\\":\\"/components/\\"}"), d = `/__VP_BASE__/`, e = `/index`, f = {"match":"/deep/"};',
    css: '.a { mask: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27/%3E"); }',
  });
  assert.deepEqual((await checkSiteOutput(good)).errors, []);

  const faults = [
    ["outside-host", { body: '<a href="https://example.com/">x</a>' }],
    ["outside-host", { body: '<img srcset="/theme/a.png 1x, //cdn.example.com/b.png 2x" alt="">' }],
    ["outside-host", { body: `<a href="${new URL("/other/", SITE_URL)}">x</a>` }],
    ["data-link", { body: '<a href="data:text/plain,x">x</a>' }],
    ["data-link", { body: '<img src="data:text/html,x" alt="">' }],
    ["outside-host", { css: '@import "https://fonts.example.com/a.css";' }],
    ["outside-host", { css: '@import"https://fonts.example.com/a.css";' }], // as the build's minifier writes it
    ["outside-host", { body: '<img src="https://www.1688.com/a.png" alt="">' }],
    ["outside-host", { body: '<a href="https://example.com/catalogo/otro">x</a>' }],
    ["outside-host", { body: '<a href="https://example.com/catalogo?x=1">x</a>' }],
    ["outside-host", { body: '<a href="http://example.com/catalogo">x</a>' }],
    ["outside-host", { body: '<img src="https://example.com/catalogo" alt="">' }],
    ["outside-host", { body: '<script src="https://example.com/catalogo"></script>' }],
    ["outside-host", { body: '<a href="https://vuejs.org/guide/introduction.html">x</a>' }],
    ["outside-host", { body: '<a href="https://vuejs.org/guide/quick-start.html?x=1">x</a>' }],
    ["outside-host", { body: '<a href="http://vuejs.org/guide/quick-start.html">x</a>' }],
    ["outside-host", { body: '<img src="https://vuejs.org/guide/quick-start.html" alt="">' }],
    ["outside-host", { body: '<script src="https://vuejs.org/guide/quick-start.html"></script>' }],
    ["outside-host", { css: ".a { background: url(//cdn.example.com/a.png); }" }],
    ["outside-host", { body: '<p style="background: url(https://cdn.example.com/a.png)">x</p>' }],
    ["repeated-id", { body: '<p id="main">x</p>' }],
    ["script-path", { js: 'fetch("/assets/app.js")' }],
    ["script-path", { js: 'fetch("/themes/app.js")' }],
    ["script-path", { js: 'go("/no-such-page/")' }],
    ["nojekyll", { marker: false }],
  ];
  for (const [index, [rule, options]] of faults.entries()) {
    const { ok, errors } = await checkSiteOutput(await site(path.join(root, `bad-${index}`), options));
    assert.equal(ok, false);
    assert.deepEqual(errors.map((error) => error.rule), [rule], JSON.stringify(options));
  }
  const missing = await checkSiteOutput(path.join(root, "none"));
  assert.ok(missing.errors.some((error) => error.rule === "missing-dist"));
});

test("the newest stable release is at the root; a prerelease only when nothing is stable", () => {
  assert.equal(currentRelease(["5.0.0", "5.10.0", "5.9.0", "6.0.0-rc.1"]), "5.10.0");
  assert.equal(currentRelease(["5.0.0-alpha.0", "5.0.0-rc.1"]), "5.0.0-rc.1");
});

test("packed sites of several releases assemble into one site that keeps each version and .nojekyll", async (t) => {
  const root = await scratch(t);
  const sites = path.join(root, "sites");
  await fs.mkdir(sites);
  for (const version of ["5.0.0", "5.1.0"]) {
    const dist = await site(path.join(root, version), { body: `<p>Release ${version}</p>` });
    const dir = path.join(root, `pkg-${version}`);
    await fs.mkdir(dir);
    await fs.writeFile(path.join(dir, "release.json"), JSON.stringify({ version }));
    const file = packSite({ dist, dir });
    assert.equal(path.basename(file), siteAsset(version));
    const bytes = readFileSync(file);
    await fs.utimes(path.join(dist, "index.html"), new Date(0), new Date(0));
    assert.ok(readFileSync(packSite({ dist, dir })).equals(bytes), "packing again gives the same bytes");
    await fs.copyFile(file, path.join(sites, siteAsset(version)));
  }
  const out = path.join(root, "out");
  assert.deepEqual(await assembleSites({ sites, out }), { currentVersion: "5.1.0", versions: ["5.1.0", "5.0.0"] });
  assert.match(readFileSync(path.join(out, "index.html"), "utf8"), /Release 5\.1\.0/);
  for (const version of ["5.0.0", "5.1.0"]) {
    assert.ok(readFileSync(path.join(out, `v/${version}/index.html`), "utf8").includes(`Release ${version}`));
  }
  assert.ok(existsSync(path.join(out, ".nojekyll")));
  assert.equal(JSON.parse(readFileSync(path.join(out, "versions.json"), "utf8")).current, "5.1.0");

  await assert.rejects(assembleSites({ sites: path.join(root, "5.0.0"), out: path.join(root, "out2") }), /No site-<version>/);
});

test("the version menu lists every release from any of them and leaves the router for another one", () => {
  const manifest = {
    current: "5.1.0",
    base: "/theme/",
    versions: [
      { version: "5.1.0", path: "/theme/v/5.1.0/", isCurrent: true },
      { version: "5.0.0", path: "/theme/v/5.0.0/", isCurrent: false },
    ],
  };
  const changelog = { id: "changelog", label: "Changelog", href: "/theme/v/5.0.0/changelog/" };
  assert.deepEqual(versionOptions(manifest, [{ id: "5.0.0", label: "5.0.0 · current", href: "/theme/v/5.0.0/" }, changelog]), [
    { id: "5.1.0", label: "5.1.0 · current", href: "/theme/" },
    { id: "5.0.0", label: "5.0.0", href: "/theme/v/5.0.0/" },
    changelog,
  ]);
  assert.equal(versionsRoot("/theme/"), "/theme/");
  assert.equal(versionsRoot("/theme/v/5.0.0/"), "/theme/");
  assert.equal(leavesRelease("/theme/", "/theme/components/#top"), false);
  assert.equal(leavesRelease("/theme/", "/theme/v/5.0.0/"), true);
  assert.equal(leavesRelease("/theme/v/5.0.0/", "/theme/v/5.0.0/changelog/"), false);
  assert.equal(leavesRelease("/theme/v/5.0.0/", "/theme/v/5.1.0/"), true);
  assert.equal(leavesRelease("/theme/v/5.0.0/", "/theme/"), true);
});

test("a release tag deploys the checked site after the package, and nothing else can deploy", () => {
  const { jobs } = parseYaml(readFileSync(".github/workflows/ci.yml", "utf8"));
  const { deploy, release } = jobs;
  const dryRun = jobs["release-dry-run"];
  assert.deepEqual(deploy.needs, ["release"]);
  assert.match(deploy.if, /github\.event_name == 'push' && startsWith\(github\.ref, 'refs\/tags\/v'\) && needs\.release\.result == 'success' && vars\.NPM_PUBLISH_DRY_RUN != 'true'/);
  assert.deepEqual(deploy.permissions, { contents: "read", pages: "write", "id-token": "write" });
  assert.equal(deploy.environment.name, "github-pages");
  assert.equal(deploy.concurrency["cancel-in-progress"], false);
  const upload = deploy.steps.find((step) => step.uses?.startsWith("actions/upload-pages-artifact@"));
  assert.equal(upload.with["include-hidden-files"], true, "the upload drops .nojekyll otherwise");
  assert.equal(upload.with.name, "github-pages-${{ github.run_attempt }}", "a rerun needs its own artifact name");
  assert.equal(deploy.steps.at(-1).with.artifact_name, upload.with.name);
  assert.ok(!deploy.steps.some((step) => step.run?.includes("site:build")), "the deploy job never builds another site");

  // One build in pack, shared via artifact: checked and packed in release-dry-run, then the same file goes to the release and site.
  const packJob = jobs.pack;
  assert.ok(packJob.steps.some((step) => step.run?.includes("site:build")), "pack builds the docs site once");
  const siteDistUpload = packJob.steps.find((step) => step.uses?.startsWith("actions/upload-artifact@") && step.with?.name === "site-dist");
  assert.ok(siteDistUpload, "pack uploads site-dist");
  assert.equal(siteDistUpload.with["include-hidden-files"], true, "site-dist upload must include .nojekyll");
  assert.ok(dryRun.steps.some((step) => step.uses?.startsWith("actions/download-artifact@") && step.with?.name === "site-dist"), "release-dry-run downloads site-dist");
  const checkAndPack = dryRun.steps.find((step) => step.run?.includes("site-check.mjs")).run;
  assert.ok(checkAndPack.indexOf("--pack") > checkAndPack.indexOf("site-check.mjs"));
  const uploaded = dryRun.steps.find((step) => step.uses?.startsWith("actions/upload-artifact@")).with.name;
  assert.ok(release.steps.some((step) => step.uses?.startsWith("actions/download-artifact@") && step.with.name === uploaded));
  assert.match(release.steps.find((step) => step.run?.includes("gh release create")).run, /site-\*\.tar\.gz/);

  for (const [name, job] of Object.entries(jobs)) {
    const deploys = job.permissions?.pages === "write" || job.steps?.some((step) => step.uses?.startsWith("actions/deploy-pages@"));
    assert.equal(Boolean(deploys), name === "deploy", name);
  }
});
