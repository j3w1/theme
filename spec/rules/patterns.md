# Page patterns

## pattern.action-card

**Rule:** Action cards (drop zones, upload and import cards, empty states, connect cards): a 32 px lead icon
as tall as title + hint, no tile, in its own column; the text column on one left edge; the button on the
right, centred on the text (under the text when the card or the screen is narrower than 480 px, so also in
J3FileInput at its usual 448 px). Hover and drag-over turn the icon red and the frame soft red; the drag-over
title reads "Drop to upload".

**Why:** the main action should be obvious from the icon.

**Do / Don't:** Do size the icon to the text block. Don't put the icon in a tile.

**Check:** `browser/states.spec.mjs`, `browser/file-input.spec.mjs`.

## pattern.action-rows

**Rule:** Action rows (docs example bars, card and dialog footers, table toolbars, page-head action rows and
the docs top bar) mirror their insets: the last item ends as far from the right edge as the first starts from
the left, measured on visible ink; 12 px at both ends of the example bar. A → may move 2 px into the inset on
hover, never to the frame. Both example-bar actions rest rose and turn light on hover and focus.

**Why:** a row that ends where it starts looks finished.

**Do / Don't:** Do measure the right inset on the last glyph. Don't let a nudge touch the frame.

**Check:** `browser/example-frame.spec.mjs`, review.

## pattern.states

**Rule:** Wait and error groups are centred both ways in their frame's content area, at most 32 characters
wide (technical details may use the full width): J3ErrorState puts its glyph over the text, J3WaitState beside
the title. A block empty state is the action card of `pattern.action-card`, as wide as its frame, with its
text on one left edge. Inline variants sit in one row and wrap when space runs out. Empty is never a skeleton:
finance cards and split bars show their resting shape (hairline track, "0" in neutral, a short title or
caption), charts show a short empty state, a gauge says "No data"; loading content is the skeleton sweep.

**Why:** a state should look calm and finished, not broken.

**Do / Don't:** Do say in words that there is no data. Don't show a skeleton for it.

**Check:** `browser/states.spec.mjs`.

## pattern.page-integrity

**Rule:** No page shows an empty column, a misplaced block or a note that renders as code instead of text;
anatomy and accessibility notes are readable text. Any clipped content has a visible scroll cue.

**Why:** one broken block makes the whole page look unfinished.

**Do / Don't:** Do give every clipped area a cue. Don't leave a grid column empty on a page.

**Check:** site quality run, review.

## pattern.settings

**Rule:** Settings panel: search and grouped nav on the left (the current page on #0d0707 with light bold
text, help link pinned bottom); rows are title + tag, a small quiet description, control on the right and
centred, inset hairlines; controls are switch, checkbox, quiet select, short field, duration, segmented or
quiet button; dependent rows indent 36 px, and dim while their parent is off; search filters and highlights;
changes apply at once with "Saved", or one bar with Reset and Save changes when the panel is `unsaved`;
drill-in on phones.

**Why:** one settings layout for every app.

**Do / Don't:** Do apply instantly. Don't add a Save button per row.

**Check:** `browser/settings-panel.spec.mjs`.

## pattern.phone

**Rule:** Every component page carries an "On phones" note in its Usage section. Phone patterns move and
regroup components; their controls keep their size: pickers, menus and selects as bottom sheets with the same
compact rows, and a filter field on top from 5 options, always in J3TimePicker (it does not take the focus by
itself); the command palette full screen; scrolling tabs with an edge fade, while chips wrap; tables scroll
sideways, or stack their rows with `stack`; API rows stacked (name and type on one line when they fit,
description below); swipe actions with visible alternatives; optional bottom tab bar; toasts above bottom bars
when the app marks them `data-floating`; breadcrumbs collapse to the parent; full-screen form dialogs with a
sticky action bar; tap-to-inspect charts; pinch and double-tap viewers; the sheet viewer selects by tap and
long-press with range handles; boards snap column by column; Gantt labels stay sticky; "Load more" instead of
page numbers.

**Why:** phones need different placement, not different components.

**Do / Don't:** Do turn a menu into a sheet. Don't enlarge its rows.

**Check:** site quality run, `browser/pagination-toolbar.spec.mjs`, review.

## pattern.dashboards

**Rule:** A dashboard (main page) is composed from existing kit parts (`J3Page`, `J3PageHeader`, `J3Grid`,
`J3Stat`, `J3Sparkline`, `J3Card`, `J3Toolbar`, `J3FilterBar`, `J3Chart`, `J3Table`):
- One job per page decides the section order: state the job first, then order sections by it (key figures, primary trend or breakdown, active work list). No number is shown twice on a screen; keep at most one search control and never repeat a control in both page header and section header.
- One shared `J3Grid` and token spacing scale inside `J3Page` aligns headings, cards, tables and filters vertically. Each section has one focal point.
- Key figures use `J3Stat` (`framed`): label, one large tabular value, at most one comparison (`detail`), and a `J3Sparkline` inside the slot only when real history exists (never a decorative or fabricated trend). Same kind of item keeps the same anatomy (label top-left, state top-right, title, value, dates at the foot).
- A section's title, view switch (`J3Segmented` or `J3Toolbar`) and filter (`J3FilterBar`) sit on one header row (`J3PageHeader` level 2 or `J3Card` title with `#actions`), wrapping cleanly on narrow screens; extra filters open on demand instead of stacking permanent filter rows.
- One icon set and one icon size per context; show counts only where action is needed.
- Colour is used only for meaning (status, gain/loss deltas, active selection): no decorative icon boxes, coloured chips, gradients or extra borders. Every chart and sparkline states its measure, unit and period in its label; remove charts that answer no question.
- Layouts adapt for desktop, tablet, Fold 7 open (768 px) and Fold 7 closed (412 px) rather than shrinking desktop: grids collapse cleanly, header actions wrap without clipping, tables scroll or stack (`stack`), edges stay aligned and horizontal overflow stays zero.
- The Dashboards pattern page shows one copyable main-page example plus three invented domain dashboards (trade operations, shipping, developer workboard), all built only from existing components.

**Why:** one calm composition keeps main pages readable, aligned and free of repeated numbers, stacked filter rows or decorative clutter.

**Do / Don't:** Do show each figure once, keep one anatomy per item kind and state measure, unit and period on every chart. Don't repeat KPIs or controls across headers, stack multiple search bars, add decorative icon boxes, or add a component just for a dashboard.

**Check:** `tests/browser/docs-shell.spec.js`, site quality run, review.
