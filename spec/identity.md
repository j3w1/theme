---
id: identity
title: Identity
order: 10
summary: What the j3w1 theme is, where it came from, and the five rules that keep a port recognisable.
---

<!-- @compact:start -->
True-black canvas, editor and terminal interiors (`#000000`), near-black wine steps for raised, hovered and selected layers, rose text, and distinct syntax and status hues. Red marks identity, focus, selection and danger; body text is rose; light text marks headings, emphasis and selected or current items. Keep 1px square borders, zero radii and one monospace family for chrome, reading and code. Darkness is the canvas; readable content is the priority.

Five rules keep an implementation recognisable:

1. Preserve the true-black base, rose application and terminal text hierarchy and restrained red identity. Use semantic colours to distinguish code, additions, warnings and information.
2. Use the role assigned to a token, never the token whose colour happens to look closest.
3. Keep content, selection, keyboard focus, diagnostics and changed text distinguishable from one another. Selection is a fill; focus is a ring.
4. Nothing is rounded, blurred, glowing or gradient-filled. Elevation is a 1px border and, for modals, a backdrop.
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

One exception (D-014): the generated preview beside each visible CSS hex
literal on the spec page. It adds no palette, role or geometry rule, and text,
copying, keyboard order and no-JS access stay intact.

- A 16px circle with its theme-derived 1px boundary; alpha shows over a
  checkerboard of theme tokens.
- On CSS `:hover` it becomes a 17.4px square (fast duration, ease-out on
  transform and border-radius; none under reduced motion).
- Mouse and pen pointers also open a non-interactive popup with the exact
  value; touch and unknown pointers do not. CSS `:hover` alone drives both,
  never the `hover` or `any-hover` media features, which can report no hover
  despite a mouse.
- The popup follows the pointer inside the circle 12px right of and below
  it, flips when needed and keeps an 8px viewport gutter (D-042). Tracking has no animation.
- It closes when the pointer leaves the circle, on an outside press, Escape,
  loss of window focus, and on page or nested scrolling unless the circle is
  still under the last pointer position.
- A list of matches longer than its 40vh cap scrolls with the wheel while the
  pointer is on the circle, and a click on the circle pins it (D-042). Only a
  pinned popup takes input and focus, until Escape, its close button or an
  outside press. It never adds a keyboard stop; token tables and the token
  inspector keep the persistent information.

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
