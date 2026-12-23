# j3w1/theme agent instructions

This repository **defines** the j3w1 theme: one versioned specification with
exact tokens, component rules, machine exports for agents, and a portal at
`https://j3w1.github.io/theme/` with a compact `/reference/` hub, component
detail on `/components/<id>/`, and `/reference/contrast/` and
`/reference/decisions/`. If you are applying the theme somewhere else, read
`agents/consume.md` instead of this file.

<!-- ui-rules:start -->
## @j3w1/ui 5.0.0-alpha.0 reuse rules

Reuse shipped components, layouts, sidebars and tokens as they are. Extend only through props, slots, tokens and scoped styles. Do not restyle a core component. Fonts live in `fonts/`. Run `j3w1-ui check` before finishing consumer work.

Read the shipped component briefs in `exports/ui/briefs/` and their matching JSON contracts in `exports/ui/contracts/`.
<!-- ui-rules:end -->

## Required reading, in order

For a workstation request such as “Windows updated, apply the theme”, start
with [the Windows update procedure](ports/windows/UPDATE.md).

1. `README.md`, then `theme.json` (versions, profiles, entry points).
2. `spec/identity.md`, `spec/foundations.md`, `spec/accessibility.md`,
   `spec/portability.md`, and `spec/decisions.md` (what is approved and what
   is only proposed).
3. The token files the profile lists, and `schemas/roles.mjs` for the required
   role set.
4. The component you are touching: `spec/components/<id>.md`, its
   `<id>.demo.html`, `site/src/styles/components/<id>.css`, and its browser
   spec if one exists.

Historical material under `references/` is evidence of origin, not authority.
Images never override tokens.

## Source of truth

Literal values live in `tokens/`, meaning and permitted uses in `spec/`, native
keys in port mappings, test facts in evidence records (D-000). A contradiction
between spec and tokens is a defect to resolve, not a choice to make.

Generated, never edited by hand: `exports/`, `schemas/json/`,
`site/src/styles/tokens.generated.css`, the port files under `ports/*/dist/`,
`ports/orca/install/specimen.json`, and the marker blocks in `README.md`,
`agents/consume.md` and the port guides. Edit their sources and run
`pnpm run generate`. Built (gitignored, never committed): `packages/ui/dist/`
is built from `packages/ui/src/` by `pnpm --filter @j3w1/ui build`.

## The check loop

CI rules and the v5 check pipeline live in `docs/ci.md` (`scripts/ci/proofs.json`
and `scripts/ci/select.mjs`). Every push, pull request and `workflow_dispatch`
runs the core checks and selects applicable port jobs. Tags run all nine
ports. `release-gate` is the required check. Inspect the CI plan before you push:

```
node scripts/ci/select.mjs --event pull_request --base origin/v5 --head HEAD
```

Heavy tests run on GitHub; run only the quick checks locally (owner decision,
card `oq-43c4a5d4`, Telegram update 250261403):

1. **Locally (quick checks only):** `pnpm run generate` (after any source
   change; `pnpm run check` only reports drift), `pnpm run validate`,
   `pnpm run check`, `pnpm --filter @j3w1/ui build`, `pnpm test` (unit; two
   tests skip without that build), `pnpm --filter @j3w1/ui typecheck`,
   `pnpm --filter @j3w1/ui test` (and
   `npm run build && npm run test:dist` plus one `test:smoke` where applicable).
   **No local `test:all`, no parallel Playwright or parity runs.**
2. **Hosted (full suite & parity):** the full browser suite (`test:browser:ui`,
   `test:browser:ports`, `ui:pack` + `ui:proof`, and Windows jobs) runs hosted
   on the pull request (CI selection) or by `workflow_dispatch` on the branch
   when the change needs the whole matrix. A job is done only when the hosted
   gate (`release-gate` on pull requests, `release-gate (non-PR)` on
   `workflow_dispatch` / push runs) is green on the exact head. Run the P5
   v1.38 parity matrix hosted via `.github/workflows/parity.yml`
   (`workflow_dispatch`, inputs `components`, `ref`, `scales`; never
   a required gate) and download its artifacts (`parity-report.json`,
   `summary.json`, per-capture `diff.png`, `allowances.json`) with
   `gh run download` instead of running parity locally.
3. **Local browser debugging:** run a local browser test only to debug one
   failing spec, niced and with one worker (`nice -n 10 ... --workers=1`).
4. **Unrelated hosted failures:** on a hosted failure in code the change does
   not touch, re-run the failed jobs once; a second failure means diagnose. No
   gate, tolerance or test is weakened, and the evidence rules in "Execution
   evidence" are unchanged.

`pnpm run test:all` (`npm run test:all`) remains the defined whole-suite
command in `package.json` for the retained Linux suites (source validation,
drift check, `@j3w1/ui` build/typecheck/unit tests, root unit and port tests
including the density contract, package pack + clean-install proof, and the
`@j3w1/ui` and site-independent Windows port Playwright suites), while hosted
CI (PR selection and `workflow_dispatch`) executes those suites as separate
jobs rather than locally on the dev box; the 4 `windows-*` jobs run on
`windows-latest` in CI. The old 4.0 Astro site build, `tests/dist/*.test.js`,
and site-dependent `tests/browser/` specs are explicitly deferred until Job 4
replaces the site (`docs/ci.md`).

On v5, the active Playwright suites (`test:browser:ui` and `test:browser:ports`)
use the `list` reporter and do not write `test-results/evidence.json` while the
4.0 site-wide suite is deferred until Job 4. Still keep explicit `verification`
annotations and the shared evidence fixture on every browser test, and report
checks that were not run separately from checks that passed.

## What you may do without a decision

Fix generation, mapping, rendering, test and documentation defects within the
existing rules. Tighten a schema without adding meaning. Add or correct
evidence. Add a component whose every token reference resolves to an approved
role.

## What needs a decision entry first

A new colour or a change to an approved value. A new role or a renamed role.
A change to the focus, selection or contrast rules. A new profile. Promoting
anything from `proposed` to `approved`. Changing the licence boundaries.
Open a `proposed` row in `spec/decisions.md` with context and alternatives;
only the owner changes a status.

## Never

- Weaken a test, add a tolerance, or remove a state to obtain a green result.
- Add a literal colour to a stylesheet or demo; only token variables.
- Commit vendor template material, credentials or private project data.
  `scripts/lib/private-material.mjs` holds the scan; the words it forbids are
  not repeated anywhere else.
- Font files only in fonts/, only when listed with a checksum.
- Link to or import from the user site outside `/theme/`; there is no live
  import from `j3w1.github.io` and no bidirectional synchronisation.
- Mark a port `verified` without a real import and matching evidence.
- Modify `j3w1/j3w1.github.io` or `j3w1/1w3j` from this repository.
- Put normative content behind JavaScript or inside `<details>` on the site.
- Use `main` in any URL an agent is meant to fetch; exports embed the tag.

## Conventions

pnpm workspace with `pnpm install --frozen-lockfile`, Node 24, ES modules, no linter (the contract tests are the
style guide), generated files committed and drift-checked, LF line endings,
kebab-case ids, closed lists in `schemas/`. Anchors come only from
`scripts/lib/anchors.mjs`. Outputs contain no timestamps and no commit hashes,
with one exception: `theme.json`'s `release.commit` (recorded after its tag
exists) and the install commands generated from it into the port guides.
Commits are conventional (`feat:`, `fix:`, `docs:`, `spec:`, `tokens:`,
`site:`, `chore:`) and explain why.

## Hex swatches (D-014)

Every visible CSS hex literal on the site gets its generated inline swatch from
the whole-page build transform; never add or maintain one by hand. Runtime
renderers, such as the token inspector, use the same literal parser and
presentation helpers and never scan the DOM for colours. Source text, copied
text and machine exports stay unchanged. The three gates are
`tests/hex-literals.test.js`, `tests/dist/hex-swatches.test.js` and
`tests/browser/hex-swatches.spec.js`.

## Execution evidence

- `tested` stays the compatibility alias for `testImplemented`; it is never a
  pass. A test in the matrix proves rendering coverage only.
- Every browser test needs an explicit `verification` annotation naming its
  component, category, states, variants and limits, and uses the shared
  evidence fixture for the real environment metadata.
- Keep the exact specimen bytes. Run records go in the ignored `test-results/`,
  never in the committed exports.
- Do not claim a manual keyboard or screen-reader pass without a recorded
  protocol and environment.

## How this repository delivers

This summarises the rules above and in `README.md`; it adds none.

- Work happens on a task branch and reaches its target through one pull
  request, delivered as a Pod objective with `pod deliver`. Theme 5.0 work
  targets `v5`.
- The CI pipeline and deferred 4.0 site suites are documented in `docs/ci.md`
  (`scripts/ci/select.mjs`, `scripts/ci/proofs.json`). Run quick checks locally
  before you push; heavy browser suites and the whole-suite matrix run as
  hosted CI jobs on GitHub (PR selection or `workflow_dispatch`; do not run
  `pnpm run test:all` locally). `release-gate` on the exact PR head (or
  `release-gate (non-PR)` on `workflow_dispatch` / push) is the required gate.
  Active v5 Playwright runs do not write `test-results/evidence.json` while the
  4.0 site-wide suite is deferred until Job 4.
- A merge takes the exact reviewed candidate, a green `release-gate` on that
  head, and any live acceptance the objective's criteria name.
- Releases are tags. `theme.json` records the release and its commit, and
  consumers and exports pin the tag, never `main`. On `v5`, the tag-only
  `release` job runs after `pack`, `clean-install-proof`, and `release-gate`
  pass to publish the verified `.tgz` to npm via trusted publishing (`npm`
  environment, `id-token: write`, provenance) and attach the same `.tgz` and
  `release.json` to the GitHub release (`docs/release.md`); Pages portal
  deployment is deferred until Job 4 replaces the 4.0 site (opt-in Telegram
  publication runs on `main` pushes after `release-gate`).

## CE Meta integration

This repository joined the CE Meta portfolio on 2026-09-22. Nothing is installed here and
nothing is imported: CE Meta is a service that reads this repository through one GitHub App
installation, and this section is the cooperation contract an agent working in it needs.

**It writes labels here.** This repository is named by `classification_authority.repositories` in
[`policy/object-metadata.yaml`](https://github.com/j3w1/ce-meta/blob/main/policy/object-metadata.yaml)
and by `coverage_repositories` in
[`policy/label-management.yaml`](https://github.com/j3w1/ce-meta/blob/main/policy/label-management.yaml),
so the App's labels writer applies the exact managed label set that reviewed policy decides for each
object here, and the label-definition writer keeps the canonical label definitions here. Whether any
other writer reaches an object here — a rule in `policy/repository-metadata.yaml`, or a Project
membership grant — is stated by that policy and its live grant, not by this file. An object whose
reviewed evidence decides nothing sits at `NEEDS_REVIEW` or `HOLD` and writes nothing.

**Protected CE label prefixes:** `ce-systems`, `cross-repo`, `historical-evidence`, `type:`,
`area:`, `concern:`. Labels outside them are never touched — including the ones GitHub creates by
default and the ones Dependabot applies. Within them CE Meta is authoritative once a writer
reaches this repository: a reviewed rule states an object's whole managed label set, so a CE label
added by hand and absent from that rule is drift, and the sweep removes it.

**Do not hand-label to steer it.** An object labelled by hand to influence classification is not
configuration, it is drift the next sweep removes — and it spends a breaker budget doing so. If
the labels are wrong, the reviewed policy is wrong: report the exact object, the policy digest,
the plan and the readback, and the fix is a policy change.

**Classification decides labels; it is not only evidence.** Every sweep classifies uncovered
objects, and since [ADR 0038](https://github.com/j3w1/ce-meta/blob/main/docs/adr/0038-reviewed-classification-rules-as-label-authority.md)
a complete, canonical, unambiguous classification derived from reviewed rules *is* an object's
exact managed label set where no explicit reviewed rule covers it — in the repositories that
declaration names.

The half that fails closed matters more here. An object whose evidence does not decide a single
`type:` and a single `area:` sits at `NEEDS_REVIEW` and writes nothing. Since
[ADR 0039](https://github.com/j3w1/ce-meta/blob/main/docs/adr/0039-semantic-pr-evidence.md) a pull request is classified from the
files it changed **as well as** its title: where they disagree in an exclusive namespace structure
wins and the title rule's whole contribution is set aside, and where they agree they merge. Within
one class of evidence there is no principled winner, so two conflicting title rules and two
conflicting structural rules both fail closed. An incomplete changed-file list fails a *universal*
fact closed — "every path here is documentation" cannot be established from a truncated list — but
an *existential* one can still hold.

Since [ADR 0046](https://github.com/j3w1/ce-meta/blob/main/docs/adr/0046-classification-evidence-from-title-convention.md) the
classifier reads this portfolio's own title conventions: a conventional-commit prefix
(`feat:`, `fix:`, `ci:`), a leading imperative verb, or an identifier or bracketed tag followed by
one. The identifier itself is skipped and cannot be read — the patterns answer identically for any
scheme — so a `CE-####` prefix implies neither a type nor an area. What decides a type is the verb
after it.

**No CE task identifier is allocated by any of this.** CE Meta cannot create `CE-GD`, `HQ`,
`IAR`, `IAP`, `MQ`, `D3` or `DONE` state, approve anything, mark anything ready, or merge. This
repository's existing delivery process is untouched.

**Do not create a competing writer.** A second workflow, Action or agent writing the same labels or
the same Project membership is exactly the failure `NO_DUAL_WRITER` exists to prevent. Project
membership is written by the owner-authenticated Project bridge, never by the App, and Project
Status belongs to GitHub's own native workflows rather than to CE Meta.

**This repository's profile is reviewed policy, not a claim made here.** Its role is `design-system`, its
membership writer is `OWNER_AUTHENTICATED_BRIDGE`, its default area is `area:design-system`, and the prefixes
above are what protected policy currently allows it. Read them from
[`policy/repositories.yaml`](https://github.com/j3w1/ce-meta/blob/main/policy/repositories.yaml) rather than from this file, and
verify the live grant before assuming a writer is active — a grant names exact repositories and,
at a canary ring, exact objects, so being in the allowlist is not the same as being covered by a
live grant.
