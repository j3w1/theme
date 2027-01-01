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
- Disabled controls are exempt under WCAG 1.4.3. The kit fades them; app
  themes use `color.v5.hint`, which still reaches 4.5:1 on the canvas.
- Never round a value into a pass. The report keeps the unrounded ratio and
  shows two decimals: `4.4996` reads 4.50 and fails.

`exports/contrast.md` lists every pair declared in `spec/contrast.json` with
its computed ratio. Waived pairs carry their reason; a waiver is
valid only for decorative graphics that are never the only boundary of a
control.

Scrollbar contrast (D-046, D-047, D-052; computed ratios are in
`exports/contrast.md`):

| Pair | Foreground | Background | Floor / note |
| --- | --- | --- | --- |
| Thumb at rest on the canvas | `color.v5.thumb-indicator` (`#c81a1a`) | `color.v5.canvas` (`#000000`) | ≥ 3:1 non-text (WCAG 1.4.11); pass |
| Thumb under the pointer on the canvas | `color.v5.thumb-expanded` (`#9e231f`) | `color.v5.canvas` (`#000000`) | Below the 3:1 non-text floor; waived (D-052): it only darkens the thumb, which passes at rest, and is never the only channel |

## Text hierarchy

The colour roles are in `spec/foundations.md`, Text ladder and Typography
semantics (D-033). Bold inherits its context. Text on a selection or a fill is
checked against its actual background. Heading level is conveyed through
structure, size and weight, never colour alone.

## Focus

Focus is never lost and never invisible. The ring is defined once, in
`spec/foundations.md`, Interaction states, rule 2 (D-050).

- `:focus` without `:focus-visible` draws nothing, except on fields: pointer
  clicks stay quiet, keyboard focus stays visible.
- Check the combinations where rings disappear in practice: selected and
  focused, invalid and focused, and a ring drawn on a primary or danger fill.

## Keyboard

Native controls keep native keyboard behaviour. Custom widgets follow the
WAI-ARIA Authoring Practices pattern in their `aria.apg`:

- roving tabindex in toolbars, tabs, trees and listboxes;
- `aria-activedescendant` in comboboxes;
- focus trapping and `Escape` in dialogs and drawers;
- arrow keys in radio groups and menus.

A tooltip opens on keyboard focus and never holds a button or link. A hover
card opens on focus and stays open while the focus is inside it; Escape closes
it (D-054, `overlay.hovercard`). Hovering never moves focus.

Positive `tabindex` is banned. Every icon-only control has an accessible name.
The site's own controls (search, filters, inspector, copy) work with the
keyboard, and the no-JS build keeps every normative section readable.

## Motion

Motion follows `spec/foundations.md`, Interaction states, rule 7. Under
`prefers-reduced-motion: reduce`:

- toasts, dialogs and drawers appear in place;
- indeterminate progress holds still;
- loading glyphs do not spin;
- skeletons do not shimmer;
- tab indicators do not slide.

## Forced colours and high contrast

Under `forced-colors: active`, rings use `Highlight` and selections
`Highlight` / `HighlightText`. Borders survive because they are real borders,
not box-shadows; pattern fills keep charts and diffs readable.

## Reflow, zoom and text

Components reflow at 320 CSS pixels without horizontal page scrolling, at 200%
browser zoom and at 200% text-only zoom. Rings and borders stay 1px / 2px CSS.
Targets are at least 24×24 CSS pixels, with 4px spacing in `compact` density.
Long labels wrap, or truncate with a visible affordance; the stress fixtures
(English, Spanish, Chinese, Arabic with `dir="rtl"`) exercise this.

## Colour is never the only channel

Every status has a glyph; every state a border, pattern or ARIA change. Diffs
keep their `+ − ~` markers. Charts keep a fixed series order
and name the series in every reading; full-size charts also offer a table view.
In forced colours charts also carry pattern fills.

## Limitations (recorded, not hidden)

- The theme specifies colours, states and reference markup. It cannot make a
  host application's own focus management, labels or reading order correct.
- A tooltip takes no pointer events, so it is not "hoverable" in the sense of
  WCAG 1.4.13 (D-054). It holds short text only; content that has to be read at
  length or operated belongs in a hover card, which can be hovered.
- The automated scan uses axe-core with the WCAG 2.x A and AA rule sets and
  does not test every success criterion. Manual checks (keyboard walks,
  screen-reader reading, zoom) need their own execution evidence; a missing
  protocol stays not run.
- The terminal palette reaches 4.5:1 for slots 1–15 on true-black
  `color.terminal.bg` (D-089); ANSI 0 is the background. Host dimming, non-default backgrounds and explicit true-colour output need
  their own measurements.
- Editors and diff viewers may preserve syntax foregrounds over selection
  or change fills. Check those actual pairs, not only syntax on the canvas.
  Claude Code reuses word-highlight backgrounds as edit-summary foregrounds;
  its port documents the resulting limitation separately from normal diff
  line contrast.
- Selected code: in an app that keeps each word's colour on selected text and
  gives a theme no way to change it, such as Obsidian, code comments
  (`color.v5.syntax-comment`) stay below 4.5:1 on the selection fill
  (`color.v5.select`). Brackets (`color.v5.syntax-bracket`) would too; no app
  theme uses that role today. Every other syntax colour reaches 4.5:1 there.
  This is a limit of those apps only: where a theme can set the colour of
  selected text, it is `color.v5.heading`, and J3Code turns selected comments
  and brackets to it (rule `colour.selection`).
- A translucent text-selection tint (D-036) requires the host's compositing
  behavior to be known. A tint under text and the same tint painted over text
  have different contrast. Telegram for Android takes `color.v5.primary-hover`
  at 50%, and its tests cover the composer and both message bubbles. Those
  measurements do not certify every host, selected link or syntax span.
- `color.v5.quote-bar-app` (`#6e4448`, D-094) sits below the 3:1 non-text
  guideline on both message bubbles (`color.v5.message-other`,
  `color.v5.message-own-app`). It is Telegram's decorative quote and reply bar,
  never a control boundary or state indicator. Telegram derives its ~12% quote
  background fill from the reply-bar colour with no separate fill key, and the
  quote text carries the meaning. D-094 has the ratios.
- `color.v5.peer-name-app` (`#a3676b`, D-094), for Desktop sender names
  (`historyPeer1NameFg`..`historyPeer8NameFg`), passes 4.5:1 on the incoming
  bubble (`color.v5.message-other`). On your own bubble (`color.v5.message-own-app`) it
  stays below, the limit accepted in D-044. Telegram Desktop derives the
  received-message quote bar and ~12% quote fill from these keys with no
  separate fill key, and the fill stays dark.

## Verification evidence and freshness

**Source coverage.** `exports/ui/components.json` lists each shipped component
with its states, keys and accessibility notes. A listed state, or a test file
that exists, proves neither an execution nor WCAG conformance.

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
