# CI on v5

The [workflow](../.github/workflows/ci.yml) runs on pushes to `main` and
`v5`, pushes of `v*` tags, pull requests and manual dispatch. A topic branch
with a PR into `v5` gets a PR run when its head changes.
The [measurements](ci-measurements.md)
explain the 180 second median target for docs and component PRs. Hosted timing
of the new lane remains to be measured. See the [4.x inventory](ci-4x-inventory.md)
for the D2 site cutover.

## What runs

`select` and `check` start together. Jobs that install dependencies use
Node 24.22.3 and `pnpm install --frozen-lockfile`. The seven Linux shards
run whole root test files in parallel jobs. Each selected shard needs both
`select` and `check`. The four Windows jobs have the same prerequisites.

| Job | When | What it checks |
| --- | --- | --- |
| `select` | Always | Compute port IDs and required jobs from the Git diff using Node alone |
| `check` | Always | Regenerate ports and all outputs, reject tracked and untracked drift, validate including the private-material scan, run `pnpm run check`, UI typecheck and Vitest |
| `linux-core` | Always | Two parallel shards of whole files, each with its own 15-minute limit. `release-gate` needs both. Build `@j3w1/ui`, then the remaining root tests including CI, private material, components, forms, styling and new unassigned files. Shard 1 runs the files named in `CORE_FIRST_SHARD` (`scripts/ci/shards.mjs`), shard 2 all others |
| `linux-exports` | Always | Exports, tokens, token digests, usage, manifest, contrast, eligibility and references |
| `linux-ports` | Any port | Shared port tests and install guides plus each selected ChatGPT, Obsidian and Telegram suite |
| `linux-host` | Claude Code, Codex or Orca | Shared host installation and agent colors |
| `linux-orca` | Orca | Orca installation and theme |
| `linux-windows` | Windows | Windows files except the long generated port suite |
| `linux-windows-port` | Windows | All of `tests/windows-port.test.js` on Linux |
| `pack` | After `check` | Build the UI package, run `tests/density-default.test.js` and `tests/css-prefix.test.js` with `REQUIRE_UI_DIST=1`, run `pnpm run ui:pack` and upload the tarball and `release.json` |
| `clean-install-proof` | After `pack` | Install Chromium, download that artifact and run `node scripts/verify-clean-install.mjs` outside the workspace in a fresh Vue/Vite app (installing `@j3w1/ui` through a local registry). Check declarations with `vue-tsc --noEmit` and `skipLibCheck: false`, CSS, production build, a real click, notices, and the optional code entry without Shiki. Then build a two-page VitePress docs site from the same package and open it in Chromium. Then run `node scripts/verify-ssr-consumers.mjs`: build a Nuxt app and a VitePress site from the same tarball with every component in `exports/ui/components.json`, check the served HTML, and hydrate both in Chromium with no mismatch, Vue warning, console error or page error. A new component needs an entry in `scripts/ssr-consumers-entries.mjs` |
| `release-dry-run` | After `pack` | Read-only dry run (`node scripts/ci/release-dry-run.mjs --dry-run`) verifying one pack, digest, and notices on every push and PR with no publish, environment, or secrets. It also builds the docs site, runs `scripts/site-check.mjs` on it (links and anchors, outside hosts, `data:` links, script paths, ids, `.nojekyll`), packs it with `scripts/ci/site-release.mjs --pack` and assembles it as `deploy` does |
| `ui-browser` | After `check` | Three parallel Playwright shards, each with its own 15-minute limit. `release-gate` needs all of them. Use the pinned Playwright image and run `pnpm run test:browser:ui` (one shard per job) for the Vue harness and visual self-test |
| `docs-browser` | After `check` | In the same image and with the same fonts, build `@j3w1/ui` and run `pnpm run test:browser:ports`: generated Markdown and Search CSS, the site quality rules, the site speed checks, the docs shell and the site links. The last three each build the site. Its own 15-minute limit keeps a slow machine from stopping them behind a `ui-browser` shard |
| `windows-port` | Native Windows group selected | Run `tests/windows-port.test.js` serially excluding names matching `lock-screen` |
| `windows-lockscreen` | Native Windows group selected | Run the complementary `lock-screen` subset serially |
| `windows-install` | Native Windows group selected | Run Windows install, font, compatibility and setup tests serially |
| `windows-native` | Native Windows group selected | Prepare the pinned compiler with `scripts/ci/prepare-windows-compiler.ps1` and run `tests/windows-native.test.js` with `J3W1_WINDHAWK_ROOT` pointing at that toolchain |

## Selection and gate

Pushes to `v5` and pull requests from a batch branch named `theme5/batch-<number>` always run
everything, and `release-gate` refuses a narrower selection for them. Name a batch branch that way.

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
on core. Changes to `scripts/generate.mjs`, `scripts/lib/exports.mjs` or
`scripts/lib/generators.mjs` select every Linux shard. These generator
changes require the native Windows group when the same diff touches
`ports/` or Windows-specific inputs, or an input that requires the full
matrix. Other port selections continue to require all four native Windows
jobs. Unknown inputs, incomplete history, manual runs and tag pushes select
all nine ports and all four native Windows jobs.
Shared test files run in full, including cross-port cases. The two short
Windows CSS browser specs run in `docs-browser` on every change.
The regeneration step must match the clean checkout before digest checks
or port suites start. Downstream jobs check out that same revision.

`release-gate` is the single result to require in repository settings. Only
the cumulative pull request comparison publishes that check name. Pushes,
tags and manual runs use `release-gate (non-PR)` and run the same gate code.
Its `always()` job reconstructs the job list from the selected ports and the
native Windows flag,
checks it against the selector output and expects a result for every job.
Only an explicitly unselected job may report skipped. Failures, cancellations,
missing results, malformed outputs and unexpected skips fail the gate.

Runs for the same PR share a concurrency group by PR ref, so a new run
supersedes the old one. Every other run has a unique concurrency group per
run and attempt, including every tag run. The pnpm store key includes OS, architecture,
runner image, Node, pnpm, event, ref type, job and dependency file hashes.
No fallback keys, generated bytes or browser caches are used. `ui-browser`,
`docs-browser` and the parity workflow also cache Ubuntu's Noto Sans CJK package under a fixed key;
the mirror is asked only when the copy is missing or its checksum is wrong. The clean
consumer receives the tarball from the same run via artifact.

## Conditional jobs

None of these jobs contributes to the gate.

- `release` runs only on `v*` tag pushes after `pack`, `clean-install-proof`
  and `release-gate` succeed. It verifies the packed `.tgz` digest from
  `release.json`, requires the full `exports/digests.json` ledger and a clean parity
  allowances check, and creates the GitHub release with that exact `.tgz`,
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
node scripts/ci/select.mjs --event pull_request --base origin/v5 --head HEAD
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

## v1.38 parity tool

On the shared development host, run parity only through the hosted
`.github/workflows/parity.yml`. The commands below are for CI or another
computer.

`pnpm run ui:parity --v138 <docs-site-v1.38.html> --out <directory> --component <id>` compares one component
with the pinned v1.38 docs page, which it refuses unless the file's SHA-256 is
`84219155f71cec216df92aa094a9cbcc12388e34c9db8add71e6c23786dbdb10`. The repository does not hold that page;
instead, the hosted on-demand workflow [`.github/workflows/parity.yml`](../.github/workflows/parity.yml) (`ui-parity`,
`workflow_dispatch` only, never in `release-gate`) runs the P5 A48 raster-only matrix on GitHub Actions using the
same pinned Playwright Ubuntu 24.04 image as `ui-browser`, serially per component with one worker. Changes to
`.github/workflows/parity.yml` or `scripts/ci/hosted-parity.mjs` are selected as CI controls by `scripts/ci/select.mjs`
without making `ui-parity` a required check.

For `j3graph`, `j3documentgallery`, the five operations charts (`j3heatmap`, `j3funnel`, `j3gantt`,
`j3milestonetrack`, `j3uptimebar`), `j3chatrow` and `j3composer` only, the parity browser uses
`--disable-skia-runtime-opts` for both pages: the first two because their D-082 references were confirmed in runs that
used it, the others because their pins come from such runs (A170, A236). Every other component runs without it: the
switch also changes text pixels at DPR 1.25 and 1.5, which would break their pins. Only `j3chart`, `j3chatrow`,
`j3composer`, `j3sheetviewer` and `j3textviewer` use `--disable-partial-raster`, also for both pages: partial repaint moved the round
edges of the chat pair (A251, A253) and short lines at the sheet's frozen cells (A264) between runs, and drew the text
viewer's search icon in two forms (A256); the chart is drawn in full
for its donut ring (A478); the ring's soft edge still differs in three pictures, which are recorded. The arguments are recorded in
`environment.browserArgs`. The page compare and the site quality run use both switches for every page, on both sides: without
them icons and round edges changed between runs. Both also hide v1.38's page for a moment
and draw it anew once before the picture of each view, because the corners of a label in Chat came out in two forms; a page
whose scroll places, focus or boxes differ afterwards fails (A538). Our page is not drawn anew: its picture was the same
without, and Chromium then leaves out the row colours of our tables. SVG edges can still vary within a single browser process.

The site quality run repeats a view that misses only its pinned picture, in a fresh browser and at most three times in all
(A537). The pin stays one exact picture per side, and both must come out in the same attempt. Another size, box or value,
a view without a pin and a capture error fail at once. `repeatedViews` in the summary names each repeated view with the
count and the strongest channel of every attempt. A closing job adds up the six jobs: more than 10 repeated views in the
whole run fail it, and so does a missing report (a run limited to some groups needs only one).

An entry in `tests/page-allow/` names a heading that only v1.38 has as `v138-only:` with a hash of its part, because
v1.38's words are private. It matches that one heading only.

D-082 applies only to entries in `packages/ui/tests/parity/d082/captures.json`, keyed by component,
state and profile. The fixture stem joins those three names with underscores. Each `.rgba.gz` contains
the kit reference in row-major RGBA order. Each corresponding v1.38 PNG is a named reference crop
under `references/d082/`, covered by D-004. The list records the designated hosted run and the runs
used to calculate the limits. Missing or malformed fixtures fail the comparison, even at zero changed
pixels. The optional `replaces` field names the exact superseded pixel entry for that profile only.

The tool checks exact ruled value differences and the recorded geometry before accepting variation.
A156 requires every recorded A124 rect delta to match on the four affected graph profiles.
Other profiles require equal rects. Both pages supply the named SVG child bounds after placement.
A162 separately limits the two graph badge regions at width 412 and scale 2. The pointer case
allows one changed kit pixel and the touch case allows two, each at most one channel step. In the touch case
only, the two measured pixels beside the Working icon, (207,143) and (206,144), may differ by two steps.
The touch glyph retains its own count and channel limits. Changes outside both regions fail.
The report labels a successful comparison `svg-aa-bounded` and shows the count and maximum channel
delta per side along with the runner class. The raw image upload rules remain unchanged.

To dispatch a hosted parity run and inspect its artifacts:

```sh
gh workflow run parity.yml --ref v5 -f components=j3radiogroup -f ref=<commit-or-branch> -f scales=0.8,1,2
gh run download <run-id> -n parity-report-<run-id>-1
```

To compare whole docs pages with v1.38 and run the A61 leak check, name them by page id instead:

```sh
gh workflow run parity.yml --ref v5 -f pages=introduction,j3badge -f ref=<commit-or-branch>
```

`pages` builds the docs site and runs `scripts/tooling/page-check.mjs` for each page at widths 1440, 1280, 1024 and
412, DPR 1 and scale 1. It runs instead of the component matrix, so leave `components` blank; `scales` has no effect on
it. Component pages also get the leak check, except the 11 components without a parity file (`NO_PARITY_FILE` in
`page-check.mjs`): theirs is reported as not run. Guide pages are reported as not run too: they are covered by the leak
checks of the component pages, by the source test that page styles change no kit part except the listed ones, and by
the page comparison itself, where live components must equal v1.38 except for differences with an entry. If a page's
States block does not mark the component for it, `tests/page-leak/<id>.json` names the parity `state` and a `selector`
that finds the one live component in that state. A page's declared differences live in `tests/page-allow/<id>.json`, in
the allow format of `page-check.mjs`.
Accepted differences that look the same in every page's top bar live once in `tests/page-allow/_frame.json` (A396): each has a cause, a
ruling, a trigger and, per profile, a tight rectangle with its changed count and the checksums of its pixels. The
profiles are the pictures the site quality run takes of every page: the four widths with a mouse, and 412 px on touch (A494). A
rectangle comes off a page only when all three match, and an entry that does not match fails the page. A page's own pin is
taken after that, so a change to one of these places touches one file. The report names what came off and prints the found values
of an entry that did not match. The release gate reads this file too.
One entry there has the kind `box` (A491): the breadcrumb. What is inside its box comes off every page when the box has
the same place and size on both sides and, at 1440, the same level names; `/components/j3badge/` also keeps its pins.
Chat and Forms have names of their own (A382): the entry's `names` holds the full trail of both sides for these two
pages, and there the box comes off only when each side shows exactly its trail (A532).
The version and date need no entry: before v1.38's page is measured, the tool writes our page's texts into its version
switch, sidebar foot and footer and removes its own stamp from the top bar. The report lists them. The artifact has the same name and holds `parity-report.json`, each page's
`summary.json` and `summary.md`, and the `values.json` and `diff.png` of each capture.

Inputs: `components` (comma-separated kebab-case IDs; leave blank to run parity components changed relative to
`origin/v5`, resolving shared browser fixtures directly from `packages/ui/tests/parity/*.mjs`), `ref` (target git ref
or SHA in this repository; defaults to the dispatched commit), and `scales` (default `0.8,1,2`; pass
`0.8,1,1.15,1.3,2` for full Job C). Trust model: `workflow_dispatch` requires repository write access and runs only
trusted repository refs in a single-user container (same trust model as `ci.yml`, not an OS sandbox against hostile
target-ref code). As accidental-leak hygiene, the job checks out `docs-site-v1.38.html` from the private repository
named in repository variable `vars.V138_REFERENCE_REPO` using the read-only deploy key in
`secrets.V138_REFERENCE_DEPLOY_KEY` (`sparse-checkout` to `reference/`, `persist-credentials: false`), verifies exact
SHA-256 `84219155...` via `hosted-parity.mjs --stage-reference` before target-ref install, stages it into
`$RUNNER_TEMP/j3w1-parity-ref`, removes `reference/`, strips reference/runner env vars from child processes, and copies
only allowlisted, validated `parity-report.json`, `allowances.json`, `<component>/summary.json`,
`<component>/summary.md`, and per-capture `<component>/<state>/<profile>/values.json` and `diff.png` files (excluding
raw `v138.png`/`kit.png` captures and HTML) into `$RUNNER_TEMP/j3w1-parity-upload` for artifact upload.

[parity.mjs](../scripts/tooling/parity.mjs) renders each inventory state of the
[description](../packages/ui/tests/parity/j3thumbnail.mjs) on that page and on the kit fixture
`packages/ui/tests/browser/parity.ts`, driven by a real pointer, Tab or held button, and both sides must reach the
driven state. Both run in the `visual.mjs` environment, with the real `fonts/fonts.css` faces checked against
`fonts/manifest.json` on both sides. Each part's fonts load and are checked with the part's own text, and a part
whose first family is not a `fonts/fonts.css` face reads `system font (<family>)`, which is always a difference. A
blocked or failed request, or an HTTP error, on either side fails that capture. It compares the
computed values of the listed parts (`parts` for every state, and a state's own `parts` for what only it draws) and a crop with a 4 px margin, at widths 1440, 1280, 1024 and 412 by default,
plus 1600, `--touch` at 412, `--dpr` 1, 1.25, 1.5 or 2, and `--scale` 0.8, 1, 1.15, 1.3 or 2 (the reader's text
size; ruling A16 adds 1.15 and 1.3 to the Job C scales). The summary's first line names the widths, DPRs, touch,
scales and states run, and says whether that is the full Job C matrix (every Job C scale, with or without 1.15 and
1.3) or a narrow run.

A description may also use these options; without them a run is the same as before:

- a state's `props`, a plain object merged over `kit.props` for that state only (for example J3Field's Invalid
  `{ error: "…" }` or a Disabled `{ disabled: true }`). Values in `kit.copy` still come from v1.38 and win; a state
  prop that is also a copy name is refused. `kit.props`, a state's `props` and the `kit.copy` names set only the
  component's declared props, read from its generated contract (`exports/ui/contracts/<id>.json`); a component
  without one is refused. Every other key is refused, because Vue falls it through to the root, where it could restyle
  the kit or run code before the capture: `style` and `class` in any spelling, a binding prefix (`^style`, `.style`),
  `data-*` attributes and every handler. The one attribute allowed is `id`, the kit's hook (a class hook is refused);
  the one extra copy name is `slot`, the default slot's text. A component's own fixture may take inputs it consumes
  before it mounts the component (`parity-text.ts` turns `v138Class` into a tone); it names them in its source as
  `export const parityInputs = ["v138Class"]`, reviewed with the fixture, and a description may set those names too.
  The tool separates declared fixture inputs into `input.inputs` before invoking the fixture, and the mount boundary
  (`packages/ui/tests/browser/parity-guard.ts`, called by `parity.ts` and self-mounting fixtures) validates the final
  `input.props` against the frozen declared props plus `id` and bounded plain data (max depth 32, valid array indices
  below `2^32 - 1`, case-insensitive reserved input names), refusing undeclared keys or non-plain data with exit 2.
  When migrating C2 fixtures (such as Page, PageHeader, SkipLink, Breadcrumbs), move fixture-specific reads from
  `input.props` to `input.inputs`, never spread unvalidated objects into `input.props`, and review any adapter layout
  styles or nested specimen props during code review. Every value is plain data: no function, no class instance, no
  accessor, no cycle and no Vue internal (a `__v_` key) at any depth, so a VNode-shaped object cannot mount an element;
  `kit.slot` is text. A component name must match its contract's name.
- `viewportHeight: { 2: 1400 }` on a state gives both sides a taller pointer viewport (900 px by default, at most 4000)
  at the named text scales only, for a specimen that does not fit; `{ 2: { 412: 1000 } }` limits it to the named
  viewport widths, because a taller window can move the specimen and so its pixels at the others; touch captures keep
  915 px, every other capture is unchanged, and `summary.md` lists the captures that used it. It is coverage, never a tolerance;
- `kit.width: "container"`: the kit holder takes, per capture, the measured width of the v1.38 specimen's parent
  content box, as one `minmax(0, 1fr)` grid column whose item stretches. By A15 the container width is page layout,
  so the kit takes the same width. Use it only for a component that stretches to its container in v1.38 (a field),
  or one whose text wraps at its container's width (a radio group's help line);
  one that the States card sets to `justify-self: start` (a button, a kbd, a thumbnail) keeps the default holder, and
  under `container` it fails rather than pass. The specimen's own width is never given to the kit, because the kit's
  width would then be compared with v1.38's own. `values.json` records both v1.38 widths (`v138.widths`) and the
  holder's given and measured width (`kit.holder`).
- a state's `target`, a listed part name or `{ v138, kit }`: the pointer, Tab or held button drives that part
  instead of the root, and the part must reach the driven state;
- `hoverPoint: "first-line"` on a hover or pressed state (A213): on both sides the mouse goes to the middle of the
  target's first line of text instead of the middle of its box, which can miss a link that wraps over two lines.
  `values.json` records the point of each side (`hoverPoint`). A target that draws no text fails.

`input` is not a part name: each side's input facts are recorded under it.

Every run also does four things on its own. The kit fixture reads reduced motion (`prefers-reduced-motion: reduce`,
the `visual.mjs` environment) with near-zero transitions (0.01 ms, no delay), so a capture never catches a
mid-transition frame; `kit.holder` records both. The v1.38 specimen is moved to the nearest point that is a whole number of device pixels and that layout holds
exactly, in steps of 1 CSS px at DPR 1, 4 at 1.25, 2 at 1.5 and 0.5 at 2 (so a move can reach 2 CSS px), by a
relative offset on its nearest ancestor that is already `position: relative` (the States card is), which moves only
paint, and the kit root is placed at the same point inside a scroller preserving `v1.38`'s `scrollWidth` and
`scrollHeight` even when `scrollTop`/`scrollLeft` are 0 (A59b), so both crops share the same composited scroll layer
and sub-pixel phase; `v138.placement` records the shift, or why the capture kept its fractional point. After the drive and before measuring,
both sides move the visual viewport back over the layout viewport (#597), because a touch focus can scroll only the
visual one and the crop would miss by that offset; `visualOffset` records an offset that was cleared, and one that
stays fails the capture. And by ruling B6 each
capture records `facts` in `values.json` and `summary.json`: whether the computed values are equal, whether every
listed part's rect is equal (`rectDifferences` names the others), and `maxChannelDelta`, the largest per-channel
colour delta (0 to 255) over the changed pixels, where a pixel only one crop holds counts 255. Value comparison skips
non-drawing properties when both sides agree the stroke is absent: `outline-{color,offset,width}` when both sides have
`outline-style: none`, and `border-{top,right,bottom,left}-color` on any side whose computed width is `0` or whose
style is `none` on both sides (A68(2); text `color` and visible border sides always compare).

By ruling A15, rules scoped to docs-page containers (`.usage-spec`, `.state-render`, `.demo-view`, `.thumb-set`,
`.state-render.hold-*`) are page layout and state simulation and never define a component. A description renders the
v1.38 component outside them, or where the specimen sits in one, applies the same layout to both sides; it never
compares a held copy's simulated state.

A difference passes only when an allow-list entry names its ruling and pins exactly what it rules on, and the
description is refused otherwise:

- a value entry has `part`, `property` and the exact `v138` and `kit` values, optionally scoped by `state`, `width`,
  `dpr`, `scale` or `touch`. Under Analyst ruling A131(b) (`#451`), `compareValues` / `valuesEqual` compares CSS sRGB
  colours numerically on colour properties (`color`, `background-color`, `border-*-color`, `outline-color`) and
  structured `box-shadow` colour slots, treating `rgb()`/`rgba()`/`color(srgb ...)`/`transparent` as equal only under
  strict CSS Syntax 3 numbers/whitespace when every RGB channel matches after exact `1/255` rounding and alpha matches
  exactly (any channel/alpha difference, out-of-gamut value, `background-image`, or unsupported colour space fails
  closed to exact string comparison);
- a pixel entry has `pixels`, a non-empty plain object (never `null`) mapping each profile name it rules on (such as
  `w1440-dpr1-s1`) to that profile's exact `v138Size` and `kitSize` and the kit crop's `kitSha256`, which every pin
  needs; v1.38's `v138Sha256`, the exact `changed` count and `maxChannelDelta` are optional extra pins. Where v1.38's
  own picture has two forms between runs, `v138Sha256` may be a list of exactly two different checksums beside an exact
  `changed` count; either passes and a third fails (A255). Where the count belongs to the form, `changed` is a list of
  two different counts in the same order (A264). The kit side stays one exact checksum, with two exceptions: `orZero`
  below (A291), and Analyst ruling A386: a permanent pin with one `v138Sha256` may name a list of exactly two different
  `kitSha256` checksums, with `changed` a list of two counts in the same order, each checksum only with its own count.
  It is not allowed beside two v1.38 checksums or `orZero`, or inside `byRunnerClass`, and each use needs its own
  ruling. A pin on
  `maxChannelDelta` is ruling B6's raster noise: it matches only where the capture's facts show equal values and equal
  rects, so a real difference is never accepted as noise. Under Analyst ruling A291, a permanent pin that names both
  checksums, `changed` and `maxChannelDelta` may add `orZero: true` for a capture the browser draws in one of two exact
  forms: 0 changed pixels then does not make the pin stale, any third form still fails, it is not allowed inside
  `byRunnerClass` or beside a list of two v1.38 checksums (A255), and each further use needs its own ruling. Under Analyst ruling A126, a profile pin may instead hold
  `{ byRunnerClass: { <class>: <pin | { passAtZero: true }>, ... } }` keyed by lowercase runner class (derived from
  the host kernel release string, e.g. `aws` from `7.0.0-1018-aws` or `azure` from `7.0.0-1020-azure`, logged in
  `environment.runnerClass` and in `summary.md` as `Runner class: <class> (kernel <release>).`), with at most one
  exact `{ v138Size, kitSize, v138Sha256, kitSha256, ... }` pin or `{ passAtZero: true }` per runner class and at least
  one non-zero pin in the set. Matching is strict to the active runner class with zero tolerance (a mismatched class,
  a third SHA value, or a non-zero capture on a `passAtZero: true` class fails and never falls back to A48/D-076; a
  `0 changed` capture on a `passAtZero: true` class passes without triggering stale failure). Its `width`, `dpr`,
  `scale` or `touch` scope may not contradict its own pin names;
- a rect-delta entry (A59a) has `part`, `property` (`x`, `y`, `width` or `height`) and a non-zero finite `rectDelta`
  (exact unrounded `kit - v138`), optionally scoped by `state`, `width`, fractional `dpr`, `scale` or `touch`, with no
  `v138`/`kit` values or `pixels`. It applies only inside A48 fractional-DPR `raster-only` classification;
- a shift-compare entry (A54 / A36a) has `shift: { dx, dy }` (whole device pixels, exactly one pixel horizontally or
  vertically: `|dx| + |dy| === 1`), optionally scoped by `state`, `width`, `dpr`, `scale` or `touch`, with no
  `part`, `property`, `v138`/`kit`, `pixels` or `rectDelta`. The tool compares `v1.38`'s crop shifted by `{ dx, dy }`
  against `kit`'s crop on the overlapping region with zero tolerance (`valuesEqual === true`, `rectsEqual === true`,
  matching crop sizes and `0` changed pixels after the shift pass; any other result fails with both unshifted and
  shifted counts and never falls through to A48). Every attempted shift compare is listed in `summary.md` (`## Shifted
  compares (A54)`) and `summary.json` (`shiftedCompares`);
- a named non-pin entry (`kind: "named"`, A61.1) declares a ruled difference that is not pixel-pinned (for example
  `j3diffview`'s A50.2 syntax pixels until `#296`) with `cause`, `removalTrigger`, and optional `scope` (only on
  `kind: "named"` or `kind: "not-comparable"` entries, never mixed with scalar `state`/`width`/`dpr`/`scale`/`touch`)
  / `count` and no `part`/`property`/`v138`/`kit`/`pixels`/`rectDelta`/`shift`. In `judge()`, a `kind: "named"` entry
  never auto-passes unexpected differences and never reports a false stale error;
- a named not-comparable entry (`kind: "not-comparable"`, A133) declares an explicit scoped set of captures that cannot
  be compared pixel-for-pixel (for example `j3menu` phone sheet vs v1.38 static `#states` specimen) with a `reason`
  starting with `"not comparable: "`, `ruling` citing an Analyst A-number, `cause`, `removalTrigger`, and explicit
  `scope` (or scalar filter). Both `parity.mjs` and `judge()` report matching captures under `reason` apart from passes
  and failures (never counted as passing, exempt from failing `verdict.pass`, never pinnable/shiftable, and still
  failing if zero comparable captures remain). A state may name another v1.38 page with
  `v138Hash` when only that page draws it (A308). A state may also declare `v138Open: { trigger, selector?, whenHidden? }`
  so `parity.mjs` clicks/taps the live v1.38 trigger and captures its live popover when the static specimen is hidden.
  After the click a rest state waits until v1.38's briefly shown scrollbars are gone (A447). With `pointer: "touch"` in
  `v138Open` (A182), fine-pointer profiles open it with a finger-type `pointerdown` and a click, both dispatched in the
  page, instead of a mouse click, which would follow a trigger that is a link. Touch
  profiles still tap. The kit side then gets a window `resize` before it is first measured and again when the tool
  moves its holder, with its unfinished animations finished around each, so a `position: fixed` anchored card places
  itself again. Without the key nothing changes.
  A state may also name v1.38 scroll viewports in `v138Remeasure: "<selector>"`. The tool makes them 1 px narrower for
  two frames and restores them before it measures, so v1.38 sizes their thumb from the final content width. Without it
  the thumb can keep the width from before the last font arrived, which changes bytes between runs (J3SheetViewer).
  The report records each thumb's length before and after beside v1.38's own formula. The capture fails when the length
  after differs from the formula, or when the viewport, the scroll position, a value or a box has changed (A245).
  For a live top-layer `:popover-open` popover opened via `v138Open`, `parity.mjs` uses `margin: 0` (exact panel border
  box, A141) only when both sides satisfy the paint-containment check (computed `box-shadow: none`, `outline-style: none`,
  no `::before`/`::after`, no unclipped scroll overflow, and no painting descendant outside the panel's border box); if
  either side fails, both sides fall back to `MARGIN = 4`.
  The box's right and bottom edges may be fractional (A237) when both sides have the same box to the last decimal;
  otherwise the margin stays 4. The crop then ends at the device pixel the edge is drawn on. On both sides the last row
  and column must be the card's own border and the next ones must not, or the capture fails. A row or column that is
  part card, part page is left out on both sides, and `summary.md` and `summary.json` (`cropNote`) name the capture
  with "1 mixed row below the crop left out" or "1 mixed column right of the crop left out".
  Where the nearest whole position is outside the range the viewport allows the card, both sides are taken again at the
  next whole position inside it (A237). `values.json` records `clamped` per axis: the position wanted, the limit and the
  position used. If v1.38's own card stood outside that limit, or either side does not land there, the capture fails.
  A live phone sheet (touch, bottom edge on the viewport's) is always cropped at exactly its border box (A168): the page
  behind its scrim is page context. Both sides must pass the same containment check and have identical edges, or the
  capture fails. Each side's computed `::backdrop` values are compared as part `::backdrop` and listed per capture in
  `summary.md`. The sheet's top edge may be fractional (A210) when it is the same on both sides to the last decimal and
  the bottom is on the screen's edge. The crop then starts at the device pixel row the edge is drawn on (820.1875 is
  820 at DPR 1, 807.59375 is 808 at DPR 1 and 1616 at DPR 2), or at the first row wholly inside the sheet when the
  edge falls between two rows. On both sides that first row must be the sheet's top border and the row above must not,
  or the capture fails. Where the border covers only part of that row (DPR 1.25), it must be the exact mix of border and
  fill, to the whole shade below or above. The outer ceil(DPR) + 1 pixels at each end are not read by this check, but
  they are still compared. `summary.md` and `summary.json` (`cropNote`) name each capture with "1 mixed row above the
  crop left out" (A215). `values.json` records where the sheet draws text, icons, lines and a selected row (`pixels.sheetLayout`), which
  `region-mask-attribution.mjs` uses to count changed pixels per element.

A state may exist for one pointer type only: `pointer: { only: "touch" | "fine", ruling: "A191" }` (A191). The loader
refuses any other key or value, and a ruling without an Analyst A-number. Without the field the state runs on every
profile. Adding it to a state already on `v5` needs its own Analyst ruling, because it removes captures. The other
profiles are not captured and have no folder. They get the status `not applicable`, never pass, raster-only or not
comparable, and are listed by name with their own count: the result line reads `20 compared, 80 not applicable`, and
`summary.md` (also printed to the console) and `summary.json` (`notApplicable`) name each one. A run in which a limited
state compares nothing fails, unless the caller selected only the other pointer type. An allow entry or a pinned
profile that can only match profiles its states do not apply to fails as stale, whatever profiles ran; an entry that
also covers applicable ones stays valid.

A state may have its own size instead of the run's matrix: `at: { width: 412 | 384, ruling: "A267" }` (A267). It is
captured once, with a fine pointer at that width, DPR 1 and text scale 1, whatever `--widths`, `--dpr`, `--scale` and
`--touch` say, and `summary.md` names its size apart from the matrix. It takes no `pointer` limit, and a run in which it
compares nothing fails. Adding it to a state already on `v5` needs its own Analyst ruling, because it removes captures. `j3appbar-gallery`
uses it to compare the full app bar of v1.38's Shell gallery page in the bar's two tightest layouts.

J3HoverCard needs both kinds. Its `focus` state is fine only: on a phone, focus opens the sheet, and the crop would
show the trigger behind the dimmed page. Its `tap` state, the phone sheet itself, is touch only. The anchored desktop
card gets its own fine-only state, opened with `v138Open.pointer: "touch"`.

Every committed allow entry in `packages/ui/tests/parity/*.mjs` carries A61.1 machine data: a unique kebab-case `id`,
an Analyst A-number in `ruling`, a `removalTrigger` (positive integer GitHub issue number or `"permanent"`), a plain-word
`cause` (required when `removalTrigger === "permanent"` or `kind === "named"`), and both `v138Sha256` and `kitSha256` on
every pinned profile (missing `v138Sha256` is tolerated only while `removalTrigger` points at an open issue, never on
`"permanent"`). No allow entry may be left as a comment only. Run `pnpm run ui:parity:allowances` (a release gate)
to list every machine-data entry, fail while any trigger issue is open (via `gh issue view`), and write
`exports/parity/permanent-differences.md` (also kept in sync by `pnpm run generate`). Pass
`--evidence <dir>` to verify paired `v138.png` and `kit.png` SHA-256 bytes against the pinned hashes (failing on mismatch)
and `--images-out <dir>` (outside `exports/`, never committing PNGs) to copy verified pairs and embed image links.

Any other value, crop size, kit image, count or channel delta, or a profile the entry does not pin, fails. A stale allowance
(including a pinned profile that ran without a difference), a missing specimen or zero comparable captures fail; a pin for a
profile the run did not capture is not exercised, a `rectDelta` entry is exercised only when a matching comparable fractional-DPR
capture runs, and a `shift` entry is exercised only when a matching comparable capture runs. Two tool-managed statuses apply without hand-authored pins:

- **Not comparable (A32.4):** when the `v1.38` reference crop with its 4 px margin exceeds the viewport width or
  height (for example tall 412 px scale-2 prose captures), the capture gets status `not comparable (crop exceeds
  viewport)`. It is reported apart from passes and failures, never counts as a pass, and cannot be pinned in `allow`.
  If the `v1.38` crop fits and only the kit crop overflows the viewport, the capture still fails as a regression.
- **Fractional-DPR raster-only (A48, A55.1, A59a):** when a capture at a non-integer DPR (`1.25` or `1.5`; DPR `1` and `2` stay
  exact) has no matching explicit pin, `valuesEqual === true` and `rectsEqual === true` for every measured part — or
  (A59a) every rect difference and matching `width`/`height` value difference equals a declared exact `rectDelta`
  allowance with no other value differences — and
  changed pixels are at most 1 % of the capture and at most 2,000 px (any channel delta up to 255), it passes with
  status `raster-only`. Per A55.1, a specimen that explicitly declares `scrollLayer: true` on its state entry drops
  the 2,000 px cap while keeping the 1 % cap and every other A48 condition (captures above 1 % use A54 shift compare
  #354 when the whole layer shifted, or require an Analyst ruling). Per capture the report records status `raster-only`,
  changed count, max channel delta and both crop SHA-256s; `summary.md` and `summary.json` list every `raster-only`
  capture and any declared rect deltas used (`declaredRectDeltas`), with counts per component and state plus the count
  change against `--previous <summary.json|dir>` on the same Chromium version.

The summary prints each unexpected crop's kit SHA-256 to pin. `--break-kit-border` widens the kit border by 1 px to show a failure. The v1.38, kit and diff PNGs, `values.json`
for every state and profile, and `summary.md` go to the given directory, which must be empty and outside both the
repository and the reference's folder: use the job's evidence folder. Vite's dependency cache goes to a directory
of the run under the OS temp folder and is removed after it.

## Root browser suites

The tests of the removed 4.0 Astro site are deleted (#726). The unit tests in
`tests/site-*.test.js` build and check the VitePress site.
`tests/browser/site-links.spec.js` covers its redirects in a browser, with and
without JavaScript.

Both active configs (`packages/ui/playwright.config.mjs` and
`playwright.ui.config.mjs`) use the list reporter. All active specs
import `tests/browser/evidence-fixture.mjs` and `tests/browser/verification.mjs`.
Neither active suite writes `test-results/evidence.json`.
