---
id: decisions
title: Decision log
order: 90
summary: Numbered design and governance decisions. A token or rule is approved only through an accepted entry here.
---

Statuses: `proposed` (awaiting the owner), `accepted`, `rejected`, `superseded`.
A token moves from `proposed` to `approved` only by an `accepted` decision referenced
in its `$extensions["io.github.j3w1.theme"].approval.decision`. Agents may open
`proposed` entries; only the owner changes a status.

Each entry has a Decision (what was chosen, with `Rule:` naming the section
that holds the rule), a Why (the reason and the rejected alternatives worth
remembering) and a Status line (status, date, who decided, and what later
entries changed). Computed ratios are in `exports/contrast.md`. Entries are
ordered by topic.

## Decisions by topic

### Governance and process

| # | Title | Status | Date | Decided by |
| --- | --- | --- | --- | --- |
| D-000 | Responsibility split: tokens, spec, ports, evidence | accepted | 2026-09-05 | owner (design package) |
| D-002 | v0.1.0 ships the full R1 component inventory | accepted | 2026-09-06 | owner |
| D-004 | Public repository; MIT code, CC BY 4.0 prose | accepted | 2026-09-06 | owner |
| D-005 | Default profile id is `default` | proposed | 2026-09-06 | — |
| D-010 | The site deploys from `main` | proposed | 2026-09-06 | — |
| D-011 | Reference screenshots are cropped before publication | proposed | 2026-09-06 | — |
| D-012 | Exports are committed and drift-checked | proposed | 2026-09-06 | — |
| D-013 | Consumption eligibility is separate from approval | proposed | 2026-09-07 | — |
| D-028 | Merge gates and the deployment gate are different suites | accepted | 2026-09-11 | owner (explicit verification-split instruction) |
| D-031 | Select the checks a change needs; shard the deployment matrix | accepted | 2026-09-26 | owner (explicit CI renovation request, plan approval) |
| D-076 | Parity: delta-1 raster-only at integer DPR | accepted | 2026-12-20 | owner (j3w1, card theme-parity-delta1 "Allow delta 1 with those limits", Analyst A74) |
| D-107 | Tiered CI checks: fast pull requests and main pushes, full matrix on nightly and release tags | accepted | 2027-01-02 | owner (j3w1, card `oq-752b8b8c1bf9b335deba5145` "All cuts, including phone-size tests only at release", #1174) |

### Colour foundation

| # | Title | Status | Date | Decided by |
| --- | --- | --- | --- | --- |
| D-041 | True-black developer palette and semantic terminal colours | accepted | 2026-11-02 | owner (explicit authorization to renovate all ports and replace #0c0909 with true black) |
| D-001 | Controlled three-hue extension for status, diagnostics and diffs | accepted | 2026-09-06 | owner |
| D-003 | Text-role corrections with new in-hue values | accepted | 2026-09-06 | owner |
| D-007 | `border.control` uses `#A3676B` | proposed | 2026-09-06 | — |
| D-008 | Fold site hairlines into `border.divider`; `surface.sunken`; unified overlay border | proposed | 2026-09-06 | — |
| D-023 | True Black / Rose canonical foundation | accepted | 2026-09-08 | owner (explicit selection of candidate I) |
| D-026 | Primary action fill darkens off heritage ANSI 12 | accepted | 2026-09-11 | owner (explicit acceptance after visual review) |
| D-027 | Recede the interactive chrome | accepted | 2026-09-11 | owner (explicit acceptance after visual review) |
| D-029 | Readable terminal and code reds | accepted | 2026-09-26 | owner (explicit selection of values and release in planning) |
| D-030 | Hued syntax roles for opt-in code highlighting | accepted | 2026-09-26 | owner (explicit request for a more colourful Codex, selection of the extended hues) |
| D-032 | Coral slot 6 and a fixed prompt background | accepted | 2026-09-26 | owner (explicit selection of coral and the PowerShell prompt look) |
| D-035 | An accent surface for the user's own content | accepted | 2026-10-06 | owner (Telegram acceptance: own and other people's messages too similar; chose #3d0c0a from a side-by-side comparison) |
| D-036 | A translucent text-selection tint | accepted | 2026-10-06 | owner (Telegram acceptance: Android text selection barely visible; chose 50% from a side-by-side comparison) |
| D-039 | Code and terminal backgrounds: two pairs, two scopes | accepted | 2026-10-15 | owner (explicit choice: keep both, scope them) |
| D-043 | Dim rose quote and reply bar for Telegram | accepted | 2026-12-01 | owner (Telegram card 250260077: "Bar #6e4448 (darkest)" after 250260076 "Still not dark enough") |
| D-044 | Dim rose peer-name role for Telegram Desktop received quotes | accepted | 2026-12-01 | owner (Telegram card 250260093: "Names #a3676b (darker)") |
| D-045 | Diff markers and diff counts use status green/red and muted zero | accepted | 2026-12-02 | owner (j3w1) |
| D-046 | Black scrollbar track, red thumb and `scrollbar` component | accepted | 2026-12-03 | owner (j3w1 via lead relay D17) |
| D-047 | Darker scrollbar thumb hover and white Telegram button text | accepted | 2026-12-03 | owner (j3w1 via decisions D55 and D52, issue #121) |
| D-048 | Theme 5.0 tone ramps and expanded semantic colour roles | accepted | 2026-12-17 | owner (j3w1, 5.0 production plan decisions 236 and 237) |
| D-051 | Theme 5.0 icon colour and stroke tokens | accepted | 2026-12-18 | owner (j3w1, decision 236 and the frozen 5.0 spec line on icon colour) |
| D-052 | Theme 5.0 scrollbar thumb roles | accepted | 2026-12-19 | owner (j3w1, D55 and decision 236 v1.38 final look) |
| D-053 | Theme 5.0 keycap colours | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-055 | Theme 5.0 backdrop role | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-057 | Theme 5.0 skeleton colour role | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-058 | Theme 5.0 title line role | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-059 | Theme 5.0 time underline role | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-060 | Theme 5.0 header strip role | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-062 | color.v5.on-hover and color.v5.on-press | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-064 | color.v5.print-surface | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A38) |
| D-065 | color.v5.aliwangwang | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A38) |
| D-066 | color.v5.diff-remove-text | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A39) |
| D-067 | color.v5.diff-word-add | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A39) |
| D-068 | color.v5.diff-word-remove | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A39) |
| D-069 | color.v5.terminal-text | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A41) |
| D-070 | color.v5.typing-pill | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A43) |
| D-071 | color.v5.latest-count | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A43) |
| D-072 | color.v5.media-scrim | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A43) |
| D-073 | color.v5.data-rule | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A45, widened A49) |
| D-074 | color.v5.toggle-rest | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A49) |
| D-075 | color.v5.tool-frame | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A72) |
| D-077 | color.v5.device-bezel | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A92) |
| D-078 | color.v5.remote-scrim | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look, Analyst A92) |
| D-079 | color.v5.explorer-selected | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look; ref-10 explicit reference, Analyst A93) |
| D-080 | color.v5.explorer-selected-border | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look; ref-10 explicit reference, Analyst A93) |
| D-081 | color.v5.optical-white | accepted | 2026-12-20 | owner (j3w1, decision 236 v1.38 final look; Analyst A104) |
| D-082 | parity tolerance: bounded SVG anti-aliasing (named captures) | accepted | 2026-12-21 | owner (j3w1, words "Allow with hard limits") |
| D-083 | color.v5.danger-fill, danger-fill-border, danger-fill-hover | accepted | 2026-12-21 | owner (j3w1, decision 236 v1.38 final look, Analyst A183) |
| D-084 | color.v5.document-page | accepted | 2026-12-21 | owner (j3w1, decision 236 v1.38 final look, Analyst A195) |
| D-085 | color.v5.busy-ring | accepted | 2026-12-22 | owner (j3w1, decision 236 v1.38 final look; Analyst A205) |
| D-089 | The 5.0 terminal palette | accepted | 2026-12-24 | owner (j3w1, Telegram card oq-3d242b7dfedff5e94e8fa7aa) |
| D-091 | color.v5.diff-word-add-shared, diff-word-remove-shared | accepted | 2026-12-24 | owner (j3w1, D-041 Shared Claude diff colours; renamed only, Analyst A310) |
| D-093 | color.v5.message-own-app | accepted | 2026-12-24 | owner (j3w1, D-035; renamed only, Analyst A317) |
| D-094 | color.v5.quote-bar-app and color.v5.peer-name-app | accepted | 2026-12-24 | owner (j3w1, D-043 and D-044; renamed only, Analyst A327) |
| D-095 | The 4.x tokens and the heritage and extended profiles are removed | accepted | 2026-12-24 | owner (j3w1, Dec 18 instruction and card oq-72546c8cae6d576d86dae89a, "Delete both") |
| D-097 | Rose prose in terminals and agent CLIs | accepted | 2026-12-26 | owner (j3w1, explicit palette choice) |
| D-098 | Make important labels stand apart from nearby text | accepted | 2026-12-27 | owner (j3w1, #1085) |
| D-101 | Soft warm-grey default UI text with rose as accent | superseded | 2027-01-01 | owner (j3w1, never released; superseded by D-102, #1146) |
| D-102 | Rose default UI text with darker rose second lines | accepted | 2027-01-01 | owner (j3w1, "B. Darker rose" with marked picture, Director msg_e56bd65de08a, #1146) |
| D-103 | True black at rest: no tinted container backgrounds | accepted | 2027-01-02 | owner (j3w1, card oq-a4cf97af42a9d072d26d0250 "Yes, fix it now" and theme lead tab "yes i agree", #1151) |
| D-104 | Red is the default for every chart, never rose alone | accepted | 2027-01-02 | owner (j3w1, Jan 2: "the default for bars and graphs in j3w1/theme must be a slightly dark tintent red color"; "the chosen default should always be the dark red", #1166) |
| D-106 | No one-sided coloured marks; selection is a soft tint and white text | accepted | 2027-01-02 | owner (j3w1, Jan 2: "i dont like these red vertical lines at all. j3w1 theme should remove them or forbid them. there must be a much subtler approach", #1171; Jan 2, 21:39: "i like how we use some 'dark rose' nearly gray scrollbars in someplaces because it enahances the vuisuals. but i just want to make sure the the standards in j3w1/theme support it too. because it is a good improvement , this means that not always all j3w1/theme scrollbars must be red all the time", #1197) |
| D-108 | Non-direction currency coins (28 px); unread row mark; scroll arrows follow thumb | accepted | 2027-01-02 | owner (j3w1, card `oq-66436753f6d0d94748d8a662` "B: one colour per currency", #1180) |
| D-109 | Orca-aligned status colours, working indicator and PR state icons | accepted | 2027-01-02 | owner (j3w1, Jan 2 requests, #1167) |

### Typography and density

| # | Title | Status | Date | Decided by |
| --- | --- | --- | --- | --- |
| D-009 | Density modes `compact` and `comfortable` as tokens | proposed | 2026-09-06 | — |
| D-033 | Rose prose, semantic content headings and inherited bold | accepted | 2026-09-28 | owner (explicit implementation plan) |
| D-037 | Display and title type sizes | accepted | 2026-10-14 | owner (G2 authority review) |
| D-038 | Compact is the default density | accepted | 2026-10-14 | owner (explicit instruction at the G1 design review) |
| D-087 | One density: compact; `data-density="comfortable"` is removed | accepted | 2026-12-24 | owner (j3w1, decision 236 v1.38 final look, plan rule 7, Analyst A266) |
| D-088 | Pasted amounts state their format (`pasteLocale`) | accepted | 2026-12-24 | owner (j3w1, card oq-f09bd87cbfb6eae17a904743, "Build before 5.0"; Analyst A288) |
| D-090 | The lit keycap takes v1.38's whole look; `color.v5.key-lit-edge` is removed | accepted | 2026-12-24 | owner (j3w1, decision 236 v1.38 final look, Analyst A308) |
| D-049 | Theme 5.0 typography, Hack Nerd Font, Inter, sizing, and motion tokens | accepted | 2026-12-17 | owner (j3w1, 5.0 production plan decisions 236 and 237) |
| D-056 | Theme 5.0 text sizes in rem | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-061 | v5 text sizes keep v1.38's computed rem | accepted | 2026-12-19 | owner (j3w1, decision 236 v1.38 final look) |
| D-096 | Keep larger phone text and bold page-head trail on the 5.0 site | accepted | 2026-12-25 | owner (j3w1, Dec 25: "keep the larger text"; "keep the small line above the tilte as bold") |

### Interaction and components

| # | Title | Status | Date | Decided by |
| --- | --- | --- | --- | --- |
| D-006 | Focus-ring rule, including invalid + focus | proposed | 2026-09-06 | — |
| D-014 | Automatic inline literal color previews | rejected | 2026-12-26 | owner (j3w1, card oq-25f62f745cea44ff9a52921c, "Drop it: remove the leftover code") |
| D-015 | Clarify component mappings exposed by consumption acceptance | proposed | 2026-09-07 | — |
| D-024 | Distinguish links from body text and headings | accepted | 2026-09-08 | owner (explicit preview correction) |
| D-025 | Theme interactive controls throughout the portal and demo | accepted | 2026-09-09 | owner (explicit native-control replacement request) |
| D-040 | One contrast focus ring for fills and invalid fields | accepted | 2026-10-15 | owner (explicit choice: one role, focus.ring-contrast) |
| D-042 | Hover helpers follow the pointer; long ones scroll and pin | accepted | 2026-11-06 | j3w1 (answered Accept D-042 on CE card oq-95b0074a4e1c13c6bd1652ce) |
| D-050 | Theme 5.0 CSS cascade layers, `.j3-` class prefix, and 1px solid focus ring | accepted | 2026-12-17 | owner (j3w1, 5.0 production plan decisions 236 and 237) |
| D-054 | Theme 5.0 anchored popups supersede D-042 | accepted | 2026-12-19 | owner (j3w1, decision 110 on Dec 12 and decision 236 v1.38 final look) |
| D-092 | Chart series are solid; stripes and dashes mean forecast | accepted | 2026-12-24 | owner (j3w1, answered "Solid, as in the mockup" on CE card oq-7ea6182c28a3f52e3cf5199e) |

### Site, tools and distribution

| # | Title | Status | Date | Decided by |
| --- | --- | --- | --- | --- |
| D-016 | Pinned release comparison report and historical rendering | proposed | 2026-09-08 | — |
| D-017 | Private framework parity evidence | proposed | 2026-09-08 | — |
| D-019 | One-way namespaced Figma Variables bridge | proposed | 2026-09-08 | — |
| D-020 | Bounded local validation and recovery workflow | proposed | 2026-09-08 | — |
| D-021 | Local form composition with versioned data | proposed | 2026-09-08 | — |
| D-022 | Local visual selection before agent implementation distribution | proposed | 2026-09-08 | — |

### Ports

| # | Title | Status | Date | Decided by |
| --- | --- | --- | --- | --- |
| D-018 | Declared port capabilities and fresh import evidence | proposed | 2026-09-08 | — |
| D-034 | Versioned Windows native and Windhawk adapters | accepted | 2026-09-28 | owner (explicit implementation plan) |
| D-099 | Orca app theme active tab, chat, floating chrome, primary button and selected row tokens | accepted | 2026-12-28 | owner (j3w1, card oq-240f8e3fb546582cf3a91bb7) |

## D-041 True-black developer palette and semantic terminal colours

**Decision.** Use true black for the default editor and terminal interiors and
ANSI 0, warm rose-black application layers and red borders, rose ordinary application text
(`#e99499`), bright rose terminal prose, prompts, UI labels and ANSI 7/15 (`#ffa2a7`),
and distinguishable green, amber, blue, violet and cyan coding colours. Keep red
for identity, focus, selected indicators and danger. Preserve historical ANSI
primitives and the explicitly historical profile. App, terminal, syntax and
native ports consume the same semantic roles. Rule: `spec/foundations.md`.

**Shared Orca accent.** The owner's further screenshot rejected bright-red
focused agent rows. Orca 1.4.246 shares accent between selected segments and
70%-mixed focused rows, which keep ordinary rose text instead of the accent
foreground. Use existing dark-red `action.primary.bg` with bright rose accent
labels: selected text 5.57:1 and full-opacity focused row labels 6.20:1.
Selected-vs-black fill distinction is 1.97:1 and host-dimmed row metadata is
3.76:1. These are recorded limitations, not contrast waivers or an accessibility
pass; separate host state/row hooks are needed to satisfy all uses at once.

**Shared Claude diff colours.** The owner’s live review rejected glaring word
highlights. Dedicated shared-word roles balance the host’s summary foreground
and word background near 3:1 against black and rose prose. Claude 2.1.303
exposes no separate summary or word-foreground control; 4.5:1 for both is
mathematically impossible with ordinary rose. This is a documented host
limitation, not a generic text waiver. ANSI green and standard diff emphasis
remain separate; dimmed rows retain semantic line tints.

**Why.** The owner reported pervasive red text, dim Claude edit additions and
an unwanted tinted base. Rejected: making every surface black and every item
red; a terminal-only import that leaves Orca's application appearance behind;
editing generated exports independently. Colour remains paired with the host's
text markers, glyphs and focus geometry. This supersedes the default colour
assignments in D-023, D-029, D-032, D-033 and D-039 where they conflict, without
changing their historical record or approving the extended profile.

**Status.** accepted · 2026-11-02 · owner, through the explicit instruction to
fully renovate the existing schemes for modern development, use true black
instead of #0c0909 overall, and test/import the resulting ports. This records
the authorized design scope, including the owner’s 2026-11-02 follow-up that
ordinary white text was too intense: use rose throughout ordinary application
UI, terminal/agent prose and variables/operators. Reserve white for document
headings, exceptional highlights and contrast-critical roles, not ordinary UI
labels or chrome. The owner's further visual review rejected the cool blue-gray
surfaces and borders. The latest correction uses red control and floating-frame
boundaries (`#c81a1a`) instead of rose-gray, while Orca panels, browser chrome
and menus use black fills,
with semantic green reserved for meaningful code/status rather than shell prompt
branding. Host-default chrome is a port coverage gap, not approved styling.
It does not claim visual acceptance, a release,
publication or merge. Superseded in part by D-089 (terminal slots, text and cursor) and D-095 (the
historical ANSI primitives and profile are not kept).

## D-000 Responsibility split

**Decision.** Token files own literal values and aliases; the specification
owns meaning, permitted uses and constraints; port mappings own native keys;
evidence records own what was tested. README, the site and pictures only
summarise them. Rule: `AGENTS.md`, Source of truth.

**Why.** With one owner per fact, a disagreement between spec and tokens is a
defect to fix, not a choice, and neither images nor historical sources can
override the adopted accessible design.

**Status.** accepted · 2026-09-05 · owner (design package `ARCHITECTURE.md`).

## D-002 v0.1.0 inventory

**Decision.** The first public release holds every `R1` inventory component
plus four composed specimens (settings panel, administrative form, filterable
table, i3 window frame), each specified and demonstrated. Ten core components
are also tested: button, link, text-field, select, checkbox, radio-group,
tabs, dialog, menu, table. `R2` items and the form-builder specimen wait for
v0.2.

**Status.** accepted · 2026-09-06 · owner.

## D-004 Visibility and licensing

**Decision.** The repository is public: MIT for code, tokens, schemas and
generated JSON/CSS; CC BY 4.0 for specification prose, specimens and generated
Markdown; screenshots under `references/` are reference only, all rights
reserved. Fonts, vendor template material and private business data are never
committed; CI scans for them. Rule: `LICENSE.md`.

**Status.** accepted · 2026-09-06 · owner.

## D-005 Default profile id

**Decision.** The approved everyday composition is the profile `default`;
renaming it later is a MAJOR version change.

**Status.** proposed · 2026-09-06.

## D-010 Deployment source

**Decision.** The site deploys from `main` through GitHub Actions after the
full pipeline passes. The page header prints the version and build commit and
links to the latest tag. Consumers still pin tags or commits.

**Status.** proposed · 2026-09-06.

## D-011 Reference screenshots

**Decision.** Crop the title bar (or redact the name) before committing a
screenshot under `references/`, and disclose the redaction in its provenance
record. If the owner prefers, screenshots stay out of the repository,
described only in `references/catalogue.json`.

**Why.** The four PhpStorm screenshots show a private project name in the
title bar.

**Status.** proposed · 2026-09-06.

## D-012 Committed exports

**Decision.** Generated files (`exports/`, `site/src/styles/tokens.generated.css`,
`schemas/json/`, the README marker blocks) are committed and byte-identical
across runs, with no timestamps or commit hashes; `npm run check` fails CI on
drift or orphans. `dist/` is never committed. Rule: `AGENTS.md`, Source of
truth.

**Status.** proposed · 2026-09-06.

## D-013 Consumption eligibility is separate from approval

**Decision.** Eligibility is a separate fact from approval. In the approved
default profile, pending roles may be used at a pinned revision when their
pending decision IDs, dependencies included, are disclosed. Proposed profiles
are preview-only, heritage profiles historical-only, and deprecated or
heritage roles cannot be newly mapped. Nothing pending is approved. Rule:
`agents/consume.md`, Pick a profile (generated policy).

**Why.** Issue #4 found conflicting instructions to use and to prohibit
pending roles in the approved default profile. Rejected: blocking them until
each is approved.

**Status.** proposed · 2026-09-07 (formal log status remains owner-controlled).
Owner direction, 2026-09-07, in Phase 1 planning: "Use and report", and "Block
new use" for deprecated roles; implementation authorized.

## D-028 Merge gates and the deployment gate are different suites

**Decision.** The full browser and packed-consumer matrix gates deployment,
not merging: it runs on `main` before `deploy` and on demand through the
workflow dispatch. A subset never writes evidence; it uses the plain list
reporter, because the evidence reporter would publish a matrix that only
looked complete. Packed consumers run with the browser suite, and
`scripts/ui-verification-report.mjs` requires their complete protocol on all
three engines. No mandatory local gate: `npm run test:all` is recommended,
never verified (`AGENTS.md`, The check loop).

**Why.** Accepting D-026 and D-027 cost 29.5 minutes of CI before merge, 84%
of it the browser matrix. A browser failure stops publication, not a correct
merge; a local receipt proves only that something wrote it. Rejected:
sharding before merge (partial evidence files) and packed consumers on the
merge path.

**Status.** accepted · 2026-09-11 · owner: merges gate on a few minutes of
checks, the full matrix gates deployment, a local full run stays recommended.
Superseded in part by D-031 (path-selected pull-request checks, a sharded
deployment matrix with one evidence report, `release-gate` as the only required
check); the rules above still hold.
Superseded in part on 2026-12-24 by j3w1: "no j3w1/theme tests have to run
locally. i think we made a permanent rule that prohibits public repos to execute
tests or add load to the local machine because public repos hosted ci are free".
No local full run is recommended any more.

## D-031 Select the checks a change needs; shard the deployment matrix

**Decision.** CI is `select` → checks → `release-gate`: a change runs the
checks its changed paths need, and a push to `main` that changes the site
runs the whole matrix in shards before it deploys. Rules: `docs/ci.md`.

**Why.** `main` ran every check whatever changed: a terminal-kit-only change
took 63 minutes to deploy, and the browser suite ran on one worker for 24.7
minutes. Merged blob reports remove D-028's objection to sharding. Rejected: a
self-hosted runner (fork pull requests could run code on it), reusing
pull-request evidence on `main` (the build stamps the commit), Playwright's
internal shard weights (not public).

**Status.** accepted · 2026-09-26 · owner, who found thirty-minute runs on
`main` unacceptable and asked for classified checks modelled on theselfish.one.
Supersedes D-028 in part.

## D-001 Controlled three-hue extension

**Decision.** `default` adds three desaturated, warm-shifted hues: amber
`#C9973F` (warning, modified), green `#86A46F` (success, added), blue
`#7E9EBB` (info), with dark tints `#1F1A0C`, `#0F1A0E`, `#0F141C`. They serve
status, diagnostics and diffs only (plus code, terminal and chart in
`extended`). Rule: `spec/foundations.md`, Status, diagnostics and diffs.

**Why.** Lightness alone cannot separate diagnostics, diffs and status (a
200-line diff cannot be scanned by glyph); the owner's PhpStorm scheme already
uses such hues.

**Status.** accepted · 2026-09-06 · owner. Superseded in part by D-030 (opt-in
`code.hued.*`; `code.syntax.*` stays monochrome).

## D-003 Text-role corrections

**Decision.** `text.subtle` = `#AD7175` for metadata, comments and line
numbers; `text.disabled` = `#8A5559`. `#A3676B` and `#7D1310` keep only
non-text roles; `heritage-ansi` keeps the original assignments, flagged
`$deprecated`. Rule: `spec/foundations.md`, Text ladder.

**Why.** `#A3676B` (the site's `--quiet`) falls just short of the text floor
and `#7D1310` (`--inactive`) far short, yet the site used `#7D1310` for line
numbers; its suggested `#A8403A` failed too.

**Status.** accepted · 2026-09-06 · owner.

## D-007 Control boundary colour

**Decision.** `border.control` = `#A3676B`.

**Why.** Control boundaries need 3:1 against their surface (WCAG 1.4.11):
`#531310` and `#9E231F` fail, and `#C81A1A` is too loud for every input at
rest.

**Status.** proposed · 2026-09-06.

## D-008 Hairlines, sunken surface, overlay border

**Decision.** The site's six near-identical hairlines fold into
`border.divider` = `#2B0E0D`; `#0A0707` becomes `surface.sunken`; every
floating layer takes a 1px `border.overlay` = `#E53935`. The dunst frame
`#AE1914` survives only in `heritage-ansi`. Rule: `spec/foundations.md`,
Borders.

**Status.** proposed · 2026-09-06.

## D-023 True Black / Rose canonical foundation

**Decision.** Seven surface roles change: canvas, sunken, input,
`surface.code` and `surface.terminal` take the existing pure black; chrome
takes `#090707` and default panels `#100c0c`, as new primitives
`color.primitive.ink.14` and `ink.28`. Everything else stays as reviewed, the
historical profile keeps its surfaces, and the A–I candidate reviews stay
local evidence. It approves nothing else and ships in 1.0.0 as a major change.
Rule: `spec/foundations.md`, Surfaces.

**Why.** The owner explicitly selected the reviewed candidate I: "use the True
Black / Rose theme and make it permanent for j3w1/theme".

**Status.** accepted · 2026-09-08 · owner, who also authorized the remaining
Phase 6 implementation. Superseded in part only: D-024 (`text.link`), D-026
(`action.primary.bg`), D-027 (`surface.raised`, `interaction.selection.bg`,
`text.placeholder`).

## D-026 Primary action fill darkens off heritage ANSI 12

**Decision.** `color.action.primary.bg` aliases the existing
`color.primitive.red.200` (`#7d1310`) instead of `red.300`; pressed `#630f0d`
stays below it and hover `#911410` above. No colour is minted. The decorative
pair `primary fill against the panel` stays waived (the label identifies the
button); no waiver is added or widened. Rule: `spec/foundations.md`, Actions.

**Why.** The owner asked for a slightly darker fill on primary actions.
`red.300` is also heritage ANSI 12, which `schemas/roles.mjs` pins, so it
could not darken without repainting the terminal's bright red. Rejected: a new
primitive, or a darker portal button alone (a value outside `tokens/`).

**Status.** accepted · 2026-09-11 · owner (accepted as implemented after
review). Supersedes D-023 only for `action.primary.bg` (`#871f19`, kept "exactly
as reviewed" under its red actions clause).

## D-027 Recede the interactive chrome

**Decision.** Four roles move to existing palette values; no colour is minted
and no waiver is added or widened.

- `surface.raised`: `ink.30` (`#160b0b`), so an open list reads as depth.
- `interaction.selection.bg`: `red.100` (`#531310`); the 2px
  `border.selected-indicator` and the check glyph carry selection, not the
  fill.
- `text.placeholder`: `rose.350` (`#a3676b`), over the text floor on
  `surface.input` without a waiver.
- Links hover on `interaction.hover.bg`; menu items keep
  `interaction.hover.bg-strong`.

A selected row now takes the ordinary ring; primary and danger fills keep the
recoloured one. Rule: `spec/foundations.md`, Interaction states, rule 1.
D-006 stays as written.

**Why.** The owner found the open list, selected row, placeholder and link
hover louder than the content they sit against. Rejected: darkening only the
pointed-at components, or adding intermediate primitives.

**Status.** accepted · 2026-09-11 · owner (accepted as implemented after
review). Supersedes D-023 only for `surface.raised` (`#241010`),
`interaction.selection.bg` (`#911410`) and `text.placeholder` (`#bd787d`).

## D-029 Readable terminal and code reds

**Decision.** `default` carries a readable heritage sixteen: each slot below
the text floor keeps its hue and saturation and gains HSL lightness, in the
heritage light-to-dark order. Slot 8 (bright black) stays the dim tier. Slots
0, 2, 3, 5, 7 and 11 already passed.

| slot | heritage | default profile |
| --- | --- | --- |
| 1 | `#c81a1a` | `#e84b4b` |
| 4 | `#8c1212` | `#e53131` |
| 6 | `#9e474a` | `#bb696c` |
| 8 | `#7d1310` | `#b71c17` (dim tier) |
| 9 | `#ab1612` | `#ea3833` |
| 10 | `#ad2721` | `#dc4f49` |
| 12 | `#871f19` | `#db433a` |
| 13 | `#e82132` | `#ed5360` |
| 14 | `#e0292f` | `#e6565a` |
| 15 | `#a3676b` | `#b17e81` |

Syntax reds lift: `code.syntax.keyword` and `tag` to `#f7463c`
(`color.primitive.red.860`), `property`, `heading` and `invalid` to `#e95551`
(`color.primitive.red.810`). Interface reds are unchanged. New role
`color.terminal.prompt-text` colours the prompt's path segment. Rule:
`spec/foundations.md`, Code and terminal.

**Why.** In Orca, Claude Code and Codex the owner found the reds right but too
dim: Claude Code's inline code uses slot 12, code-block keywords and Codex git
branches slot 4, both far under 3:1. Ten of the sixteen slots failed the text
floor, and programs, not the theme, pick the slot. Rejected: the heritage
slots, the `extended` palette (the owner keeps the red and rose families), a
gentle lift leaving slots 4 and 12 near 3:1, and an OKLCH lift (gamut clipping
drifts toward raspberry).

**Status.** accepted · 2026-09-26 · owner, who chose the values, asked for the
change and approved this entry by selecting them. Superseded in part by D-032:
slot 6 is coral `#ff7a66`, not `#bb696c`; the prompt gets
`color.terminal.prompt-bg` (heritage `#8c1212`) with `#ffa2a7` text in
`default`.

## D-030 Hued syntax roles for opt-in code highlighting

**Decision.** `default` gains opt-in `color.code.hued.*` roles carrying the
`extended` code hues; keywords, tags, comments, variables and punctuation keep
`code.syntax`. Consumers keep `code.syntax.*` unless a host opts in by mapping
`code.hued.*`, as the Codex port does. This extends D-001's code allowance to
these roles only; `extended` stays proposed. Rule: `spec/foundations.md`, Code
and terminal.

**Why.** The owner found Codex's code "too boring and single-coloured"; D-001
allowed code hues only in the proposed `extended` overlay, which is blocked
for delivery. Approving all of `extended` would reassign terminal slots too.

**Status.** accepted · 2026-09-26 · owner, who chose the extended hues.

## D-032 Coral slot 6 and a fixed prompt background

**Decision.**

- Slot 6 is coral `#ff7a66` (`color.primitive.coral.700`): warm and vivid,
  apart from the rose text, without taking amber's code role. Brightening it
  so that dimmed coral passes is ruled out.
- New role `color.terminal.prompt-bg` is heritage `#8c1212`
  (`color.primitive.ansi.4`) in every profile. `color.terminal.prompt-text` is
  bright rose `#ffa2a7` in `default` and `extended`, `#f4eeee` in
  `heritage-ansi`.

Rule: `spec/components/terminal.md`, Accessibility and Portability.

**Why.** Claude Code highlights fenced code with fixed ANSI slots: PowerShell
cmdlets took slot 6 (`#bb696c`, nearly the rose text), and dimmed types fell
far under the floor. Agnoster's directory segment sits on slot 4, which D-029
brightened, so its slot-7 text fell under 3:1; the owner's PowerShell shows
`#ffa2a7` on `#8c1212`, the look to keep. Rejected: peach `#ffab91`, blush
`#ffc2c5` or amber `#e0a84a` for slot 6; dark text on the bright slot 4; the
heritage palette in SSH shells (palettes should match across hosts).

**Status.** accepted · 2026-09-26 · owner, who saw both problems in real use and
chose the values. Supersedes D-029 in part.

## D-035 An accent surface for the user's own content

First recorded as D-034 and renumbered before merge, because PR #69 held D-033
and D-034.

**Decision.** New role `color.surface.accent` for the user's own content set
apart from neighbouring surfaces, such as outgoing chat messages, valued at a
new primitive `color.primitive.red.40` (`#3d0c0a`). Secondary text on it uses
`text.muted`, because `text.subtle` misses the floor there. Rule:
`spec/foundations.md`, Surfaces; port use in `spec/portability.md`, Native
ports.

**Why.** In live acceptance on Android and Windows the owner found their own
messages too hard to tell from other people's (`#241010` against `#160b0b`,
ΔE 7.4). Reusing `#2b0e0d` (ΔE 12.6) was still too subtle; from four options
rendered in real colours (`#241010`, `#2b0e0d`, `#330b09`, `#3d0c0a`) the
owner chose the deepest, just under the ceiling red links set. Not chosen:
`#330b09` (ΔE 18.6, though it keeps `text.subtle` readable); incoming on
`surface.default` (nearly merges with the wallpaper); `status.danger.tint`
(the wrong meaning).

**Status.** accepted · 2026-10-06 · owner, who saw the problem in real use,
rejected the first value after a second look, and chose `#3d0c0a` from the
side-by-side comparison.

## D-036 A translucent text-selection tint

First recorded as D-035 and renumbered before merge (see D-035).

**Decision.** New role `color.interaction.text-selection.tint` for hosts that
keep the text colour inside a selection, valued at a new primitive
`color.primitive.alpha.red-50`: the text-selection red `red.350` (`#911410`)
at 50%. Being translucent, it also suits hosts that paint the fill over their
content. Rule: `spec/foundations.md`, Interaction states; limits in
`spec/accessibility.md`, Limitations; port use in `spec/portability.md`,
Native ports.

**Why.** On Android the owner found selected text barely visible in the
message field: the 12% `interaction.marquee` was ΔE 5.2 from the field. The
first fix, opaque `interaction.selection.bg`, hid content on pinned Telegram
paths that paint the fill after it (rich-editor tables, captions and media
blocks; the rich-message translation preview, found by review r10) and was ΔE
10.2 on the outgoing bubble. The owner compared it with the tint at 40, 50 and
60% in the message field, both bubbles and a rich-editor photo, and chose 50%.
Rejected: 40% (ΔE 17.8 on the accent surface, near the 18.6 rejected for
bubbles); 60% (links lower still, media dimmer); opaque `text-selection.bg`
(rose text falls under the floor, because Android cannot recolour it). Review
r11 found the over-the-text limit after the owner's choice.

**Status.** accepted · 2026-10-06 · owner, who saw the problem in real use and
chose 50% from the side-by-side comparison after the review rejected the opaque
fill.

## D-039 Code and terminal backgrounds: two pairs, two scopes

**Decision.** Both pairs stay, with their values. `surface.code` and
`surface.terminal` (pure black, D-023) are what a static code block or a
terminal pane sits on; `code.bg` and `terminal.bg` (`#0c0909`) fill the inside
of an editor and a terminal's cell grid, where `terminal.bg` equals ANSI 0.
Rule: `spec/foundations.md`, Code and terminal.

**Why.** Both pairs carried the same descriptions ("Editor background",
"Terminal background") with different values, so a consumer could not tell
which to use. Rejected: merging into pure black, which changes the terminal
background of the four terminal ports (Claude Code, Ghostty, Orca, Warp) and
Obsidian's code background; merging into `#0c0909`, which partly reverses
D-023 and changes the code block Windows maps from `surface.code`.

**Status.** accepted · 2026-10-15 · owner, choosing "Keep both, scope them".

## D-043 Dim rose quote and reply bar for Telegram

**Decision.** New primitive `color.primitive.rose.200` (`#6e4448`) and new
semantic role `color.border.quote-bar` for decorative quote and reply bars on
Telegram only (`android:chat_inReplyLine`, `android:chat_outReplyLine`,
`desktop:msgInReplyBarColor`, `desktop:msgOutReplyBarColor`;
`android:chat_stickerReplyLine` and `desktop:msgImgReplyBarColor` keep their
existing roles). Not a control boundary or state indicator. Contrast is below
the 3:1 non-text guideline — 2.39:1 on `surface.raised` (`#140b0b`), 2.38:1 on
`ink.30` (`#160b0b`), and 2.06:1 on `surface.accent` (`#3d0c0a`) — recorded as
a decision limit because the quote text carries the meaning and the bar is
decoration. Rule: `spec/foundations.md`, Borders; limits in
`spec/accessibility.md`, Limitations; port use in `spec/portability.md`, Native
ports.

**Why.** Telegram Desktop and Android derive the quote background fill at ~12%
of the reply-bar colour with no separate fill key. The owner requested "i just
want a really dark background to the quotes in the telegram port", rejected
`#986f72` (fill ~`#261717`, Telegram card 250260076: "Still not dark enough"),
and chose `#6e4448` (fill ~`#211212` on incoming bubbles, Telegram card
250260077: "Bar #6e4448 (darkest)"). Rejected: `#8a5559` (fill ~`#241414`),
`#986f72` (fill ~`#261717`, not dark enough), and keeping `border.active`
(`#e53935`, red quote fill ~`#2f1110`).

**Status.** accepted · 2026-12-01 · owner (j3w1), choosing "Bar #6e4448
(darkest)" on Telegram card 250260077 after "Still not dark enough" on
250260076. In 5.0 `color.v5.quote-bar-app` carries this value (D-094).

## D-044 Dim rose peer-name role for Telegram Desktop received quotes

**Decision.** New semantic role `color.text.peer-name` aliasing existing
primitive `color.primitive.rose.350` (`#a3676b`; no new colour added).
Permitted use: Telegram Desktop sender names
(`desktop:historyPeer1NameFg`..`desktop:historyPeer8NameFg`) and the
received-message quote bar and ~12% derived quote fill they drive, nothing
else. Selected sender-name keys (`desktop:historyPeer1NameFgSelected`..`desktop:historyPeer8NameFgSelected`),
userpic backgrounds, and Android sender names (`android:avatar_nameInMessage*`)
stay unchanged. Contrast as text is below the 4.5:1 ordinary-text floor —
4.35:1 on `surface.raised` (`#140b0b`), 4.33:1 on `ink.30` (`#160b0b`), and
3.75:1 on `surface.accent` (`#3d0c0a`), and `spec/accessibility.md` already
lists `#a3676b` as text as a heritage failure — recorded as an owner-accepted
decision limit, never as a pass and never entered as a passing or decorative
waiver pair in `spec/contrast.json`. Rule: `spec/foundations.md`, Text ladder;
limits in `spec/accessibility.md`, Limitations; port use in
`spec/portability.md`, Native ports.

**Why.** Verified in Telegram Desktop `chat_style.cpp`: the quote bar and ~12%
quote fill of received messages come from the sender's name colour keys
(`historyPeer1NameFg`..`historyPeer8NameFg`), while `msgInReplyBarColor` only
drives outgoing quotes on Desktop. Following the owner's request ("i just want
a really dark background to the quotes in the telegram port", Telegram 2732)
and screenshots (Telegram 2827), the owner knowingly chose `#a3676b` (derived
quote fill ~`#271617` on `#160b0b`, ~`#251617` on `surface.raised` `#140b0b`) on
Telegram card 250260093 ("Names #a3676b (darker)") so received quote fills stay
dark. Rejected: `#bd787d` (fill ~`#2a1819`, 5.66:1) and keeping `text.bright`
(`#ffa2a7`, fill ~`#321d1e`).

**Status.** accepted · 2026-12-01 · owner (j3w1), choosing "Names #a3676b
(darker)" on Telegram card 250260093. In 5.0
`color.v5.peer-name-app` carries this value (D-094).

## D-045 Diff markers and diff counts use status green/red and muted zero

**Decision.** Whenever diff markers or diff counts are shown (`+N/-N`,
added/removed line counts, `+/-` markers on diff lines, code `▲`/`▼` deltas) —
both in `diff-view` and outside it (such as `+36/-0` in a file list) — the `+`
part uses `color.status.success.text` (`#82d9a0`), the `-` part uses
`color.status.danger.text` (`#f07178`), a zero count (`+0` or `-0`) stays muted
(`color.text.muted`, `#d4868b`), and the slash and surrounding text stay normal
text (`color.text.default`, `#e99499`). Contrast stays at least AA (`4.5:1`) on
the canvas and on the surfaces where it is used (on `color.surface.canvas`
`#000000`: 12.38:1, 7.34:1, 7.58:1, 9.16:1; on `color.surface.default`
`#0d0707`: 11.79:1, 6.98:1, 7.22:1, 8.72:1; verified via
`scripts/lib/contrast.mjs`). A marker is never colour alone: the `+`/`-` (or
`−`) glyph stays as text. Existing diff-view gutter line markers keep their
sanctioned green and red roles `color.diff.added.gutter` (`#82d9a0`, 10.54:1
on `color.diff.added.bg`, 12.38:1 on canvas) and `color.diff.removed.gutter`
(`#e53935`, 4.97:1 on canvas, 4.24:1 bold `−` on `color.diff.removed.bg` paired
with the glyph and fill). No new colour or role is introduced. Rule:
`spec/foundations.md`, Status, diagnostics and diffs;
`spec/components/diff-view.md`.

**Why.** Owner request (j3w1, via Director): "whenever diff markers are used the
+ and - signs respect green and red"; wherever a diff count or diff line is
shown (`+N/-N`, added/removed line counts, `+/-` markers on diff lines, code
`▲`/`▼` deltas), the `+` part uses `color.status.success.text`, the `-` part
uses `color.status.danger.text`, `+0` or `-0` stays muted (`color.text.muted`),
the slash and surrounding text stay normal text, and the `+`/`-` glyph stays
as text. Alternatives considered and rejected: (1) recolouring only the
`diff-view` gutter (leaves diff counts and file-list summaries such as `+36/-0`
and code deltas inconsistent, and `color.diff.added.gutter` /
`color.diff.removed.gutter` already serve as the sanctioned green and red roles
for line markers); (2) adding new diff-count semantic roles (rejected: the
existing approved status and text roles `color.status.success.text`,
`color.status.danger.text`, `color.text.muted` and `color.text.default` suffice,
so no new colour or role is needed).

**Status.** accepted · 2026-12-02 · owner (j3w1).

## D-046 Black scrollbar track, red thumb and `scrollbar` component

**Decision.** Standardize the default scrollbar across the theme, `@j3w1/ui` and
the native ports whose mappings expose scrollbar keys (see `ports/*/mapping.json`; Telegram Desktop maps its scroll keys to `color.interaction.marquee`, not the scrollbar roles, and hosts without hooks keep host scrollbars) as a true-black track with a red thumb, using existing primitives
with no new colour minted:

- `color.interaction.scrollbar.track`: `{color.primitive.ink.0}` (`#000000`,
  unchanged).
- `color.interaction.scrollbar.thumb`: `{color.primitive.red.650}` (`#c81a1a`,
  replaces `color.primitive.modern.control` `#986f72`; `3.62:1` on the `#000000`
  track, passing the `3:1` WCAG 1.4.11 non-text floor).
- `color.interaction.scrollbar.thumb-hover`: `{color.primitive.red.800}`
  (`#e53935`, replaces `color.primitive.modern.muted` `#d4868b`; `4.97:1` on the
  `#000000` track, passing the `3:1` non-text floor; `1.37:1` against the rest
  thumb as a supplementary hover/active state cue).

Add a first-class `scrollbar` component (`spec/components/scrollbar.md`,
`spec/components/scrollbar.demo.html`, `site/src/styles/components/scrollbar.css`)
providing a `.scrollbar` class for opt-in scroll containers using the same
12px square WebKit contract, `scrollbar-color` / `scrollbar-width: thin`,
`color-scheme: dark`, and `forced-colors: active` fallback as the page scrollbar
in `site/src/styles/base.css`. Rule: `spec/foundations.md`, Interaction states;
`spec/components/scrollbar.md`; contrast ledger in `spec/accessibility.md` and
`exports/contrast.md`.

**Why.** Owner instruction (j3w1 via lead relay D17): "the default
scrollbar for j3w1 theme must be a black track and a carefully picked red color
for the thumb ... let j3w1/theme build its own scrollbar components". Under
D-041 the scrollbar thumb had drifted to rose-grey (`#986f72` / `#d4868b`) and
had no component specification or reusable container class. Using the existing
red control/border (`red.650` `#c81a1a`) and active/focus (`red.800` `#e53935`)
primitives keeps the scrollbar on-identity, passes WCAG 1.4.11 non-text contrast
on the true-black track, and requires no new primitive. Rejected: minting a new
red primitive; keeping rose-grey `#986f72` / `#d4868b`; styling only the root
`html` scrollbar without a reusable component spec and `.scrollbar` container
class.

**Status.** accepted · 2026-12-03 · owner (j3w1 via lead relay D17: "the default
scrollbar for j3w1 theme must be a black track and a carefully picked red color
for the thumb ... let j3w1/theme build its own scrollbar components").
Supersedes D-041 for `color.interaction.scrollbar.thumb` and
`color.interaction.scrollbar.thumb-hover`.

## D-047 Darker scrollbar thumb hover and white Telegram button text

**Decision.** Two changes, both j3w1's decisions relayed through issue #121, using existing primitives and roles with no new colour:

- `color.interaction.scrollbar.thumb-hover`: `{color.primitive.red.400}`
  (`#9e231f`, replaces `red.800` `#e53935`). The thumb turns darker on hover and
  drag. Contrast on the `#000000` track is `2.71:1`, below the `3:1` non-text
  floor, and `1.33:1` against the rest thumb. The rest thumb (`#c81a1a`,
  `3.62:1`) stays the control that meets the floor; the hover colour is a waived
  supplementary cue, recorded as a waiver in `spec/contrast.json` and the
  scrollbar component. This supersedes D-046 for `thumb-hover` only.
- Telegram button text is white: the four Telegram keys that carry button text
  (`android:featuredStickers_buttonText`, `desktop:windowFgActive`,
  `desktop:activeButtonFgOver`, `desktop:activeButtonSecondaryFg`) move from
  `color.text.on-action` (bright rose `#ffa2a7`) to the existing
  `color.text.on-danger` (`#f9faf9`, white) in `ports/telegram/mapping.json`. The
  canonical `on-action` role and every other port are unchanged. Other keys under
  `on-action` (icons, badges, checkmarks) keep bright rose.

**Why.** j3w1 chose both values (D55: "the scrollbar thumb turns
darker on hover, to #9e231f"; D52: "Telegram buttons use white text"). A consumer's scrollbar test pin waits for a theme pin that carries them.
Rejected: changing `color.text.on-action` for every port (D52 names Telegram
only); a new white role (an existing white role fits).

**Status.** accepted · 2026-12-03 · owner (j3w1 via D55 and D52, issue #121).

## D-009 Density modes

**Decision.** Density modes are tokens, set with `data-density` on any
subtree: `compact` matches the site, `comfortable` suits everyday
applications. Rule: `spec/foundations.md`, Spacing and density.

**Status.** proposed · 2026-09-06.

Superseded in part by D-087 (the `comfortable` mode is removed).

## D-033 Rose prose, semantic content headings and inherited bold

**Decision.** Interface, body and long-form prose use rose `#e99499`;
`text.prose` aliases `text.default`, and `text.bright` `#ffa2a7` stays for
brighter UI labels. New `text.heading` (content titles and H1–H6) and
`text.highlight` use the existing paper `#f4eeee`. Bold changes weight only
and inherits its semantic foreground.
Primary action labels are bright rose in every state; on-fill text keeps paper
`#f9faf9` where contrast needs it. Version 4.0.0 ships it; historical ANSI
slots, decision records, waivers and contrast floors are unchanged. Rule:
`spec/foundations.md`, Text ladder and Typography semantics; audit in
`docs/rose-typography-migration.md`.

**Why.** White prose and white bold overwhelmed the rose identity, and prose
was an ambiguous alias for white. Headings are distinguished by typography,
not by turning lower headings into body text. Rejected: Obsidian-only
overrides, white bold and rose lower headings.

**Status.** accepted · 2026-09-28 · owner, explicit instruction and implementation
plan approval. Supersedes earlier near-white prose descriptions and bright/red
content-heading assignments; updates D-026's primary foreground only.

## D-037 Display and title type sizes

**Decision.** Two type roles join the scale: `font.size.display` with
`font.line-height.display` (32/40) for page heroes and metric figures, and
`font.size.title` with `font.line-height.title` (24/32) for page titles above
h1. Portal pages use them instead of literal sizes; components keep h1–h3.
Rule: `spec/foundations.md`, Typography.

**Why.** The portal set 48, 32, 24, 22 and 18px outside the token scale. The
owner chose token sizes over shrinking every heading to h1 (planning,
2026-10-14), or page-local literal sizes.

**Status.** accepted · 2026-10-14 · owner (G2 authority review). The owner
asked for display type tokens in planning.

## D-038 Compact is the default density

**Decision.** `compact` is the default density for components, the site and
copied bundles: the density variables carry the compact values wherever no
`data-density` is set. `comfortable` stays available as an opt-in on any
subtree. The site chrome is compact.

**Why.** The owner, reviewing the redesigned site: "keep components compacted
by default, j3w1/theme default is compacted components", and "if it is not
stated that default is compaction, then standardize it in j3w1/theme". Before
this, only `[data-density]` blocks defined the variables, so unset subtrees fell
back to per-component values that were the comfortable ones.

**Status.** accepted · 2026-10-14 · owner (explicit instruction at the G1
design review). Builds on D-009 (proposed), which defines the two modes.

Superseded in part by D-087 (`comfortable` is no longer an opt-in).

## D-006 Focus-ring rule

**Decision.** Two rings: controls and rows take a 1px dashed
`interaction.focus.ring`, focusable containers a 2px solid
`interaction.focus.ring-container`. On a fill the ring takes the on-fill text
colour; on invalid + focus it takes `ring-container` at the invalid offset;
forced colours use `Highlight`. Selection is a fill, focus a ring. Rule:
`spec/foundations.md`, Interaction states, rules 1–2.

**Why.** The red ring vanishes on red fills: `#E53935` on `#911410` falls
under 3:1.

**Status.** proposed · 2026-09-06. Clarified by D-015 (declared component ring
mappings on fills). Since D-027 a selected row (`#531310`, 3.38:1) takes the
ordinary ring.
Superseded for 5.0 by D-050 (owner: j3w1, 5.0 production plan
decisions 236 and 237, and decision 184 for the 1px width).

## D-014 Automatic inline literal color previews

**Decision.** Every visible CSS hex literal on the spec page gets one
generated preview. The literal stays exact and is data, never inferred from a
token or screenshot. Only this preview may be round, patterned or animate its
radius. The browser suite tests copy fidelity and transparent, dark and light
previews with the syntax specimens `#f00`, `#f008`, `#ff0000`, `#ff000080`,
`#000000`, `#ffffff` (literal data, not roles). Rule: `spec/identity.md`, What
"modern" means here.

**Why.** Issue #1 asks for circular previews and a transparency checkerboard,
against the square and no-gradient rules.

**Status.** rejected · 2026-12-26 · owner (j3w1, card
`oq-25f62f745cea44ff9a52921c`: "Drop it: remove the leftover code"). Not
adopted; the unused preview code, tests and exception text in
`spec/identity.md` and `AGENTS.md` were removed (#1046). Originally proposed
2026-09-07 (narrow exception earlier directed 2026-09-07; pointer-following
behaviour later described in D-042).

### Follow the pointer hovering effect

Historical note: part of this rejected exception only (removed from
`spec/identity.md` with D-014).

## D-015 Clarify component mappings exposed by consumption acceptance

**Decision.** Keep every appearance and token value, and settle three
contradictions found by Phase 2's composed acceptance. Ordinary confirmation
uses the primary tone; the destructive tone is for destructive actions. A
pressed primary button keeps `color.action.primary.border`, secondary and
tertiary take `color.border.active`, destructive keeps its declared border.
Filled controls keep their declared ring mappings. Nothing pending is
approved. Rule: `spec/foundations.md`, Interaction states, rule 2, and each
component's mapping.

**Why.** Phase 3 controls must not present an arbitrary interpretation as
canonical. Rejected: enforcing the generic prose everywhere, or marking the
affected workbench configurations unresolved.

**Status.** proposed · 2026-09-07. The owner directed application on 2026-09-07;
formal status remains owner-managed.
Its focus-ring mappings are superseded for 5.0 by D-050 (owner: j3w1, 5.0 production plan
decisions 236 and 237, and decision 184 for the 1px width).

## D-024 Distinguish links from body text and headings

**Decision.** `color.text.link` maps to the existing strong red `#f73f35`,
keeping the red underline and the near-white hover text; visited links keep
colour and underline, and the historical profile keeps the old link. No new
primitive, hue, contrast exception or focus rule. Rule: `spec/foundations.md`,
Text ladder.

**Why.** In the implementation preview the owner asked for links more
distinguishable from normal text. Rejected: bright rose (then the heading
colour) and blue or purple (an unrelated hue).

**Status.** accepted · 2026-09-08 · owner, correcting D-023 for links only.
D-027 later moves link hover to `interaction.hover.bg`.

## D-025 Theme interactive controls throughout the portal and demo

**Decision.** The maintained select renders its single- and multiple-choice
lists in theme-owned DOM with the existing roles, following the select-only
combobox and multiple listbox patterns; the native select stays the form-value
and constraint source and the no-JavaScript fallback. The same enhancement
serves application controls, the portal, the Vue demo and copy bundles, and
themes input, button, checkbox, radio, range and file chrome; date and time
inputs get theme-owned editors. Browser system dialogs stay native; native
ports keep their mappings. The command field fills its dialog width below its
label. This supersedes, for enhanced web implementations, the select spec's
ban on replacing the host popup and the date/time host-popup descriptions.
Ships in 1.1.0. Rule: `spec/components/select.md`, `date-picker.md`,
`time-picker.md`; `docs/ui-consumption.md`.

**Why.** Seeing native blue selections in the work board and agent-kit picker,
the owner instructed: "replace mostly all native components like `<select>` we
must use all j3w1 themed", and asked for a properly proportioned
command-search field. Rejected: advisory option CSS (keeps the blue
selection) and one-off dropdowns (duplicate behaviour).

**Status.** accepted · 2026-09-09 · owner.

## D-040 One contrast focus ring for fills and invalid fields

**Decision.** A composite role, `focus.ring-contrast`: the 1px dashed control
ring in `interaction.focus.ring-container`. Controls on a fill (checked,
mixed, primary) and invalid fields beside the danger border use it wherever
the ordinary red ring would merge with what is under or beside it; containers
keep `focus.ring-container`. Rendering is unchanged. Rule:
`spec/foundations.md`, rule 2 and the state table.

**Why.** Twelve component stylesheets wrote the same ring out longhand. A role
names it once for every consumer and port. Rejected: keeping it written out;
`focus.ring-on-fill`, which would misname the eight invalid-field uses.

**Status.** accepted · 2026-10-15 · owner, choosing a new role and then the
name `focus.ring-contrast` for all twelve uses. Builds on D-006 (proposed).
Superseded for 5.0 by D-050 (owner: j3w1, 5.0 production plan
decisions 236 and 237, and decision 184 for the 1px width).

## D-042 Hover helpers follow the pointer; long ones scroll and pin

**Decision.** Every hover helper (the tooltip component, the D-014 colour
preview, the token inspector, and any helper a consumer builds) runs one
algorithm. It sits 12px right of and below the pointer and follows it once
per animation frame, flips at the viewport edges inside an 8px gutter, and
anchors to its trigger when there is no pointer (keyboard focus, touch). It
opens after the component's delay (300 ms for a tooltip) and closes as soon
as the pointer leaves the trigger, without a close delay. It is capped at
40vh by 24rem and scrolls; while the pointer is on the trigger the wheel
scrolls an overflowing helper, preventing the page scroll only while the
helper can still scroll that way. A click, tap or Enter on a trigger whose
helper overflows or holds a link or control pins it: a non-modal popover
(`role=dialog`, a close button, focus inside, Escape and the close button
return focus, an outside press dismisses). The pinning activation never
reaches the trigger's own action; the next activation does. Following never eases; forced colours keep
the borders. `@j3w1/ui/enhance/hover-helper` is the reference implementation.
Rule: `spec/foundations.md`, Elevation and layering; `spec/components/tooltip.md`;
`spec/components/popover.md`, Accessibility.

**Why.** The owner asked for every hover helper to follow the pointer, as the
colour circles already did, and reported that a helper long enough to scroll
could not be scrolled, because it disappeared as soon as the pointer left its
trigger (the colour preview also cut its list off). Rejected: a close delay
that lets the pointer cross onto the helper (the earlier inspector and tooltip
behaviour), which fights a helper that follows the pointer and leaves the wheel
scrolling the page; making every long helper a popover from the start, which
loses the quick read; and anchoring pointer-opened tooltips to the trigger.
A following helper cannot be hovered (WCAG 1.4.13); pinning is the path to
its content, a limitation recorded in `spec/accessibility.md`. This supersedes
the 8px pointer gap and the reachable-popup grace period in foundations and
the tooltip's "following the pointer" non-example.

**Status.** accepted · 2026-11-06 · j3w1, who requested it (hover helpers follow
the mouse pointer as the standard for j3w1/theme, and a long helper becomes
scrollable) and answered Accept D-042 on CE card
`oq-95b0074a4e1c13c6bd1652ce`, once it was delivered and verified. The 12px
offset, 40vh cap and pinning design implement that request; they add no
colour, role or token value.
Superseded in part by D-054 (for `@j3w1/ui`, popups are anchored to their
trigger and nothing follows the pointer; `@j3w1/ui/enhance/hover-helper` is
retired); the 4.x tooltip, popover and site helpers keep this rule until D2.

## D-016 Pinned release comparison report and historical rendering

**Decision.** A release comparison report (schema version 1) records both
immutable revisions, profile and input digests, separate semantic change
categories, dependency evidence and unsupported historical inputs. Reports
and historical specimen renderings are build artifacts in `dist/releases/`.
History is read from Git, never executed or imported; the shared renderer
draws each side's maintained markup and styles, a reconstruction rather than
evidence that old JavaScript or a port ran. Browser captures are run evidence;
missing evidence stays not run. A rename needs an explicit mapping naming
both revisions. No design value, eligibility rule or verification status
changes. The rules stay here: no spec section covers release comparison.

**Why.** Run metadata must stay out of deterministic exports, and today's
rules must not read missing historical fields. Rejected: a raw file diff (no
semantic categories) and running historical applications (a wider trust
boundary).

**Status.** proposed · 2026-09-08. Issue #2 authorizes derived release
diagnostics; formal status and all theme approvals remain owner-managed.

## D-017 Private framework parity evidence

**Decision.** An independently authored private harness takes an
operator-supplied licensed target and an explicit licence review, copies only
declared template inputs into a new private fixture, uses synthetic examples,
and records exact theme, template, framework, dependency and fixture
identities. It never writes to the target; captures, copied vendor inputs and
detailed results stay private; missing prerequisites give not-run output. A
successful run is not a verified port or a claim of visual parity. The rules
stay here: no spec section covers the harness.

**Why.** Rejected: a public vendor copy (breaks the licence boundary) and a
generic mock (would pose as template evidence).

**Status.** proposed · 2026-09-08. Issue #3 authorizes the harness; approval
statuses and license boundaries are unchanged.

## D-019 One-way namespaced Figma Variables bridge

**Decision.** A one-way bridge from a pinned revision to Figma Variables:
colours and scalar spacing and radius values with their aliases, in one
collection and one mode. Dry-run is read-only and apply explicit; receipts
kept outside Figma guard every update and rollback. Rule:
`spec/figma-bridge.md`.

**Why.** Rejected: manual duplicate maintenance, a paid-only REST workflow,
and flattening aliases or composites.

**Status.** proposed · 2026-09-08. Issue #15 authorizes this bounded adapter;
approval and eligibility follow the canonical source.

## D-020 Bounded local validation and recovery workflow

**Decision.** One executable validation and recovery pattern (editing,
invalid, review, busy, success) built from the existing admin-form, field,
alert and button rules: validation on explicit submission, values kept, a
separate simulated completion, no request. Rule: `spec/form-patterns.md`.

**Why.** Rejected: a colour-only invalid snapshot, validation on every
keystroke, and a submit click treated as a successful save.

**Status.** proposed · 2026-09-08. Issue #16 authorizes one pattern from
existing admin-form, field, alert and button rules, without new palette roles.

## D-021 Local form composition with versioned data

**Decision.** A local form builder for five canonical field kinds, added,
edited, removed and reordered with buttons. Definitions, preview values and
validation state stay separate; JSON import is bounded and download holds
definitions only. Rendering and validation reuse D-020. A draft reference
component, not a backend platform or native port. Rule:
`spec/components/form-builder.md`.

**Why.** Rejected: arbitrary HTML or schema execution, a conditional workflow
engine, and a second field implementation.

**Status.** proposed · 2026-09-08. Issue #19 authorizes the deferred
form-builder demonstration.

## D-022 Local visual selection before agent implementation distribution

**Decision.** Before canonicalisation a local harness compares exactly three
explicit token overlays with Current, using the shared specimen rendering and
an original Vue composition. Overlays, reports and review builds stay
ignored, never public profiles. Numbers and browser evidence approve nothing:
the owner selects a candidate. Rule: `docs/phase6-visual-review.md`.

**Why.** Agents need installable or copyable components with complete
dependencies and pinned contracts, shared by the package, the portal and the
Vue application. Rejected: productising the old palette first, unapproved
preview profiles, and appearance-only snippets.

**Status.** proposed · 2026-09-08. Issue #37 and the owner's implementation
instruction authorize three local candidates; design approval remains
owner-managed. The selection is D-023.

## D-018 Declared port capabilities and fresh import evidence

**Decision.** Ports declare per-role capabilities in an optional
`capabilities.json`, and a `verified` port needs a fresh real import bound to
its current inputs. Rule: `spec/portability.md`, Native ports.

**Why.** Rejected: a hand-maintained support matrix, and a parse treated as an
import.

**Status.** proposed · 2026-09-08. Issue #14 authorizes a derived mapping
explorer; it creates no port, changes no host capability and approves no
profile.

## D-034 Versioned Windows native and Windhawk adapters

**Decision.** A Windows port uses native settings where sufficient and pinned
Windhawk 2.0 alpha 6 stylers solely as rendering adapters for canonical
semantic tokens: a bounded exception to the ban on unsupported injection. No
binary patching, shell replacement, paid tool or third-party theme; unknown
shell versions or structures fail closed. Its lifecycle (pinned install and
update, verification, original-state restore, rollback, removal of owned
assets) preserves user shortcuts, window management, layouts and desktop
icons. Rule: `spec/portability.md`, Scope of a port; `ports/windows/README.md`.

**Why.** Native settings cannot represent the full black/rose shell identity,
and the owner accepted the pinned prerelease to use its upstream CLI.
Rejected: private storage edits and UI automation (less reproducible), and
binary theme patching.

**Status.** accepted · 2026-09-28 · owner, explicit implementation plan approval.

## D-048 Theme 5.0 tone ramps and expanded semantic colour roles

**Decision.** Add the Theme 5.0 frozen v1.38 seven-hue tone ramps (68 primitive
steps under `color.primitive.ramp.*`: `wine-0` through `wine-750`, `rose-0`
through `rose-600`, `red-0` through `red-600`, `green-0` through `green-250`,
`gold-0` through `gold-200`, `violet-0` through `violet-200`, and `sky-0`
through `sky-225`), the 14 platform/brand identity colour primitives under
`color.primitive.brand.*`, and the 111 Theme 5.0 semantic colour roles under
`color.v5.*` (each ramp-backed role aliasing its ramp primitive). Expose the
v5 custom properties (`--wine-*`, `--rose-*`, `--red-*`, `--green-*`,
`--gold-*`, `--violet-*`, `--sky-*`, and the `--<role>` short aliases)
additively inside `@layer j3.tokens` in `exports/tokens.css`.

Existing approved 4.0 roles keep their values. The v1.38 re-pin sets
`color.v5.danger` to the `red-300` ramp step, matching
`color.status.danger.text` (`#f07178`).
Rule: `spec/foundations.md`, `exports/contrast.json`.

**Why.** The Theme 5.0 visual specification consolidates every colour onto
seven anchored ramps with fixed anchors (`#000000`, `#e53935`, `#c81a1a`,
`#e99499`, `#f4eeee`), adds explicit money, status-surface (`*-tint`, `*-line`,
`*-solid`), diff-change, inline-code, and syntax-bracket/tag/operator roles,
and keeps body contrast at least 7:1 and all other text at least 4.5:1 across
every surface. Separate v5 roles let `@j3w1/ui` and tests consume the exact
v1.38 palette while preserving 4.0 contracts. Rejected alternatives included
overwriting approved D-041/D-027/D-023 values and inventing values outside
the frozen bundle.

In decision 236, j3w1 said "v.137 is the final look and the final docs site should look exactly as the mockup ... all ideas go into 5.0.0".
He approved v1.38 as the final look in place of v1.37. In decision 237 he
confirmed the plan with "use your recommendations and set plan ready".

**Status.** accepted · 2026-12-17 · owner (j3w1, 5.0 production plan decisions 236 and 237).

## D-049 Theme 5.0 typography, Hack Nerd Font, Inter, sizing, and motion tokens

**Decision.** Add the Theme 5.0 foundation tokens from the frozen v1.38 bundle
under `v5.size.*` (36 spacing, control, chip, option, touch-target, bubble,
scrollbar, hairline, and icon-gap dimensions), `v5.type.*` (18 tokens for sizes,
line heights, measure `72ch`, `font-mono` `"Hack Nerd Font", "Hack Nerd Font Mono"`,
`font-cjk`, `font-sans` with Inter 4.1, and full monospace stack `mono`),
`v5.motion.*` (14 duration and easing tokens: fast `100ms`, regular `140ms`,
slow `240ms`, expand `80ms`, collapse `200ms`, rest delay `1000ms`, busy turn
`650ms`, progress slide `1100ms`, copy hold `1200ms`, and
`cubic-bezier(0.2, 0, 0, 1)`), and `v5.state.disabled-opacity` (`0.38`).
Point the Windows port font bindings (`ports/windows`) at `v5.type.mono` so
Windows Terminal, Start Menu styler, and PowerToys Markdown preview use
`Hack Nerd Font`.

For the v1.38 re-pin, `option-touch-height` and `touch-size` are both
`24px` (rule `mobile.reach`). The layered web export widens `--measure` to
`80ch` above a 1440px viewport (rule `type.reading`), and the resolved
measure stays `72ch`. The standalone export uses the bundle's px typography
sizes, which correspond to the compiled mockup's rem sizes at its 13px root.
The web mono stack uses `--font-mono`, then `--font-cjk` (starting with
`J3 CJK`), then `monospace`. Native consumers read the expanded stack
from `v5.type.mono`. The web link underline tracks the DPR-sensitive
`--hair` value (rule `link.text`).

Existing 4.0 `font.family.mono` (`SauceCodePro NFM`), `font.size.*`,
`font.line-height.*`, `motion.duration.*`, and `density.comfortable.*` remain
unchanged until the 5.0 release (other app ports keep
their existing `font.family.mono` binding until regenerated in the release).
Rule: `spec/foundations.md`, `fonts/manifest.json`.

**Why.** Theme 5.0 standardizes on self-hosted Hack Nerd Font for interface,
documents, and code, Inter 4.1 for human message prose, one compact control
scale, and three canonical motion durations (`100ms`, `140ms`, `240ms`). Adding
these under `v5.*` gives Windows and `@j3w1/ui` exact token
bindings from the frozen v1.38 bundle while keeping other ports' artifacts and
4.0 density contracts intact until release. Rejected: removing
`density.comfortable.*` or rewriting non-Windows port artifacts before release.

In decision 236, j3w1 said "v.137 is the final look and the final docs site should look exactly as the mockup ... all ideas go into 5.0.0".
He approved v1.38 as the final look in place of v1.37. In decision 237 he
confirmed the plan with "use your recommendations and set plan ready".

**Status.** accepted · 2026-12-17 · owner (j3w1, 5.0 production plan decisions 236 and 237).

## D-050 Theme 5.0 CSS cascade layers, `.j3-` class prefix, and 1px solid focus ring

**Decision.** Organize the `@j3w1/ui` stylesheet into explicit CSS cascade
layers `@layer j3.tokens, j3.base, j3.components;` with `exports/tokens.css`
emitting into `@layer j3.tokens`, and require every class selector in the
shipped `@j3w1/ui` package stylesheet to carry the `.j3-` prefix. Update
the 5.0 focus indicator contract from 1px dashed (D-006) to a 1px solid
keyboard-only ring (with text fields using border-only focus and no layout
shift) and apply `v5.state.disabled-opacity` (`0.38`) on disabled controls.
The existing `J3Button` still uses its verified 1px dashed ring pending
implementation of the 5.0 contract.
Rule: `packages/ui/src/styles/index.css`.

**Why.** Explicit cascade layers let consuming applications override or compose
with `@j3w1/ui` predictably without specificity wars, and the `.j3-` prefix
prevents class collisions in host apps. The solid ring follows the v1.38
mockup. Rejected: unlayered global rules or unprefixed utility/component classes
in `@j3w1/ui`.

In decision 236, j3w1 said "v.137 is the final look and the final docs site should look exactly as the mockup ... all ideas go into 5.0.0".
He approved v1.38 as the final look in place of v1.37. In decision 237 he
confirmed the plan with "use your recommendations and set plan ready".
On 2026-12-14 he also specified "Focus ring width -> 1px" (decision 184).

**Status.** accepted · 2026-12-17 · owner (j3w1, 5.0 production plan decisions 236 and 237).
Note (2026-12-24): J3Button draws the 1px solid ring now (`j3button.css`); the
sentence about its dashed ring describes the state on 2026-12-17.

## D-051 Theme 5.0 icon colour and stroke tokens

**Decision.** Icons are light by default, red when active, rose when
secondary. `J3Icon` has no colour of its own: it draws `stroke=currentColor`,
and the `@j3w1/ui` component that holds the icon sets the colour. Add the v5
role `color.v5.icon`, the light heading value (`#f4eeee`, the ramp step
`rose-600` that `color.v5.heading` also aliases), for those holders; an active icon takes the red role, a
secondary icon the rose role, and brand mode the heading role. The Telegram
role belongs to `J3PlatformMark` (C5), not to `J3Icon`. The shared
`color.icon.default` keeps its rose D-041 value, which the ports consume.
`icon.stroke` is `1.8` in viewBox units (a unitless number on the 24-unit
`J3Icon` viewBox, about 1.05px at the 14px `v5.size.icon-size`), and
`icon.stroke-action` is `1.5px` in CSS pixels for `J3ActionIcon` (C1), drawn
with `vector-effect: non-scaling-stroke`. No new colour value is added.
Rule: `spec/foundations.md`.

**Why.** The theme Analyst measured the frozen v1.38 build, where build pixels
win: UI kit icons render light, and the two icon families use different
stroke geometry. One stroke token could not hold both a viewBox width and a
non-scaling pixel width. The values are rows 84, 85 and 87 of the Analyst's
value census v2 (`VALUE-CENSUS-v2.md`, sha256
`062b6c9bbc78ed65b55307f2751a71b61bc9a6fe8c4df19e778b8e189d026d3e`).
Rejected: changing `color.icon.default` to light, which would change the
D-041 rose that the owner approved for ports, and giving `J3Icon` a colour of
its own.

In decision 236, j3w1 said "v.137 is the final look and the final docs site should look exactly as the mockup ... all ideas go into 5.0.0".
He approved v1.38 as the final look in place of v1.37. The frozen 5.0 spec
states "Icons are light by default, red when active, rose when secondary".

**Status.** accepted · 2026-12-18 · owner (j3w1, decision 236 and the frozen 5.0 spec line on icon colour).

## D-052 Theme 5.0 scrollbar thumb roles

**Decision.** The two v5 scrollbar thumb roles that `J3ScrollArea` uses are
decided and checked, with no new colour and no value change:

- `color.v5.thumb-indicator`: ramp step `red-150` (`#c81a1a`), the thumb at
  rest. Contrast on the `#000000` canvas (`color.v5.canvas`) is `3.62:1`, which
  meets the `3:1` non-text floor.
- `color.v5.thumb-expanded`: ramp step `wine-750` (`#9e231f`), shown only while
  the pointer is on the thumb or dragging it. Contrast on `#000000` is
  `2.71:1`, below the `3:1` floor; it is a waived supplementary cue, because
  the rest thumb carries the floor. This extends the D-047 waiver to the v5
  role.

These are the same colours as D-046's `thumb` and D-047's `thumb-hover`. Both
pairs are in `spec/contrast.json`, the second with a waiver naming
`color.v5.thumb-expanded`.

**Why.** j3w1 chose the darker thumb (D55: "the scrollbar thumb turns darker
on hover, to #9e231f") and approved v1.38 as the final look (decision 236).
The frozen v1.38 build draws the thumb with these roles: `dist/theme.css`
line 378 (`.thumb::before`, `--thumb-indicator`) and line 383
(`.expanded .thumb::before`, `--thumb-expanded`), and the frozen spec v2 line
162 lists `#9e231f` as an approved exception. The 4.x scrollbar files cannot
be removed at D2 until the v5 roles have their own contrast pairs and waiver.
Rejected: a lighter expanded thumb that meets `3:1` (it would change a colour
j3w1 chose), and leaving the v5 pair unchecked behind the 4.x roles.

**Status.** accepted · 2026-12-19 · owner (j3w1, D55 and decision 236 v1.38 final look).

## D-053 Theme 5.0 keycap colours

**Decision.** Add two v5 colour roles for `J3Kbd`, each holding the v1.38
value directly because no ramp step has it. No other value changes:

- `color.v5.key-legend-pressed`: `#ff4a3d`, the legend of a pressed keycap.
  Contrast on the `#000000` pressed key face (`color.v5.canvas`) is `6.30:1`,
  which meets the `4.5:1` text floor.
- `color.v5.key-lit-edge`: `#801f1a`, the 2px bottom edge of the opt-in lit
  keycap variant. It is a decorative structural line, exempt from the `3:1`
  non-text floor (frozen spec v2: decorative and structural lines are exempt);
  for reference it measures `2.13:1` on `#000000`. The keycap's border and
  legend carry its shape and meaning, so the edge is never the only boundary
  or channel.

Both pairs are in `spec/contrast.json`, the second with a waiver naming
`color.v5.key-lit-edge`.

**Why.** j3w1 approved v1.38 as the final look (decision 236), and the frozen
v1.38 build draws the keycap with these colours: `design/build/v138/i5.css`
line 171 (the pressed and held `kbd` rule, `color:#ff4a3d`) and
`design/build/v138/theme.css` line 92 (`border-bottom:2px solid #801f1a`).
No v5 role had either value, so the C0 `J3Kbd` slice could only use
substitutes. The values are rows 88 and 89 of the Analyst's value census v3
(`VALUE-CENSUS-v3.md`, sha256
`bd3bf763683ffab0d04abede2c6ff475bcc1b0dd51377e5263850c8ae9a5af70`).
Rejected: substituting the nearest existing ramp steps, which would not be
the v1.38 look, and a lighter lit edge that meets `3:1`, which would change a
v1.38 colour.

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look). D-090 replaces the `color.v5.key-lit-edge` half: that role and its contrast pair are removed.

## D-054 Theme 5.0 anchored popups supersede D-042

**Decision.** In `@j3w1/ui`, every popup is anchored to its trigger and
nothing follows the pointer. What D-042 asked for survives in this form:

- D-042's pinned popover becomes `J3HoverCard`. It opens after 300 ms hover,
  on focus or on tap, and stays open while the pointer moves into it, while
  focus is inside it, and after a tap until it is dismissed by an outside tap,
  Close, Escape or another card. On phones it is a bottom sheet.
- Popover and hover-card content longer than the popup's maximum height
  scrolls inside `J3ScrollArea`, never past the viewport.
- The tooltip holds short text only, never buttons or links. It is anchored
  8px from its trigger, flips or shifts only to stay on screen, and does not
  follow the pointer.
- A 5.0 tooltip cannot be hovered (WCAG 1.4.13): it takes no pointer events
  (`pointer-events: none`) and hides when the pointer leaves its trigger.
  `J3HoverCard`, which can be hovered and pins, is the path to content that
  has to be reached.
- `@j3w1/ui/enhance/hover-helper` is retired: 5.0 has no such export.

No token, role, value, component or contrast pair changes. The 4.x tooltip and
popover files stay, under D-042, until D2 removes them.
Rule: frozen 5.0 spec v2 (`SPEC-5.0-final-v2.md`, sha256
`ca24383147779253e0b1267915b261328eee699d0e6e10b9ef8a941ab3feb8b5`),
`overlay.look` (heading line 816, rule from line 817) and `overlay.hovercard`
(heading line 831, rule from line 832); scrolling in `scroll.bar` (heading
line 406, rule from line 407).

**Why.** j3w1 dropped the pointer-following behaviour himself in decision 110
on Dec 12: "drop the follow the pointer behavior . and what is the point of
keeping the old decisions, arent they supposed that they get replaced byt the
new 5.0.0 decvisions?" He approved v1.38 as the final look (decision 236), and the frozen
spec places anchored popups "next to their trigger" so that they "flip or shift
only to stay on screen". The 5.0 tooltip and popover are anchored, so they
must not contradict an accepted decision. D-042's reason for pinning, a long
helper that vanished before it could be read, is kept by `J3HoverCard`, which
can be hovered and stays open after a tap ("a card that vanishes after a tap
is unusable"). Rejected: keeping D-042 for 5.0 (j3w1 dropped it), and
porting the hover-helper module as a 5.0 export (nothing in 5.0 uses it).

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 110 on Dec 12 and
decision 236 v1.38 final look). Supersedes D-042 for `@j3w1/ui`.

## D-055 Theme 5.0 backdrop role

**Decision.** Add one v5 colour role, `color.v5.backdrop` =
`rgb(0 0 0 / 65%)`, the scrim behind modal dialogs, drawers and phone bottom
sheets (J3Popover/anchored overlay sheets and J3HoverCard sheets). Every
`@j3w1/ui` scrim uses it; no other value changes. It is a scrim, not text or a
boundary, so no contrast pair applies. D-008 is not changed:
`color.surface.backdrop` stays proposed for 4.x and the ports, and no v5
component references it.

**Why.** j3w1 approved v1.38 as the final look (decision 236). The frozen
v1.38 build dims every dialog and drawer, the phone drawer sheet included, at
`rgb(0 0 0 / 65%)` (`design/build/v138/theme.css` line 104,
`dialog::backdrop`). The only exception was a local `#0009` (60%) on the
popover sheet (`design/build/v138/mobile.css` line 89), which made two phone
sheets dim differently; one value removes that, and a 5-point alpha gap on
black is not visible. No approved v5 role had the value. It is row 90 of the
Analyst's value census v4 (`VALUE-CENSUS-v4.md`, sha256
`daab46aff57bf6151d16ccece2ba0128f77904fe9932c7132f3184438f779047`).
Rejected: using `color.surface.backdrop`, which is only proposed (D-008), and
keeping the 60% literal, which would keep the two dims.

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look).

## D-057 Theme 5.0 skeleton colour role

**Decision.** Add one v5 colour role, `color.v5.skeleton` = `#160b0b`: the
base colour of every skeleton line and shape (J3Skeleton, the J3Card loading
state, table skeleton rows). The sweep band's peak uses the existing
`color.v5.track` (`#241414`, D-048). No other value changes. A skeleton is a
decorative loading placeholder; the loading state is conveyed by `aria-busy`
and the accessible name, so the role is exempt from the 3:1 non-text floor.
For reference it measures `1.09:1` on `#000000`, and it carries a waiver in
`spec/contrast.json` naming `color.v5.skeleton`.

**Why.** j3w1 approved v1.38 as the final look (decision 236). The frozen
v1.38 build draws every skeleton line on `#160b0b` with a `#241414` sweep
(`design/build/v138/foundations.css` lines 786-787; measured rgb(22,11,11) on
the v1.38 card page). No approved v5 role had `#160b0b`. J3Card (C2) and
J3Skeleton (C3) both need it, so one role serves both. It is row 92 of the
Analyst's value census v6 (`VALUE-CENSUS-v6.md`, sha256
`ca915a329e9a913fd0f0c5fea4ea1ecf8c5aa90e5824cdb355a68bda9defb2ae`).
Rejected: substituting `color.v5.track` for the base, which would remove the
visible sweep, and deferring J3Card's skeleton to C3, which would leave a C2
inventory state undrawn.

## D-056 Theme 5.0 text sizes in rem

**Decision.** The ten v5 font-size tokens change unit from px to rem, value =
approved px / 16, with no change in pixels at the browser default:
`v5.type.font-ui` 11.5px -> 0.71875rem; `font-caption` 11px -> 0.6875rem;
`font-panel`, `font-reading` and `font-h4` 13px -> 0.8125rem; `font-lead`
14px -> 0.875rem; `font-h3` 15px -> 0.9375rem; `font-h2` 18px -> 1.125rem;
`font-h1` 22px -> 1.375rem; `font-inline` 12.6px -> 0.7875rem. Leading tokens
stay unitless. Every other font-size or text line-height in `@j3w1/ui` CSS is
also written in rem, as px / 16. `@j3w1/ui` never sets `html` or `:root`
font-size. Borders, hairlines, focus rings, icons, sprites, spacing and
control heights stay px (spec `mobile.text-scaling`, decision 223), except
where the text-scale check measures drift. Ports are unchanged: their outputs
stay in px and the port dist files are byte-identical (the same proof as
D-051).

**Why.** j3w1 approved v1.38 as the final look (decision 236). v1.38 sets the
root to 81.25% (`design/docs-site-v1.38.html` lines 5139 and 5140, "Relative
type preserves default sizes while respecting the reader's chosen root size")
and sizes text in rem. Its text follows the reader's text size: J3Kbd's legend
is 8.8 px at 0.8 and 22 px at 2, where px tokens stay at 11 px. rem against
the 16 px default reproduces that exactly without changing the host page's
root. Job C's done-when requires text-scale parity at 0.8 to 2. Rejected:
keeping px (fails parity and ignores the reader's text size); copying the
81.25% root into the kit (a UI kit must not restyle the host's root, and a
host using its own root would get double scaling).

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look).

## D-058 Theme 5.0 title line role

**Decision.** Add one v5 colour role, `color.v5.title-line` = `#7d1310`: the
colour of every title line (spec rule `line.title`), meaning sections, dialog
and drawer titles, card and panel headers and the level-2 `J3PageHeader`. The
line is one device pixel thick, across the full content width. No other value
changes. It is a decorative structural line, exempt from the 3:1 non-text
floor (frozen spec v2: decorative and structural lines are exempt); for
reference it measures `1.97:1` on `#000000`, and its waiver in
`spec/contrast.json` names `color.v5.title-line`. Titles carry their meaning
through text and heading level, never through the line.

**Why.** j3w1 approved v1.38 as the final look (decision 236). The frozen
v1.38 build draws the title line in `#7d1310`
(`design/build/v138/foundations.css` lines 26-68,
`.j3-page-head:has(>div>h2)::after`, one device pixel through scaleY .5 at
2 dppx and .3334 at 3 dppx), and the frozen spec's `line.title` names the same
value. `color.v5.primary` has the same hex but means the primary button fill.
Sharing it would tie title lines to button colour changes, and the other
`#7d1310` roles are code and terminal colours. The value is row 82 of the
Analyst's value census v6 (`VALUE-CENSUS-v6.md`, sha256
`ca915a329e9a913fd0f0c5fea4ea1ecf8c5aa90e5824cdb355a68bda9defb2ae`).
Rejected: reusing `color.v5.primary`, for the reason above.

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look).

## D-059 Theme 5.0 time underline role

**Decision.** `color.v5.time-rule` = ramp step wine-750 (`#9e231f`): the 1 px
solid bottom border under every J3RelativeTime, at rest and in every state.
Source: `design/docs-site-v1.38.html:800` (`.j3-time-ago`, unscoped
computed-style pin; final cascade per A15) and
`design/dist/theme-5.0.0-v1.38/theme.css:791`; the only other rule,
`.state-render .j3-time-ago` (html:5828), is page-scoped. A decorative cue that
the time has a tooltip, not the only channel: the text is `color.v5.text`
`#e99499` on `#000000` and passes; the full time is in the tooltip and the
`datetime` attribute. It measures `2.71:1` on `#000000`, waived as decorative
with its own row in `spec/contrast.json`.

**Why.** j3w1 approved v1.38 as the final look (decision 236). v1.38 draws the
underline in `#9e231f` on every relative time. The kit's first draft used
`color.v5.thumb-expanded`, which holds the same hex, but D-052 limits that role
to the scrollbar thumb under the pointer, so the two must be able to change
separately. The value is row 93 of the Analyst's value census v7
(`VALUE-CENSUS-v7.md`, sha256
`be3138678834b7b18dd2e692baeb49d75848be0405c7978361c0ba0973117d09`).
Rejected: reusing `color.v5.thumb-expanded`, for the reason above.

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look).

## D-060 Theme 5.0 header strip role

**Decision.** `color.v5.strip` = ramp step wine-100 (`#0d0707`): the fill of a
header strip on a block, first the J3Prose fenced-code title bar
(`design/build/v138/foundations.css:159`; `docs-site-v1.38.html:3271`; dist
`theme.css:3262`, where v1.38 borrows `var(--hover)`). Later strips (sticky
table and ledger heads, viewer search bars) cite D-060 when they land. Not
`color.v5.hover`: same hex, but hover is the pointer lift (A17), so the two must
be able to change separately. Label text `color.v5.subtle` `#bd787d` on it is
`5.85:1` and passes; no waiver. Census v7 row 24 (code.block header strip).

**Why.** j3w1 approved v1.38 as the final look (decision 236). The frozen v1.38
build fills the code bar and other header strips with `#0d0707`, borrowing the
hover variable. The kit gives the strip its own role so a later change to the
hover lift cannot move every strip. The value is row 24 of the Analyst's value
census v7 (`VALUE-CENSUS-v7.md`, sha256
`be3138678834b7b18dd2e692baeb49d75848be0405c7978361c0ba0973117d09`).
Rejected: reusing `color.v5.hover`, for the reason above.

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look).

## D-061 v5 text sizes keep v1.38's computed rem

**Decision.** Every v5 text size and text line-height is v1.38's rem value
times 0.8125 (13/16), kept as that product, e.g. `v5.type.font-ui` =
`calc(0.884615rem * 0.8125)` (11.499995 px at the 16 px default) with its
J3Button line `calc(1.692308rem * 0.8125)` (22.000004 px). They are not
rounded to px/16. Source: `design/docs-site-v1.38.html:159`
(`--font-ui: 0.884615rem`) on the 81.25 % root (`:5137`). Reason: at px/16 the
serialised values match but Chromium rasterises the glyphs differently
(J3Button 580 of 2340 captures, J3Kbd at scale 1.3); the computed value is the
component's value (A15). Amends D-056/A16's "px / 16" rule; everything else in
D-056 stands (the kit never sets the root; borders, rings, icons, spacing and
heights stay px). Covers C0's J3Provider base line (`1.384615rem * 0.8125`).
Census v8 row 94 (`VALUE-CENSUS-v8.md`, sha256
`17f43f575751a3efd83b299936cd3e6bca933f2055ab67fe2f470dcbd002fee7`).

**Why.** j3w1 approved v1.38 as the final look (decision 236). At px/16 the
kit's 11.5 px differs from v1.38's computed 11.499995 px by a fraction Chromium
renders as different glyph pixels. Keeping v1.38's own rem product removes the
gap for every text component at once.

**Amendment, `v5.type.font-lead` (#551).** This one size is `0.874999rem`
instead of the product `1.076923rem * 0.8125` (0.8749999375rem). J3Stat,
J3Disclosure and J3Budget, which write the size themselves, use the same value. Reason: at
text scale 0.8 both v1.38 and the product compute 11.2 px, but the product
lands on the other side of a rounding step and Chromium draws the money digits
slightly differently. At `0.874999rem` they match v1.38 in every measured
J3AssetRow capture that has no fixed-size coin. The size changes by less than
0.00002 px at the 16 px default. Line heights and all other sizes keep
D-061's product. Accepted · 2026-12-22 · owner (j3w1, card
`oq-63172387e8501f123078be50`, words "Yes, match my approved look").

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look).

## D-062 color.v5.on-hover and color.v5.on-press

**Decision.** `color.v5.on-hover` = ramp step wine-425 (`#4a1614`), the fill of
a chosen, pressed or current item under the pointer; `color.v5.on-press` = ramp
step wine-375 (`#3a1110`), the same item while pressed. Used by the J3Segmented
thumb, J3ToggleButton when pressed, J3ButtonGroup, current pagination, chips
and toolbar toggles. Source: `design/docs-site-v1.38.html:3680`
(`--on-hover: var(--wine-425)`; `--on-down: var(--wine-375)`), `:3694` and
`:3698` (the chosen item under the pointer and pressed), `:3695` and `:3699`
(segmented thumb). Not `color.v5.divider-start` or `color.v5.diff-remove`:
same hex, different meaning. Labels pass on both: `#f4eeee` 12.93:1 and
14.44:1, `#ffa2a7` 7.75:1 and 8.66:1, `#e99499` 6.47:1 and 7.23:1. Census v9
rows 95–96 (`VALUE-CENSUS-v9.md`, sha256
`3b17a4dcac2e900f45cab9731c4d9e50e8b20f4ec5bab82bb3bd7178c3f5fe76`).

**Status.** accepted · 2026-12-19 · owner (j3w1, decision 236 v1.38 final look).

## D-064 color.v5.print-surface

**Decision.** `color.v5.print-surface` = `#ffffff`, the approved white surface
of printed artefacts only: the `J3BarcodeLabel` canvas and the print label
(barcode and carton). Never used for an interface surface. Numbering skips
withdrawn D-063 (A28). Source: `design/build/v138/i6.css:36`
(`.j3-barcode-label canvas`) and `design/build/v138/media.css:5`
(`.j3-print-label[data-print-content=barcode]`). Census v12 row 98
(`VALUE-CENSUS-v12.md`, sha256
`74347beda991b4e0eeb73254f987bf6946c0b9cdb18552703927a57a43f58933`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A38).

## D-065 color.v5.aliwangwang

**Decision.** `color.v5.aliwangwang` = `#1675cb`, the AliWangwang brand-mark
identity colour beside the existing platform tokens: used on the brand mark
only, never on text or interface chrome (rule 225). Source:
`design/build/v138/icons-i6.js:82`, `SPEC-5.0-final-v2.md:1083`. Census v12 row
99 (`VALUE-CENSUS-v12.md`, sha256
`74347beda991b4e0eeb73254f987bf6946c0b9cdb18552703927a57a43f58933`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A38).

## D-066 color.v5.diff-remove-text

**Decision.** `color.v5.diff-remove-text` = `#ff9d99`, the foreground text of a
removed line in `J3DiffView` on `color.v5.diff-remove` (`#3a1110`); hue 2° (not
orange, rule 225); contrast on `#3a1110` is `8.31:1` (passes). Source:
`design/docs-site-v1.38.html:584` (`.j3-diff.remove`). Census v13 row 100
(`VALUE-CENSUS-v13.md`, sha256
`2813b8c083c58050d7e9d9845963ad9d74319c6e48943e99ae059338edab68ec`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A39).

## D-067 color.v5.diff-word-add

**Decision.** `color.v5.diff-word-add` = `#1f5a32`, the changed-word highlight
fill inside an added line in `J3DiffView` behind `color.v5.heading` (`#f4eeee`,
`7.13:1`, passes). Source: `design/docs-site-v1.38.html:2262`,
`SPEC-5.0-final-v2.md:1118`. Census v13 row 101 (`VALUE-CENSUS-v13.md`, sha256
`2813b8c083c58050d7e9d9845963ad9d74319c6e48943e99ae059338edab68ec`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A39).

## D-068 color.v5.diff-word-remove

**Decision.** `color.v5.diff-word-remove` = `#7a1f1c`, the changed-word
highlight fill inside a removed line in `J3DiffView` behind `color.v5.heading`
(`#f4eeee`, `8.97:1`, passes). Source: `design/docs-site-v1.38.html:2263`,
`SPEC-5.0-final-v2.md:1118`. Census v13 row 102 (`VALUE-CENSUS-v13.md`, sha256
`2813b8c083c58050d7e9d9845963ad9d74319c6e48943e99ae059338edab68ec`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A39).

## D-069 color.v5.terminal-text

**Decision.** `color.v5.terminal-text` = `#f6c1c3`, the plain output line text
and root foreground of `J3Terminal` on `color.v5.canvas` (`#000000`, `13.34:1`,
passes). The v1.38 root declaration `#f2d6d8` (`design/docs-site-v1.38.html:840`)
reaches no visible pixel because every terminal glyph renders inside
`.j3-terminal-line` (`:577`), so one role covers both root and line text.
Source: `design/docs-site-v1.38.html:577` (`.j3-terminal-line`). Census v14 row
103 (`VALUE-CENSUS-v14.md`, sha256
`e94a5c9d49a06e0a03600cd47868d0127480b12bbae4e8a63028b9588d2410ea`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A41).

## D-070 color.v5.typing-pill

**Decision.** `color.v5.typing-pill` = `#0d0707` (ramp wine-100): the fill of the J3MessageList typing indicator pill and the typing name pill, with a 1 px line frame. Bright text on it is 10.45:1 (passes). Same hex as strip, zebra and hover, but a different meaning (rule 212). Source: `design/docs-site-v1.38.html:1789`, `:1622`. Census v15 row 104 (v18 row 104, `VALUE-CENSUS-v18.md`, sha256 `2a3e788576e48b762ae8cfe6e011a58f3085d9ea6d53865c55e77cadd2d58767`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A43).

## D-071 color.v5.latest-count

**Decision.** `color.v5.latest-count` = `#9e1d1a`: the fill of a count pill, on J3MessageList's jump-to-latest button and on a flat J3SidebarNav row (A308, A311), with heading `#f4eeee` text (6.92:1, passes). Source: `design/docs-site-v1.38.html:1787` and `:1939`. Census row 105 (`VALUE-CENSUS-v18.md`, sha256 `2a3e788576e48b762ae8cfe6e011a58f3085d9ea6d53865c55e77cadd2d58767`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A43).

## D-072 color.v5.media-scrim

**Decision.** `color.v5.media-scrim` = `rgb(0 0 0 / 55%)`: the scrim over the last J3MessageBubble media tile showing "+N". It is not the modal backdrop (65 %, D-055). The "+N" text uses `color.v5.heading` `#f4eeee` instead of v1.38's `#fff` (rules 162/163: no pure-white mass), a permanent allowed difference (A43.4). Source: `design/docs-site-v1.38.html:2743`. Census row 106 (`VALUE-CENSUS-v18.md`, sha256 `2a3e788576e48b762ae8cfe6e011a58f3085d9ea6d53865c55e77cadd2d58767`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A43).

## D-073 color.v5.data-rule

**Decision.** `color.v5.data-rule` = ramp step `wine-300` (`#241414`), the quiet 1 px separator inside components (data displays, finance, viewers and picker popups such as `.j3-time-filter-wrap` at `design/docs-site-v1.38.html:4616`). Its own role, separate from `color.v5.track` (progress/slider/skeleton rail) at the same hex, so each can change independently.

**Why.** j3w1 approved v1.38 as the final look (decision 236). Analyst A45 established `color.v5.data-rule` for quiet `#241414` 1 px rules inside data displays, finance and viewers, and Analyst A49 widened it to picker popup separators including `.j3-time-filter-wrap`. Rejected: borrowing `color.v5.track` for borders or changing `#241414` to hairline (`#1a1010`), divider (`#2a1a1a`) or line (`#482b2b`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A45, widened A49).

## D-074 color.v5.toggle-rest

**Decision.** `color.v5.toggle-rest` = ramp step `wine-100` (`#0d0707`), the resting fill of an unchosen toggle chip (`J3TimePicker` circular 32 px day chips first; `design/docs-site-v1.38.html:4651`, `SPEC-5.0-final-v2.md:758`). Its own role, separate from `color.v5.hover` (pointer lift) and `color.v5.strip` (header strips) at the same hex, so each can change independently. Label text `color.v5.text` (`#e99499`) on it is `8.72:1` (>= 4.5:1, passes).

**Why.** j3w1 approved v1.38 as the final look (decision 236). Unchosen day chips rest on `#0d0707` rather than canvas black (`#000000`), and pointer hover must stay decoupled from resting toggle fills per Analyst A49. Rejected: reusing `color.v5.hover` or `color.v5.strip`.

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A49).

## D-075 color.v5.tool-frame

**Decision.** `color.v5.tool-frame` = `#1f1212`: the 1 px frame of a tool strip (a search, find or command bar on a tool surface): J3EditorSearch `.j3-find` and J3Toolbar `.j3-row.toolbar`. It is not `color.v5.track` (`#241414`, the tool panel frames) or the hairline (`#1a1010`). It is decorative structure (1.15:1 on black); the controls inside keep their own 3:1 boundaries. Source: `design/docs-site-v1.38.html:841`, `:769`; SPEC-5.0.md:339. Census v18 row 109 (`VALUE-CENSUS-v18.md`, sha256 `2a3e788576e48b762ae8cfe6e011a58f3085d9ea6d53865c55e77cadd2d58767`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A72).

## D-076 Parity: delta-1 raster-only at integer DPR

**Decision.** At integer DPR (1, 2), a parity capture passes as raster-only when all of these hold:
- computed values and rects are equal for every measured part;
- every changed pixel differs by at most 1 per channel;
- changed pixels are at most 1 % of the capture and at most 2,000;
- it is reported with A48.4 counts: status, count, max delta, both shas, and the count change against the previous run on the same Chromium build.

A delta of 2–3 at integer DPR stays an exact pin, and above 3 goes to the Analyst. Non-integer DPR keeps A48. The tool is #426 (parity-lib.mjs).

**Status.** accepted · 2026-12-20 · owner (j3w1, Telegram card oq-ce4b77edd037a33147a9640a theme-parity-delta1, verified update 250261474: "Allow delta 1 with those limits"; Analyst A74).

## D-077 color.v5.device-bezel

**Decision.** `color.v5.device-bezel` = `#5a1714`: the resting 1 px border of the phone bezel in J3RemoteFrame (connecting, lost, paused). When connected, the bezel uses `color.v5.active` (`#e53935`, html:2822); the desktop device frame keeps `color.v5.line` (`#482b2b`, html:2809). It is not `color.v5.selection` (`#5a1512`, a different meaning), `color.v5.structure` (`#6a1c1a`) or `color.v5.frame-hover` (`#6b2a28`). It is a decorative device frame (1.57:1 on black); the status text and controls carry the state. Source: `design/docs-site-v1.38.html:2810`. Census v19 row 110 (`VALUE-CENSUS-v19.md`, sha256 `422f9207961fe6f775bee573c8a124bed9b82095a40d3a28ef514b9df58cf35d`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A92).

## D-078 color.v5.remote-scrim

**Decision.** `color.v5.remote-scrim` = `rgb(0 0 0 / 78%)`: the scrim over the J3RemoteFrame screen in its overlay states (connecting, lost, paused, disconnected), so the status text stays readable over a live screen image. It is not the modal backdrop (`color.v5.backdrop`, 65 %, D-055) or the media-tile scrim (55 %, D-072). Source: `design/docs-site-v1.38.html:4476`, which wins over :2818's 72 %. Census v19 row 111 (`VALUE-CENSUS-v19.md`, sha256 `422f9207961fe6f775bee573c8a124bed9b82095a40d3a28ef514b9df58cf35d`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A92).

## D-079 color.v5.explorer-selected

**Decision.** `color.v5.explorer-selected` = `#4a1010`: the fill of the selected row in J3FileBrowser (`aria-selected=true`), with heading text (`#f4eeee`, 13.34:1). It follows j3w1's explicit explorer reference (ref-10; v1.38 html:2435 notes the exception to the no-brown-red-fill rule). It is only for this explorer row. The current sidebar place uses a `color.v5.hover` fill with bold heading text (Analyst A336, v1.38 html:5001), and other lists keep their own selection roles. Source: `design/docs-site-v1.38.html:2511`. Census v20 row 112 (`VALUE-CENSUS-v20.md`, sha256 `2f0b6563b4702fe241371014e4bb989f162ed08b06cf5412f9630023614b2156`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A93).

## D-080 color.v5.explorer-selected-border

**Decision.** `color.v5.explorer-selected-border` = `#b23a32`: the 1 px frame of the selected J3FileBrowser row, paired with D-079 (ref-10). It is only for this explorer row. Source: `design/docs-site-v1.38.html:2511`. Census v20 row 113 (`VALUE-CENSUS-v20.md`, sha256 `2f0b6563b4702fe241371014e4bb989f162ed08b06cf5412f9630023614b2156`).

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A93).

## D-081 color.v5.optical-white

**Decision.** `color.v5.optical-white` = `#ffffff`: the pure white of the colour model inside J3ColorField, and nowhere else. It has three uses, all measured in v1.38:
- the start of the saturation gradient (`linear-gradient(90deg, white, transparent)`, html:1405);
- the 2 px ring of the picker thumb (html:1406);
- the check glyph on a swatch dark enough to need it (v1.38 picks white when the swatch's relative luminance is 0.179 or less, black otherwise; html:7319).

These are optics of the user's own colour, not theme surfaces, so they need true white whatever the theme does. It is never a surface, text, border or icon colour anywhere else. The black side of the same optics (the value gradient end, the thumb's 1 px outline, the check on a light swatch) stays `color.v5.canvas` (`#000000`); no second role. `color.v5.print-surface` (D-064) keeps its printed-artefact limit. Source: `design/docs-site-v1.38.html:1405`, `:1406`, `:7319`. Census v21 row 114.

**Status.** accepted · 2026-12-20 · owner (j3w1, decision 236 v1.38 final look, Analyst A104).

## D-082 Parity tolerance: bounded SVG anti-aliasing

**Decision.** A capture on the D-082 list passes as "svg-aa-bounded" when every condition holds:
1. The capture's existing parity entry holds unchanged: values and rects equal, same named causes. Its SHAs are not pinned (A54.2). Its v1.38-vs-kit changed count differs from the recorded count by at most the sum of the two sides' count caps.
2. Each side (v1.38 and kit) is compared with its own committed reference image from one designated hosted run: kit references in the test folder; v1.38 references under `references/d082/<component>_<state>_<profile>.png` (reference only, all rights reserved, D-004; provenance in the numeric list). Every pixel that differs from its reference lies inside the allowed region: the union, over both pages, of the named child SVG elements' geometry boxes (expanded by half the stroke width), measured in the same run after placement, in device pixels, rounded outward. A missing reference fails closed.
3. Per side, the count of differing pixels is at most that side's count cap, and every channel delta is at most its delta cap. Both caps are the maximum observed for that capture and side over at least three hosted runs (any runner class). Only numbers, run ids and the references above are committed.
4. Reporting: status "svg-aa-bounded", per-side count and max delta, and the runner class.

5. Badge-edge extension (j3w1 decision 252, "Extend the limits"): for j3graph default w412-dpr1-s2 and default w412-touch-dpr1-s2 only, the allowed region also includes the J3Status badge and node-chip boxes named in the entry, with at most 2 changed pixels at 1 shade step (channel delta 1) inside them. For default w412-touch-dpr1-s2 only, the two measured chip pixels beside the Working icon, (207,143) and (206,144), may differ by 2 shade steps (channel delta 2) (j3w1, "Raise it for this one", 2026-12-22, card oq-bfa7f217a5dec98430641fe2). Nothing wider. These badge caps are separate from the capture's SVG-child caps: each region is checked only against its own cap.

The list names each capture (component, state, profile), its SVG child elements, its reference run and its per-side caps. A capture joins the list only by an Analyst ruling naming it, with its evidence from at least three runs. Raising a cap needs a new ruling. Anything else fails as before. D-076 and A26.2 are unchanged.

**Status.** accepted · 2026-12-21 · owner (j3w1, decision 250).

## D-083 color.v5.danger-fill, danger-fill-border and danger-fill-hover

**Decision.** Three roles give the filled danger button in J3ConfirmDialog v1.38's exact colours:
- `color.v5.danger-fill` = `#9e1d1a`: its fill at rest, while busy, and while pressed with no pointer over it. The value equals `color.v5.latest-count` (D-071), which stays the unread badge's own role.
- `color.v5.danger-fill-border` = ramp step `red-350` (`#ff6f61`): its 1 px border. Border only, never for text, links, labels or glyphs.
- `color.v5.danger-fill-hover` = `#b72420`: its fill under the pointer, not while busy.

The label and the busy arc use `color.v5.heading` (`#f4eeee`: 6.92:1 on the fill, 5.57:1 on the hover fill). Under the pointer the border is `color.v5.bright`. The border is 7.70:1 on the canvas. Census v22, rows 115–117.

**Status.** accepted · 2026-12-21 · owner (j3w1, decision 236 v1.38 final look, Analyst A183).

## D-084 color.v5.document-page

**Decision.** `color.v5.document-page` = `#0d0707` (ramp step wine-100): the fill of the page sheet in J3DocumentViewer, and nothing else. Its frame stays `color.v5.line`. It is not `color.v5.strip` (D-060), which has the same value and fills header strips: a sheet of paper and a strip must be able to change separately, as D-060 already ruled for strip and hover. The viewer's search bar keeps strip. Source: `design/docs-site-v1.38.html:4339`. Census v23 row 118.

**Status.** accepted · 2026-12-21 · owner (j3w1, decision 236 v1.38 final look, Analyst A195). Value replaced with `wine-0` (`#000000`) by D-103; token kept.

## D-085 color.v5.busy-ring

**Decision.** `color.v5.busy-ring` = `#2a1414`: the three quiet sides of J3Switch's spinning busy ring, and nothing else. The turning top side stays `color.v5.heading`, and forced colours keep their system colours. It is not `color.v5.track` (`#241414`: panel frames and the checkbox track). This reverses A25.4 R-a, which drew the ring in track to avoid a new role. Source: `design/docs-site-v1.38.html:1041`. Census v24 row 119.

**Status.** accepted · 2026-12-22 · owner (j3w1, decision 236 v1.38 final look, Analyst A205).

## D-087 One density: compact

**Decision.** `compact` is the only density. The `[data-density="comfortable"]` block, the five `density.comfortable.*` tokens and the `comfortable` size in the component specs are removed. An app that still sets `data-density="comfortable"` gets compact. Compact values do not change. The 4.x table styles keep their 36 px rows as a plain value until those pages go. Rule: `spec/foundations.md`, Spacing and density.

**Why.** Rule 7 of the 5.0 plan: "One density: compact. `data-density="comfortable"` is removed". The approved v1.38 (decision 236) says "never reintroduce data-density="comfortable"" (`design/docs-site-v1.38.html:23940`). Analyst A266 found the mode still in the package and asked for its removal before the release. Supersedes D-009 and D-038 in part.

**Status.** accepted · 2026-12-24 · owner (j3w1, decision 236 v1.38 final look, plan rule 7, Analyst A266).

## D-088 Pasted amounts state their format

**Decision.** Pasted amounts state their format. `pasteLocale` names how pasted text is written; it has no fallback. Text with two possible readings is refused, and a refusal never changes the amount. J3AmountField and J3FxConverter share one reader for pasted and dropped text. Without `pasteLocale` they read the kit's own format, 1,234.56.

**Why.** v1.38 turned a pasted 1.234,56 into 1.23 without a word, and J3FxConverter still read 1.234 as 1.23. A153 refused other formats until the caller could name them. A fallback to the provider's locale would silently change what 1.234 means. Indian grouping (12,34,567.89) is not supported.

**Status.** accepted · 2026-12-24 · owner (j3w1, card oq-f09bd87cbfb6eae17a904743, "Build before 5.0", Analyst A288).

## D-089 The 5.0 terminal palette

**Decision.** The default profile takes the sixteen terminal colours of the approved v1.38 Terminal page: 0 `#000000`, 1 `#ff6e75`, 2 `#7ee3a8`, 3 `#f2c672`, 4 `#8ac4ff`, 5 `#d9a6ff`, 6 `#7de0d6`, 7 `#f2d6d8`, 8 `#bd7178`, 9 `#ff999e`, 10 `#a4f0c4`, 11 `#fae0a2`, 12 `#b3d9ff`, 13 `#e8c7ff`, 14 `#a8efe8`, 15 `#f4eeee`. Terminal text (`color.terminal.fg`) is ANSI 7, the cursor is `#e53935`, and the selection stays `#420f0c`. The prompt colours and `heritage-ansi` do not change; the proposed `extended` profile takes the new text and cursor and keeps its own slots. These values are for terminal ports: `J3Terminal` keeps its own text role, `color.v5.terminal-text` (D-069). Rules: `code.diff-terminal`, `platform.terminals`.

**Why.** Terminals kept the 4.0 colours while the `color.v5` roles took the 5.0 ones, and ANSI 7 and 15 were the same rose, so bright white could not be told apart from white. Rejected: changing slot 15 alone, which leaves the other slots on the old colours. D-041 records that ordinary white text was too intense, and the new text colour is lighter than today's rose, so it needed its own approval.

**Status.** accepted · 2026-12-24 · owner (j3w1, Telegram card oq-3d242b7dfedff5e94e8fa7aa, verified update 250261710: "Yes, use the new set"). Supersedes D-041 in part: terminal slots, text and cursor.

## D-090 The lit keycap takes v1.38's whole look

**Decision.** `J3Kbd` with `variant="lit"` draws v1.38's lit key whole (`design/docs-site-v1.38.html:798`), not only its text sizes. Two colour roles change:

- `color.v5.cap` becomes `#050303`, the lit key's face. It was ramp step wine-50. The lit key is its only user. Its `color.v5.ember` legend measures 6.96:1 on it, which meets the `4.5:1` text floor.
- `color.v5.key-lit-edge` (`#801f1a`, D-053) is removed with its contrast pair and waiver. The 2 px bottom edge is `color.v5.canvas`, so the role has no user left.

`color.v5.key-legend-pressed` and the rest of D-053 stay.

**Why.** j3w1 approved v1.38 as the final look (decision 236). Analyst A308 compared the gallery page with v1.38 and found that the rule at html:798 applies to the lit key and comes later than the rule D-053 was taken from. Rejected: keeping the old edge, which is not v1.38's look, and keeping the role without a user.

**Status.** accepted · 2026-12-24 · owner (j3w1, decision 236 v1.38 final look, Analyst A308).

## D-091 color.v5.diff-word-add-shared and color.v5.diff-word-remove-shared

**Decision.** `color.v5.diff-word-add-shared` = `#2c6540` (was `color.diff.added.shared-word`) and `color.v5.diff-word-remove-shared` = `#953d46` (was `color.diff.removed.shared-word`). Only Claude Code's `diffAddedWord` and `diffRemovedWord` use them, because that host draws one key both as text on black and as the fill behind text. Every other changed-word fill uses `color.v5.diff-word-add` (D-067) or `color.v5.diff-word-remove` (D-068), which reach only about 2.6:1 and 2.0:1 as text on black. The values and the contrast limits are those of D-041, about 3:1 on black and beneath ordinary text; this adds no new waiver.

**Why.** The 4.x roles are being removed (#746), and the values were already chosen in D-041. A changed value, or a second app that uses these roles, needs its own approval.

**Status.** accepted · 2026-12-24 · owner (j3w1, D-041 Shared Claude diff colours; renamed only, Analyst A310).

## D-092 Solid chart series

**Decision.** J3Chart draws several series as solid bars and solid lines, with round legend dots. A hatch or a dash means only a forecast. Pattern fills, dashes and marker shapes tell series apart in forced colours only. Everywhere else the reader has the fixed series order, the series name in every reading and, on full-size charts, the table view. Series numbers appear when two series have the same colour, or the two nearly equal reds accent and money-out-fill. Rule: `spec/accessibility.md`, Colour is never the only channel, and `spec/foundations.md`, Rules that apply everywhere, rule 3.

**Why.** The approved v1.38 (decision 236) draws solid series and uses stripes and dashes for forecasts, so a striped ordinary series says something false. Cost: readers who cannot tell red from green lose the stripes on ordinary series, and crossing lines are the hardest case for them. Rejected alternative: keep the stripes, which is easier for those readers but differs from v1.38 and looks close to a forecast. Decision 236 does not cover giving up this accessibility rule, so j3w1 was asked separately (Analyst A309, A312).

**Status.** accepted · 2026-12-24 · owner (j3w1, answered "Solid, as in the mockup" on CE card oq-7ea6182c28a3f52e3cf5199e).

## D-093 color.v5.message-own-app

**Decision.** `color.v5.message-own-app` = `#3d0c0a` (was `color.surface.accent`): the fill of your own message in the Telegram and Claude Code ports. Secondary text on it is `color.v5.muted`, never `color.v5.subtle`, as D-035 says. In both apps a selected or hovered own message takes `color.v5.selection`, because `color.v5.select` is too close to this fill to be seen.

**Why.** The 4.x role is being removed (#746), and j3w1 chose this value by eye in D-035, after two weaker fills looked too much like other messages. `color.v5.message-own` (`#1a0908`) stays the fill of the kit's J3MessageBubble, which also has its own frame, tail and side; in these two apps only the fill sets your message apart.

**Status.** accepted · 2026-12-24 · owner (j3w1, D-035; renamed only, Analyst A317).

## D-094 color.v5.quote-bar-app and color.v5.peer-name-app

**Decision.** `color.v5.quote-bar-app` = `#6e4448` (was `color.border.quote-bar`): the decorative quote and reply bar of the Telegram port, on the four keys of D-043. `color.v5.peer-name-app` = `#a3676b` (was `color.text.peer-name`): Telegram Desktop sender names, and the received-message quote bar and 12% quote fill they drive, on the eight Desktop keys of D-044. Android sender names and the selected sender-name keys stay as D-044 says. No other key or port takes either role.

**Why.** The 4.x roles are being removed (#746). j3w1 asked for "a really dark background to the quotes" and chose both values by eye in the real app. Telegram makes the quote fill from 12% of this colour, so `color.v5.muted` for the names would make the received fill visibly lighter (colour difference 8.7 from the bubble instead of 5.9). Sender names now reach 4.60:1 on the incoming bubble (`color.v5.raised`), which is a pass. The accepted limits stay for names on your own bubble (3.75:1) and for the bars (2.52:1 on `color.v5.raised`, 2.06:1 on `color.v5.message-own-app`), where the quote text carries the meaning. This corrects A310, which gave the bars `color.v5.primary` and the names `color.v5.muted`.

**Status.** accepted · 2026-12-24 · owner (j3w1, D-043 and D-044; renamed only, Analyst A327).

## D-095 The 4.x tokens and the heritage and extended profiles are removed

**Decision.** Theme 5.0 ships only its own tokens. Every 4.x role and primitive is removed, and so are the profiles `heritage-ansi` and `extended`; `default` is the only profile. What stays is what 5.0 reads: `color.v5.*` and `v5.*`, the `color.primitive.ramp.*` and `color.primitive.brand.*` primitives behind them, the terminal slots `color.terminal.*` (D-089), `font.weight.*`, `radius.none` and `density.compact.*` (D-087). No value that stays changes. An app that used a 4.x name moves to the `--color-v5-*` role for the same job. Rules: `spec/foundations.md`, `spec/identity.md` (Profile, Naming).

**Why.** j3w1 asked on Dec 18: "make sure the whole implementation focuses on a total renovation and not stay shy to delete or refactor or edit parts of the whole codebase . what matters is that the whole new codebase focuses solely on 5..0 and removes anything that will not be related to the new vue 5.0.0 version". The kit, the site and all nine app themes already read only 5.0 roles (#746), so the old names were a second palette that nothing used and that the release scan refuses. Asked about the two profiles, j3w1 answered "Delete both". Rejected: keeping `heritage-ansi` as an archive, because the v3.0.0 tag still holds its exact values.

**Status.** accepted · 2026-12-24 · owner (j3w1, instruction of Dec 18 and card oq-72546c8cae6d576d86dae89a, "Delete both", Telegram update 250261753). Supersedes the sentence in D-041 that preserves the historical ANSI primitives and the historical profile.

## D-096 Keep larger phone text and bold page-head trail on the 5.0 site

**Decision.** On the 5.0 site, keep both the larger live text on phones and the bold `j3w1/theme` line above the page title as currently rendered. Do not add `-webkit-text-size-adjust` or `text-size-adjust` to `:root` in `base.css`, and do not add a regular-weight override for `.docs-page-head nav [aria-current="page"]` in `packages/ui/src/docs/vitepress.css`. This overrides decision 327 and Analyst ruling A541 (both points) for the 5.0 site. Rule: `spec/rules/motion-mobile.md`, `mobile.text-scaling`.

**Why.** On a Fold (Edge), the live 5.0 site text renders about 25 % larger than in the v1.38 mockup, and the `j3w1/theme` line above the title is bold where the mockup's is regular. Analyst ruling A541 proposed setting `text-size-adjust: 100%` on `:root` and returning the page-head trail to regular weight. Reviewing the live page on 2026-12-25, j3w1 chose to keep both as rendered — verbatim: `"keep the larger text"`, then `"keep the small line above the tilte as bold"` (#1032). (The absent `"new"`/`"changed"` labels are also intended under A462; j3w1: `"i dont want any label back, theme 5.0.0 is all new, so makes no sense to have labels back"`.) Rejected: ruling A541's `text-size-adjust: 100%` rule and regular-weight override on the page-head trail.

**Status.** accepted · 2026-12-25 · owner (j3w1, Dec 25: `"keep the larger text"`, then `"keep the small line above the tilte as bold"`, #1032). Overrides decision 327 and ruling A541 (both points) for the 5.0 site.

## D-097 Rose prose in terminals and agent CLIs

**Decision.** Use `color.v5.text` (#e99499) for `color.terminal.fg`. This replaces
the default foreground part of D-089. Keep all sixteen explicit ANSI slots,
the cursor, prompt and selection. Use near-white sparingly for emphasis.

**Why.** Ordinary replies appeared almost white in a live Claude Code view.
Rose gives 9.16:1 on black. Changing ANSI 7 would also recolour explicit
program output. The shared Claude changed-word fills in D-091 reach about
3:1 under rose. Keep that host limitation visible and test it separately
from ordinary text. J3Terminal retains its separate role from D-069.

**Status.** accepted · 2026-12-26 · owner (j3w1, "Use v5 rose #e99499 for CLI and terminal prose, keep the 16 ANSI colors intact").

## D-098 Make important labels stand apart from nearby text

**Decision.** Give an important inline label bold weight and a CIE76 colour
distance of at least 40 from the adjacent text, or place it on its own line as
a heading. For `color.v5.text`, use the existing `color.v5.violet`,
`color.v5.sky` or `color.v5.link` roles for the inline label. Each reaches
4.5:1 on canvas, raised, hover and selected. In `J3DescriptionList`, set
`labelTone` on an array item to opt in. Ordinary terms remain muted and
regular weight. Rule: [Labels beside text](../agents/consume.md#labels-beside-text).

**Why.** The muted and subtle rose roles made labels such as “Why” and “How”
hard to pick out from the rose prose. On Dec 27, j3w1 asked:
“can we improve something in thestandards so this wont happen? what colors would you use to differentiate why and how. not white.”
After seeing the pairs: “A · violet and sky blue” and
“lets fix the 3. The gap in the theme and tell the director about it”.

**Status.** accepted · 2026-12-27 · owner (j3w1, #1085).

## D-099 Orca app theme active tab, chat, floating chrome, primary button and selected row tokens

**Decision.** Update the Orca data plugin's app theme (`ports/orca/mapping.json`, `ports/orca/src/theme.json`) to cover all 78 active public app tokens in Orca 1.4.326 (retaining deprecated `--tab-active-indicator` for pre-1.4.292 compatibility). Rule: [Orca port guide](../ports/orca/README.md#public-app-color-coverage).

- Active tab pill: `--tab-active` = `color.v5.select` (`#420f0c`) and `--tab-active-foreground` = `color.v5.heading` (`#f4eeee`, 14.03:1), replacing the invisible `#000000`-on-`#000000` active tab after Orca 1.4.292 stopped painting `--tab-active-indicator`.
- Native agent chat (6 newly mapped tokens): `--chat-bold-foreground` = `color.v5.bright` (`#ffa2a7`), `--chat-muted-foreground` = `color.v5.muted` (`#d4868b`), `--chat-inline-code` = `color.v5.inline-tint` (`#070303`), `--chat-inline-code-foreground` = `color.v5.bright` (`#ffa2a7`), `--chat-inline-code-border` = `color.v5.inline-frame` (`#3d1412`), and `--chat-code-block` = `color.v5.code-surface` (`#070303`).
- Floating chrome and dividers (4 newly mapped tokens): `--floating-border` = `color.v5.edge` (`#986f72`, 4.85:1 on `#000000`), `--menu-separator` = `color.v5.line` (`#482b2b`), `--worktree-sidebar-section-divider` = `color.v5.line` (`#482b2b`), and `--theme-accent-foreground` = `color.v5.canvas` (`#000000`, 5.72:1 on `--text-link` `#f73f35`).
- Primary buttons and controls: `--primary` = `color.v5.control` (`#c81a1a`) and `--primary-foreground` = `color.v5.heading` (`#f4eeee`, 5.06:1), while `--text-link` remains `color.v5.link` (`#f73f35`, 5.72:1 on `#000000`). Where Orca paints `--primary` as text on `#000000` (underlined secondary links in CSV cells, declarative plugin Markdown, Jira credential guides and GitHub attachment media, plus radio dots and picker icons), contrast drops to 3.62:1 on black (passing WCAG 1.4.11 non-text 3:1 for checkboxes, radio indicators, sliders and progress bars, but below 4.5:1 for normal text). No red can satisfy both >= 4.5:1 against `#f4eeee` (max luminance 0.1536) and >= 4.5:1 against `#000000` (min luminance 0.1750); main Markdown, editor and chat links continue to use `--text-link` (`#f73f35`, 5.72:1).
- Selected rows and segments: `--accent` = `color.v5.select` (`#420f0c`) with `--accent-foreground` = `color.v5.bright` (`#ffa2a7`, 8.41:1), lifting `--muted-foreground` (`#d4868b`) on `--accent` from 3.84:1 to 5.81:1 while keeping selected rows distinct on `#000000`.

**Why.** In Theme 5.4.0, Orca 1.4.292+ rendered the active tab invisible (`#000000` on `#000000`), ten Orca 1.4.254–1.4.284 app tokens fell back to Orca defaults, black text on bright red `--primary` (`#f73f35`) buttons read poorly on OLED, and muted text on `--accent` (`#7d1310`) dropped to 3.84:1. j3w1 approved this exact scope on card `oq-240f8e3fb546582cf3a91bb7` ("Colours and icons") and provided live screenshots for the button and selected-row contrast fixes.

**Status.** accepted · 2026-12-28 · owner (j3w1, card oq-240f8e3fb546582cf3a91bb7, "Colours and icons", #1091).

## D-100 Standard multi-select for listing components and label-less checkbox focus frame

**Decision.** Every listing component in `@j3w1/ui` — `J3List` (with `J3ListRow`), `J3Table` (including `stack` card mode), `J3DataTable`, `J3VirtualList`, `J3FileBrowser` (explorer rows), `J3MessageList`, and `J3DocumentGallery` — shares one optional multi-select behaviour backed by the shared `useMultiSelect` composable, enabled by one boolean prop `multiSelect` (default `false`; existing behaviour is unchanged when off). Released props `J3DataTable.selectRows` and `J3MessageList.selection` remain as compatible aliases that enable the same behaviour.

- Checkboxes stay hidden at rest (`opacity: 0`, keeping their Tab stop and accessible name). Showing or hiding the checkbox moves nothing (`0 px` horizontal shift) in every listing component — including `J3Table` `stack` card mode, `J3DataTable`, and rows with thumbnails or ID text — across mouse hover, keyboard focus, touch long press, and selection mode entry or exit. With a fine pointer, hovering or focusing a row reveals its checkbox. The first tick starts selection mode: all rows show checkboxes, clicking a row toggles it, and a selection bar shows the count, filtered "Select all", optional actions (`#selectionActions`), and Done/Clear.
- On touch or pen pointers, a long press (~520 ms, cancelled on scroll, >9 px drag, or multi-touch, suppressing the synthetic click) starts selection mode and ticks that row.
- `Shift+click` and `Shift+Space` select the contiguous enabled range from the last toggled anchor, including off-DOM rows in virtualised lists.
- `Escape` or `Done` clears the selection and exits selection mode; a persistent `aria-live="polite"` status announces count changes and exit.
- "Select all" applies only to the currently visible/filtered enabled rows, and filtering prunes any selected rows that are no longer visible so a selection never silently holds hidden rows.
- A label-less `J3Checkbox` (no visible `label` prop or default slot, marked `.j3-checkbox--bare`) draws its keyboard `:focus-visible` indicator flush on the 16 px `.j3-checkbox-box` instead of the 1 px offset outer button outline that read as a second concentric square; a plain mouse press never draws `:focus-visible`.

Rule: [Every component (`component.multi-select`)](rules/components.md#componentmulti-select) and [Consumer guide](../agents/consume.md#standard-multi-select).

**Why.** Multi-selection previously differed across components (always-on checkboxes on `J3DataTable`, touch-always-on on `J3MessageList`, absent on `J3List`, `J3Table`, `J3VirtualList`, and `J3FileBrowser`, and no Shift range selection). On Jan 1, j3w1 typed in the OS Director's tab (relayed via OS Director `msg_629513b1678f`):
"can you learn from what the modern multi choice selection upgrade added and compare it how it was before and let the j3w1/theme lead to make it a standard and a default behavior for lists or any listing component that may require or add multi choice as a feature that can be enabled or disabled. i just want that j3w1/theme fully supports this and offers it as a theme feature instead of me always requesting it ... and also the multiselect should support shift clicks to select multiple rows instead of clicking them one by one."

**Status.** accepted · 2027-01-01 · owner (j3w1, instruction of Jan 1 via OS Director `msg_629513b1678f` and `msg_cd105486c2ca`, #1133).

## D-101 Soft warm-grey default UI text with rose as accent

**Decision.** Replace the rose ordinary-UI-text ladder of D-041 (2026-11-02) with a warm-neutral soft grey ramp (`color.primitive.ramp.neutral-150..350`):

- `color.v5.text` = `#c4bbbb` (`neutral-350`, 11.17:1 on `#000000`, was `#e99499`)
- `color.v5.muted` = `#a69d9d` (`neutral-300`, 7.93:1 on `#000000`, was `#d4868b`)
- `color.v5.subtle` = `#948b8b` (`neutral-200`, 6.33:1 on `#000000`, was `#bd787d`)
- `color.v5.hint` = `#867d7d` (`neutral-150`, 5.24:1 on `#000000`, was `#b06f73`)
- `color.v5.money-label` = `#a69d9d` (`neutral-300`, matching `muted`, was `#d4868b`)
- `color.v5.money-note` = `#867d7d` (`neutral-150`, matching `hint`, was `#b06f73`)
- `color.v5.item-title` = `#e99499` (`rose-350`, bold `700`, 9.16:1 on `#000000`): item titles (the name in a list row, card, job, product, supplier; first bold line naming the item), kept at full rose strength while page and section headings stay near-white `#f4eeee`. A table has no item-name column, so its cells stay body text (`color.v5.text`).

`color.v5.bright` (`#ffa2a7`) and `color.v5.rose` (`#e99499`) stay as restrained rose accents; buttons, links, status colours and borders (`color.v5.edge` `#986f72`) do not change. Terminals and agent CLIs keep their rose colours unchanged (D-097): `color.terminal.fg` explicitly aliases `color.v5.rose` (`#e99499`), `color.terminal.muted` aliases `rose-300` (`#d4868b`), `color.terminal.subtle` aliases `rose-200` (`#bd787d`), and all sixteen ANSI slots, `color.v5.terminal-text` (`#f6c1c3`) and `color.v5.peer-name-app` (`#a3676b`, D-094) stay unchanged. Rules: `spec/rules/colour.md` (`colour.hues`, `colour.text-roles`, `colour.white-mass`), `spec/identity.md`, `spec/foundations.md`.

**Why.** In D-041 (2026-11-02), j3w1 rejected glaring white body text (`#ffffff`/`#f4eeee`) on `#000000` and chose rose as ordinary UI text. On Jan 1, j3w1 asked for neutral primary and secondary information with restrained rose accents so semantic status indicators, brand marks and red controls stand out clearly without returning to glaring white. `#c4bbbb` sits well below `#f4eeee` (11.17:1 vs 18.31:1), shares the subtle warm bias of `#f4eeee`, and widens the primary-to-secondary separation from 1.58 to 3.24 contrast points. After comparing side-by-side screens in `/home/j3w1/evidence/theme/neutral-text-proposal/proposal.png`, j3w1 approved it on card `oq-a186b2e7e2050deb66f6aaf8` (Fri Jan 1 18:14 China): "Yes, use the soft grey". On Jan 1 19:34 China, j3w1 refined the hierarchy so item headers stay scannable: "improve the way you show text , not all have to be rose default text color. ... keep the items header in bold and rose color do not dim them".

**Status.** superseded · 2027-01-01 · owner (never released; superseded by D-102 before 5.8.0, #1146).

## D-102 Rose default UI text with darker rose second lines

**Decision.** Keep ordinary UI text at full rose (`#e99499`, `rose-350`, as in 5.7.0) and deepen only the secondary, metadata and hint roles using existing rose ramp steps, removing the unreleased warm-neutral soft-grey ramp (`neutral-150..350`) of D-101:

- `color.v5.text` = `#e99499` (`rose-350`, 9.16:1 on `#000000`) — default for body text, descriptions, navigation and values
- `color.v5.item-title` = `#e99499` (`rose-350`, bold `700`, 9.16:1 on `#000000`) — item titles in lists, cards, rows and detail items
- `color.v5.muted` = `#bd787d` (`rose-200`, 6.15:1 on `#000000`, 4.90:1 on `message-own-app`, 4.71:1 on `select`, 4.51–4.85:1 on diff fills) — secondary text on filled/tinted surfaces (`select`, `message-own-app`, Obsidian `--text-selection`, diff comments)
- `color.v5.money-label` = `#bd787d` (`rose-200`, matching `muted`)
- `color.v5.subtle` = `#a66a6e` (`rose-125`, 4.91:1 on `#000000`, 4.80:1 on `raised`, 4.67:1 on `hover`/`strip`, 4.60:1 on `selected`, 4.52:1 on `message-own`) — second lines and small labels in rows, cards and details (`J3ListRow`, `J3ActivityRow`, `J3DocumentCard`, `J3ChatRow`, `J3DescriptionList`, `J3Card`, `J3FileInput`, captions, table headers, quiet meta and list markers)
- `color.v5.hint` = `#a66a6e` (`rose-125`, 4.91:1 on `#000000`, 4.80:1 on `code-surface`) — line numbers and disabled app-theme text
- `color.v5.money-note` = `#a66a6e` (`rose-125`, matching `hint`)

White roles (`color.v5.heading` `#f4eeee`), buttons (`color.v5.bright` `#ffa2a7`, `color.v5.rose` `#e99499`), links, status colours, borders and terminal/CLI colours (`color.terminal.fg` `#e99499`, `color.terminal.muted` `#d4868b`, `color.terminal.subtle` `#bd787d`, D-097) stay unchanged from 5.7.0. Second lines in list rows (`J3ListRow`, `J3ActivityRow`), chat rows (`J3ChatRow`), cards, document cards, tables and description lists use `muted` or `subtle`, never `text`. Rules: `spec/rules/colour.md` (`colour.hues`, `colour.text-roles`, `colour.white-mass`), `spec/identity.md`, `spec/foundations.md`.

**Why.** After reviewing soft grey from D-101 (never released), j3w1 rejected grey text ("about soft grey in text, i dont like soft grey, what aabout a dimmer version of the rose") and chose `"B. Darker rose"` with the marked screenshot (`/home/j3w1/evidence/theme/owner-rose-marks-0102.png`, relayed by OS Director `msg_e56bd65de08a` and measured check `msg_390e90d31831`): keep primary text and bold item titles at `#e99499` and make second lines and small labels in rows and cards distinctly darker at the new rose ramp step `rose-125` (`#a66a6e`), which passes WCAG AA (4.5:1) on every normal dark surface (`canvas` 4.91, `raised`/`code-surface` 4.80, `hover`/`strip` 4.67, `selected` 4.60, `message-own` 4.52). On filled or tinted surfaces (`select` 4.71, `message-own-app` 4.90, Obsidian `--text-selection` 4.85, diff fills 4.51–4.85), `color.v5.muted` stays at `rose-200` (`#bd787d`) so no contrast floor is ever lowered.

**Status.** accepted · 2027-01-01 · owner (j3w1, "B. Darker rose" with marked picture `/home/j3w1/evidence/theme/owner-rose-marks-0102.png`, "Put it into 5.8.0", Director `msg_e56bd65de08a`, #1146). Supersedes D-101 (never released); refines the `rose-150..350` text-role aliases of D-048 while preserving D-041 and D-097.

## D-103 True black at rest: no tinted container backgrounds

**Decision.** Every resting container, bar, code surface, inline code surface and layout is true black (`#000000`), separated by space and a 1 px line where a fill was the only separation. Hover, press, selection and drop-target states keep their wine tint:

- `color.v5.raised` = `wine-0` (`#000000`, was `wine-50` `#070303`)
- `color.v5.code-surface` = `wine-0` (`#000000`, was `wine-50` `#070303`)
- `color.v5.inline-tint` = `wine-0` (`#000000`, was `wine-50` `#070303`)
- `color.v5.document-page` = `wine-0` (`#000000`, replacing D-084's `#0d0707`; token stays, keeps its 1 px `color.v5.line` frame)
- `color.v5.message-other` = `wine-50` (`#070303`): preserves incoming chat bubbles in `J3MessageBubble` and Telegram (`android:chat_inBubble`, `desktop:msgInBg`) so other people's messages remain distinct from the true-black wallpaper while `color.v5.raised` becomes `#000000`.
- Resting `color.v5.strip` fills in `J3Code`, `J3Ledger`, `J3DocumentViewer` and `J3SheetViewer` move to `color.v5.canvas` (`#000000`); floating readouts (`J3Chart`, `J3Sparkline`), `J3StackBar` tracks, and `J3SheetViewer` frozen row-number columns and summary bars gain a thin 1 px structural line where the fill was the only separation.
- App themes that consume `color.v5.raised`, `color.v5.code-surface` or `color.v5.inline-tint` (including Orca, Obsidian, Telegram and Windows) follow automatically.
- Rose tint rules in `spec/rules/colour.md` (`colour.surfaces`) and `spec/identity.md`: rose tint only when it means something (hover/press, selected or current item, drop target; small and rare: code block or inline name, own vs other chat bubble, a search box or field); never on a page, sidebar, rail, top bar, panel, card, tile, list row or table at rest, never tint inside tint, never tint only to group or separate (use space and a thin line); test: if removing a tint loses nothing, remove it, and keep no more than one or two tinted things at rest on a screen. Status callouts keep their status-colour tint.

**Why.** `spec/identity.md` and `spec/rules/colour.md` previously permitted near-black wine steps (`#070303` / `#0d0707`) for raised layers and strips at rest, causing containers, bars and layouts to carry a dark rose cast on OLED displays. On Jan 2, j3w1 confirmed no tinted backgrounds for containers, bars or layouts, tapped `"Yes, fix it now"` on card `oq-a4cf97af42a9d072d26d0250`, and agreed (`"yes i agree"`) to writing the rose tint rules into the specification.

**Status.** accepted · 2027-01-02 · owner (j3w1, card `oq-a4cf97af42a9d072d26d0250` "Yes, fix it now", theme lead tab "yes i agree", and Telegram `tg:250262395` "keep the tint. the previous card was responded by mistake" via OS Director `msg_3638ea12d05b`, #1151). Refines `color.v5.raised`, `color.v5.code-surface` and `color.v5.inline-tint` from D-048, replaces `color.v5.document-page`'s value from D-084, and adds `color.v5.message-other`.

## D-104 Red is the default for every chart, never rose alone

**Decision.** Every bar, graph, meter, sparkline, progress bar and chart type defaults to the existing series-1 red (`color.v5.accent`, `#f73f35`). Rose (`color.v5.rose` / `color.v5.bright`) is never the only colour of a chart; it may appear only as a further series beside another colour. No new colour is minted and no colour value changes:

- `J3Chart` `hbar` bars (`.j3-hbar-track > i`), `histogram` bars, `scatter` points, and isolated `sparkline` points default to `color.v5.accent`.
- Multi-series `J3Chart` types (`grouped`, `grouped-bar`, `stacked`, `multi-line`, `combo`, `donut`, `treemap`) share `CHART_SERIES_PALETTE` with `color.v5.accent` first, followed by distinct series colours (`gold`, `green`, `violet`, `bright`, `text`). Directional financial types (`waterfall`, `candlestick`) keep their semantic money-in/money-out colours.
- Operations charts: `J3Funnel` bars default to `color.v5.accent`; `J3Heatmap` activity grids and `.j3-heatmap-scale` run from dark (`color.v5.track`) to red (`color.v5.accent`), while calendar mode keeps signed positive/negative colours; `J3Gantt` planned windows (`.j3-gantt-window`) and Planned legend dot use `color.v5.accent` on the dark `color.v5.track` line alongside `color.v5.money-in` for completed progress.
- `J3Gauge`, `J3Chart type="gauge"`, `J3Progress`, `J3RouteProgress`, `J3Sparkline`, and `J3StackBar` keep `color.v5.accent` as their default / first series colour.

Rules: `spec/rules/colour.md` (`colour.charts-no-blue`), `spec/rules/data-feedback.md` (`chart.style`).

**Why.** Several chart types and examples (histogram, horizontal bars, calendar/activity heatmap, Gantt, funnel, scatter) previously defaulted to pale rose (`#e99499` / `#ffa2a7`), which looked washed out on black beside the red meter and bar charts. On Jan 2, j3w1 reviewed screenshots of all-rose vs red charts and decided: "the default for bars and graphs in j3w1/theme must be a slightly dark tintent red color"; "the chosen default should always be the dark red" (the existing series-1 red shown in the meter and bar chart).

**Status.** accepted · 2027-01-02 · owner (j3w1, Jan 2 visual review, #1166).

## D-105 Kit icons (gear, coin, home, both-ways), unmoved selection without check marks, and one banner per condition

**Decision.** Four kit icons are added to `@j3w1/ui` (`J3Icon`), single-choice and picker selection drops check marks so labels stay centred and unmoved, and banner guidance requires one banner per condition:

- **Four kit icons (no aliases):**
  - `gear`: symmetric 8-tooth gear, the documented default icon for settings (also used as `J3SettingsPanel`'s default section icon).
  - `coin`: modern finance coin with a 3D bottom-right rim in `currentColor` and a green `$` in the middle drawn with the existing `color.v5.money-in` (`#48d178`, `green-200`) role, readable at rail and 16 px sizes.
  - `home`: simplified house silhouette (pitched roof and walls only).
  - `both-ways`: horizontal double-headed arrow for bidirectional / "both ways" choices.
- **Unmoved selection without check marks:** Selected items in pickers and single-choice controls (`J3MonthPicker`, `J3TimePicker`, `J3FollowUpPicker`, `J3Select`, `J3TagInput`, `J3CommandPalette`) keep their labels centred and unmoved — no check mark, tick, checkbox or empty reserved check slot is added to show selection. Selection retains a non-colour cue (`font-weight: 700` with fill and `#f4eeee` text) and works under `@media (forced-colors: active)` via `forced-color-adjust: none` with `Highlight` / `HighlightText`. Form checkboxes, `J3Multiselect`, listing multi-select controls (D-100), `J3ColorField` swatches (no text) and independent on/off `J3Menu` checkbox items keep their marks, and toggling a `J3Menu` checkbox item never shifts label positions.
- **One banner per condition:** `J3Banner` guidance (`spec/rules/data-feedback.md`, `page-text.json` and generated briefs/contracts) states one banner per active condition rather than stacking duplicate banners.

**Why.** On Jan 2, j3w1 asked for these icons and selection rules: `"the text content should always stay centered and the checkboxes are just unnecessary"` and `"a gear ... must be the default icon for settings"`.

**Status.** accepted · 2027-01-02 · owner (j3w1, #1162). Refines `field.pickers`, `field.time-date`, `icon.set` and `J3Banner` guidance.

## D-106 No one-sided coloured marks; selection is a soft tint and white text

**Decision.** No component or consumer app draws a coloured line on one side of an item as a mark for selected, state, or quote (no vertical side bars on rail buttons, lists, cards, quotes, callouts, banners, notices, or outlines, and no red top bar on a phone bar or explorer tab):

- **Selected:** soft dark tint (`color.v5.hover` or `color.v5.selected`) and white heading text (`color.v5.heading`), nothing at the edge. Rail and phone bar: white icon and word, icon a little stronger, soft dark tint that fades in, no side or top line (the thin red separators between rail buttons stay). Lists, cards, and `J3FileBrowser` explorer rows: soft tint and white title, with the normal thin border one step brighter on all four sides (`color.v5.active` / `color.v5.edge`). People who do not see the tint still get `aria-current` and white, stronger text; `forced-colors: active` keeps a clear `Highlight` / `HighlightText` cue.
- **Mouse-over:** only the border (`color.v5.edge`) or the text (`color.v5.heading`) a little brighter, with no background tint on lists, cards, chat rows, outlines, or sidebar navigation.
- **Motion:** a short soft transition (`v5.motion.motion-fast`), turned off under `prefers-reduced-motion: reduce`; text does not move.
- **Quotes (`J3Prose blockquote`):** no 4 px red left bar; use a uniform 1 px quiet `color.v5.line` frame on all four sides with even padding on the true-black canvas.
- **Pane divider (`J3Splitter`):** one thin quiet 1 px `color.v5.line` line at rest (no red dots), brightening to `color.v5.edge` on hover, and turning 2 px `color.v5.accent` red only while dragged. Keyboard focus ring stays 1 px `color.v5.focus` 2 px outside.
- **Page & kit scrollbars (`J3ScrollArea`, `v-j3-scroll`, `J3Money`):** thin and quiet, red not used (`2 px` `color.v5.line` `#482b2b` indicator at rest, `4 px` `color.v5.edge` `#986f72` when hovered/expanded, arrows following the thumb colour per D-108).
- **Tabs (`J3Tabs`):** keep their 2 px bottom active-tab underline (not a side line).
- **Enforcement:** `j3w1-ui check --strict` refuses one-sided coloured borders and one-sided inset box-shadow bars (`side-line` rule) in consumer `.vue` and `.css` files.

Rules: `spec/foundations.md` (Interaction states), `spec/rules/colour.md` (`colour.red-jobs`), `spec/rules/lines-density-focus.md` (`line.shape`), `spec/rules/overlays-layout.md` (`layout.splitter`), `spec/rules/scrolling.md` (`scroll.bar`), `agents/consume.md`.

**Why.** Rail buttons, lists, cards, quotes, outlines, explorer tabs, and pane dividers drew loud red lines on one side. On Jan 2, j3w1 asked to remove and forbid them: `"i dont like these red vertical lines at all. j3w1 theme should remove them or forbid them. there must be a much subtler approach"`. On the same day (Jan 2, 21:39), j3w1 also confirmed the quiet dark rose scroll bar standard for kit and page scrollbars (while native ports stay red per D-052): `"i like how we use some 'dark rose' nearly gray scrollbars in someplaces because it enahances the vuisuals. but i just want to make sure the the standards in j3w1/theme support it too. because it is a good improvement , this means that not always all j3w1/theme scrollbars must be red all the time"`. A soft dark tint with white heading text (and uniform four-sided border brightening on framed items) gives a calm, consistent selection cue everywhere without one-sided stripes.

**Status.** accepted · 2027-01-02 · owner (j3w1, Jan 2: `"i dont like these red vertical lines at all. j3w1 theme should remove them or forbid them. there must be a much subtler approach"`, #1171; Jan 2, 21:39: `"i like how we use some 'dark rose' nearly gray scrollbars in someplaces because it enahances the vuisuals. but i just want to make sure the the standards in j3w1/theme support it too. because it is a good improvement , this means that not always all j3w1/theme scrollbars must be red all the time"`, #1197).

## D-107 Tiered CI checks: fast pull requests and main pushes, full matrix on nightly and release tags

**Decision.** Hosted CI tiers verification across pull requests, `main` pushes, nightly runs and `v*` release tags while keeping every release tag fully checked and local host checks forbidden (`docs/ci.md`):

- **Phone-size (`narrow`) browser tests**: on pull requests, run `narrow` only for specs marked responsive or touch (`PW_NARROW=responsive`); run all `narrow` specs on `v*` release tags, nightly (`schedule`) and `workflow_dispatch`.
- **Scroll-memory timers**: use a test-configurable retry window (`__J3_SCROLL_RETRY_MS__`) in `scroll-memory-*` browser specs, keeping one real-clock 1500 ms case.
- **Path-routed browser and packaging jobs on pull requests**: run `ui-browser`, `docs-browser` and `clean-install-proof` on pull requests only when changed paths can affect them; move `docs-browser` Lighthouse runs, `release-dry-run` and dev-mode SSR builds in `clean-install-proof` off pull requests to `v*` tags, nightly and `workflow_dispatch`.
- **Drop duplicate Linux Windows-port run & slim `main` pushes**: remove `linux-windows-port` (the same `tests/windows-port.test.js` suite runs on `windows-latest` via `windows-port` and `windows-lockscreen`); on pushes to `main`, run only fast checks (`select`, `check`, `pack`, `linux-exports`, plus conditional `telegram-gate`/`telegram`) while pull requests, nightly and release tags run the full applicable matrix.
- **Reduced bookkeeping churn**: per-component single-import gzip budgets report deltas on pull requests and fail only above a coarse ceiling (+20 % or +4 KiB), while remaining strict at release tags; `tests/heading-usage.test.js` no longer fails on stale `ALLOWED_AT_REST` entries; token counts, component token checks and `ROLE_INKS` derive from token sources; `docs-lint` narrows decision-ID detection to `D-0xx`–`D-2xx` so sample order IDs like `D-401` do not false-positive.
- **Local host rule unchanged**: no test, build, lint or check runs on the shared development host.

**Why.** Measured on 62 hosted runs, median passing pull requests took 12.4 min (4.1× the 3-minute target) and burned 57–91 runner-minutes per push, while `main` pushes burned ~91 runner-minutes each and starved open pull requests under GitHub's 20-runner concurrency limit. On Jan 2 (16:52 China time), j3w1 approved all cuts on card `oq-752b8b8c1bf9b335deba5145`: "All cuts, including phone-size tests only at release".

**Status.** accepted · 2027-01-02 · owner (j3w1, card `oq-752b8b8c1bf9b335deba5145` "All cuts, including phone-size tests only at release", #1174). Refines D-031.

## D-108 Non-direction currency coins (28 px); unread row mark; scroll arrows follow thumb

**Decision.** Three visual-distinction defects are resolved within the existing v5 token set:

- **Non-direction currency coins (`J3CurrencyCoin`):** Green (`color.v5.money-in`, `color.v5.green`) and red (`color.v5.money-out`, `color.v5.accent`, `color.v5.danger`) appear on money only for direction, never as currency identity on a coin; orange and violet (`color.v5.violet`) are also never used on coins. Each currency uses an existing non-direction v5 role (`USD`/`CHF` near-white `color.v5.heading`, `CNY`/`SGD` gold `color.v5.gold`, `JPY`/`EUR` info blue `color.v5.sky`, `HKD` muted `color.v5.muted`, `PEN` rose `color.v5.rose`, `GBP` bright rose `color.v5.bright`, fallback `color.v5.edge` ring with `color.v5.rose` ink) and distinguishes yuan (`CN¥`) from yen (`JP¥`). Default coin diameter increases from 24 px to 28 px with larger readable symbol scaling (`0.54` / `0.43` / `0.37`, `-0.04em` tracking).
- **Unread rows (`J3ListRow`, `J3ActivityRow`):** Unread rows carry a non-colour mark — a 6 px circular `color.v5.accent` dot inline before the title (`CanvasText` / `HighlightText` under `forced-colors: active`, never a one-sided bar per D-106) — plus a brighter bold rose title (`color.v5.bright`, `#ffa2a7`, keeping at-rest near-white reserved for headings/selection per `#1051`).
- **Scroll arrows (`J3ScrollArea`, `v-j3-scroll`):** Scroll arrows read the same thumb custom property (`--_j3-scroll-thumb`: `color.v5.line` at rest, `color.v5.edge` when expanded) as the thumb indicator, so arrows always match the bar colour.

Rules: `spec/rules/finance.md` (`finance.arrows-coins`), `spec/rules/scrolling.md` (`scroll.bar`).

**Why.** `J3CurrencyCoin` previously painted USD/SGD green, CNY/JPY/CHF red, and EUR violet, which contradicted money direction on ledger and movement rows, while CNY and JPY shared the same `¥` mark and 24 px coins made 3-character labels hard to read. Unread `J3ListRow` and `J3ActivityRow` rendered identically to read rows. `J3ScrollArea` arrows stayed `color.v5.subtle` instead of following the thumb colour. Alternative considered: Option A (all-rose neutral coins) — rejected by j3w1 in favour of Option B (`"B: one colour per currency"`, card `oq-66436753f6d0d94748d8a662`) so currencies stay distinct at a glance without using direction colours.

**Status.** accepted · 2027-01-02 · owner (j3w1, card `oq-66436753f6d0d94748d8a662` "B: one colour per currency", #1180).

## D-109 Orca-aligned status colours, working indicator and PR state icons

**Decision.** Align `J3Status` operational states with Orca's status cues while keeping every state distinct in colour, shape and word:

- **Working (`state="working"`):** uses existing `color.v5.gold` (`#f2c672`, 13.10:1 on `#000000`, 11.01:1 on 12 % tint) with a 2 × 4 upright dot spinner (braille-like 4-dot bright arc orbiting at one turn per second, never dark), animated by default and standing still on a single frame under reduced motion (`prefers-reduced-motion: reduce` and `J3Provider motion="reduce"`).
- **Needs you / Waiting (`state="needs-you"`, `state="waiting"`):** adds `color.v5.status-attention` (`#f75b00`, 6.45:1 on `#000000`, 5.85:1 on 12 % tint, 6.04:1 on `selected`, 4.94:1 on `select`) and `color.v5.orange-solid` (`#3b1500`, 4.99:1 behind `#f75b00` for `variant="solid"`). These two roles are the only targeted exception to `colour.no-orange` and `colour.hues`, scoped strictly to `J3Status` `needs-you` and `waiting` attention states.
- **Merged (`state="merged"`):** adds `color.v5.status-merged` (`#a371f7`, 6.26:1 on `#000000`, 5.64:1 on 12 % tint, 5.86:1 on `selected`, 4.80:1 on `select`) and `color.v5.merged-solid` (`#241242`, 5.05:1 behind `#a371f7` for `variant="solid"`) with a dedicated merge mark glyph (`merged`), matching GitHub and Orca; purple means merged only.
- **Review (`state="review"`):** uses existing `color.v5.heading` (`#f4eeee`, 18.31:1 on `#000000`).
- **Queued (`state="queued"`):** uses existing darker secondary rose `color.v5.muted` (`#bd787d`, 6.15:1 on `#000000`, 5.56:1 on 12 % tint, 4.71:1 on `color.v5.select` `#420f0c` for `variant="solid"`) with an empty ring (`queued` glyph), scoped to `queued` only; `color.v5.status-quiet` (`#d8bbbe`) stays unchanged for `idle`, `unknown`, `absent` and `offline`.
- **Pull-request state icons (`J3Icon`):** adds six named icons to the theme icon set and Icons page (`pr-draft` muted `#bd787d`, `pr-running` gold `#f2c672`, `pr-failed` danger `#f07178`, `pr-ready` status-ok `#6fd698`, `pr-merged` status-merged `#a371f7`, `pr-closed` danger `#f07178`), each with a default colour (overridable by callers) and screen-reader label (`role="img"` + `aria-label`). Matching Orca, `pr-draft` (dotted branch), `pr-merged` (joining branch) and `pr-closed` (crossed pull request) have distinct shapes, while `pr-running`, `pr-failed` and `pr-ready` share the open pull-request glyph distinguished by default colour and `aria-label` (pair them with visible text or `J3Status` where colour cannot be the sole cue).
- **Done and Error:** `ok`/`success` (`color.v5.status-ok` `#6fd698`) and `failed`/`error`/`blocked`/`down` (`color.v5.status-danger` `#ffacac`) stay unchanged.

Rules: `spec/rules/colour.md` (`colour.hues`, `colour.no-orange`), `spec/rules/data-feedback.md` (`status.chip`), `spec/foundations.md`.

**Why.** `J3Status` previously drew both `Working` and `Review` in the same sky blue (`color.v5.status-info`) and `Queued` in pale rose-450 (`color.v5.status-quiet`), making states hard to tell apart. On Jan 2, j3w1 asked for status colours to match Orca: working as moving yellow dots (still when reduced motion is on), "needs you" in stronger bright orange around `#f75b00`, merged pull requests in stronger purple `#a371f7` like GitHub and Orca (existing `#e2afff` was too pale), review in white, and queued in a distinct non-purple tone without soft grey (j3w1 rejected soft grey in D-102). Swatches and film were reviewed by the theme lead (`msg_519cab52e027`, `msg_aae033716ec6`, `msg_2bae9ad25654`, `msg_8ab35f0ecb6c`, `msg_f8c8e4ab3b24`).

**Status.** accepted · 2027-01-02 · owner (j3w1, Jan 2 requests; theme lead picks `msg_12bc85446b7a`, `msg_519cab52e027`, `msg_2bae9ad25654`, `msg_8ab35f0ecb6c`, `msg_f8c8e4ab3b24`, #1167). Adds `color.v5.status-attention`, `color.v5.orange-solid`, `color.v5.status-merged` and `color.v5.merged-solid`.
