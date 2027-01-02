# j3w1/theme agent instructions

This repository **defines** the j3w1 theme: one versioned specification with
exact tokens, component rules, machine exports for agents, and a portal at
`https://j3w1.github.io/theme/` with `/introduction/`, component detail on
`/components/<id>/`, `/tokens/`, `/contrast/`, and `/changelog/`. If you are
applying the theme somewhere else, read `agents/consume.md` instead of this
file.

<!-- ui-rules:start -->
## @j3w1/ui 5.8.1 reuse rules

**I use the theme** · [Choose a release](https://github.com/j3w1/theme/releases) · [Consumer guide for 5.8.1](https://github.com/j3w1/theme/blob/v5.8.1/agents/consume.md)
New app or fresh redesign? Choose the current stable release first. Old locks describe the existing app. Small change? Keep its compatible pin. Read the guide at the chosen commit.
Start with the person's task. Black page and navigation, rose text, compact controls. Reserve tint for its named role.
Menu and navigation links use `J3Link` with `variant="navigation"` (no underline; `aria-current="page"` for the current page).
[Principles](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/principles.md) · [Page patterns](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/patterns.md) · [Chat](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/messaging.md) · [Components](https://github.com/j3w1/theme/blob/v5.8.1/exports/llms.txt)
Choose the screen pattern, then read the chosen briefs and contracts. Use the shipped kit. The guide covers Vue, one HTML file and host limits.
Before showing it, report the pin, check scope, pictures, keyboard path, recovery and deviations.
**I change the theme** · [Contributor instructions](https://github.com/j3w1/theme/blob/v5.8.1/AGENTS.md) · [Approved rules](https://github.com/j3w1/theme/blob/v5.8.1/spec/rules/README.md)

Reuse shipped components, layouts, sidebars and tokens as they are. Extend only through props, slots, tokens and scoped styles. Do not restyle a core component. Fonts live in `fonts/`. Run `j3w1-ui check` before finishing consumer work.

Read the shipped component briefs in `exports/ui/briefs/` ([pinned release](https://github.com/j3w1/theme/tree/v5.8.1/exports/ui/briefs)) and their matching JSON contracts in `exports/ui/contracts/` ([pinned release](https://github.com/j3w1/theme/tree/v5.8.1/exports/ui/contracts)).
<!-- ui-rules:end -->

## Required reading, in order

For a workstation request such as “Windows updated, apply the theme”, start
with [the Windows update procedure](ports/windows/UPDATE.md).

1. `README.md`, then `theme.json` (versions, profiles, entry points).
2. `spec/identity.md`, `spec/foundations.md`, `spec/accessibility.md`,
   `spec/portability.md`, `spec/rules/README.md` (the rules by id: what must
   be true, why, and the test that covers it), and `spec/decisions.md` (what is
   approved and what is only proposed).
3. The token files the profile lists, and `schemas/roles.mjs` for the required
   role set.
4. The component you are touching: `packages/ui/src/components/<Name>.vue`, its
   styles in `packages/ui/src/styles/components/`, its brief
   `exports/ui/briefs/<id>.md` and contract `exports/ui/contracts/<id>.json`,
   the rules in `spec/rules/` that name it, and its browser spec in
   `packages/ui/tests/browser/`.

Historical material under `references/` is evidence of origin, not authority.
Images never override tokens.

## Source of truth

Literal values live in `tokens/`, meaning and permitted uses in `spec/`, native
keys in port mappings, test facts in evidence records (D-000). A contradiction
between spec and tokens is a defect to resolve, not a choice to make.
Docs site page text (`packages/ui/src/metadata/page-text.json`) is for people only; agent instructions and exhaustive API details live in `agents/consume.md`, `exports/ui/briefs/` and `exports/ui/contracts/`.

Generated, never edited by hand: `exports/`, `schemas/json/`,
the port files under `ports/*/dist/`,
`ports/orca/install/specimen.json`, and the marker blocks in `README.md`,
`agents/consume.md` and the port guides. Edit their sources and run
`nice -n 15 node scripts/generate.mjs`. Built (gitignored, never committed): `packages/ui/dist/`
is built from `packages/ui/src/` by `pnpm --filter @j3w1/ui build`.

## The check loop

CI rules and the check pipeline live in `docs/ci.md` (`scripts/ci/proofs.json`
and `scripts/ci/select.mjs`, D-107). Pull requests run core checks and select
applicable browser, packaging and port jobs (with responsive-only `narrow`
checks, prod-only SSR and coarse PR gzip ceilings); pushes to `main` run the
fast checks (`select`, `check`, `pack`, `linux-exports`); nightly (`schedule`),
`workflow_dispatch` and `v*` release tags run the full matrix including every
port, all `narrow` specs, Lighthouse, dev+prod SSR and strict size budgets.
`release-gate` is the required check.

Checks run only on GitHub's hosted CI, never on the shared development host
(decision by j3w1, 2026-12-24):

1. **On the host:** run only the generator, once per change that needs it, and
   commit what it writes: `nice -n 15 node scripts/generate.mjs`. Run no test,
   typecheck, build, lint, `validate` or `check` there, not even for one file.
2. **On GitHub:** push, and CI selects and runs the checks. Put several small
   fixes in one push. Use `workflow_dispatch` on the branch when the change
   needs the whole matrix. Read the result before you ask for a merge: a job is
   done only when the hosted gate (`release-gate` on pull requests,
   `release-gate (non-PR)` on `workflow_dispatch` / push runs) is green on the
   exact head.
3. **Unrelated hosted failures:** on a hosted failure in code the change does
   not touch, re-run the failed jobs once; a second failure means diagnose. No
   gate, tolerance or test is weakened, and the evidence rules in "Execution
   evidence" are unchanged.

`docs/ci.md` lists what each job runs.

The active Playwright suites (`test:browser:ui` and `test:browser:ports`)
use the `list` reporter and do not write `test-results/evidence.json`. Still keep explicit `verification`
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
- Add a literal colour to a stylesheet or demo; only token variables. Sample
  data that stands for an app's own colour (a graph identity, a brand mark, a
  picked colour, a picture file) is content, not styling.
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

## Execution evidence

- A test file that exists, or a state listed in a contract, is never a pass.
- Every browser test needs an explicit `verification` annotation naming its
  component, category, states, variants and limits, and uses the shared
  evidence fixture for the real environment metadata.
- Keep the exact specimen bytes. Run records go in the ignored `test-results/`,
  never in the committed exports.
- Do not claim a manual keyboard or screen-reader pass without a recorded
  protocol and environment.

## How this repository delivers

This summarises the rules above and in `README.md`; it adds none.

- Work happens on a task branch targeting `main` and reaches it through one pull
  request, delivered as a Pod objective with `pod deliver`.
- The CI pipeline is documented in `docs/ci.md`
  (`scripts/ci/select.mjs`, `scripts/ci/proofs.json`). All checks run as hosted
  CI jobs on GitHub (PR selection or `workflow_dispatch`), none on the
  development host. `release-gate` on the exact PR head (or
  `release-gate (non-PR)` on `workflow_dispatch` / push) is the required gate.
  Active Playwright runs do not write `test-results/evidence.json`.
- A merge takes the exact reviewed candidate, a green `release-gate` on that
  head, and any live acceptance the objective's criteria name.
- Releases are tags. `theme.json` records the release and its commit, and
  consumers and exports pin the tag, never `main`. The tag-only
  `release` job runs after `pack`, `clean-install-proof`, and `release-gate`
  pass to attach the verified `.tgz`, `release.json` and the packed docs site to
  the GitHub release (`docs/release.md`). The tag-only `deploy` job then puts the
  packed sites of all releases on GitHub Pages, and the `npm` job publishes the same
  `.tgz` to npm via trusted publishing (`npm` environment, `id-token: write`,
  provenance) once `NPM_PUBLISH` is `enabled` (opt-in Telegram publication runs on `main` pushes after `release-gate`).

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
