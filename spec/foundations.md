---
id: foundations
title: Foundations
order: 20
summary: Surfaces, text ladder, borders, interaction states, focus, typography, spacing, density, elevation, motion, icons and layout, with the rules that govern each role.
---

Values live in `tokens/`; this document says what each role means and where
it may be used. The approved rules, by id, are in `spec/rules/`; a narrower
rule there beats a general sentence here.

## Surfaces

`color.v5.canvas` is true black (`#000000`): the page, layout chrome, containers,
bars, menus, dialogs and drawers. Roles that name surfaces and state fills:

- `color.v5.raised` (`#000000`, D-103): cards, bars and viewers — true black at
  rest, separated by space and a 1 px line;
- `color.v5.message-other` (`#070303`, D-103): other people's chat bubbles in
  the kit and Telegram;
- `color.v5.hover` (`#0d0707`): the row or control under the pointer, active
  lifts and drop targets;
- `color.v5.selected` (`#140808`): the lift on keyboard-focused options and
  highlighted code lines;
- `color.v5.message-own` (`#1a0908`): your own chat bubble in the kit. App
  ports use `color.v5.message-own-app` (`#3d0c0a`), where nothing but the fill
  sets the message apart. Secondary text on it is `color.v5.muted`, never
  `color.v5.subtle` (D-035, D-093);
- `color.v5.backdrop`: the scrim behind a modal layer.

Separate resting surfaces with space and a 1 px line, never a resting tint.
Never tint photos, video, document content or user-defined data colours. Rule:
`colour.surfaces`.

## Text ladder

| Role | Use |
| --- | --- |
| `color.v5.heading` | page and section headings, and current, selected, hovered or pressed items, or contrast exceptions on filled surfaces; never the default (`#f4eeee`) |
| `color.v5.item-title` | item titles (the name in a list row, card, job, product, supplier): bold (`700`) rose at full strength (`#e99499`, D-102) |
| `color.v5.text` | default for all body text, labels and navigation (`#e99499`, D-102) |
| `color.v5.bright` | button labels and italic text in prose (`#ffa2a7`) |
| `color.v5.rose` | rose accents, row/toggle button labels, and terminal prose (`#e99499`) |
| `color.v5.muted` | secondary text on filled/selected surfaces and diff comments (`#bd787d`, D-102) |
| `color.v5.subtle` | second lines, small labels in rows/cards/details, captions, meta text and list markers (`#a66a6e`, D-102) |
| `color.v5.hint` | line numbers and the disabled look of app themes (`#a66a6e`, D-102) |
| `color.v5.link` | links, always with an underline or another cue |
| `color.v5.danger` | danger text, with its `✕` glyph or a label |
| `color.v5.peer-name-app` | Telegram Desktop sender names, and the received-message quote bar and 12% quote fill they drive (D-094); nothing else |

Rose (`color.v5.text`, `#e99499`, D-102) is the default text colour; bold inherits its colour, and second lines step down to darker rose (`color.v5.subtle` / `color.v5.hint` `#a66a6e`, with `color.v5.muted` `#bd787d` on filled surfaces).
`color.v5.heading` is a signal, never a block of text or default text colour.
Terminal and agent prose keeps `color.terminal.fg` (`#e99499`, aliasing `color.v5.rose`, D-097/D-102). Prompts
use `color.terminal.prompt-text` (`#ffa2a7`). Exact values and ratios per surface
are in the token and contrast reports. Rule: `colour.text-roles`.

## Borders

Lines are one hairline (`v5.size.hair`). 2px is only for the line under the
selected tab.

- `color.v5.line` (`#482b2b`) is the quiet frame and separator, never the only
  visible edge of a control that shows a state.
- `color.v5.control` (`#c81a1a`) is the frame of overlays and of controls that
  show a state.
- `color.v5.active` (`#e53935`) marks the focused, active or invalid control.
- `color.v5.disabled-border` frames a disabled control.
- `color.v5.hairline`, `color.v5.divider` and `color.v5.structure` are
  separators inside a component; `color.v5.title-line` is the line under a
  title.
- `color.v5.quote-bar-app` (`#6e4448`) is Telegram's decorative quote and
  reply bar (D-094), never a control boundary or state indicator. It sits
  below 3:1 on both message bubbles by design, so Telegram's 12% derived quote
  fill stays dark; the quote text carries the meaning.

Boxes are square (`radius.none`); small marks, pills and round controls are
listed in `density.shapes`. Rules: `line.where`, `line.shape`, `line.title`.

The hairline token `--hair` (`v5.size.hair`, base `1px`) steps at
`1.25dppx` (`calc(1px / 1.25)`), `1.5dppx` (`calc(1px / 1.5)`), `1.75dppx`
(`calc(1px / 1.75)`), `2dppx` (`calc(1px / 2)`), and `3dppx` (`calc(1px / 3)`)
in ascending order so the highest matching resolution wins and a hairline stays
one device pixel; other fractional ratios fall back to the nearest lower step.

<!-- @compact:start -->
## Interaction states

Every interactive component declares which of these apply and shows every applicable one, including the combinations. Precedence when several apply: disabled > loading > invalid > selected > pressed > hover; focus-visible is always drawn on top and never suppressed by another state.

| State | Visual | Non-colour channel |
| --- | --- | --- |
| hover (`@media (hover: hover)` only) | lists, cards, chat rows, outlines and sidebar navigation brighten only the border (`color.v5.edge`) or text (`color.v5.heading`), no background tint (D-106); controls with a hover fill use `color.v5.hover` or `color.v5.primary-hover`; a chosen item → `color.v5.on-hover` | cursor; a link's underline |
| active / pressed | background → `color.v5.select`; a chosen item → `color.v5.on-press` | the control keeps its size and place |
| focus-visible | the ring (rule 2) | the ring itself; never a glow or a colour shift alone |
| selected | no one-sided coloured line (D-106): a soft dark tint (`color.v5.hover` / `color.v5.selected`, or `color.v5.select` for segments and toggles) with `color.v5.heading` text, and on framed cards/lists the thin border one step brighter on all four sides; tabs keep the canvas and take a 2px `color.v5.accent` bottom line | `aria-selected` / `aria-current` / `aria-pressed`; bold white text or a check glyph; `Highlight` / `HighlightText` in forced colours |
| selected + focus-visible | the selection fill **and** the ring | both visible at once |
| text selected | `color.v5.selection` with `color.v5.heading` text; `color.v5.selection-inactive` when the window is inactive | the host's selection handles |
| text selected, host keeps the text colour | a translucent tint of `color.v5.primary-hover` that keeps the text at 4.5:1 (Telegram for Android, 50%; D-036) | the host's selection handles |
| disabled | rule 5; no hover or pressed styling; still focusable when `aria-disabled` | `disabled` / `aria-disabled`; `cursor: not-allowed` |
| invalid | frame → `color.v5.active`; message in `color.v5.danger` with the `✕` glyph | `aria-invalid`; `aria-describedby`; glyph; message |
| read-only | value in `color.v5.muted`; focusable; selectable | `readonly` |
| loading | size unchanged; a turning arc, still under reduced motion | `aria-busy` |
| checked / mixed | fill `color.v5.primary`, glyph in `color.v5.bright` | glyph |
| expanded / collapsed | a chevron that turns | `aria-expanded` |
| scrollbar (D-052, D-106) | kit/page scrollbars are thin and quiet (`2 px` `color.v5.line` `#482b2b` at rest, `4 px` `color.v5.edge` `#986f72` on hover/drag, red not used; D-106); native ports keep `color.v5.thumb-indicator` / `color.v5.thumb-expanded` (D-052) | the thumb's geometry, keyboard scroll and system colours under `forced-colors: active` |

Rules that apply everywhere:

1. **Selection is a fill; focus is a ring.** Never mark selection, state, or a quote with a coloured line on one side (D-106): selection uses a soft dark tint and white heading text, and neither selection nor focus borrows the other's form. The ring must reach 3:1 on whatever it sits over. Outside a control it sits on the surface around it. `#e53935` also passes on the `select` and `selection` fills, so a selected row keeps the ordinary ring. It falls below 3:1 on the primary and danger fills: a ring drawn on one of those uses `color.v5.heading`.
2. **Focus ring (D-050).** One 1px solid `color.v5.focus` outline that follows the control's corners, on keyboard focus only and never clipped, usually 2px outside; inside the control (-2px in app themes) where an outside ring would be clipped. Fields turn their own 1px border red instead, however focus arrives. The full rule is `focus.ring` in `spec/rules/lines-density-focus.md`. `:focus:not(:focus-visible)` draws nothing, except on fields. Forced-colors mode uses `Highlight`. A host focus indicator is never removed without this replacement.
3. **Never colour-only.** Every state and every status carries a second channel: a glyph (`✕ ! ✓ i ·`), a border width, an underline pattern, or an ARIA state. Charts keep a fixed series order and name the series in every reading; full-size charts also offer a table view. In forced colours charts also carry pattern fills.
4. **Hover stays quiet and only on hover-capable pointers.** On lists, cards, chat rows, outlines and navigation items, mouse-over brightens only the border or the text with no background tint (D-106), using a short soft transition that turns off under reduced motion without moving text.
5. **Disabled.** Disabled controls in the kit are the whole control at 38 % opacity, exempt from the contrast floor. Two controls dim less: a settings row that is off (48 %) and the composer's disabled send button (45 %); see `colour.contrast`. App themes use `color.v5.hint` at full opacity instead, with a `color.v5.disabled-border` frame and no fill.
6. **Contrast floor.** Text ≥ 4.5:1 and control boundaries, rings and meaningful graphics ≥ 3:1 against the actual background of the state, measured after compositing translucent colours.
7. **Motion.** Durations are 100 / 140 / 240 ms (`v5.motion.motion-fast`, `motion-regular`, `motion-slow`); surfaces fade, slide a short way or grow, and nothing bounces. Under `prefers-reduced-motion: reduce` loops and moving surfaces hold still, and no behaviour waits on `transitionend`. The full rule is `motion.tokens` in `spec/rules/motion-mobile.md`.
<!-- @compact:end -->

## Actions

Button levels (rule `button.levels`):

- primary: a `color.v5.primary` fill (`#7d1310`) with a `color.v5.active`
  frame and a `color.v5.bright` label, the one main action of an area;
- secondary: a `color.v5.line` frame and a `color.v5.bright` label;
- tertiary: no frame, a `color.v5.hover` fill under the pointer;
- danger: `color.v5.danger` text. The filled form is for confirm dialogs:
  `color.v5.danger-fill`, `color.v5.danger-fill-hover` and
  `color.v5.danger-fill-border` (D-083).

Destructive actions also need a confirmation step or an undo; the colour is
not the safeguard.

## Status and diffs

Six core status tones: `color.v5.status-danger`, `status-warn`, `status-ok`,
`status-info`, `status-quiet` and `status-violet`, of equal lightness, plus the
D-108 attention orange `color.v5.status-attention` (`#f75b00`, solid
`color.v5.orange-solid` `#3b1500`) reserved for `J3Status` `needs-you` and
`waiting` states, and `color.v5.status-merged` (`#a371f7`, solid
`color.v5.merged-solid` `#241242`) reserved for `J3Status` `merged` state. Each pairs with one glyph. The hues red, gold, green, sky and
violet also have a `-tint` (quiet fill), a `-line` (frame) and a `-solid` (strong
fill, with `color.v5.heading` text). Measure contrast on the actual surface. Rule:
`status.chip`.

Diffs (D-045, rule `code.diff-terminal`):

- added lines take `color.v5.diff-add` and `+`, removed lines
  `color.v5.diff-remove`, `color.v5.diff-remove-text` and `−`, changed lines
  `color.v5.diff-change` and `~`;
- changed words take `color.v5.diff-word-add` or `color.v5.diff-word-remove`
  behind `color.v5.heading` text.
- **Diff markers and counts (D-045).** Whenever diff markers or diff counts are
  shown (`+N/-N`, line counts, `▲`/`▼` deltas), the `+` part uses
  `color.v5.green` and the `-` part `color.v5.danger`; a zero count stays
  `color.v5.muted`, and the slash and surrounding text stay normal text. Text
  keeps 4.5:1 on every surface where a marker or count appears. A marker is
  never colour alone: the `+`/`-` (or `−`) glyph always stays as text.

Always keep textual markers and existing status icons.

## Code and terminal

Code sits on `color.v5.code-surface`; the code editor and the terminal sit on
the canvas. Syntax uses the `color.v5.syntax-*` roles on every code surface
(rules `code.syntax-roles` and `code.punctuation`). Languages inherit these
roles; a language-specific override needs a written reason. Selection and
diff fills must be checked with the syntax foregrounds they retain. A search
match in an app port takes `color.v5.search-hit`.

Terminal slots, `color.terminal.*`, are for terminal themes; `J3Terminal`
keeps its own `color.v5.terminal-text` (D-069):

- The sixteen slots are semantic (D-089): black, red, green, amber, blue,
  violet, cyan and light rose, followed by their bright variants. Slot 7
  (`#f2d6d8`) is explicit white. Slot 15 (`#f4eeee`) is bright white.
  Unstyled text uses the reading rose (`#e99499`, D-097).
  The cursor is `#e53935` and the selection `#420f0c` with `#f4eeee` text.
- Slot 0 is the true-black background; slots 1–15, including bright black,
  reach at least 4.5:1 on it. Slots 2 and 10 stay green so programs using ANSI
  additions can be read correctly.

Programs choose the slots and may emit 256-colour or true-colour values that
bypass them. A theme cannot repair host dimming or independently recolour
text that shares a host theme key with a background. Port guides record
those limits; Claude Code's shared word-highlight and edit-summary keys are
one example. Their dedicated `color.v5.diff-word-add-shared` and
`color.v5.diff-word-remove-shared` roles (D-091) reach about 3:1 for the
summary on black and pass the 4.5:1 floor for terminal text on the highlight.
These roles apply only where a host combines those two uses; they do not
replace the diff word fills or relax the ordinary-text contrast floor.

## Typography

`v5.type.font-mono` (Hack Nerd Font) is the interface, reading and code
family; `v5.type.font-sans` (Inter) is only for people's own words in a
conversation; `v5.type.font-cjk` names the system's Chinese faces. Weights are
400 and 700 (`font.weight.regular`, `font.weight.bold`), plus italic. The font
files are in `fonts/`. Sizes are `v5.type.font-*`, in rem, and line heights
`v5.type.leading-*`; the scale is in `type.sizes`. Hosts keep the size the user
chose.

## Spacing and density (D-087)

Spacing steps are `v5.size.space-*`: 2, 4, 6, 8, 10, 12, 16, 20 and 24px.
`compact` is the only density, in components, the site and copied bundles.
Setting any other `data-density` value changes nothing:

| Mode | Control | Row | Icon | Horizontal padding | Gaps |
| --- | --- | --- | --- | --- | --- |
| `density.compact.*` | 24px | 28px | 12px | 8px | 2px |

It meets the 24×24 CSS-pixel target minimum. Rule: `density.compact`.

## Elevation and layering

No shadows and no glow. A floating layer is a 1px `color.v5.control` frame on
the canvas; a modal adds `color.v5.backdrop`. Anchored popups sit next to
their trigger and flip or shift only to stay on screen; nothing follows the
pointer (D-054). Rules: `overlay.look`, `overlay.hovercard`.

## Icons

SVG line icons, `stroke: currentColor`, `fill: none`, 12px by default
(`v5.size.icon-size` is the 14px size). `J3Icon` draws on a 24-unit viewBox
with a `1.8` stroke and has no colour of its own (D-051). In the UI kit, icons
at rest take a rose role (inheriting their holding text or button label, or
`color.v5.text`), turn red when active, and use near-white (`color.v5.heading` /
`color.v5.icon`, which remains on the D-051 ramp step for selected checkmarks
and filled-surface contrast exceptions) only for selected, hovered, pressed or
contrast-critical states; the holding component sets the colour. Icon-only
controls carry `aria-label` and a tooltip. Rule: `icon.set`.

## Layout

Reading measure is `v5.type.measure` (72ch, 80ch above 1440px viewports).

- Components use container queries.
- Data tables scroll sideways inside their frame; the page never scrolls
  horizontally at 320px.
- Right-to-left mirrors breadcrumb separators, pagination, sidebar and drawer
  sides, wizard progression, affixes and tree indentation.

Rules: `mobile.layout`, `mobile.reach`, `table.columns`.

## Typography semantics (D-033)

All content titles and H1–H6 use `color.v5.heading`; size, weight and spacing
carry the hierarchy. Body and long-form prose use `color.v5.text`. Bold
inherits the current semantic colour, including inside headings, muted text,
links and selections, and never asks for the heading colour by itself. Text on
a selection or a fill must be measured against its actual background.
