---
id: scrollbar
name: Scrollbar
family: display
maturity: stable
priority: R1
since: 4.0.0
order: 545
summary: Standardized true-black track and red thumb scrollbar for the page and opt-in scroll containers.
native: true
aria:
  pattern: Native scrollable region with tabindex="0", role="region" and an accessible name
  role: region
variants:
  - id: default
    name: Vertical
    description: Bounded vertical scroll region using .scrollbar.
  - id: both
    name: Two-axis
    description: Bounded scroll region overflowing on both axes, showing vertical, horizontal and corner styling.
sizes:
  - compact
states:
  - default
  - hover
  - active
  - focus-visible
tokens:
  root.bg: color.surface.canvas
  root.text: color.text.default
  root.border: color.border.default
  root.ring: color.interaction.focus.ring-container
  secondary.text: color.text.muted
  divider.border: color.border.divider
  track.bg: color.interaction.scrollbar.track
  thumb.bg: color.interaction.scrollbar.thumb
  thumb.hover-bg: color.interaction.scrollbar.thumb-hover
  dependency.role-border-width-default: border.width.default
  dependency.role-focus-offset-container: focus.offset-container
  dependency.role-focus-ring-container: focus.ring-container
  dependency.role-radius-none: radius.none
  dependency.role-space-2: space.2
  dependency.role-space-4: space.4
  dependency.role-space-8: space.8
  dependency.role-space-12: space.12
stateTokens:
  default:
    fg: color.text.default
    bg: color.surface.canvas
  hover:
    fg: color.text.default
    bg: color.surface.canvas
  active:
    fg: color.text.default
    bg: color.surface.canvas
  focus-visible:
    fg: color.text.default
    bg: color.surface.canvas
    outline: color.interaction.focus.ring-container
contrast:
  - fg: color.interaction.scrollbar.thumb
    bg: color.interaction.scrollbar.track
    min: 3
    kind: ui
    state: default
    label: Scrollbar thumb on track
  - fg: color.interaction.scrollbar.thumb-hover
    bg: color.interaction.scrollbar.track
    min: 3
    kind: ui
    state: hover
    label: Scrollbar thumb hover on track
    waiver: "hover and drag only darken the thumb, which stays visible at rest and meets the floor there; the state change is a supplementary pointer cue and is never the only channel (D-047)"
  - fg: color.interaction.scrollbar.thumb-hover
    bg: color.interaction.scrollbar.track
    min: 3
    kind: ui
    state: active
    label: Scrollbar thumb active on track
    waiver: "hover and drag only darken the thumb, which stays visible at rest and meets the floor there; the state change is a supplementary pointer cue and is never the only channel (D-047)"
  - fg: color.interaction.focus.ring-container
    bg: color.surface.canvas
    min: 3
    kind: ui
    state: focus-visible
    label: Container focus ring on canvas
  - fg: color.text.default
    bg: color.surface.canvas
    label: Region body text on canvas
  - fg: color.text.muted
    bg: color.surface.canvas
    label: Region metadata on canvas
anatomy:
  - part: root
    description: Scrollable container carrying .scrollbar, color-scheme dark, scrollbar-color and scrollbar-width thin, plus tabindex="0", role="region" and an accessible name so keyboard users can scroll it.
  - part: track
    description: True-black scrollbar gutter (color.interaction.scrollbar.track, #000000), 12px wide/tall only in engines without scrollbar-color; elsewhere the host draws a thin bar with this colour.
  - part: thumb
    description: Square red draggable thumb (color.interaction.scrollbar.thumb, #c81a1a at rest; color.interaction.scrollbar.thumb-hover, #9e231f on hover and active drag where the engine exposes thumb states) inset by a 2px track border with zero radius in the ::-webkit-scrollbar branch.
  - part: corner
    description: Two-axis intersection filled with color.interaction.scrollbar.track so no light native square appears.
keyboard:
  - key: Tab
    action: Focuses the scrollable region when it carries tabindex="0", drawing the 2px solid container focus ring.
  - key: ArrowUp / ArrowDown / ArrowLeft / ArrowRight
    action: Scrolls the focused region incrementally along the matching axis.
  - key: PageUp / PageDown
    action: Scrolls the focused region by one viewport height.
  - key: Home / End
    action: Scrolls the focused region to the start or end.
responsive: Bounded to max-width 100% so it never widens the page at 320px or 200% zoom. Vertical scrolling stays inside max-height; two-axis containers scroll horizontally within their own frame without causing page overflow.
portability:
  web: Apply color-scheme dark, scrollbar-color var(--color-interaction-scrollbar-thumb) var(--color-interaction-scrollbar-track) and scrollbar-width thin on the document root (base.css) and on any opt-in .scrollbar container, with the 12px ::-webkit-scrollbar, ::-webkit-scrollbar-track, ::-webkit-scrollbar-thumb (default, :hover, :active) and ::-webkit-scrollbar-corner rules inside an @supports not scrollbar-color block, because engines that implement scrollbar-color ignore the pseudo-elements. Reset scrollbar-color to auto under forced-colors active.
  nativeFallbacks:
    - "Obsidian: maps --scrollbar-bg, --scrollbar-thumb-bg, --scrollbar-active-thumb-bg and --scrollbar-radius: 0px."
    - "Windows native and Windhawk: maps ScrollBarTrackFill, ScrollBarThumbBackground/Fill, ScrollBarThumbFillPointerOver/Pressed and native Explorer/PowerToys scrollbar hooks."
    - "Telegram: Android article code scrollbars and Desktop scrollBarBg and historyScrollBarBg take color.v5.thumb-indicator, and Desktop scrollBarBgOver and historyScrollBarBgOver take color.v5.thumb-expanded. The Desktop tracks scrollBg, scrollBgOver and their history counterparts take color.v5.primary-hover at 12% (ports/telegram/src/coverage.json). Hosts without scrollbar hooks keep host scrollbars."
fixtures:
  - FX-320
  - FX-360
  - FX-ZOOM-200
  - FX-I18N
  - FX-RTL
  - FX-RM
  - FX-HC
  - FX-TOUCH
  - FX-DENSITY
  - FX-OVERFLOW
  - FX-STATE-MATRIX
related:
  - code-editor
  - diff-view
  - table
specimens: []
keywords:
  - scrollbar
  - scroll
  - overflow
  - track
  - thumb
sources:
  - j3w1-web
compact: false
---

## Purpose

Standardizes the j3w1 scrollbar as a true-black track with a red thumb (D-046),
matching both the document scrollbar in `base.css` and opt-in `.scrollbar`
scroll containers without inventing new colours or hiding native scroll
mechanics.

## Anatomy

- `.scrollbar` sets `color-scheme: dark`, `overflow: auto`, `scrollbar-width: thin`,
  and `scrollbar-color: var(--color-interaction-scrollbar-thumb) var(--color-interaction-scrollbar-track)`.
- Engines that implement `scrollbar-color` (Chromium, Firefox, current Safari) draw
  a thin scrollbar with the rest thumb and the track only: the standard
  properties cannot style thumb hover or drag, so those states do not change
  there. Only engines without `scrollbar-color` (`@supports not`) get the
  `::-webkit-scrollbar` contract below: `::-webkit-scrollbar` is `12px` wide and `12px` tall;
  `::-webkit-scrollbar-track` and `::-webkit-scrollbar-corner` take
  `{color.interaction.scrollbar.track}` (`#000000`); `::-webkit-scrollbar-thumb`
  takes `{color.interaction.scrollbar.thumb}` (`#c81a1a`) with a `2px`
  `{color.interaction.scrollbar.track}` border and `{radius.none}` (`0px`).
- In that branch only, hovering or dragging the thumb (`:hover`, `:active`)
  shifts the thumb to `{color.interaction.scrollbar.thumb-hover}` (`#9e231f`).
  Engines with `scrollbar-color` keep the rest thumb in every state.

## States

| State | Visual | Non-colour channel |
| --- | --- | --- |
| default | `{color.interaction.scrollbar.thumb}` (`#c81a1a`) thumb on `{color.interaction.scrollbar.track}` (`#000000`) track (meets 3:1 non-text floor). | Native scrollbar geometry and thumb position. |
| hover | Where the engine exposes thumb states (the `::-webkit-scrollbar` branch): `{color.interaction.scrollbar.thumb-hover}` (`#9e231f`) thumb on `{color.interaction.scrollbar.track}` (below the 3:1 non-text floor by j3w1's D-047 choice; the rest thumb carries the 3:1 and hover is a supplementary pointer cue). | Pointer cursor and native scrollbar hit target. |
| active | Same limit as hover: `{color.interaction.scrollbar.thumb-hover}` (`#9e231f`) thumb while dragging on `{color.interaction.scrollbar.track}` (below the 3:1 non-text floor, waived under D-047 as for hover). | Live scroll position movement. |
| focus-visible | 2px solid `{color.interaction.focus.ring-container}` ring at `{focus.offset-container}` (`-3px`) on the scrollable region. | Container focus ring and keyboard scrolling. |

## Keyboard

Scrollable regions that have no focusable descendant must carry `tabindex="0"`,
`role="region"` and an accessible name (`aria-label` or `aria-labelledby`) so
keyboard users can reach and scroll them with Arrow keys, PageUp/PageDown and
Home/End.

## Accessibility

- Thumb on track (`#c81a1a` on `#000000`) passes the `3:1` WCAG 1.4.11
  non-text floor; computed ratios are in `exports/contrast.md` and D-046.
- Hover/active thumb on track (`#9e231f` on `#000000`, D-047) is below the `3:1`
  non-text floor (ratio in `exports/contrast.md`). Hover darkens the thumb, which
  stays visible at rest and meets the floor, so the state change is a supplementary pointer cue, never the
  only channel (recorded waiver in the contrast list).
- Hover thumb vs rest thumb (`#9e231f` vs `#c81a1a`) is a small delta, the same
  kind of cue.
- Under `forced-colors: active`, `scrollbar-color` resets to `auto` so the host
  paints system high-contrast scrollbars, and the region focus ring uses
  `Highlight`.
- Scrollbars keep `color-scheme: dark` so native fallbacks never flash a light
  track or corner.

## Portability

Follows the shared component defaults in `spec/portability.md`. Both the page
root (`site/src/styles/base.css`) and `.scrollbar` containers
(`site/src/styles/components/scrollbar.css`) share the same three semantic roles:
`color.interaction.scrollbar.track`, `color.interaction.scrollbar.thumb` and
`color.interaction.scrollbar.thumb-hover`. Native ports that expose scrollbar
keys consume the same roles.

## Non-examples

- Using rose-grey (`#986f72` / `#d4868b`) or a literal hex colour instead of the
  scrollbar semantic tokens.
- Rounding the scrollbar thumb into a pill (`border-radius > 0`).
- Hiding scrollbars (`scrollbar-width: none` or `display: none`) on content that
  requires scrolling.
- Replacing native browser scrolling with a JavaScript fake scrollbar that
  breaks wheel, touch, keyboard or find-in-page scrolling.
- Omitting `color-scheme: dark` or `::-webkit-scrollbar-corner`, leaving a white
  native track or corner square.
