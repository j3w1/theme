# CI on v5

The [workflow](../.github/workflows/ci.yml) defines the current checks. See
[measurements and proposed routing](ci-measurements.md) for the design under
review and the [4.x inventory](ci-4x-inventory.md) for the deferred portal.

## What runs

Every branch or tag push, pull request and manual dispatch requires the same
eight jobs. Each uses Node 24.22.3 and `pnpm install --frozen-lockfile`.
Only pull requests cancel an in-progress run for the same workflow, event and
ref. The four Windows jobs start alongside `check`.

| Job | Needs | What it checks |
| --- | --- | --- |
| `check` | — | `pnpm run validate` including the private-material scan, `pnpm run check` for generated drift, `pnpm test` for root unit and Linux port tests, then UI typecheck and Vitest |
| `pack` | `check` | Build the UI package, run `tests/density-default.test.js` and `tests/css-prefix.test.js` with `REQUIRE_UI_DIST=1`, run `pnpm run ui:pack` and upload the tarball and `release.json` |
| `clean-install-proof` | `pack` | Install Chromium, download that artifact and run `node scripts/verify-clean-install.mjs` outside the workspace in a fresh Vue/Vite app. Check declarations with `vue-tsc --noEmit` and `skipLibCheck: false`, CSS, production build, a real click and the optional code entry without Shiki |
| `ui-browser` | `check` | Install Chromium and run `pnpm run test:browser:ui` for the Vue harness and `pnpm run test:browser:ports` for generated Markdown and Search CSS |
| `windows-port` | — | Run `tests/windows-port.test.js` serially excluding names matching `lock-screen` |
| `windows-lockscreen` | — | Run the complementary `lock-screen` subset serially |
| `windows-install` | — | Run Windows install, font, compatibility and setup tests serially |
| `windows-native` | — | Prepare the pinned compiler with `scripts/ci/prepare-windows-compiler.ps1` and run `tests/windows-native.test.js` with `J3W1_WINDHAWK_ROOT` pointing at that toolchain |

The required result is `release-gate`. Its `always()` job inspects all eight
results. A failed, cancelled or skipped prerequisite fails the gate, including
when an upstream failure kept a dependent job from starting.

## Conditional jobs

None of these jobs contributes to the gate.

- `release` creates a GitHub release on a `v*` tag push after `pack`,
  `clean-install-proof` and `release-gate` succeed. It uploads the verified
  tarball and release metadata. Only this job has write access to contents.
- `telegram-gate` runs on successful gated pushes to `main` with
  `vars.TELEGRAM_PUBLISH == 'enabled'`. It permits only the current tip and
  either a first deployment or changed `ports/telegram/dist` bytes relative to
  a previously deployed ancestor. Only `publish=true` starts `telegram`.
- `dependabot-refresh` examines the PR head for PRs authored by
  `dependabot[bot]`. Eligible pnpm changes can produce a patch artifact.
  The proposal is informational.

## Local inspection

```sh
node scripts/ci/select.mjs --event pull_request --base origin/v5 --head HEAD
```

The workflow never calls this selector. Its `proofs` list comes from
`scripts/ci/proofs.json` and mirrors the eight prerequisites even for a
docs-only PR. Control paths can add reasons. The `conditional` list shows
candidates by event and ref. For example, every PR lists `dependabot-refresh`.
A push without `--ref` or `GITHUB_REF` lists all push candidates. The CLI
cannot determine authorship, repository settings, deployment state or job
outcomes from a diff.

Run `pnpm run test:all` for the active Linux suites. The four native runner
jobs require `windows-latest`. Local runs can skip platform-specific tests
or tests requiring PowerShell. Check the reported skip counts.

## Deferred 4.0 Astro site suites

The v5 build packs the UI library. It does not build or deploy the old portal.
Until the portal is replaced, the workflow and
`pnpm run test:all` exclude the following suites.

- `tests/dist/*.test.js` (`base-paths.test.js`, `consistency.test.js`, `hex-swatches.test.js`, `payload.test.js`, `portal.test.js`, `private-material-dist.test.js`, `reference-hub.test.js`, `release-comparison.test.js`)
- Site-dependent root Playwright specs in `tests/browser/` (`choice-helper.spec.js`, `chrome-controls.spec.js`, `eligibility.spec.js`, `hex-swatches.spec.js`, `hover-popups.spec.js`, `page.spec.js`, `portal.spec.js`, `ports.spec.js`, `recipes.spec.js`, `reference-hub.spec.js`, `release-comparison.spec.js`, `spec-tables.spec.js`, `usage.spec.js`, `validation-recovery.spec.js`) and `tests/browser/components/*.spec.js`. (`choice-helper.spec.js`, `hover-popups.spec.js`, and `portal.spec.js` also reference retired v4 `/theme/ui/enhance/*` subpaths.)

Both active configs (`packages/ui/playwright.config.mjs` and
`playwright.ui.config.mjs`) use the list reporter. All three active specs
import `tests/browser/evidence-fixture.mjs` and `tests/browser/verification.mjs`.
The portal-only helpers `helpers.mjs` and `tokens.mjs` belong to the deferred
specs. Neither active suite writes `test-results/evidence.json`.
