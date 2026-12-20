---
id: foundations
title: Foundations
order: 20
summary: Surfaces, text ladder, borders, interaction states, focus, typography, spacing, density, elevation, motion, icons and layout, with the rules that govern each role.
---

Values live in `tokens/`; this document says what each role means and where
it may be used. Every rule is normative for the `default` profile.

## Surfaces

`surface.desktop` and `surface.canvas` are true black (`#000000`). Readable
content sits on the canvas or on:

- `default` (`#0d0707`) for panels and cards;
- `raised` (`#140b0b`) for sticky headers, menus and popovers;
- `overlay` (`#1c1010`) for dialogs and drawers;
- `accent` (`#3d0c0a`) for the user's own content set apart from its neighbours, such as outgoing chat messages; secondary text on it uses `text.muted`, never `text.subtle`. Red links cap its brightness: at this hue it stays at or below `#3f0c0a` (D-035);
- `sunken` (`#000000`) for reading and detail panes;
- `input` for form-control fills;
- true-black `chrome` and warm rose-black `chrome-alt` for window frames and bars.

D-041 keeps ordinary application layers warm rose-black, without a cool blue cast; `surface.accent` remains a
bounded red message surface, not a tint for every panel.

The layers differ only slightly, so controls also carry `border.control`.
Never tint photos, video, document content or user-defined data colours.

## Text ladder

| Role | Use |
| --- | --- |
| `text.prose` | long-form reading; aliases rose `text.default` |
| `text.heading` | white document/content titles and H1–H6 |
| `text.highlight` | deliberate exceptional white highlights |
| `text.bright` | brighter rose UI labels |
| `text.default` | rose interface and body text |
| `text.muted` | secondary text; the darkest colour permitted for ordinary chrome text |
| `text.subtle` | metadata, comments, line numbers |
| `text.disabled` | disabled controls only (exempt under WCAG 1.4.3; at least 3:1 by policy) |
| `text.peer-name` | Telegram Desktop sender names and the received-message quote bar and 12% derived quote fill they drive only (`#a3676b`, below 4.5:1 on message bubbles; owner-accepted decision limit, D-044) |
| `text.accent` | restrained red accent text on canvas and default surfaces |
| `text.accent-strong` | red emphasis suitable for raised surfaces |
| `text.link` | underlined links; hover uses `text.link-hover` on `interaction.hover.bg` |

D-041 uses rose for ordinary application text and terminal/agent prose
(`text.default`, `#e99499`); terminal prose and prompts use bright rose
(`terminal.fg`, `#ffa2a7`) for clearer small text. White is limited to document
headings, exceptional highlights and contrast-critical roles. Exact values
and ratios per surface are in the token and contrast reports. Metadata and
comments people need to read use `text.subtle`, never a decorative border or
historical ANSI primitive.

## Borders

Every border is 1px (`border.width.default`). 2px (`border.width.emphasis`) is
only for the selected indicator bar, the sticky-header rule and the invalid
border. The quote rule, which marks a block rather than bounding a control, is
the one wider edge, at twice the emphasis width.

- `border.divider` (`#482b2b`) separates rows and sections.
- `border.default` (`#482b2b`) is decorative, never the only visible edge of
  a control.
- `border.control` (`#c81a1a`) is the edge of every form control at rest.
- `border.active` (`#e53935`) marks the focused or active control.
- `border.overlay` (`#c81a1a`) frames every floating layer.
- `border.quote-bar` (`#6e4448`) is a decorative quote and reply bar on Telegram
  only, never a control boundary or state indicator; it sits below 3:1 on
  message surfaces by design so Telegram's 12% derived quote fill stays dark,
  while the quote text carries the meaning (D-043).

Styles: solid by default; dashed only for focus, drop targets and read-only
fields; dotted for hints; double for conflicts. Radius is `0` everywhere,
including checkboxes, switches, chips, avatars, badges and tooltips.

In Theme 5.0, the hairline token `--hair` (`v5.size.hair`, base `1px`) steps at
`1.25dppx` (`calc(1px / 1.25)`), `1.5dppx` (`calc(1px / 1.5)`), `1.75dppx`
(`calc(1px / 1.75)`), `2dppx` (`calc(1px / 2)`), and `3dppx` (`calc(1px / 3)`)
in ascending order so the highest matching resolution wins and a hairline stays
one device pixel; other fractional ratios fall back to the nearest lower step.

<!-- @compact:start -->
## Interaction states

Every interactive component declares which of these apply and demonstrates every applicable one, including the combinations. Precedence when several apply: disabled > loading > invalid > selected > pressed > hover; focus-visible is always drawn on top and never suppressed by another state.

| State | Visual | Non-colour channel |
| --- | --- | --- |
| default | rest tokens | — |
| hover (`@media (hover: hover)` only) | background → `interaction.hover.bg`; links use it too with `text.link-hover`, menu items → `interaction.hover.bg-strong` | link underline thickens 1px → 2px; cursor |
| active / pressed | background → `interaction.pressed.bg`; border → `border.active` | border change; no translation |
| focus-visible | the ring (below) | the ring itself; never a glow or a colour shift alone |
| selected | fill `interaction.selection.bg` with `interaction.selection.text`; tabs and navigation use a 2px `border.selected-indicator` | `aria-selected` / `aria-current`; a check glyph in lists |
| selected + focus-visible | the selection fill **and** the ordinary ring (rule 1; D-027) | both visible at once |
| text selected, host keeps the text colour | translucent `interaction.text-selection.tint` (D-036), which also suits hosts that paint the fill over their content; where the host can recolour selected text, `interaction.text-selection.bg` with `interaction.text-selection.text` | the host's selection handles |
| selected, container inactive | `interaction.selection.inactive-bg` with `interaction.selection.inactive-text`; no ring | lightness drop between the two fills |
| disabled | `text.disabled`, `border.disabled`, `interaction.disabled.bg`; no hover or pressed styling; still focusable when `aria-disabled` | `disabled` / `aria-disabled`; `cursor: not-allowed` (rule 5) |
| invalid | border → `status.danger.border` at 2px; message in `status.danger.text` with the `✕` glyph; `aria-invalid`; `aria-describedby` | border width 1 → 2px; glyph; message |
| invalid + focus-visible | the 2px danger border **and** `focus.ring-contrast` at `focus.offset-invalid` | double boundary |
| read-only | `text.default`; 1px dotted `border.divider` bottom; no fill; focusable; selectable | `readonly`; dotted edge |
| loading | size unchanged; a static `⋯` glyph replaces the leading icon; `aria-busy` | glyph; no animation under reduced motion |
| busy / indeterminate | static 45° stripes of `action.primary.bg` on `interaction.pressed.bg`; `aria-valuetext` | stripes |
| checked / mixed | fill `action.primary.bg`, glyph `✓` or `–` in `action.primary.text` | glyph |
| expanded / collapsed | SVG chevron rotated 0 / 90° within the motion budget | `aria-expanded` |
| current | 2px `border.selected-indicator` and `text.bright` | indicator bar |
| drop-target / dragging | dashed `interaction.drop-target` border; `interaction.marquee` fill | dashed pattern |
| scrollbar (D-046) | `interaction.scrollbar.track` (`#000000`) with `interaction.scrollbar.thumb` (`#c81a1a`) and `interaction.scrollbar.thumb-hover` (`#9e231f`, darker, D-047) on hover/active where the engine exposes thumb states; the rest thumb meets the 3:1 non-text floor on the track and the hover colour is a waived supplementary cue; 12px square bar in engines without `scrollbar-color` and `scrollbar-width: thin` (`spec/components/scrollbar.md`) | native scroll thumb geometry, keyboard scroll and system colours under `forced-colors: active` |

Rules that apply everywhere:

1. **Selection is a fill; focus is a ring.** Neither borrows the other's form. The ring must reach 3:1 on whatever it sits over: `#e53935` falls below it on `action.primary.bg` and `status.danger.fill`, so the ring recolours on those fills; it meets it on `interaction.selection.bg` (D-027), so a selected row keeps the ordinary control ring.
2. **Focus ring (D-006; component mapping clarification D-015).** Controls and rows: `outline: 1px dashed {color.interaction.focus.ring}; outline-offset: -2px`. Focusable containers (panes, windows, dialogs, cards): `outline: 2px solid {color.interaction.focus.ring-container}; outline-offset: -3px`. On filled surfaces use the component's explicit ring mapping: primary buttons and checked controls use `focus.ring-contrast` (the control ring in `interaction.focus.ring-container`, D-040) where declared; destructive buttons use their declared on-fill text role. The selection fill is the exception and takes the ordinary ring, on the measurement in rule 1. Keep the control or container geometry independently of the colour mapping. `:focus:not(:focus-visible)` draws nothing. Forced-colors mode uses `Highlight`. A host focus indicator is never removed without this replacement. For 5.0, D-050 replaces this ring with a 1px solid keyboard-only ring (text fields use border-only focus with no layout shift), inside the `j3.tokens`, `j3.base` and `j3.components` cascade layers with `.j3-` prefixed classes; the shipped CSS does not implement it yet.
3. **Never colour-only.** Every state and every status carries a second channel: a glyph (`✕ ! ✓ i ·`), a border width, an underline pattern, or an ARIA state. Charts carry pattern fills.
4. **Hover changes fills and borders, never text colour alone**, and only on hover-capable pointers.
5. **Disabled never uses opacity.** Opacity leaks the background and breaks contrast accounting.
6. **Contrast floor.** Text ≥ 4.5:1 and control boundaries, rings and meaningful graphics ≥ 3:1 against the actual background of the state, measured after compositing translucent colours.
7. **Motion.** Durations are 80 / 120 / 150 ms at most, on opacity, transform and background only; under `prefers-reduced-motion: reduce` every duration is 0.01 ms, nothing slides or shimmers, and no behaviour waits on `transitionend`.
<!-- @compact:end -->

## Actions

Four button tones:

- `primary`, the only filled button at rest: `action.primary.bg` (`#7d1310`)
  with `action.primary.text` (bright rose; D-041).
- `secondary`, an outline: `border.control`, text `text.bright`.
- `tertiary`, a ghost or icon button: `text.default`, hover
  `interaction.hover.bg`.
- `destructive`, an outline in `action.destructive.text` (`#f73f35`) that
  fills on hover with `action.destructive.hover-bg` (`#dc282e`) and `#f9faf9`
  text. A filled variant exists for confirm dialogs.

Destructive actions also need a confirmation step or an undo; the colour is
not the safeguard.

## Status, diagnostics and diffs (D-001)

D-041 updates the palette while preserving the D-001 semantic roles.

Five statuses: red `danger`, amber `warning`, green `success`, blue `info`,
and grey `neutral`. Each has `text`, `fill`, `on-fill`, `tint` and `border`
roles, a required glyph (`✕ ! ✓ i ·`) and its own underline or border pattern
(wavy, dashed, solid, dotted, double). Use the explicit on-fill role on a
status fill, not ordinary body text. Coding and terminal roles also have
violet and cyan; these distinguish syntax and named terminal colours rather
than tinting ordinary application chrome. Every use follows its role and
measures contrast on the actual surface.

Diagnostics:

- error: wavy `#e53935` underline, `#f73f35` text, `#e53935` stripe, `#2b0e0d`
  line background;
- warning: wavy amber;
- info: dotted blue;
- hint: dotted `text.subtle`;
- unused: `text.muted` with a dotted underline.

Diffs (D-001, D-045):

- added: `#0f1a0e` line background, green gutter mark (`color.diff.added.gutter`)
  and `+`; word-level additions as a 2px green underline (no fill, so text
  contrast is untouched);
- removed: `#2b0e0d` background, red gutter mark (`color.diff.removed.gutter`)
  and `−`; word-level removals underlined and struck through;
- modified: `#1f1a0c` background, amber gutter mark (`color.diff.modified.gutter`)
  and `~`;
- conflicts: a double `#f73f35` border.
- **Diff markers and counts (D-045).** Whenever diff markers or diff counts are
  shown (`+N/-N`, added/removed line counts, `+/-` markers on diff lines, code
  `▲`/`▼` deltas), the `+` part uses `color.status.success.text` (`#82d9a0`)
  and the `-` part uses `color.status.danger.text` (`#f07178`), while a zero
  count (`+0` or `-0`) stays muted (`color.text.muted`, `#d4868b`) and the
  slash and surrounding text stay normal text (`color.text.default`, `#e99499`).
  For diff line markers in a diff gutter, `color.diff.added.gutter` (`#82d9a0`)
  and `color.diff.removed.gutter` (`#e53935`) are the sanctioned green and red
  roles. Contrast must stay at least AA (`4.5:1` for text; `3:1` for the bold
  gutter `−` glyph paired with its fill) on the canvas and on every surface
  where the marker or count appears. A marker is never colour alone: the `+`/`-`
  (or `−`) glyph always stays as text. This rule is normative everywhere a diff
  count or diff marker appears, including outside `diff-view` (for example, a
  file list showing `+36/-0`).

Always keep textual markers and existing status icons.

## Code and terminal

The surface and interior roles remain distinct in scope, but D-041 makes
`surface.code`, `surface.terminal`, `code.bg`, `code.gutter-bg`, `terminal.bg`
and default ANSI 0 all true black (`#000000`). This replaces the earlier
`#0c0909` interior assignment without changing historical ANSI primitives.

Editor surfaces:

- `code.current-line` uses the neutral default layer;
- `code.line-number` uses the readable subtle tier; active numbers and the
  caret step up to the normal and bright text tiers;
- `code.selection-bg` is a subdued red selection fill;
- `code.search-match-bg` marks matches, with the current match inverted by
  `code.search-current-bg` and `code.search-current-text`;
- `code.bracket-match` is a 1px accent border;
- `code.indent-guide` is a neutral separator and `code.whitespace` is a
  decorative neutral mark.

Syntax in `default` is semantic: violet keywords, green strings, amber
numbers/constants/attributes/escapes, blue functions, cyan types/properties,
coral tags/invalid text, rose variables/operators, muted punctuation and
subtle italic comments. Headings use the bright text tier. The existing
`code.hued.*` roles resolve to the corresponding semantic syntax assignments;
ports need no separate palette. Invalid text takes a wavy underline and
deprecated text a line-through. Languages inherit these roles; a
language-specific override needs a written reason. Selection and diff fills
must be checked with the syntax foregrounds they retain.

Terminal slots:

- `heritage-ansi` carries the sixteen `Xresources` slots exactly.
  `color.primitive.ansi.*` remains byte-for-byte historical; the heritage
  profile explicitly restores its historical slot and background assignments.
- `default` uses the semantic sixteen (D-041): black, red, green, amber,
  blue, violet, cyan and rose, followed by their bright variants.
  Slots 7 and 15 both use bright rose `#ffa2a7` for readable terminal text.
  Slot 0 is the true-black background; slots 1–15, including neutral bright
  black, target at least 4.5:1 on it. Slots 2 and 10 remain green so programs
  using ANSI additions can be read correctly.
- `extended` remains a proposed overlay, not an approved alternative needed
  to obtain coloured syntax or terminal slots.

Programs choose the slots and may emit 256-colour or true-colour values that
bypass them. A theme cannot repair host dimming or independently recolour
text that shares a host theme key with a background. Port guides record
those limits; Claude Code's shared word-highlight and edit-summary keys are
one example. Their dedicated `diff.added.shared-word` and
`diff.removed.shared-word` roles balance summary-on-black and ordinary
rose-on-highlight at about 3:1. These roles apply only where a host combines
those two uses; they do not replace standard diff emphasis or relax the
ordinary-text contrast floor. Syntax foregrounds require separate host review.

## Typography

One family: `SauceCodePro NFM` (Source Code Pro in the Nerd Fonts build),
falling back to Source Code Pro, Cascadia Mono, Consolas, Liberation Mono,
DejaVu Sans Mono and `monospace`. The site records `size-adjust` metrics for
the fallbacks; no font file is distributed. Weights 400 and 700, plus italic.

Scale (size/line-height in px): `ui-sm` 12/16, `ui-md` 13/18, `ui-lg` 14/20,
`reading` 15/24, `code` 13/19, `terminal` 13/19 with −0.5px letter-spacing,
`h1` 20/28 bold, `h2` 16/24 bold, `h3` 13/18 bold in `text.heading`, `caption`
11/16 only with `text.muted` or lighter. D-037: `display` 32/40 for
page heroes and metric figures and `title` 24/32 for page titles above `h1`;
components keep `h1`–`h3`. Hosts keep the size the user chose; tiny UI text is
a metric of the reference implementation, not a rule.

## Spacing and density (D-009)

Spacing steps: 0, 1, 2, 4, 8, 12, 16, 24, 32, 48 px. `compact` is the default
density (D-038): it applies wherever no `data-density` is set, in components,
the site and copied bundles. Set `data-density="comfortable"` on any subtree to
opt in to the larger mode:

| Mode | Control | Row | Type | Horizontal padding | Gaps | Use |
| --- | --- | --- | --- | --- | --- | --- |
| `compact` | 24px | 28px | `ui-sm` | 8px | 2px | matches the workstation |
| `comfortable` | 32px | 36px | `ui-md` | 12px | 4px | everyday applications |

Both meet the 24×24 CSS-pixel target minimum; `compact` needs 4px between
neighbouring targets. Table rows always use the comfortable row height (a data
row is content, and compact rows are harder to scan); controls inside a row
follow the page density. The site's 3px i3 gap, 14/−2 window gaps and 28px bar
are window-manager geometry, not theme tokens.

## Elevation and layering

No shadows, except `shadow.floating` (`0 6px 22px rgb(0 0 0 / 55%)`) on the i3
floating-window specimen. A floating layer is a 1px `border.overlay` on
`surface.raised`; a modal adds `surface.backdrop` (`rgb(0 0 0 / 65%)`).
Stacking: canvas 0 < raised 1 < popover 10 < drawer 20 < dialog 30 < toast 40 <
skip link 1000.

Every hover helper (a tooltip, a preview or an inspector that hovering
reveals) behaves the same way (D-042):

- **It follows the pointer.** Opened by a mouse or pen, it sits 12px right of
  and below the pointer (left of it in right-to-left text) and moves with it,
  once per animation frame. It flips to the pointer's other side instead of
  crossing a viewport edge and keeps 8px from every edge, so it is never
  clipped. Following never eases. While it follows it takes no pointer events.
- **Without a pointer it anchors.** Opened by keyboard focus, or by touch
  without hover, it sits 4px below its trigger, or above when there is no
  room below, aligned with the trigger's start edge, inside the same gutter.
  It moves again on scroll and resize.
- **It opens after the component's delay and closes at once.** A tooltip opens
  300 ms after the pointer arrives; the D-014 colour preview and the token
  inspector open at once. It closes as soon as the pointer leaves its trigger,
  with no close delay. Keyboard focus on the trigger, or inside the helper,
  keeps it open, anchored. Escape closes it without moving focus. Scrolling
  closes a following helper unless its trigger is still under the last
  pointer position.
- **A long helper scrolls.** It is at most 24rem wide and 40vh tall and
  scrolls inside that cap. While the pointer is on the trigger, the mouse
  wheel scrolls an overflowing helper and the page stays still; once the
  helper cannot scroll further that way, the wheel scrolls the page again.
  Ctrl+wheel and pinch stay the browser's zoom.
- **A click pins it.** A click, tap or Enter on a trigger whose helper
  overflows or holds a link or control pins it. A pinned helper is a popover
  (`spec/components/popover.md`): it stops following, takes pointer events and
  text selection, its links work, it shows a close button (×) and focus moves
  into it, drawing the container focus ring for keyboard focus. Escape and
  the close button close it and return focus to the trigger (or, for a
  trigger with no tab stop, to where focus was before the press); a press
  outside closes it and focus goes where the press puts it. The pinning
  activation never reaches the trigger's own action, such as a link's
  navigation or a button's handler; activating the pinned trigger again
  performs it. When the content is still loading, the activation waits for
  it: it pins a helper that needs pinning, and otherwise the activation goes
  ahead at the element that received it, as an untrusted copy. Focus is
  compared once, when the content arrives: if it is then anywhere other than
  where it was at the activation, even on the page, the wait is abandoned.
  Focus that leaves and returns before then may preserve it; closing the
  helper, or opening it for another trigger, cancels a pending activation.
  An activation inside a text field, a select or an editable region is never
  held, even when the trigger sits within it, because a copy cannot perform
  its own activation. Enter on a trigger that is not a link or button waits
  the same way. A helper that fits and holds only text never pins: a short
  tooltip stays a tooltip.
  When a pinned helper holds focus, Escape closes it before any other open
  helper, including one run by another copy of the implementation.
- **Hovering never moves focus.**

`@j3w1/ui/enhance/hover-helper` is the reference implementation; the tooltip
component, the colour-circle preview and the token inspector all run it.

## Icons

SVG line icons on a 16px grid, `stroke: currentColor`,
`fill: none`, sizes 12 / 16 / 20. For 5.0 (D-051), `J3Icon` draws on a
24-unit viewBox with `icon.stroke` (`1.8` viewBox units) and has no colour of
its own; `J3ActionIcon` uses `icon.stroke-action` (`1.5px`, non-scaling).
In the UI kit, icons are light by default (`color.v5.icon`, the heading
role), red when active and rose when secondary; the holding component sets
the colour. `icon.default` stays rose for ports (D-041).
No icon font is needed; Nerd Font glyphs appear only in terminal and heritage
specimens. Icon-only controls carry
`aria-label` and a tooltip. `icon.decorative` (`#986f72`) is for glyphs that
mean nothing on their own.

## Layout

Reading measure 72ch, content column 680px, application layout 1440px.
Breakpoints 320 (reflow floor), 600, 900, 1280.

- Components use container queries.
- Sidebars collapse to drawers below 900px.
- Data tables scroll horizontally, with a sticky first column, below 600px.
- The page never scrolls horizontally at 320px.
- Right-to-left mirrors breadcrumb separators, pagination, sidebar and drawer
  sides, wizard progression, affixes and tree indentation.

## Typography semantics (D-033)

All content titles and H1–H6 use `text.heading`; size, weight and spacing carry
the hierarchy. Chrome and window titles use `text.default` or `text.bright`;
body and long-form prose use `text.default` and `text.prose`. Bold inherits the
current semantic colour, including inside headings, muted text, links and
selections, and never requests white by itself. D-041 keeps ordinary application text and brighter UI labels rose,
with white reserved for document headings, exceptional highlights and
contrast-critical roles. Terminal and agent prose uses rose `terminal.fg`; the semantic hierarchy
and inherited bold rule remain. Selection and on-fill roles are explicit and
must be measured against their actual backgrounds. The historical D-033
migration audit is `docs/rose-typography-migration.md`.
