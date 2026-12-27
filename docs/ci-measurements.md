# CI measurements and lane target

**Aim for a median of 180 seconds on docs and component PRs** from the first job
starting through `release-gate` completing. The three v5 pushes took 645,
699 and 803 seconds (median 699). Their Linux unit and port step alone took 527, 559 and
674 seconds. Removing Windows runners alone cannot reach the target.

## Full matrix test audit

The [test audit](https://github.com/j3w1/theme/issues/1070) used
`workflow_dispatch` on GitHub-hosted runners. Each run included every port
and all four Windows jobs. The 180-second target above applies to docs and
component pull requests, which normally select fewer jobs.

### What the measurements count

- **Wall time** starts when the first non-skipped job starts and ends when
  `release-gate (non-PR)` finishes. Queue time ends at the workflow start.
  Runner wait covers the gap from workflow start to that first job.
- **Suite time** adds Node's `duration_ms` summaries, Vitest's reported
  duration and the Playwright test steps across jobs. Parallel work counts
  in each job. Builds outside those steps, Lighthouse and consumer proofs
  contribute to wall time only.
- **Passes** count successful executions, including parameterized cases,
  browser projects, platform repeats and the pack job's second run of the
  density and CSS checks. A test declaration can produce many executions.
- **Flakiness** counts first attempts that failed without a code cause.
  A failed run needs investigation before it can count as flaky. Reruns
  and deliberate faults stay outside the timing sample.

### Coverage decisions

The audit counted source declarations before expanding parameter lists,
loops and browser projects. It counted the eight calls to the focus helper
and excluded the helper itself, test hooks and a recursive DOM predicate.

| Suite | Files | Keep | Trim | Delete |
| --- | ---: | ---: | ---: | ---: |
| Root Node | 91 | 861 | 3 | 2 |
| Docs and port browsers | 7 | 103 | 2 | 0 |
| UI Vitest | 130 | 2,303 | 25 | 2 |
| UI browser | 115 | 976 | 0 | 0 |
| Total | 343 | 4,243 | 30 | 4 |

Four duplicate declarations came out of 4,277. Seven equivalent input rows
and four repeated highlighting calls account for the other 11 executions
removed. The 13 distinct snippets still have all 17 token-role assertions.

Across 360 historical PR attempts in the preceding 30 days, failure reports
named 122 current files. Matching reports to fixes and issue records helped
distinguish real catches from timing failures and obsolete expectations.

For example, the [form export guard](https://github.com/j3w1/theme/actions/runs/50610092242)
caught a merge that [restored retired files](https://github.com/j3w1/theme/commit/bbdc9581e).
The [calendar and chart audits](https://github.com/j3w1/theme/actions/runs/51946732691)
caught insufficient contrast, and the [site comparison](https://github.com/j3w1/theme/pull/1041)
found styles leaking into the time picker and list. All of these checks stay.

### Deliberate failures

The following runs tested disposable changes. Each result needed a failure
in the intended surviving assertion. A red gate alone was insufficient.

| Removed work | What still failed |
| --- | --- |
| Repeated component colour scans | [The expanded CSS scan caught a literal and the import inventory caught an orphan](https://github.com/j3w1/theme/actions/runs/52019586285/job/160840582446). |
| Duplicate CLI invocations and retired subpaths | [The retained cases rejected exit zero for a removed command and a restored site source directory](https://github.com/j3w1/theme/actions/runs/52019712121/job/160841689364). |
| Synthetic writer for a retired comparison tool | [The live page check rejected a footer with the wrong version](https://github.com/j3w1/theme/actions/runs/52019712121/job/160841689443). The writer only changed stand-in markup. |
| Extra table and chat rows | [Both table actions lost the injected field and the occupied chat key restored the wrong position](https://github.com/j3w1/theme/actions/runs/52021420738/job/160846454953). The tables went from 1,000 to 250 rows and scrolled to 225 instead of 900. The two message lists went from 101 to 60, retaining the saved positions at rows 24 and 40. |
| Repeated parameters and highlighting | [The checks rejected incomplete grouping, a cents cap, nonfinite values, misplaced drafts and the wrong second token in all four paired snippets](https://github.com/j3w1/theme/actions/runs/52021420738). |
| Repeated selector and theme-shape checks | [The stylesheet check rejected a kit selector](https://github.com/j3w1/theme/actions/runs/52021432224/job/160847353864) and [the mapping check rejected an extra key](https://github.com/j3w1/theme/actions/runs/52021432224/job/160847353878). |
| Loop after an empty-array assertion | A broad lint fault failed too early. [A narrower fault made the empty-array assertion reject two inherited warnings](https://github.com/j3w1/theme/actions/runs/52023143654/job/160852963771). |
| Duplicate trim input and equivalent array replacements | [The text field lost its update and the replacement row inherited the wrong draft and selection](https://github.com/j3w1/theme/actions/runs/52022491313/job/160849848096). |

### Baseline

All ten dispatches used [the same main snapshot](https://github.com/j3w1/theme/commit/673c43280fd004a0420ebc3496f01ddace366890).
Times are seconds. The last column names the final job to finish before the gate.

| Run | Gate | Queue s | Runner wait s | Wall s | Suite s | Passed | Last job before gate |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| [52007182649](https://github.com/j3w1/theme/actions/runs/52007182649) | success | 0 | 7 | 822 | 3833.3 | 6385 | docs-browser |
| [52007535416](https://github.com/j3w1/theme/actions/runs/52007535416) | success | 0 | 7 | 950 | 4099.6 | 6385 | ui-browser (1) |
| [52008876936](https://github.com/j3w1/theme/actions/runs/52008876936) | success | 0 | 7 | 901 | 4175.1 | 6385 | docs-browser |
| [52009512681](https://github.com/j3w1/theme/actions/runs/52009512681) | success | 0 | 8 | 849 | 4115.1 | 6385 | ui-browser (2) |
| [52011062768](https://github.com/j3w1/theme/actions/runs/52011062768) | success | 0 | 9 | 936 | 3892.8 | 6385 | docs-browser |
| [52011655160](https://github.com/j3w1/theme/actions/runs/52011655160) | success | 0 | 9 | 880 | 4015.7 | 6385 | docs-browser |
| [52015033920](https://github.com/j3w1/theme/actions/runs/52015033920) | success | 0 | 7 | 954 | 4007.0 | 6385 | ui-browser (1) |
| [52015068780](https://github.com/j3w1/theme/actions/runs/52015068780) | success | 0 | 7 | 946 | 4040.0 | 6385 | windows-port |
| [52017323509](https://github.com/j3w1/theme/actions/runs/52017323509) | failure | 0 | 8 | 945 | 4504.9 | 6384 | ui-browser (2) |
| [52017343800](https://github.com/j3w1/theme/actions/runs/52017343800) | success | 0 | 10 | 942 | 4171.2 | 6385 | ui-browser (2) |

Nine of ten first attempts passed. The median across all ten was **939 s**
through the gate (the mean of 936 and 942 s) and **4,069.8 s** of suite time. Among the nine passes
the medians were 936 s and 4,040 s. One attempt in ten failed intermittently.
The [touch check](https://github.com/j3w1/theme/issues/1072) read the link's
hover state immediately after moving the pointer. The other nine runs
observed hover at that point on identical code. The [retry](https://github.com/j3w1/theme/actions/runs/52017323509/attempts/2)
passed. The repair waits for the hover state before reading styles. It
retains a single pointer move, the original assertion timeout and both
browser projects.

The last job before the gate was a UI shard five times, the docs browser
four times and the Windows port once. On passing runs the Windows port
file took a median 336 s in the native job excluding lock-screen cases.
The largest browser files were `scroll-memory-late.spec.mjs` (245 s),
`docs-shell.spec.js` (199 s) and `site-css-leak.spec.js` (173 s). These
browser figures sum rounded case durations across projects and workers
per run, so overlapping cases count separately.

### Where the time went

In the [first trial](https://github.com/j3w1/theme/actions/runs/52020386919),
the Windows port job took 428 s. Setup consumed 60 s before the test step.
Node reported 364.25 s for the suite, and its 111 serial case durations
sum to 363.98 s. The 12 longest cases took 175.24 s together. Windhawk
install, verification, repair and uninstall took 18.32 s in one case.
Four independent recovery conflicts took 17.58 s in another. A third
spent 16.48 s checking the preview adapter, including rollback and a
tampered source. These tests run installer processes against isolated
state. The intentional child timeout took 2.02 s. The logs do not separate
process startup from filesystem and installer work within each case.

The last UI shard to finish in that trial spent 438 s in Playwright.
Several scroll tests deliberately cross the 1.5 s retry boundary to check
late content. Five shards distribute the work while preserving those
transitions. In the docs job, sharing a single build lets the shell and
style checks run together after the speed measurements. Waiting for the
client app and example on each page brought the component comparison to
80 s in the trial, with 153 matches and the negative control still active.

### After the changes

Three full dispatches ran on [the same candidate](https://github.com/j3w1/theme/commit/8ba32668ae56980b93caca618dceee9f08959a3b)
before the documentation update and merge of the latest main branch.
After measurement, review restored the network quiet period on the seven
examples that need a click to open. Their server-rendered buttons can
appear before the client attaches the click handler.
The pilot, deliberate faults and pull request runs are separate.

| Measure | Before (10 runs) | After (3 runs) |
| --- | ---: | ---: |
| Files | 343 | 343 |
| Source declarations | 4,277 | 4,273 |
| Passes per successful run | 6,385 | 6,370 |
| Median suite time | 4,069.8 s | 3,623.1 s |
| Median wall time | 939 s | 687 s |
| Intermittent failures on first attempt | 1/10 | 0/3 |

The median wait fell by **252 seconds (26.8%)**. Comparing only successful
attempts gives 936 s to 687 s, a 26.6% reduction. The slowest of the three
new runs finished sooner than the fastest baseline run. Three runs cannot
establish a long-term failure rate or isolate the effect of any one change.

| Run | Gate | Queue s | Runner wait s | Wall s | Suite s | Passed | Last job before gate |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| [52022503575](https://github.com/j3w1/theme/actions/runs/52022503575) | success | 0 | 12 | 687 | 3535.9 | 6370 | docs-browser |
| [52024111842](https://github.com/j3w1/theme/actions/runs/52024111842) | success | 0 | 9 | 670 | 3687.7 | 6370 | ui-browser (2) |
| [52024123394](https://github.com/j3w1/theme/actions/runs/52024123394) | success | 0 | 9 | 737 | 3623.1 | 6370 | ui-browser (2) |

The median summed browser time for the component comparison fell from
173 s to 105 s. The shell rose from 199 s to 233 s, but the two projects
can now run together. The late scroll cases still took 245 s. The UI shard
containing them finished last before the gate twice in three runs.

## GitHub Actions sample

I used `gh run list --workflow ci.yml --branch <branch> --limit 10` and
`gh api repos/{owner}/{repo}/actions/runs/<id>/{jobs,logs}`. These were
all push runs, attempt one. The latest v5 run is the Job A base. Earlier
v5 runs include an older pack step. Main still used the npm and Astro
workflow, so its timings are separate.

Each cell gives **successful jobs / p50 seconds / maximum seconds**.
Wall time is job `completed_at` minus `started_at`, including runner setup
steps and excluding queue and upstream waits. For even samples p50 is the
mean of the middle pair. Cold means setup-node logged a missing npm or
pnpm cache, warm means it logged restoration from a node-cache key. These
labels apply per job, even within a run. They say nothing about browser
downloads or OS caches. A dash means no observations, never zero cost.
No skipped jobs contribute time. The sample is too small to attribute duration
differences to the cache.

### v5 · three runs

Runs in descending order were `49788239314`, `49682595458` and
`49569671052`. All succeeded. The oldest missed both OS caches on the
first jobs, but its later Linux jobs restored a cache. No cold observations
exist for those downstream jobs. None of the four conditional jobs ran.

| Job | Cold | Warm | No dependency cache |
| --- | ---: | ---: | ---: |
| `check` | 1 / 562 / 562 | 2 / 647 / 707 | — |
| `clean-install-proof` | — | 3 / 52 / 71 | — |
| `dependabot-refresh` | — | — | — |
| `pack` | — | 3 / 28 / 32 | — |
| `release` | — | — | — |
| `release-gate` | — | — | 3 / 3 / 4 |
| `telegram` | — | — | — |
| `telegram-gate` | — | — | — |
| `ui-browser` | — | 3 / 56 / 61 | — |
| `windows-install` | 1 / 264 / 264 | 2 / 285.5 / 345 | — |
| `windows-lockscreen` | 1 / 165 / 165 | 2 / 238 / 268 | — |
| `windows-native` | 1 / 318 / 318 | 2 / 348.5 / 380 | — |
| `windows-port` | 1 / 391 / 391 | 2 / 514.5 / 634 | — |

### main · ten runs

Runs were `49100893143`, `49091760862`, `49088369687`, `49085920686`,
`49084962561`, `49080445627`, `49076526548`, `48959960297`, `48959909729`
and `48764454688`. In `49084962561` desktop shard 1 and the gate failed,
and evidence and deploy were skipped. Other successful jobs from that run
are included. The nine successful runs took 669 seconds p50 and 900 maximum
through the gate. The three conditional rows without observations were skipped.

| Job | Cold | Warm | No dependency cache |
| --- | ---: | ---: | ---: |
| `browser (desktop:1/4)` | — | 9 / 64 / 83 | — |
| `browser (desktop:2/4)` | — | 10 / 66.5 / 80 | — |
| `browser (desktop:3/4)` | — | 10 / 241.5 / 276 | — |
| `browser (desktop:4/4)` | — | 10 / 120 / 136 | — |
| `browser (narrow:1/1)` | — | 10 / 162 / 170 | — |
| `browser (nojs:1/1)` | — | 10 / 77.5 / 98 | — |
| `browser (zoom200:1/1)` | — | 10 / 150 / 163 | — |
| `build` | — | 10 / 129.5 / 158 | — |
| `checks (cheap)` | — | 10 / 532 / 779 | — |
| `checks (install)` | — | 10 / 209.5 / 255 | — |
| `consumers` | — | 10 / 185 / 224 | — |
| `dependabot-refresh` | — | — | — |
| `deploy` | — | — | 9 / 11 / 70 |
| `evidence` | — | 9 / 74 / 89 | — |
| `release-gate` | — | 9 / 12 / 18 | — |
| `select` | 2 / 11 / 11 | 8 / 13 / 20 | — |
| `telegram` | — | — | — |
| `telegram-gate` | — | — | — |
| `windows-install` | 2 / 294 / 317 | 8 / 261.5 / 291 | — |
| `windows-lockscreen` | 2 / 137.5 / 142 | 8 / 163.5 / 237 | — |
| `windows-native` | 2 / 287.5 / 292 | 8 / 294 / 390 | — |
| `windows-port` | 2 / 442 / 528 | 8 / 426 / 632 | — |

## Local file timings

I used Linux x64, Node 24.22.3 and pnpm 12.29.0 after a frozen install
and UI build. I timed one process per file with a monotonic clock, one
pass in path order and one repeat. The commands were
`REQUIRE_UI_DIST=1 node --test --test-reporter=tap <file>` and
`pnpm --filter @j3w1/ui exec vitest run tests/<file>`. I retimed the
selector twice after adding its command check. The first pass and repeat
are local proxies only. Both used an existing dependency store and the OS
cache was uncontrolled. The repeat overlapped other checks on the same
host. Do not infer a cache speedup from these pairs.

Wall milliseconds include startup, imports and teardown. Counts are per
invocation. A zero-pass row times discovery and skips only. Missing pwsh,
native Windows, dash and BusyBox account for the local gaps. All 63 root
files and five Vitest files are listed.

| File | First ms | Repeat ms | Passed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| `tests/agent-port-colors.test.js` | 569 | 454 | 3 | 0 |
| `tests/chatgpt-port.test.js` | 184 | 162 | 13 | 0 |
| `tests/chrome-controls.test.js` | 234 | 172 | 5 | 0 |
| `tests/ci-select.test.js` | 141 | 124 | 7 | 0 |
| `tests/ci-workflow.test.js` | 134 | 114 | 4 | 0 |
| `tests/component-decisions.test.js` | 963 | 805 | 5 | 0 |
| `tests/contrast.test.js` | 612 | 504 | 4 | 0 |
| `tests/css-closure.test.js` | 173 | 141 | 1 | 0 |
| `tests/css-prefix.test.js` | 204 | 169 | 4 | 0 |
| `tests/density-default.test.js` | 151 | 115 | 3 | 0 |
| `tests/dependabot-refresh.test.js` | 3324 | 2937 | 8 | 0 |
| `tests/eligibility.test.js` | 514 | 478 | 3 | 0 |
| `tests/encoding.test.js` | 193 | 170 | 1 | 0 |
| `tests/evidence-scope.test.js` | 176 | 129 | 1 | 0 |
| `tests/exports.test.js` | 7953 | 6518 | 6 | 0 |
| `tests/fonts.test.js` | 241 | 198 | 3 | 0 |
| `tests/form-builder.test.js` | 193 | 152 | 2 | 0 |
| `tests/form-model.test.js` | 224 | 186 | 3 | 0 |
| `tests/foundation-selection.test.js` | 378 | 341 | 1 | 0 |
| `tests/hex-literals.test.js` | 114 | 104 | 3 | 0 |
| `tests/host-install.test.js` | 56065 | 47997 | 58 | 0 |
| `tests/install-guides.test.js` | 227 | 231 | 6 | 0 |
| `tests/json-records.test.js` | 86 | 90 | 2 | 0 |
| `tests/manifest.test.js` | 228 | 229 | 4 | 0 |
| `tests/node-helpers.test.js` | 130 | 145 | 3 | 0 |
| `tests/node-regressions.test.js` | 225 | 206 | 1 | 0 |
| `tests/obsidian-android-install.test.js` | 1075 | 991 | 19 | 2 |
| `tests/obsidian-cascade.test.js` | 1311 | 1130 | 25 | 0 |
| `tests/obsidian-port.test.js` | 464 | 406 | 11 | 0 |
| `tests/orca-install.test.js` | 486 | 432 | 2 | 50 |
| `tests/orca-theme.test.js` | 108 | 98 | 5 | 0 |
| `tests/port-artifact-sets.test.js` | 5681 | 5058 | 6 | 0 |
| `tests/port-artifacts.test.js` | 1492 | 1222 | 15 | 0 |
| `tests/port-capabilities.test.js` | 1458 | 1118 | 4 | 0 |
| `tests/port-contrast.test.js` | 149 | 161 | 10 | 0 |
| `tests/port-preservation.test.js` | 235 | 216 | 6 | 0 |
| `tests/port-setup.test.js` | 9099 | 7772 | 11 | 0 |
| `tests/private-material.test.js` | 2737 | 2277 | 8 | 0 |
| `tests/readable-heritage.test.js` | 118 | 93 | 6 | 0 |
| `tests/recipes.test.js` | 373 | 317 | 5 | 0 |
| `tests/references.test.js` | 354 | 313 | 2 | 0 |
| `tests/release-comparison.test.js` | 365 | 332 | 9 | 0 |
| `tests/site-source.test.js` | 189 | 153 | 6 | 0 |
| `tests/spec-prose.test.js` | 334 | 305 | 2 | 0 |
| `tests/specimen-markup.test.js` | 732 | 620 | 4 | 0 |
| `tests/telegram-port.test.js` | 1154 | 1039 | 21 | 0 |
| `tests/telegram-publish.test.js` | 1749 | 1513 | 39 | 0 |
| `tests/token-digest.test.js` | 1219 | 1170 | 4 | 0 |
| `tests/tokens.test.js` | 1511 | 1462 | 9 | 0 |
| `tests/usage.test.js` | 1950 | 1769 | 5 | 0 |
| `tests/windows-atomic.test.js` | 86 | 73 | 2 | 0 |
| `tests/windows-compatibility.test.js` | 86 | 72 | 3 | 0 |
| `tests/windows-font.test.js` | 88 | 78 | 1 | 1 |
| `tests/windows-install.test.js` | 102 | 92 | 0 | 18 |
| `tests/windows-markdown.test.js` | 196 | 149 | 8 | 0 |
| `tests/windows-menu.test.js` | 147 | 98 | 3 | 0 |
| `tests/windows-native.test.js` | 94 | 89 | 0 | 29 |
| `tests/windows-port.test.js` | 277993 | 303245 | 133 | 0 |
| `tests/windows-retention.test.js` | 102 | 119 | 23 | 0 |
| `tests/windows-settings-arguments.test.js` | 422 | 592 | 3 | 0 |
| `tests/windows-settings-startup.test.js` | 3004 | 4179 | 4 | 0 |
| `tests/windows-setup.test.js` | 79 | 116 | 0 | 10 |
| `tests/windows-text-popup.test.js` | 104 | 150 | 6 | 0 |
| `packages/ui/tests/bundle-budget.test.ts` | 816 | 886 | 2 | 0 |
| `packages/ui/tests/button.test.ts` | 891 | 924 | 3 | 0 |
| `packages/ui/tests/code.test.ts` | 572 | 788 | 3 | 0 |
| `packages/ui/tests/css-prefix.test.ts` | 468 | 583 | 2 | 0 |
| `packages/ui/tests/provider.test.ts` | 694 | 853 | 4 | 0 |

### Browser and platform gaps

No local browser or Windows runner was in scope during this historical baseline.
The deferred dist files and portal specs from that migration had no built site
to exercise and no timing in this sample. Native C++ fixtures, PowerShell
scripts and headers run under their parent Node files.

For the three active browser files, I summed the list reporter's case
durations by file in each v5 `ui-browser` log. All three runs were warm.
These are **case sums**, which exclude startup and can overlap. The two
browser steps took 5 and 3 seconds p50 respectively (UI and ports).

| File | Cases per run | p50 ms | Max ms |
| --- | ---: | ---: | ---: |
| `packages/ui/tests/browser/ui.spec.mjs` | 4 | 3105 | 3240 |
| `tests/browser/windows-markdown.spec.js` | 2 | 306 | 363 |
| `tests/browser/windows-search.spec.js` | 10 | 4025 | 4259 |

## Port costs

The first two numeric columns sum named TAP cases for each ID in
`port-contrast`, `port-artifacts` and `port-preservation`. Each has one
contrast case. The five single-file formats also have two mapping and
header cases. Six formats have a historical preservation case. These
milliseconds exclude shared setup. The last column identifies additional
whole files measured above. Shared file costs cannot be assigned uniquely
to one port.

| Port | First ms | Repeat ms | Additional checks and platform |
| --- | ---: | ---: | --- |
| chatgpt | 14.75 | 15.69 | `chatgpt-port` on Linux |
| claude-code | 2.59 | 2.28 | Linux `agent-port-colors` and `host-install`, shared with Codex |
| codex | 6.66 | 4.68 | Same agent files and setup parser checks |
| ghostty | 2.10 | 1.70 | Shared artifacts and setup on Linux. The Orca formatter and native file share rendering code. |
| obsidian | 5.54 | 5.54 | Three `obsidian-*` files on Linux, including shell fixtures and static Windows helper checks |
| orca | 1.74 | 1.61 | `orca-theme`, shared `host-install` and `orca-install` (PowerShell 7.4+ on Linux) |
| telegram | 1.73 | 1.43 | `telegram-port` and `telegram-publish` on Linux with fixtures |
| warp | 19.79 | 15.52 | Artifact cases and replacement/backup behavior in Linux `port-setup` |
| windows | 1.26 | 1.39 | All `windows-*` files, browser CSS fixtures and four hosted Windows jobs |

Keep shared artifact sets, catalogue, capability, contrast, preservation,
guides, setup and token digest assertions. No other port has a dedicated
Windows runner requirement. The four jobs are still a policy requirement
on **every** port change. Native DLL and offscreen tests, the shell Startup
link and the Windows PowerShell 5.1 setup pass need Windows. PowerShell 7
also exercises lifecycle fixtures on Linux. A structural test does not
establish an actual host import.

### Hosted case costs behind the skips

I matched passing test names from the local TAP files to v5 job logs,
including both Windows setup engine names. Values are the sum of matched
case seconds per run, rounded. One cold and two warm samples per row.
The oldest run had one font case and the others had two. Linux install
excludes the native Startup case. Job wall times above include setup and
teardown and remain the basis for the lane target.

| Runner and file or subset | Cold | Warm p50 | Warm max |
| --- | ---: | ---: | ---: |
| Linux `host-install` | 26.69 | 24.24 | 24.55 |
| Linux `orca-install` | 293.54 | 200.99 | 205.04 |
| Linux `windows-install` | 152.33 | 140.43 | 146.15 |
| Linux `windows-setup` | 15.65 | 9.62 | 10.18 |
| Linux `windows-font` | 1.88 | 1.43 | 1.55 |
| Linux `windows-port` | 487.51 | 584.25 | 641.62 |
| Windows `windows-port` excluding lock screen | 343.34 | 455.51 | 576.35 |
| Windows `windows-port` lock screen | 119.72 | 188.49 | 219.77 |
| Windows `windows-install` | 194.69 | 216.93 | 263.48 |
| Windows `windows-font` | 0.85 | 1.15 | 1.37 |
| Windows `windows-compatibility` | <0.01 | <0.01 | <0.01 |
| Windows `windows-setup` | 13.64 | 14.30 | 16.98 |
| Windows `windows-native` | 223.27 | 262.58 | 288.22 |

The 133 Linux `windows-port` cases alone consumed 488–642 seconds summed
per run. The 52 Orca installer cases also exceed the PR target
in each sample. These files now run in separate port jobs. Do not add their
times together to predict elapsed savings because Node runs files in parallel.

## Routing and target

[Current CI](ci.md) keeps validation including the private-material scan,
committed output drift, non-port contracts, UI typecheck and tests, pack
with built CSS and density checks, both active browser suites and
**clean-install-proof with `skipLibCheck: false`** on the actual artifact.
Publication is independent of path selection.

Subtracting the root test step from the old `check` jobs leaves 35, 28
and 33 seconds (562−527, 587−559 and 707−674). The middle estimate
is 33 seconds. The warm medians for pack and proof plus the old gate
median total 83 seconds on the sequential path. That leaves about
64 seconds of the 180 second target for regeneration, gate checkout,
cache differences, handoffs and runner delays. Selection overlaps
`check`. The two core shards and browser checks overlap pack and proof.
This is a planning budget. Hosted PR timing after rollout is still needed.

### Local shard run

On Linux x64 with Node 24.22.3, pnpm 12.29.0, a frozen install and a UI
build, I ran `REQUIRE_UI_DIST=1 node scripts/ci/shards.mjs <job>` with the
default all-port selection. Each row gives one Node test runner duration
including file startup. Runs shared host resources with other checks, including
the full root suite. Setup, dependency installation, generation, UI checks,
runner queues and the gate are outside these timings.

| Job | Files | Seconds | Passed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| `linux-core` | 24 | 22.65 | 121 | 0 |
| `linux-exports` | 9 | 26.54 | 42 | 0 |
| `linux-ports` | 13 | 31.78 | 186 | 2 |
| `linux-host` | 2 | 79.83 | 61 | 0 |
| `linux-orca` | 2 | 0.77 | 7 | 50 |
| `linux-windows` | 12 | 7.11 | 53 | 58 |
| `linux-windows-port` | 1 | 358.59 | 133 | 0 |

The slower of the two docs/component shards took 26.54 seconds locally.
The Windows port file alone exceeded 180 seconds both here and in an
earlier run (276.01 seconds before adding the empty-file guard). All
63 files ran across the seven shards, with 603 passes, 110 skips and no
failures. Skips reflect missing PowerShell, native Windows, dash and
BusyBox. A hosted end-to-end median cannot be derived from this run.

### Selection inputs

The selector computes the union over changed paths including both sides of renames and
deletions. It uses the PR merge base or the push before/after pair. A tag push
of **any** name, a manual dispatch, missing history, an incomplete diff or
unclassified routing inputs select **all nine ports and all four Windows
jobs**. Ordinary docs and UI-only changes stay on core. Treat generated
source drift as a failure even when no port test lane is selected.

| Path or input | Port selection and dependency |
| --- | --- |
| `ports/<id>/**` including generated files and evidence | Select that ID and its shared contracts. The two agent host maps also feed the Orca specimen. A change to shared `ports/README.md` selects the catalogue and all ports. |
| `theme.json`, `tokens/**`, `exports/tokens.resolved.json` | All nine. Every `port.json` hashes the **whole** resolved export including non-default profiles. A role-only diff misses digest invalidation. |
| `exports/token-tables/**`, `exports/ui/**`, `exports/llms-full.txt` | Generated documentation stays on core, including regeneration and drift checks. |
| `.changeset/*.{md,json}`, `packages/ui/{examples,cli}/**`, `scripts/lib/ui-{cli-metadata,metadata,page-text,skill}.mjs`, `scripts/lib/retired-values.json`, `scripts/verify-clean-install.mjs`, `schemas/ui-contract.mjs` and its JSON, `tests/{site,ui}-*.test.js`, `tests/browser/docs-shell.spec.js`, `tests/page-{allow,leak}/*.json` | Core. No port, host, Orca, Telegram or Windows suite imports or names them (`tests/ci-select.test.js`). The credential scan over `scripts/` and `schemas/` runs in core (`tests/credential-readers.test.js`). `scripts/lib/ui-rules.mjs` selects all nine: port tests import it through `exports.mjs`. |
| `scripts/generate.mjs`, `scripts/lib/{generators,exports}.mjs` | All nine ports on Linux. Native Windows also runs when the diff includes a path under `ports/`, a Windows-specific input or an input requiring the full matrix. |
| `scripts/lib/{port-artifacts,validators,tokens,color,contrast,eligibility,fs,port-capabilities,port-presentation,install-guides,usage,usage-generator}.mjs` | All nine with native Windows. Shared validation, format dispatch, mappings, guides, catalogue, usage and export digests cross port boundaries. Ghostty and Warp emit inline in `port-artifacts.mjs`. Orca also calls the Ghostty formatter. |
| `schemas/{theme,tokens,roles,port,port-capabilities,usage,safe-path,eligibility}.mjs` and corresponding emitted schemas | All nine through profile validation, mapping checks, safe filenames and catalogue validation. Route `schemas/chatgpt.mjs` to ChatGPT and `schemas/lock.mjs` to Claude Code, Codex and Orca. Other proven UI-only schemas stay on core. Unknown schema edges widen to all. |
| `setup.{cmd,mjs}`, `scripts/lib/port-setup.mjs`, shared port tests, helpers and preservation fixtures | Shared setup reads all nine manifests and pinned exports. Run all nine for shared inputs. For dedicated tests use their port, including Windows native fixtures and browser specs. |
| `scripts/lib/host-install/**`, `ports/{claude-code,codex}/host.json` | Shared host-install code selects all nine. The resolver and specimen span the agent ports. The file helpers also reach Windows, Obsidian Android and preservation tests. A single agent host map selects its owner and Orca. |
| `scripts/lib/chatgpt-port.mjs`, `scripts/lib/obsidian-port.mjs`, `scripts/lib/orca-port.mjs`, `scripts/lib/telegram-port.mjs` | Corresponding port. Inputs include ChatGPT presets and samples, Obsidian role map and installers, Orca host/theme/specimen JSON, Telegram cloud configuration, contract and key/coverage registries. |
| `scripts/lib/windows-{port,template,folder-icon,markdown}.mjs`, `scripts/windows/**`, `scripts/ci/prepare-windows-compiler.ps1`, `tests/windows-*`, `tests/helpers/windows-*` | Windows. The generator reads host and dependency JSON, scripts, logo, native templates and bundled runtime. Include Markdown and Search browser checks. |
| `package.json`, workspace manifests, `pnpm-{lock,workspace}.yaml`, CI selector, registry, workflows and actions | Treat shared dependency, runner and routing changes as generator or port test infrastructure changes. Select all nine conservatively. Map `scripts/ci/deployed.mjs` to Telegram. |
| `scripts/tooling/{git,npm}.mjs` | Git feeds selection and Dependabot refresh. Use full coverage for selection changes. The pnpm wrapper feeds pack, clean proof, refresh and Telegram tests. Include Telegram and core, widening to all when dependency resolution changes. The deferred portal CLI and static server have no port importers. |

On ordinary diffs the four Windows jobs run together for **any port change**
(including non-Windows ports) and the shared inputs that require the full
matrix. Include Windows test and toolchain changes as Windows port changes.
All four also run on tags and on shared setup, dependency or control
changes. The Linux browser step stays in the UI suite.

### Gate, cache and verification

The [workflow contract](ci.md#selection-and-gate) describes the single
gate result, PR-only cancellation, isolated pnpm caches and regeneration
before digest checks. The selector and workflow tests cover narrow,
mixed, unknown, missing-history and tag cases, the exact jobs and their
skip and failure semantics, and ownership of every root test file.
The full local command remains unchanged.

For hosted lane samples, report run queue time as run `run_started_at` minus
`created_at`, first-runner wait as the first executing job's start minus
`run_started_at`, and execution time as gate completion minus that job's start.
Exclude skipped jobs when finding the first start. Report the event, run link
and gate result with those intervals. A PR changing CI controls selects the
full matrix. Use a docs-only PR to sample the docs and component lane.

### CI tuning rollout (historical measurement)

GitHub Actions recorded these timings on attempt one, in seconds. The
[pull request](https://github.com/j3w1/theme/pull/147) changed CI controls
and selected the full matrix. GitHub reported one CI run on the topic
branch's reviewed commit. The `v5` push ran on the merge commit.

| Run | Workflow queue | First-runner wait | Execution through gate | Gate |
| --- | ---: | ---: | ---: | --- |
| [Pull request](https://github.com/j3w1/theme/actions/runs/50245765777) | 0 | 3 | 645 | `release-gate` passed |
| [Push to `v5`](https://github.com/j3w1/theme/actions/runs/50247421907) | 0 | 3 | 757 | `release-gate (non-PR)` passed |
