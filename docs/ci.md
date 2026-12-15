# CI (v5)

How CI verifies changes on the v5 workspace (`pnpm`, Node `24.22.3`).

## Triggers and pipeline

`.github/workflows/ci.yml` runs on every `push` (all branches and tags), every `pull_request`, and `workflow_dispatch`:

- `check`: `pnpm install --frozen-lockfile`, `pnpm run validate`, `pnpm run check`, `pnpm test`, `pnpm --filter @j3w1/ui typecheck`, and `pnpm --filter @j3w1/ui test`.
- `pack` (needs `check`): `pnpm --filter @j3w1/ui build`, `REQUIRE_UI_DIST=1 node --test tests/density-default.test.js`, and `pnpm run ui:pack` (uploads the packed tarball and `release.json`).
- `clean-install-proof` (needs `pack`): installs Chromium through `./.github/actions/playwright` and runs `node scripts/verify-clean-install.mjs`, which checks the tarball contract (including `dist/index.d.ts`, `dist/styles.css`, and `dist/tokens.css`), installs the tarball into a fresh temp Vite + Vue 3.5 + TypeScript app outside the workspace, runs `vue-tsc --noEmit` with `skipLibCheck: false`, runs `vite build`, mounts the built app in headless Chromium with its CSS loaded and verifies a real click interaction, and checks the optional `@j3w1/ui/code` fallback without Shiki.
- `ui-browser` (needs `check`): installs Chromium through `./.github/actions/playwright` and runs both `pnpm run test:browser:ui` (`packages/ui/tests/browser/ui.spec.mjs`, axe + focus ring + keyboard + forced-colors) and `pnpm run test:browser:ports` (`playwright.ui.config.mjs`: `tests/browser/windows-markdown.spec.js` and `tests/browser/windows-search.spec.js`).
- Windows port jobs (4 jobs on `windows-latest`): `windows-port`, `windows-lockscreen`, `windows-install`, and `windows-native` (using `scripts/ci/prepare-windows-compiler.ps1`).
- `release-gate`: the required gate job, requiring `check`, `pack`, `clean-install-proof`, `ui-browser`, `windows-port`, `windows-lockscreen`, `windows-install`, and `windows-native`.
- `release`: runs only on `v*` tag pushes after `pack`, `clean-install-proof`, and `release-gate` succeed (`contents: write` is confined to this job; no draft releases).
- `telegram-gate` / `telegram`: opt-in, main-only Telegram Cloud Theme publication after `release-gate`.
- `dependabot-refresh`: informational-only patch proposal on Dependabot PRs; never gates `release-gate`.

## Local check selection

Inspect which proofs a change needs with:

```sh
node scripts/ci/select.mjs --event pull_request --base origin/v5 --head HEAD
```

`scripts/ci/proofs.json` maps changed paths to v5 proofs (`sources`, `unit`, `unit-install`, `unit-install-windows`, `ui`, `pack`, `clean-install-proof`, `ui-browser`). Unclaimed paths and control files (`CONTROLS` in `scripts/ci/select.mjs`) select all v5 proofs.

Run the full v5 local suite with `pnpm run test:all`.

## Explicitly deferred 4.0 Astro site suites (until Job 4)

By branch decision, the old 4.0 Astro portal is not built or patched on `v5`; Job 4 replaces it. The following retained tests only consume the old 4.0 Astro site (`dist/`) and are explicitly excluded from `ci.yml`, `scripts/ci/proofs.json`, and `pnpm run test:all` until Job 4 replaces them:

- `tests/dist/*.test.js` (`base-paths.test.js`, `consistency.test.js`, `hex-swatches.test.js`, `payload.test.js`, `portal.test.js`, `private-material-dist.test.js`, `reference-hub.test.js`, `release-comparison.test.js`)
- Site-dependent root Playwright specs in `tests/browser/` (`choice-helper.spec.js`, `chrome-controls.spec.js`, `eligibility.spec.js`, `hex-swatches.spec.js`, `hover-popups.spec.js`, `page.spec.js`, `portal.spec.js`, `ports.spec.js`, `recipes.spec.js`, `reference-hub.spec.js`, `release-comparison.spec.js`, `spec-tables.spec.js`, `usage.spec.js`, `validation-recovery.spec.js`) and `tests/browser/components/*.spec.js`. (`choice-helper.spec.js`, `hover-popups.spec.js`, and `portal.spec.js` also referenced retired v4 `/theme/ui/enhance/*` subpaths.)

The shared browser fixtures (`tests/browser/evidence-fixture.mjs`, `tests/browser/verification.mjs`, `tests/browser/helpers.mjs`, `tests/browser/tokens.mjs`) remain active and clean of deleted package subpaths, and the two site-independent retained port browser specs (`tests/browser/windows-markdown.spec.js` and `tests/browser/windows-search.spec.js`) run in `ui-browser` and `pnpm run test:all` via `playwright.ui.config.mjs`.
