# Lines, density, shape and focus

## line.where

**Rule:** Space separates first; a line appears only where structure needs it: under titles and table headers,
between groups (menus, toolbars, status bars, settings), at headers and footers, at the edges of a component's
own bars, and between rows in the components made of rows (lists, activity, ledgers, progress, reconcile,
settings, short tables). Never between form fields. Aim for at most 3 structural lines in one component. Line
colours come from colour roles, never from a literal; the quietest lines use the hairline #1a1010.

**Why:** a few lines give structure; many lines become noise.

**Do / Don't:** Do separate groups with one line. Don't put a line between form fields.

**Check:** review.

## line.shape

**Rule:** Title lines in dialogs and drawers are inset; bars, viewers and rows run edge to edge. A vertical
line is only a quiet structural separator: button-group joins, toolbar and status-bar groups, panes (1 px quiet `#482b2b`, red only while dragged), chart axes
and gridlines, the code gutter edge, and table header separators. No coloured line on one side of an item as a mark for selected, state or quote (D-105: no side bar on rail buttons, phone bars, lists, cards, quotes, callouts, banners, notices, outlines, or tabs). Quotes (`J3Prose blockquote`) use a uniform 1 px quiet frame on all four sides. A frame is one colour and one width on
all its sides; joins, table header lines, a popup joined to its trigger, the active tab's bottom line and lit key caps are the exceptions.
Two parallel lines of different colours never run along one edge. A docs example frame is one 1 px line around
the demo and its code bar alike.

**Why:** calm, uniform lines look deliberate, and one-sided coloured stripes add visual noise.

**Do / Don't:** Do inset a dialog's title line and frame quotes on all four sides. Don't draw a coloured line on one side of an item as a mark for selected, state or quote.

**Check:** `browser/example-frame.spec.mjs`, `browser/prose.spec.mjs`, `browser/splitter.spec.mjs`, `j3w1-ui check --strict` (`side-line`), review.

## line.title

**Rule:** A title line is one straight line in wine #7d1310, no fade or glow, under the last line of a wrapped
title. It belongs to level 2 page headers, H2 in reading text, and the titles of dialogs, drawers, the command
palette and settings panes; code headers and stat lists use the same line. It is one device pixel thick at
pixel ratios 1, 2 and 3. Page headers and reading text keep 8 px between the text and the line; in a dialog
the line is the bottom edge of the header.

**Why:** the thinnest even line marks a title without competing with it.

**Do / Don't:** Do draw it under the last wrapped line. Don't fade it towards the centre.

**Check:** `browser/page.spec.mjs`, `browser/dialog-drawer.spec.mjs`, `browser/prose.spec.mjs`.

## line.scroll-aware

**Rule:** The footer of a dialog, a drawer or the command palette shows its line only while content scrolls
under it, and the line fades in and out. Card, panel, page and wizard footers and table headers keep their
line.

**Why:** a line over nothing is noise.

**Do / Don't:** Do show a dialog's footer line on scroll. Don't draw it while everything fits.

**Check:** `browser/dialog-drawer.spec.mjs`, review.

## density.compact

**Rule:** One density: compact. Controls are usually 24 px. Checkbox, radio and switch rows and wrapped
segmented rows grow with a label that wraps; button and select labels end in "…". `data-density="comfortable"`
has no effect. Single-line fields — including search fields, clearable text fields, amount, colour and FX fields,
month pickers, command-palette search and select/table filters — are 24 px high with inner buttons and icons
fitting inside, growing when larger text settings need more room. J3IconButton is 32 px with an 18 px
icon, or 36 px with a 20 px icon for a primary action; the composer's send button is 40 px. Smaller icon
actions keep their own sizes (20 px in code headers, the 14 px chip remove), and J3Toolbar items are 22 px
with a label. Rows of one list share one height and centre line; containers have even padding. At least 8 px
separate text from a control and two controls that are separate actions. Text never overflows: it wraps,
scrolls or ends in "…", never clipped mid-glyph.

**Why:** compact only works when everything lines up.

**Do / Don't:** Do keep one density. Don't add a comfortable one.

**Check:** `tests/density-default.test.js`; site quality run (overflow).

## density.shapes

**Rule:** Boxes are square (most fields and buttons, checkboxes, tabs, tables, cards, panels, menus, popovers,
dialogs, drawers, tooltips, toasts, code blocks, terminal). Small marks have soft corners of 2 to 6 px: status
chips, inline code, key caps, heatmap cells, disclosure summaries, settings tags and tiles, the settings
panel's Back button, the time picker's filter. Round: avatars, radios, dots, nodes, chat bubbles, pills, day
chips, the composer, the round buttons in chats and in the lightbox, spinners, handles and icon drawings.

**Why:** round only where the shape is the meaning.

**Do / Don't:** Do keep a search lens round. Don't round a card.

**Check:** review.

## density.states-keep-size

**Rule:** A state change (checked, selected, pressed, open, invalid, busy, focus, hover, copy, loading)
changes colours and glyphs, not the size or place of a control. Small parts may move inside it: a 2 px nudge
of an icon or arrow, a sliding thumb, a key cap that sinks 1 px, the splitter's line, a focused treemap tile,
the label of the active row in the command palette. A grouped button whose label fits keeps its height on
focus at text sizes 0.8 to 1.3.

**Why:** nothing jumps.

**Do / Don't:** Do draw ticks as shapes. Don't draw a tick as generated text that shifts the baseline.

**Check:** each component's browser test, for example `browser/button.spec.mjs` and
`browser/choices.spec.mjs`.

## focus.ring

**Rule:** One focus indicator per control: a 1 px #e53935 outline that follows the component's corners, on
keyboard focus only (never after a mouse click) and never clipped. The usual offset is 2 px outside. It is
smaller where the ring would touch a neighbour, and inside the control where an outside ring would be clipped
(joined groups, tabs, menus, tree rows, table cells, chat rows, media cells, graph nodes). Each component's
stylesheet holds its exact offset. A ring drawn on a primary or danger fill is #f4eeee, because red on red
can't be seen. Fields (text, search, number, textarea, the composer) instead turn their own 1 px border red,
however focus arrives. Headings and page titles that get the focus after navigation take `tabindex="-1"` and
show no ring; the wizard's step and the message log keep the keyboard ring.

**Why:** one visible ring for keyboard users, no ring noise for pointer users.

**Do / Don't:** Do use `:focus-visible`. Don't thicken a field on focus.

**Check:** `browser/focus.spec.mjs` and each component's browser test.
