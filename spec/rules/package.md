# Package and CI

## pkg.shape

**Rule:** `@j3w1/ui` 5.0.0 is a pnpm workspace package: Vue 3.5 + TypeScript single-file components, one
`styles.css` imported once (tokens + component CSS), Vue `^3.5` as a peer, public and MIT. The package's built
output (`packages/ui/dist`) never lives in git; the `pack` job builds it once. Optional subpaths:
`@j3w1/ui/code` (Shiki peer), `@j3w1/ui/documents` (pdf.js peer), `@j3w1/ui/docs` (no extra peer), and
`@j3w1/ui/docs/vitepress` with `@j3w1/ui/docs/vitepress-config` (VitePress peer);
`@j3w1/ui/tokens.css` holds the tokens alone.

**Why:** one import gives an app the whole look, and nobody edits a build by hand.

**Do / Don't:** Do import `styles.css` once. Don't commit `packages/ui/dist`.

**Check:** the `pack` job, `tests/package-modules.test.js`.

## pkg.deps

**Rule:** The core has no runtime dependency; Vue is its only required peer. Shiki is an optional peer of the
code subpath and pdf.js of the documents subpath; each loads only when it is used. The barcode encoder is part
of the kit. Behaviours such as roving focus, popups and the date grid are built in.

**Why:** a theme kit should not pull a dependency tree into every app.

**Do / Don't:** Do write small behaviours in the kit. Don't add a utility library.

**Check:** `tests/package-modules.test.js`, `ui/exports.test.ts`.

## pkg.distribution

**Rule:** Each version is published once from merged main to npm as `@j3w1/ui`, by trusted publishing with
provenance (the very first publish uses a short-lived token); the GitHub Release carries the same `.tgz`, and
its digest is checked before publishing. Apps install the pinned version (`pnpm add @j3w1/ui@<version>`) and
commit the lockfile. A clean-install proof runs outside the workspace.

**Why:** pinned, immutable versions that anyone can install and verify.

**Do / Don't:** Do pin the version. Don't install from a branch.

**Check:** the `clean-install-proof` and `release-dry-run` jobs.

## pkg.cli

**Rule:** The `j3w1-ui` CLI has `init` (adds the pinned package, imports `styles.css` once, writes the
AGENTS.md section and says where the font installers are; it shows its plan first and writes with `--apply`)
and `check` (finds native controls, colours outside the palette, private copies of core component styles, and
warns about hard-coded durations, in `.vue` and `.css` files). There is no copy mode.

**Why:** one command to start right and one to stay right.

**Do / Don't:** Do run `check` in app CI. Don't copy component sources into an app.

**Check:** `tests/ui-cli-init.test.js`, `tests/ui-cli-check.test.js`.

## pkg.budgets

**Rule:** Byte sizes are measured from the packed tarball with pinned gzip settings. Three sizes are gates: a
single named import for each component, all modules of the core together, and `styles.css`. Vue and the optional
peers do not count; the docs kit's components have sizes of their own.

**Why:** compact applies to bytes too.

**Do / Don't:** Do measure the tarball. Don't measure the source.

**Check:** `tests/bundle-budget.test.js`, `tests/package-modules.test.js`, `scripts/verify-package-modules.mjs`,
`scripts/verify-clean-install.mjs`.

## ci.fast-lane

**Rule:** CI tests only the selected major release: the Vue package, tokens, generators, app themes, docs and
the release. Tests for removed code are deleted. Pull requests run a fast lane with caching; port jobs follow
`platform.app-themes`; tags run every port job and then publish. Tests and checks run on hosted CI, never on a
shared development machine.

**Why:** every pull request should finish in minutes.

**Do / Don't:** Do filter port jobs by path. Don't keep tests for removed code.

**Check:** `tests/ci-select.test.js`, `tests/ci-workflow.test.js`.
