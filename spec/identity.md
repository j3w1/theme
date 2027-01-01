---
id: identity
title: Identity
order: 10
summary: What the j3w1 theme is, where it came from, and the five rules that keep a port recognisable.
---

<!-- @compact:start -->
True-black canvas, containers, bars, code, editor and terminal interiors (`#000000`, D-103), with wine tint reserved for interactive states (hover/press, selected or current items, drop targets) and named semantic exceptions, rose text with darker rose second lines, and distinct syntax and status hues. Red marks identity, focus, selection and danger; rose (`#e99499`, D-102) is the default text colour with darker rose (`#a66a6e` / `#bd787d`, D-102) for second lines and captions; near-white marks titles, current, selected, hovered or pressed items, and contrast exceptions on filled surfaces. Keep 1px square borders, zero radii and one monospace family (Hack Nerd Font) for chrome, reading and code, with named component exceptions (such as Inter and rounded chat bubbles, composer pills, `J3Switch` pills and avatars in `spec/rules/messaging.md`, `spec/rules/forms.md` and `spec/rules/lines-density-focus.md`). Darkness is the canvas; readable content is the priority.

Five rules keep an implementation recognisable:

1. Preserve the true-black base, rose application and terminal text hierarchy and restrained red identity. Use semantic colours to distinguish code, additions, warnings and information.
2. Use the role assigned to a token, never the token whose colour happens to look closest.
3. Keep content, selection, keyboard focus, diagnostics and changed text distinguishable from one another. Selection is a fill; focus is a ring.
4. Nothing is blurred, glowing or gradient-filled; shapes stay square (0 radius) except where a rule names a round form (such as chat bubbles, composer pills, `J3Switch` pills and avatars). Elevation is a 1px border and, for modals, a backdrop.
5. Preserve the host application's behaviour, keyboard handling and accessibility settings. Geometry and typography limits of a host are documented deviations, not reasons to rewrite it.
<!-- @compact:end -->

## Where it came from

The palette began on a Manjaro i3 workstation (`j3w1/1w3j`): a pywal ramp
from a red wallpaper, frozen and tuned slot by slot in `config/Xresources`.
The i3 configuration gave the rest: 1px borders, 14/−2 gaps, tabbed layouts,
dunst toasts framed in `#ae1914`, dmenu selections in `#630f0d`. Its web
version, `j3w1/j3w1.github.io`, named the roles this specification uses and
wrote the first contrast contract. Both are pinned in
`references/sources.json`. This repository is the authority: later changes in
either source are proposals, not automatic updates.

## What "modern" means here

Clear structure, responsive layout, strong keyboard and screen-reader
support, exact states, pleasant controls. Not pill buttons, glass panels,
gradients, neon glows, a Material-style redesign, or red on every surface; the
site draws such misreadings as labelled non-examples.

## Profile

There is one profile, `default`: the approved everyday composition. The
`heritage-ansi` and `extended` profiles went with the 4.x tokens (D-095).

## Naming

Roles are `color.v5.<role>`; the terminal slots are `color.terminal.*`. Sizes,
type, motion and state are `v5.size.*`, `v5.type.*`, `v5.motion.*` and
`v5.state.*`, beside `font.weight.*`, `radius.none` and `density.compact.*`.
Primitives are `color.primitive.ramp.<hue>-<step>` and
`color.primitive.brand.<mark>`; most roles alias a ramp step, and primitives
carry provenance. Use roles, never primitives. A CSS custom property is the path
with dashes for dots: `color.v5.focus` → `--color-v5-focus`.
