# Lines, density, shape and focus

## line.where

**Rule:** Lines appear only under a dialog, drawer or sheet title; under a table header; between form sections
(never between fields); between menu groups; between toolbar or status-bar groups (vertical); at a card's
header or action footer. Never between every row, item or field. At most 3 structural lines in one component.
Groups inside a component use hairline #1a1010. Line colours come from the line roles (hairline, divider,
title line, structure), never from a literal.

**Why:** a few lines give structure; many lines become noise.

**Do / Don't:** Do separate form sections. Don't rule every list row.

**Check:** review.

## line.shape

**Rule:** Lines are always inset from the container edge. No decorative vertical lines (edge bars, stripes,
left-border callouts, nav dividers); allowed verticals are button-group joins, chart axes and gridlines, the
code gutter edge and table header separators. A frame is one colour and one width on all four sides (joins and
table header lines are the exceptions); never two parallel lines of different colours along one edge. A docs
example frame is one 1 px line around the demo and its code bar alike.

**Why:** inset, uniform lines look deliberate.

**Do / Don't:** Do inset a divider. Don't add a coloured left bar.

**Check:** `browser/example-frame.spec.mjs`, review.

## line.title

**Rule:** Every title line (sections, dialog and drawer titles, card and panel headers, centred content) is
one straight line across the full content column, no fade or glow, wine #7d1310, one screen pixel thick
(1/devicePixelRatio CSS px), inset from the container edge, at least 6 px below the descenders, under the last
line of a wrapped title.

**Why:** the thinnest even line marks a title without competing with it.

**Do / Don't:** Do draw it under the last wrapped line. Don't fade it towards the centre.

**Check:** `browser/page.spec.mjs`, `browser/dialog-drawer.spec.mjs`, `browser/prose.spec.mjs`.

## line.scroll-aware

**Rule:** A dialog or panel footer, or a sticky header beyond the title, shows its line only while content
scrolls under it, fading with `--motion-regular` (140 ms).

**Why:** a line with nothing under it is noise.

**Do / Don't:** Do show the line on scroll. Don't draw a permanent footer line.

**Check:** `browser/dialog-drawer.spec.mjs`.

## density.compact

**Rule:** One density: compact. Controls are 24 px at every text size; a control whose label wraps grows with
the label instead of clipping it. `data-density="comfortable"` has no effect. Fields with an icon button
inside and standalone search fields are at least 34 px; the filter inside an open multi-select list is 24 px,
as on the reference screen. Icon-only buttons in toolbars, fields and the composer are 32 px with an 18 px
icon, primary icon-only buttons 36 px with a 20 px icon; smaller icon actions keep their own sizes (20 px
code-header actions, the 24 px dialog close, the 14 px chip remove). Rows share one height and centre line;
content never touches a control (≥ 8 px); containers have even padding. Text never overflows: it wraps inside
its box or the box scrolls, never clipped mid-glyph. In bars, footers and toolbars the last item ends as far
from the right edge as the first starts from the left, measured on visible ink.

**Why:** compact only works when everything lines up.

**Do / Don't:** Do measure insets on ink. Don't add a comfortable density.

**Check:** `tests/density-default.test.js`; site quality run (overflow).

## density.shapes

**Rule:** Boxes are square (fields, buttons, checkboxes, tabs, tables, cards, panels, menus, popovers,
dialogs, drawers, tooltips, toasts, tags, code blocks, terminal). Round: avatars, radios, dots, nodes,
bubbles, pills, spinners, handles and icon drawings.

**Why:** round only where the shape is the meaning.

**Do / Don't:** Do keep a search lens round. Don't round a card.

**Check:** review.

## density.states-keep-size

**Rule:** A state change (checked, selected, pressed, open, invalid, busy, focus, hover, copy, loading)
changes colours and glyphs only, never a box size or position. A grouped button whose label fits keeps its
height on focus at every text size.

**Why:** nothing jumps.

**Do / Don't:** Do draw ticks as shapes. Don't draw a tick as generated text that shifts the baseline.

**Check:** each component's browser test, for example `browser/button.spec.mjs` and
`browser/choices.spec.mjs`.

## focus.ring

**Rule:** One focus indicator per control: a 1 px #e53935 outline with a 2 px offset, following the
component's corners, on keyboard focus only (never after a mouse click), never clipped, never two indicators.
The offset is 2 px outside by default; 1 px for small controls whose ring would touch a neighbour (checkbox,
radio and switch rows, labelled buttons, slider handles, toggle buttons, the skip link, the splitter handle,
chart and Gantt bars); and inside (−1 to −3 px) where an outside ring would be clipped or overlap a neighbour
(joined groups, rows, table cells, chat rows, media cells, the image stage, graph nodes, the composer pill,
menus and the docs sidebar). Each component's stylesheet holds its exact offset. Fields (text, search, number,
textarea) instead turn their own 1 px border red inside the same box, however focus arrives. Programmatic
focus targets (sections, headings, page titles after navigation) take `tabindex="-1"` and show no ring.

**Why:** one visible ring for keyboard users, no ring noise for pointer users.

**Do / Don't:** Do use `:focus-visible`. Don't thicken a field on focus.

**Check:** `browser/focus.spec.mjs` and each component's browser test.
