# Release process and SemVer policy (`@j3w1/ui` and `j3w1/theme`)

The theme specification (`theme.json`) and `@j3w1/ui` (`packages/ui/package.json`)
share one version number (for example, `5.0.0` for tag `v5.0.0`). Every public
change carries a changeset under `.changeset/`. Because Changesets versions
`packages/ui/package.json` only, the release PR must also set the same version in
`theme.json`, the root `package.json`, `VERSION` in `packages/ui/src/index.ts` and
`themeVersion` in every `ports/*/port.json`, and run `node scripts/generate.mjs --release`, which
also writes every export into `exports/digests.json` (other commits list only
`exports/tokens.resolved.json`, so branches do not conflict on it); the
`release` job refuses a tag without that full ledger. After the release PR
takes in its target branch again, rerun `node scripts/generate.mjs --release`:
git can merge an export change next to the full ledger without a conflict, and
the ledger is then stale. After a release, the first PR that changes an export
returns to the short ledger with `pnpm run generate`. Live publication refuses
to proceed if `theme.json`, the packed `package.json`, `release.json`, and the
`v*` tag do not all match, or if the tagged commit is not reachable from
`origin/main`.

## SemVer boundaries

| Surface | Patch (`x.y.Z`) | Minor (`x.Y.0`) | Major (`X.0.0`) |
| --- | --- | --- | --- |
| **Vue component API** (`@j3w1/ui`, `@j3w1/ui/code`, `@j3w1/ui/documents`, `@j3w1/ui/docs`, `@j3w1/ui/docs/vitepress`, `@j3w1/ui/docs/vitepress-config`) | Bug fixes, accessibility fixes, visual parity fixes within existing rules, internal refactors | New components, new optional props/slots/events, new optional entry points | Removing/renaming components, props, slots, events, or entry points; narrowing prop types; changing default behaviour incompatibly |
| **Design tokens & CSS** (`tokens/`, `@j3w1/ui/styles.css`, `@j3w1/ui/tokens.css`, `exports/tokens.*`) | Documentation, contrast/evidence fixes, exact rounding fixes that preserve visual intent | New approved roles or profiles; additive CSS custom properties | Removing/renaming approved roles or CSS custom properties; breaking changes to focus, selection, density, or contrast rules |
| **CLI** (`j3w1-ui` init / kit / check) | Bug fixes, improved diagnostics, non-breaking output clarifications | New subcommands, new optional flags, new check rules that are opt-in | Removing/renaming subcommands or flags; breaking exit-code or output-schema changes |
| **App themes** (`ports/`) | Colours, pictures, text, fonts and fixes for an existing app theme | A new app theme | Removing or renaming an app theme |

**Release cadence and version rules (agreed Jan 2):**

- **At most one release a week**, except for a fault that breaks real use (which
  ships immediately as a patch). Send **one release card a week** listing
  everything waiting to go out.
- **Patch (`x.y.Z`):** fixes and small look changes.
- **Minor (`x.Y.0`):** a new component or ability.
- **Major (`X.0.0`):** a planned redesign, or removals/renames that break apps.
- The package and app themes share one release version. Existing tags stay in
  place.

**One-off owner exception (`5.8.0`):** `5.8.0` keeps its minor version number
although it removes `J3DateRangePicker` (replaced by `<J3DatePicker range />`,
explicitly named in `docs/release-notes/v5.8.0.md`), per owner approval
(`oq-4de790067a1a62809661964a`, "Yes, release 5.8", and owner confirmation on
Jan 2). The SemVer rule above stays unchanged for all other releases.

## Distribution (A37)

- A `v*` tag starts three jobs in `.github/workflows/ci.yml` after `pack`,
  `clean-install-proof` and `release-gate` succeed on the tagged commit: `release`
  makes the GitHub release, then `deploy` puts the site online and `npm` publishes
  `@j3w1/ui` publicly to **npm**. The site and npm do not wait for each other.
- Build once, pack once: `pack` builds and packs one `.tgz` and writes
  `.cache/packages/release.json` (name, version, file, integrity, `sha256`,
  bytes, notices). `clean-install-proof` verifies that exact `.tgz` through a
  registry install, and `release` verifies the `sha256` before attaching the exact
  same `.tgz` to the GitHub release. `npm` takes it from there, verifies it again
  and publishes that file.
- **npm can come later:** `npm` runs only while the repository variable
  `NPM_PUBLISH` is `enabled`. Until then `release` ends with a warning and the next
  command, and people can install the `.tgz` named in the release notes. When the
  `npm` environment is ready, set the variable and run
  `gh workflow run ci.yml --ref v<version> -f npm=true`. The tag's whole CI runs
  again, then the released file goes to npm. The same command retries a failed
  publish. On a branch, or without the variable, the run fails at its first job.
- **Trusted publishing:** `npm` runs in the GitHub `npm` environment
  (restricted to `v*` tags) with `id-token: write` (granted to `npm`, and to
  `deploy` for GitHub Pages)
  and publishes with `npm publish --provenance --access public`.
- **First-publish bootstrap token (first publish only):** npm trusted publishing
  requires the package to exist on npm before an OIDC publisher can be bound to
  it. For the very first publish only, the owner places a short-lived (7-day)
  granular publish token in the `npm` environment secret `NPM_BOOTSTRAP_TOKEN` and
  deletes it right after the publish. No secret is stored in the repository.
- **Bind the trusted publisher on the day of the second publish.** A new one that has
  not published within 2 days expires; then delete it and create it again. Enter
  repository `j3w1/theme`, workflow `ci.yml`, environment `npm`, and allow
  `npm publish`: by default npm allows only `npm stage publish`
  ([npm's guide](https://docs.npmjs.com/trusted-publishers)).
- **Dry-run:** `vars.NPM_PUBLISH_DRY_RUN == 'true'` (or running
  `node scripts/ci/release-dry-run.mjs --dry-run`) verifies the single pack,
  digest, notices (`LICENSE.md`, `THIRD-PARTY-NOTICES.md`), and publish command
  without publishing to npm or creating a GitHub release.
- **Release notes:** `docs/release-notes/v<version>.md` is required for every release;
  `scripts/ci/release-dry-run.mjs` and the `release` job refuse a release without it.
  The file starts with `## What's new` in plain words (what changed, any trade-offs,
  and how to update) and stands at the top of the GitHub release page above the web
  package install snippet and GitHub's generated list of changes.

## Site deploy

- `release-dry-run` builds the docs site once per run, checks it and packs it as
  `site-<version>.tar.gz`. `release` attaches that file to the GitHub release, and
  `deploy` publishes it, so the site and the package come from one tested commit.
- `deploy` puts the packed sites of all releases together: the newest stable
  release at `/theme/`, each one at `/theme/v/<version>/`. A release without a site
  file is left out; while no stable release has one, the newest prerelease is at
  `/theme/`.
- The version menu of every release reads `/theme/versions.json` when it opens, so
  an older release also lists the later ones.
- Set `NPM_PUBLISH_DRY_RUN` and `NPM_PUBLISH` as repository variables, not in the `npm`
  environment: jobs outside it read them too. The dry run stops all three jobs' output.
- To deploy again, rerun the failed `deploy` job of the tag. It changes no release.

## GitHub settings before the first tag (j3w1 only)

Both are under <https://github.com/j3w1/theme/settings/environments>. The first is
needed before the tag: without it GitHub refuses `deploy`. The second can wait. Do it
before `NPM_PUBLISH` is `enabled`, because GitHub otherwise creates `npm` by itself with
no limit to tags.

1. **`github-pages`:** open it. Under "Deployment branches and tags" choose "Add
   deployment branch or tag rule", ref type "Tag", name pattern `v*`, "Add rule".
2. **`npm`:** "New environment", name `npm`, "Configure environment". Under
   "Deployment branches and tags" choose "Selected branches and tags", then "Add
   deployment branch or tag rule", ref type "Tag", name pattern `v*`, "Add rule".
   For the first publish only, add the environment secret `NPM_BOOTSTRAP_TOKEN`. Then
   set the repository variable `NPM_PUBLISH` to `enabled` under
   <https://github.com/j3w1/theme/settings/variables/actions>.

## Pre-tag release gates (A61)

Before tagging `v5.0.0`, the release operator verifies the A61 gates, the
A173 size budgets and the full digest ledger, and the tag-only `release`
workflow repeats the ledger check before publication:

- **Enforced in CI (`release-gate` on every `v*` tag, A173):** the site's
  stylesheet, script and total size budgets must be gates. Set each limit to the measured size
  plus 10%, rounded up to the next KiB: the `gzipBytes` limits in
  `SPEED_BUDGETS` (`site/lib/seo.mjs`) from `site-speed.mjs --budgets`, and the
  transfer limits there and in `lighthouserc.json` from `--measure`. Raw sizes
  have no limit; never set a transfer limit from one (A176). The tag is refused while `lighthouserc.json` has a `warn` or
  `reportOnlySizes` is not empty. `node scripts/site-speed.mjs --budgets` prints each size
  and its change from `site/speed-sizes.json`; `--record` updates that file.
- **Pre-tag operator requirement, repeated in the `release` job:**
  `node scripts/generate.mjs --check --release --only=digests` passes on the
  merged commit to be tagged. Ordinary checks accept the short ledger, so they
  do not report a missing full one.
- **Enforced in CI (retired values):** `scripts/ci/release-dry-run.mjs` scans the
  packed package on every run, and `tests/site-agent-files.test.js` scans the
  built site, for the colours, names and files in
  `scripts/lib/retired-values.json` and for private material. The package may
  have at most 2 MiB. An exception names one file, its values and a reason, and
  fails when it matches nothing any more. `exports/` and the ports are reported
  on every run. The `release` job, which passes `--tag`, fails on any hit there
  and on any exception that names an end (`until`), also in a dry run.
- **Pre-tag operator requirement:** the release-candidate site quality job
  (`#368`, core suite + whole-page checks) has passed on the
  release-candidate build.

Start the job on the release candidate with
`gh workflow run rc-site-quality.yml --repo j3w1/theme --ref main`. The RC
workflow uploads verified JSON reports (`rc-site-quality-summary.json`,
`core-suite-report.json`, `dropped-mockup-checks.json`). The summary lists, per
check, the routes where it found nothing to test (`notExercised`); read it
before sign-off.

## Release day, step by step

Written for 5.0.0; later releases change the number. Every step needs the one before it.

1. **Refresh the Orca plugin listing assets and catalog before merging the release PR.**
   When the Orca theme, bundled font, or plugin listing changes, renew its source assets before regenerating:
   - **Pictures:** keep the square icon (`>=128x128`, `<=256 KB`), cover (`1600x1000`, `<=1 MB`), and 3–4 real 16:10 screenshots (`>=1280x800`, `<=1.5 MB` each, `<=8 MB` total) under `ports/orca/src/images/`. Recapture screenshots only from a real Orca desktop app in a separate test profile against a made-up demo project with no private names, paths, chats, or accounts.
     Keep every agent CLI stopped in the Orca test copy.
   - **Font:** when the upstream TTFs in `fonts/hack-nerd-font/ttf/` change, regenerate all Hack Nerd Font WOFF2 files (including `fonts/hack-nerd-font/woff2-full/`) with `uv run --with 'fonttools[woff]' python3 scripts/build-hack-woff2.py`, update `fonts/manifest.json` and `fonts/SHA256SUMS`, and verify byte-for-byte reproducibility with `uv run --with 'fonttools[woff]' python3 scripts/build-hack-woff2.py --check` before committing (hosted CI verifies `fonts/SHA256SUMS` and `fonts/manifest.json` parity).
   - **Description and metadata:** review the Orca plugin description in the same release change and update the listing description, `alt`/`caption` text, and `engines.orca` minimum version in `scripts/lib/orca-port.mjs` so `ports/orca/dist/orca-plugin.json` and `orca-catalog.json` stay in sync from one source.
   - **Release notes:** write `docs/release-notes/v<version>.md` starting with `## What's new` in plain words (changes, trade-offs, how to update); `release-dry-run` and `release` refuse a release without it.

   Commit the bumped version and regenerated files (`node scripts/generate.mjs --release`)
   on the release PR branch, then run `node ports/orca/package.mjs --write`.
   The script pins the root `orca-catalog.json` to the commit containing this
   version of `ports/orca/dist`. The catalog uses `main` with that source path
   so Orca's community directory can discover the plugin from the tagged release.

   Commit the updated `orca-catalog.json` on the release PR branch. After release approval,
   review and green checks, merge the release PR so the catalog's new release
   commit is reachable from `main` before pushing the tag.
2. **Merge the release PR** into `main` after its review and a green `release-gate`, and wait for the green CI of
   that merge commit on `main`. The date in `CHANGELOG.md` is the day of the tag. The docs site `/changelog/` page and
   `exports/ui/pages.json` read every release after `5.0.0` from `CHANGELOG.md` automatically, so run
   `node scripts/generate.mjs --release` after updating `CHANGELOG.md`. #368 has passed, the README pictures
   (#566) are in, and no exception waits for an open issue.
3. **Check the ledger, then tag that commit.** The `release` job refuses a short `exports/digests.json`, and by then the
   tag cannot move. If anything that changes an export was merged after the release PR, first merge one more pull request
   with a fresh `node scripts/generate.mjs --release`. Only the tag publishes:

   ```sh
   git fetch origin main
   git switch --detach origin/main
   git log -1 --format='%H %s'               # must be the merge commit of step 2
   node scripts/generate.mjs --check --release --only=digests   # must pass
   git tag v5.0.0 <that commit>
   git push origin v5.0.0
   ```

4. **Watch the tag's CI run:** `gh run list --branch v5.0.0 --limit 1`. The whole suite runs first, then `release`, then
   `deploy`. `npm` is skipped while `NPM_PUBLISH` is not `enabled`, and `release` says so in a warning. When a job fails for
   an outside reason, rerun it with `gh run rerun <run> --failed`. A fault in the code needs a new patch version, because
   a tag never moves.
5. **Look at the result:** `gh release view v5.0.0` lists the `.tgz`, `release.json` and `site-5.0.0.tar.gz`. Open
   <https://j3w1.github.io/theme/>, <https://j3w1.github.io/theme/v/5.0.0/>, <https://j3w1.github.io/theme/versions.json>
   and <https://j3w1.github.io/theme/llms.txt>. If the site is broken, see "Rolling back".
6. **Record the release in a pull request into `main`:** set `release` in `theme.json` to the tag and its commit, change the same two
   values in `tests/obsidian-port.test.js`, and run `pnpm run generate`. The install commands in the app theme guides then
   point to 5.0.0.
7. **Set the About texts** of the next section.
8. **npm, when j3w1 has added the token:** set `NPM_PUBLISH` to `enabled` and run
   `gh workflow run ci.yml --ref v5.0.0 -f npm=true`. Wait until its `npm` job is green, then
   delete the token.

## Staged GitHub repository About (A13, applied at 5.0.0 release only)

- **Description:** `Compact black-and-red UI kit for Vue 3.5: @j3w1/ui components, design tokens and app themes, with docs built for AI agents.`
- **Website:** `https://j3w1.github.io/theme/`
- **Topics:** `vue`, `vue3`, `ui-kit`, `component-library`, `design-system`,
  `design-tokens`, `dark-theme`, `typescript`, `css`, `npm-package`,
  `ai-agents`, `llms-txt`, `color-scheme`, `terminal-theme`

## Rolling back

Never move or delete a tag. The normal way back is a corrected patch release: its
site takes the root, and npm's `latest` moves to it. While that is made:

- **The site, when an earlier release has a site file:** hide the bad release with
  `gh release edit v<bad> --draft`, then run the `deploy` job of the earlier tag again:
  `gh run list --workflow ci.yml --branch v<earlier> --event push --limit 1` shows its run,
  `gh run view <run> --json jobs -q '.jobs[]|select(.name=="deploy").databaseId'`
  the id of the job, and `gh run rerun --job <id>` starts it.
  `deploy` leaves drafts out, so the earlier release is at the root again. The bad
  release's `.tgz` address stops working too. Do not run the bad tag's own CI again:
  it would publish the draft.
- **npm:** do not unpublish. Run
  `npm deprecate @j3w1/ui@<bad> "<what is wrong>"` and name the good version in it once
  there is one. If an earlier version is there, also run
  `npm dist-tag add @j3w1/ui@<earlier> latest`.

GitHub repeats a run only within 30 days of its start: an earlier release older than
that needs a corrected release instead.
