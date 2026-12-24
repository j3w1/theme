---
id: accessibility
title: Accessibility
order: 30
summary: Contrast targets, focus and keyboard contracts, reduced motion, forced colours, and what an automated pass does and does not prove.
---

## What is claimed

WCAG 2.2 criteria are measurable **design targets** for the theme's roles. A
green contrast report and a clean automated scan show that the specified
colours and the reference markup meet them; they are not a conformance claim
for any adopting application. Keyboard operation, focus management, labels,
reflow and manual review stay the consumer's job. The theme's own limits are
under Limitations.

## Contrast

- Ordinary text: at least 4.5:1 against the actual background of its state,
  measured on resolved sRGB values after compositing translucent colours.
- Large text (18.66px bold or 24px regular and above): at least 3:1.
- Control boundaries, focus rings, meaningful icons and chart marks: at least
  3:1 (WCAG 1.4.11).
- Disabled text is exempt under WCAG 1.4.3; house policy still needs 3:1
  (`text.disabled`), below the ordinary-text floor by design.
- Never round a value into a pass. The report keeps the unrounded ratio and
  shows two decimals: `4.4996` reads 4.50 and fails.
- Heritage values that fail (`#a3676b` as text, `#7d1310` anywhere as text)
  are flagged `$deprecated` in the `heritage-ansi` profile, never shown as
  ordinary passes.

`exports/contrast.md` lists every declared pair (the global pairs in
`spec/contrast.json` and every component's `stateTokens` and `contrast[]`
entries) with its computed ratio. Waived pairs carry their reason; a waiver is
valid only for decorative graphics that are never the only boundary of a
control.

Scrollbar contrast (D-046; computed ratios are recorded in `spec/decisions.md`
and `exports/contrast.md`):

| Pair | Foreground | Background | Floor / note |
| --- | --- | --- | --- |
| Scrollbar thumb on track | `color.interaction.scrollbar.thumb` (`#c81a1a`) | `color.interaction.scrollbar.track` (`#000000`) | ≥ 3:1 non-text (WCAG 1.4.11); pass |
| Scrollbar thumb hover on track | `color.interaction.scrollbar.thumb-hover` (`#9e231f`) | `color.interaction.scrollbar.track` (`#000000`) | Below the 3:1 non-text floor; waived (D-047): hover only darkens the thumb, which passes at rest, and is never the only channel |
| Scrollbar thumb hover vs rest thumb | `color.interaction.scrollbar.thumb-hover` (`#9e231f`) | `color.interaction.scrollbar.thumb` (`#c81a1a`) | Below 3:1; hover state delta only (supplementary pointer cue, never the only channel) |

## Text hierarchy

The colour roles are in `spec/foundations.md`, Typography semantics (D-033);
D-041 uses rose application text, D-089 a lighter rose for terminal and agent
prose; white is limited to document headings, exceptional highlights and contrast-critical roles. Bold inherits its
context. Selection and
contrast-critical on-fill roles are checked against their actual
backgrounds. Heading level is conveyed through structure, size and weight,
never colour alone.

## Focus

Focus is never lost and never invisible. The ring is defined once, in
`spec/foundations.md`, Interaction states, rule 2 (D-050).

- `:focus` without `:focus-visible` draws nothing, except on fields: pointer
  clicks stay quiet, keyboard focus stays visible.
- The state matrices render every declared combination, including
  `selected+focus-visible` and `invalid+focus-visible`, where rings disappear
  in practice.

## Keyboard

Native controls keep native keyboard behaviour. Custom widgets follow the
WAI-ARIA Authoring Practices pattern in their `aria.apg`:

- roving tabindex in toolbars, tabs, trees and listboxes;
- `aria-activedescendant` in comboboxes;
- focus trapping and `Escape` in dialogs and drawers;
- arrow keys in radio groups and menus.

Hover helpers (`spec/foundations.md`, Elevation and layering; D-042) open
anchored on keyboard focus. Enter on a trigger whose helper overflows or
holds a link or control pins it and moves focus into it; Escape closes it and
returns focus to the trigger. Hovering never moves focus.

Positive `tabindex` is banned. Every icon-only control has an accessible name.
The site's own controls (search, filters, inspector, copy) work with the
keyboard, and the no-JS build keeps every normative section readable.

## Motion

Motion follows `spec/foundations.md`, Interaction states, rule 7. Under
`prefers-reduced-motion: reduce`:

- toasts, dialogs and drawers appear in place;
- indeterminate progress shows static stripes;
- loading glyphs do not spin;
- skeletons do not shimmer;
- tab indicators do not slide;
- a hover helper follows the pointer instantly, as it always does: its
  position never eases (D-042).

## Forced colours and high contrast

Under `forced-colors: active`, rings use `Highlight` and selections
`Highlight` / `HighlightText`. Borders survive because they are real borders,
not box-shadows; pattern fills keep charts and diffs readable. A hover
helper keeps its border in `CanvasText`, and a pinned helper's close button
in `ButtonText`.

## Reflow, zoom and text

Components reflow at 320 CSS pixels without horizontal page scrolling, at 200%
browser zoom and at 200% text-only zoom. Rings and borders stay 1px / 2px CSS.
Targets are at least 24×24 CSS pixels, with 4px spacing in `compact` density.
Long labels wrap, or truncate with a visible affordance; the stress fixtures
(English, Spanish, Chinese, Arabic with `dir="rtl"`) exercise this.

## Colour is never the only channel

Every status has a glyph; every state a border, pattern or ARIA change. Diffs
keep their `+ − ~` markers. Charts carry pattern fills and a table fallback.
The `heritage-ansi` terminal palette has less hue difference by design, a
recorded limit.

## Limitations (recorded, not hidden)

- The theme specifies colours, states and reference markup. It cannot make a
  host application's own focus management, labels or reading order correct.
- A hover helper follows the pointer (D-042), so the pointer cannot move onto
  it: it is not "hoverable" in the sense of WCAG 1.4.13. It never covers what
  the pointer points at, stays while the pointer or keyboard focus is on its
  trigger, and Escape dismisses it. Content that does not fit is reached with
  the wheel over the trigger, and anything that has to be read at length or
  operated is reached by pinning the helper as a popover. No manual
  screen-reader or switch-access pass of the pinned state is recorded.
- The automated scan uses axe-core with the WCAG 2.x A and AA rule sets and
  does not test every success criterion. Manual checks (keyboard walks,
  screen-reader reading, zoom) need their own execution evidence; a missing
  protocol stays not run.
- The default semantic terminal palette targets 4.5:1 for slots 1–15 on
  true-black `terminal.bg` (D-089); ANSI 0 is the background. In
  `heritage-ansi`, slots 1, 4, 6, 8, 9, 10, 12, 13, 14 and 15 fail 4.5:1.
  Host dimming, non-default backgrounds and explicit true-colour output need
  their own measurements.
- Editors and diff viewers may preserve syntax foregrounds over selection
  or change fills. Check those actual pairs, not only syntax on the canvas.
  Claude Code reuses word-highlight backgrounds as edit-summary foregrounds;
  its port documents the resulting limitation separately from normal diff
  line contrast.
- `interaction.text-selection.tint` (D-036) requires the host's compositing
  behavior to be known. A tint under text and the same tint painted over text
  have different contrast. The global pairs composite it over the canvas;
  Telegram takes `color.v5.primary-hover` at 50% instead, and its tests cover
  the composer and both message bubbles. Those measurements
  do not certify every host, selected link or syntax span. The earlier
  rose-palette selection measurements are historical after D-041 and cannot
  be carried forward as current results.
- `border.quote-bar` (`#6e4448`, D-043) sits below the 3:1 non-text guideline
  on `surface.raised` (`#140b0b`) and `surface.accent` (`#3d0c0a`); computed
  ratios are in `exports/contrast.md`. It is never a control boundary or state
  indicator. In 5.0 `color.v5.quote-bar-app` carries the value (D-094):
  Telegram's decorative quote and reply bars take it, below 3:1 on both message
  bubbles (`color.v5.raised`, `color.v5.message-own-app`); D-094 has the ratios.
  Telegram derives its ~12% quote background fill from the reply-bar colour with no
  separate fill key, and the quote text carries the meaning.
- `text.peer-name` (`#a3676b`, D-044) sits below the 4.5:1 ordinary-text floor
  on `surface.raised` (`#140b0b`), `ink.30` (`#160b0b`) and `surface.accent`
  (`#3d0c0a`); measured ratios are recorded in `spec/decisions.md`. `#a3676b`
  as text is already listed above as a heritage failure, and this role is
  never counted as a contrast pass. In 5.0 `color.v5.peer-name-app` carries the
  value (D-094) for Desktop sender names
  (`historyPeer1NameFg`..`historyPeer8NameFg`). It passes 4.5:1 on the incoming
  bubble (`color.v5.raised`); on your own bubble (`color.v5.message-own-app`) it
  stays below, the limit accepted in D-044. D-094 has the ratios. Telegram Desktop
  derives the received-message quote bar and ~12% quote fill from these keys
  with no separate fill key, and the fill stays dark.

## Verification evidence and freshness

**Source coverage.** The coverage ledger records source facts: specified,
demonstrated and test implemented. `exports/coverage.json` schemaVersion 1
adds `testImplemented` and keeps `tested` as a compatibility alias meaning the
test file exists; component JSON and family totals use the same definitions.
No coverage Boolean proves an execution or WCAG conformance.

**Execution evidence.** Evidence schemaVersion 1 records the following
for each result.

- the method (automated or manual), category and component;
- the states and variants it explicitly covers (empty lists mean
  "unspecified", never "all");
- browser and version, OS, viewport, profile, density and JavaScript setting;
- a run or protocol reference.

The recorded profile and density are the page's declared `data-profile` and
`data-density` when the test ends; tests that switch them say so in their
scope. One browser engine never stands for
another. Skipped, failed, not run and not applicable are separate outcomes,
and every non-pass has a reason. Manual screen-reader and keyboard claims need
protocol records. The automated suite targets Chromium; other engines stay not
run.

**Freshness.** A claim is current only while the tested artifact's digest and
a broad source fingerprint both match. Changes to tracked contract sources,
schemas, generators, site code, tests, agent guidance or CI configuration can
stale earlier evidence. Keep the outcome and reference of a stale record
without presenting it as a current pass.

**Run the active checks.** After a frozen pnpm install and Chromium setup,
run `pnpm run test:browser:ui` for the Vue components and
`pnpm run test:browser:ports` for the Windows Markdown and Search CSS
fixtures. Each test declares its verification scope and uses the shared
fixture to annotate the observed environment. Both suites use the list
reporter. Neither produces `test-results/evidence.json` or a static
verification report while the site suite is deferred.

**Static report contract (deferred).** Start with a not-run report and a
subject manifest. Before publishing per-test outcomes and per-component
summaries, check that the sources and specimen assets match that subject.
Write the report only under `dist/verification/` and verify every specimen
byte is unchanged. Check the report's presentation with separate static and
browser tests so it never certifies itself.

**Record a manual protocol.** Keep a schema-valid record with the tested
digests, actual browser and environment, a `protocol:` reference, the protocol
identifier and observations. Keep the protocol with the evidence. Identify
local runs as local. Keep timestamps and revisions outside committed exports,
preserve the specimen bytes and never copy private artifacts into this public
repository.
