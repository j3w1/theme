# CI

The [workflow](../.github/workflows/ci.yml) runs on pushes to `main`,
pushes of `v*` tags, pull requests, nightly schedule (`0 19 * * *` UTC / 03:00 China time)
and manual dispatch (D-107).
The [measurements](ci-measurements.md) explain the 180-second median target
for docs and component PRs. The [full matrix audit](ci-measurements.md#full-matrix-test-audit)
also includes the Windows and port jobs.

## What runs

`select`, `check` and `pack` start together; `release-gate` still requires `check`, `pack` and every selected job to succeed. Jobs that install dependencies use
Node 24.22.3 and `pnpm install --frozen-lockfile`. The six Linux shards
run whole root test files in parallel jobs. Each selected shard needs `select` (`linux-core` also downloads the built package and site from `pack`). The four Windows jobs need `select`.

| Job | When | What it checks |
| --- | --- | --- |
| `select` | Always | Compute port IDs and required jobs from the Git diff using Node alone |
| `check` | Always | Regenerate ports and all outputs (which validates all sources including private-material rules), reject tracked and untracked drift, and run UI typecheck and Vitest in parallel |
| `linux-core` | Pull requests, nightly, manual, tags | Two parallel shards of whole files, each with its own 15-minute limit. `release-gate` needs both. Download the built `@j3w1/ui` and docs site from `pack` for read-only site tests, then run the remaining root tests including CI, private material, components, forms, styling and new unassigned files (excluding `tests/css-prefix.test.js` and `tests/density-default.test.js`, which run once in `pack`, and `tests/windows-port.test.js`, which runs on native `windows-latest`). Shard 1 runs the files named in `CORE_FIRST_SHARD` (`scripts/ci/shards.mjs`), shard 2 all others |
| `linux-exports` | Always | Exports, tokens, token digests, usage, manifest, contrast, eligibility and references |
| `linux-ports` | Any port (not `main` push) | Shared port tests and install guides plus each selected ChatGPT, Obsidian and Telegram suite |
| `linux-host` | Claude Code, Codex or Orca | Shared host installation and agent colors |
| `linux-orca` | Orca | Orca installation and theme |
| `linux-windows` | Windows | Windows files except `tests/windows-port.test.js` (which runs on native `windows-latest` in `windows-port` and `windows-lockscreen`) |
| `pack` | Always | Build `@j3w1/ui`, run `tests/density-default.test.js` and `tests/css-prefix.test.js` with `REQUIRE_UI_DIST=1`, run `pnpm run ui:pack`, build the docs site once, and upload the tarball, `release.json`, `ui-dist` and `site-dist` |
| `clean-install-proof` | Package/packaging PRs, nightly, manual, tags (after `select` and `pack`) | Install Chromium, download `ui-package-tarball` and run `node scripts/verify-clean-install.mjs` outside the workspace in a fresh Vue/Vite app (installing `@j3w1/ui` through a local registry). On pull requests (`J3W1_STRICT_BUDGET=0`), per-component single-import gzip budgets report deltas and fail only above a coarse ceiling (+20 % or +4 KiB); release tags, nightly and manual runs enforce exact budgets (`J3W1_STRICT_BUDGET=1`). Then run `node scripts/verify-ssr-consumers.mjs` (production Nuxt + VitePress SSR and hydration on pull requests with `SSR_PROOF_DEV=0`; production + development on tags, nightly and manual runs with `SSR_PROOF_DEV=1`). A new component needs an entry in `scripts/ssr-consumers-entries.mjs` |
| `release-dry-run` | Release/CI control PRs, nightly, manual, tags (after `select` and `pack`) | Read-only dry run (`node scripts/ci/release-dry-run.mjs --dry-run`) verifying one pack, digest, and notices with no publish, environment, or secrets. It downloads the built docs site from `pack`, runs `scripts/site-check.mjs` on it (links and anchors, outside hosts, `data:` links, script paths, ids, `.nojekyll`), packs it with `scripts/ci/site-release.mjs --pack` and assembles it as `deploy` does |
| `ui-browser` | UI/token PRs, nightly, manual, tags (after `select`) | Four duration-balanced parallel Playwright shards (`scripts/ci/ui-shards.mjs`), each with its own 15-minute limit. `release-gate` needs all of them. On pull requests (`PW_NARROW=responsive`), the phone-size `narrow` project runs only responsive/touch specs (`RESPONSIVE_NARROW_SPECS`); release tags, nightly and manual runs (`PW_NARROW=all`) run every spec in both `desktop` and `narrow` |
| `docs-browser` | Site/UI/docs/token/Windows PRs, nightly, manual, tags (after `select` and `pack`) | Downloads `ui-dist` and `site-dist` from `pack` in the pinned Playwright image: on pull requests runs only the `browser` suite (`pnpm run test:browser:ports`); on release tags, nightly and manual runs executes both `lighthouse` (`node scripts/site-lighthouse.mjs`, uploading `.cache/lhci/`) and `browser` in parallel |
| `windows-port` | Native Windows group selected | Run `tests/windows-port.test.js` serially excluding names matching `lock-screen` |
| `windows-lockscreen` | Native Windows group selected | Run the complementary `lock-screen` subset serially |
| `windows-install` | Native Windows group selected | Run Windows install, font, compatibility and setup tests serially |
| `windows-native` | Native Windows group selected | Prepare the pinned compiler with `scripts/ci/prepare-windows-compiler.ps1` and run `tests/windows-native.test.js` with `J3W1_WINDHAWK_ROOT` pointing at that toolchain |

## Tiered coverage map (D-107)

Every check still runs in full on every `v*` release tag, nightly schedule (`0 19 * * *` UTC), and `workflow_dispatch`. Nothing ships unchecked.

| Check | Pull request | Push to `main` | Nightly (`schedule`) & `workflow_dispatch` | `v*` release tag |
| --- | --- | --- | --- | --- |
| `select`, `check`, `pack`, `linux-exports` | Always | Always | Always | Always |
| `linux-core` | Always | Skipped (ran on PR) | Always | Always |
| `ui-browser` (`desktop`) | Only when UI/token/importer paths change | Skipped | Always | Always |
| `ui-browser` (`narrow` 360 px) | Only `RESPONSIVE_NARROW_SPECS` when `ui-browser` runs | Skipped | All 120 specs | All 120 specs |
| `scroll-memory-*` timers | Shortened retry window (`__J3_SCROLL_RETRY_MS__=120`–`250`) + 1 real-clock 1500 ms smoke test | Skipped | Same | Same |
| `docs-browser` (`browser`) | Only when site/UI/docs/token/Windows paths change | Skipped | Always | Always |
| `docs-browser` (`lighthouse`) | Skipped | Skipped | Always | Always |
| `clean-install-proof` (prod SSR + clean install) | Only when package/packaging paths change | Skipped | Always | Always |
| `clean-install-proof` (dev-mode SSR) | Skipped (`SSR_PROOF_DEV=0`) | Skipped | Always (`SSR_PROOF_DEV=1`) | Always (`SSR_PROOF_DEV=1`) |
| Per-component single-import gzip budgets | Report delta + fail only above coarse ceiling (+20 % / +4 KiB) | Skipped | Strict exact budget | Strict exact budget |
| `release-dry-run` | Only on CI control / release-script / release-notes changes | Skipped | Always | Always |
| Port & native Windows jobs (`windows-port`, `windows-lockscreen`, `windows-install`, `windows-native`) | Only when matching port / Windows / shared paths change | Skipped | Always | Always |

## Selection and gate

Pull requests compare the merge base with the PR head. Pushes compare the
before and after commits directly. Both sides of renames and deleted paths
count. The selector takes the union over all paths. Docs and UI changes
stay on core. Port files select their owner, with Orca also selected for
Claude Code and Codex host maps. Dedicated generators follow their ports.
Shared setup, host-install code, tokens, shared generators and CI controls
select every port. Changes to the contrast source or report select Telegram
because its suite checks the report for peer-name contrast. Kit-only and
docs-site inputs stay on core only when no port suite reads them; a test in
`tests/ci-select.test.js` follows those suites' imports to prove it. See the [input table](ci-measurements.md#selection-inputs)
for schema, tooling and test edges.

Generated documentation in `exports/token-tables/` and `exports/ui/` stays
on core, as do root tests owned by `linux-core`, `linux-exports` or `pack`
(`scripts/ci/shards.mjs`). Changes to `scripts/generate.mjs`, `scripts/lib/exports.mjs` or
`scripts/lib/generators.mjs` select every Linux shard. Native Windows jobs
run only when Windows inputs, shared/control inputs, unknown inputs,
incomplete history, manual runs or tag pushes are selected — non-Windows port
changes stay on Linux.
Shared test files run in full, including cross-port cases. The two short
Windows CSS browser specs run in `docs-browser` whenever `docs-browser` is
selected (site, UI, docs, token, Windows, nightly, manual and tag runs).

`pack` builds `@j3w1/ui` and the docs site once and shares them via artifacts
with `linux-core`, `docs-browser` and `release-dry-run`. Lighthouse and the
browser tests use those same files in parallel. The speed test makes a
separate copy for its broken-navigation case. After the `site-speed` project
finishes its measurements, the docs shell, CSS comparison, link, Windows CSS
and RC quality checks run in parallel. The shared site helper rejects an
incomplete `J3W1_SITE_DIST` and only cleans up builds it created.

`check` verifies that regeneration matches the clean checkout before
`release-gate` can pass. Downstream jobs run in parallel on the same revision.

`release-gate` is the single result to require in repository settings. Only
the cumulative pull request comparison publishes that check name. Pushes,
tags, nightly (`schedule`) and manual runs use `release-gate (non-PR)` and run the same gate code.
Its `always()` job reconstructs the job list from the selected ports and the
native Windows flag,
checks it against the selector output and expects a result for every job.
Only an explicitly unselected job may report skipped. Failures, cancellations,
missing results, malformed outputs and unexpected skips fail the gate.

Runs for the same PR share a concurrency group by PR ref, so a new run
supersedes the old one. Every other run has a unique concurrency group per
run and attempt, including every tag run. The pnpm store key includes OS, architecture,
runner image, Node, pnpm and dependency file hashes, shared across jobs.
Only jobs that inspect git history or tags (`select`, `linux-core`, `linux-ports`, `linux-host`,
`linux-orca`, `dependabot-refresh`, `release`, `npm`, `telegram-gate`,
`telegram`) use `fetch-depth: 0`; all other jobs use shallow checkout.
No fallback keys, generated bytes or browser caches are used. `ui-browser` and
`docs-browser` also cache Ubuntu's Noto Sans CJK package under a fixed key;
the mirror is asked only when the copy is missing or its checksum is wrong. The clean
consumer receives the tarball from the same run via artifact.

## Conditional jobs

None of these jobs contributes to the gate.

- `release` runs only on `v*` tag pushes after `pack`, `clean-install-proof`
  and `release-gate` succeed. It verifies the packed `.tgz` digest from
  `release.json`, requires the full `exports/digests.json` ledger,
  and creates the GitHub release with that exact `.tgz`,
  `release.json` and the packed site. Only this job has write access to `contents`.
  See `docs/release.md`.
- `npm` takes the `.tgz` from the GitHub release, verifies it again and publishes it
  via trusted publishing (`id-token: write`, `--provenance --access public`), in the
  `npm` GitHub environment and only with `vars.NPM_PUBLISH == 'enabled'`. It runs on a
  `v*` tag push after `release`, or on a run started by hand on the tag with
  `npm=true`. `select` fails such a run at once when it could not publish.
- `deploy` runs only on `v*` tag pushes after `release` succeeds, in the
  `github-pages` environment, and never when `vars.NPM_PUBLISH_DRY_RUN == 'true'`.
  It downloads the packed site of every published release, puts the newest one at
  `/theme/` and each one at `/theme/v/<version>/`, and deploys the result
  (`pages: write`, `id-token: write`). It builds nothing.
- `telegram-gate` runs on successful gated pushes to `main` with
  `vars.TELEGRAM_PUBLISH == 'enabled'`. It permits only the current tip and
  either a first deployment or changed `ports/telegram/dist` bytes relative to
  a previously deployed ancestor. Only `publish=true` starts `telegram`.
- `dependabot-refresh` examines the PR head for PRs authored by
  `dependabot[bot]`. Eligible pnpm changes can produce a patch artifact.
  The proposal is informational.

## Local inspection

Checks run on GitHub, never on the shared development host; see `AGENTS.md`,
The check loop. The commands in this section are for another computer.

```sh
node scripts/ci/select.mjs --event pull_request --base origin/main --head HEAD
```

The workflow uses the same selector. Its `ports` and `proofs` name the
selected IDs and required jobs. The `windows` flag covers all four native
Windows jobs. The registry in `scripts/ci/proofs.json`
records each command. The `conditional` list gives possible jobs by event
and ref. Runtime checks still decide publication and Dependabot eligibility.

To run a single shard after generation and a UI build, use
`REQUIRE_UI_DIST=1 node scripts/ci/shards.mjs linux-core` with its job name.
Add `1/2` or `2/2` for one half of `linux-core`; without it the whole job runs.
The local default selects all ports. Set `PORTS='["warp"]'` to reproduce a
Warp-only selection on `linux-ports`. Empty shards and shards with zero
passes fail. The file partition test compares full coverage to the root glob.
`pnpm test` still runs the complete root suite.

`pnpm run test:all` remains the defined whole-suite command in `package.json`
for the active Linux suites, while hosted CI (PR selection and
`workflow_dispatch`) runs those suites as separate jobs. The four native runner
jobs require `windows-latest`. Unit runs outside CI can skip platform-specific tests
or tests requiring PowerShell. Check the reported skip counts.

## Visual harness self-test

`tests/ci-visual.test.js` exercises the exact RGBA and geometry
comparison in [visual.mjs](../scripts/ci/visual.mjs). The synthetic Playwright
fixtures run hosted in `ui-browser`. They exercise only the harness. Activate
each ported check with its batch.

The desktop and narrow projects each render a reference and an independent
matching specimen. Deliberate one-pixel changes, shifted boxes, missing
elements, unmatched selectors and empty check lists must fail. Each selector
must identify exactly one visible box. Captures use the bundled Chromium
version, a checksum-verified Hack Nerd Font, fixed clock, locale, time zone,
dark scheme, scale and reduced motion. Fixtures receive fixed JSON data and
set `data-visual-ready="true"` after rendering. The harness waits for the
font, image decoding and two animation frames.

The hosted UI browser job pins the Playwright Ubuntu 24.04 image by digest
to lock system rendering libraries. Each capture records the image identity
when running there, plus the OS, browser, font, viewport, settings and data.
The test writes that fingerprint under `test-results/ui/` and the comparator
rejects mismatches before reading pixels. Update the image digest and Chromium
version together when upgrading Playwright.

## Root browser suites

The unit tests in `tests/site-*.test.js` build and check the VitePress site.
`tests/browser/site-links.spec.js` covers the 404 page and canonical section
links in a browser, with and without JavaScript.

Both active configs (`packages/ui/playwright.config.mjs` and
`playwright.ui.config.mjs`) use the list reporter. All active specs
import `tests/browser/evidence-fixture.mjs` and `tests/browser/verification.mjs`.
Neither active suite writes `test-results/evidence.json`.
