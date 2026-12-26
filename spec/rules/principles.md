# Principles

## intro.principles

**Rule:** Eight principles govern every decision: 1 Black first (black canvas, wine steps for depth, near-white
only as a signal, dark only); 2 Red with restraint (red marks action, state and thin structure, never
decoration; no colour outside the palette); 3 Say it once (one icon, one action, one label per thing; nothing
repeats what the screen shows); 4 Compact, never cramped (smallest readable size, tight even gaps, invisible
touch reach); 5 Nothing jumps (focus, hover, copy and loading never resize or move a control; short motion;
reduced motion respected); 6 Glyphs over words (✓ ✕ ↗ → and chevrons in familiar patterns; colour is never the
only signal); 7 One monospace voice (Hack Nerd Font everywhere; Inter only for people's own words); 8 Made for
people and agents (a Markdown twin per page; fonts, tokens and rules ship in the repo).

**Why:** one short list settles most open questions before they reach a rule.

**Do / Don't:** Do cite the principle a change serves. Don't add a ninth principle inside a component page.

**Check:** review.

## intro.reference-screen

**Rule:** The reference screen is J3Multiselect open with its filter. It is the benchmark for every component
and app: black canvas; thin red frames only where they bound something; compact chips with one ✕; one quiet
text action; selection marked by filled checkbox + light bold label + faint wine band and nothing else; equal
row heights; even insets; no redundant text. The check exercises geometry and selection at 1440 × 1000 CSS px,
device pixel ratio 1.5, reduced motion, fonts loaded, with the first two rows selected and the filter empty:
the trigger is 211 px wide (± 1 px), the popup list 260 px wide (± 1 px), every row 24 px, with the first two
rows selected and the next two unselected. Any change the owner did not ask for fails. Only the owner adds or
replaces reference screens.

**Why:** fixed geometry and selection benchmarks stop slow drift that no single rule catches.

**Do / Don't:** Do review new screens side by side with it. Don't "improve" it in passing.

**Check:** `browser/multiselect-golden.spec.mjs` (geometry and selection).

## intro.extend-dont-modify

**Rule:** Apps use core components as they are. Custom looks are layered on top through props, slots, tokens
and scoped app styles; an app never edits or overrides a core component's internals. A generic, reusable need
becomes a theme component; app-specific composition stays in the app, built only from theme components and
tokens.

**Why:** every app keeps the same kit, and fixes reach all of them.

**Do / Don't:** Do compose a screen from J3Card, J3Money and J3ListRow. Don't ship a private card, button or
chip style.

**Check:** `j3w1-ui check`, `tests/ui-cli-check.test.js`.
