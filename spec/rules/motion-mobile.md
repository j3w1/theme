# Motion and phones

## motion.tokens

**Rule:** Shared transitions use tokens. `--motion-fast` 100 ms: hover, colour, fades, popovers and menus
opening, dialogs and drawers closing, copy popup, key press, the arrows of pickers, trees and sidebars.
`--motion-regular` 140 ms: popovers and menus closing, dialogs and drawers opening, the chevrons of
J3Disclosure and notice details, switch, segmented slide. `--motion-slow` 240 ms: scrollbar fade-out, gauge
and budget fills. The main ease is `cubic-bezier(.2,0,0,1)`. Surfaces fade, slide a short way or grow; thumbs
slide to their place; nothing bounces. Loops: indeterminate progress 1.1 s (`--progress-slide`, also live dots
and typing), skeleton cycle 2 s (a 1.6 s sweep, then 0.4 s still), spinner 0.65 s (`--busy-turn`); scrollbar
expand 80 ms, collapse 200 ms. Waits are not motion: copy popup hold 1.2 s (`--copy-hold`), money change flash
600 ms, hover-card delay 300 ms (0 ms sibling glide within 300 ms), deferred button spinner 200 ms, scrollbar idle 1 s, toast timeouts. Inside J3Provider loops and moving
surfaces have a still state under `prefers-reduced-motion`.

**Why:** short, shared timings feel quick and consistent.

**Do / Don't:** Do use a token. Don't hard-code a duration.

**Check:** `browser/progress.spec.mjs`, `ui/progress.test.ts`; `j3w1-ui check` finds hard-coded durations in
apps.

## shell.order-hold

**Rule:** Keep row and button order steady while a person is scrolling, dragging, pressing a row or rail button, or searching an open command palette. Refresh status, counts, badges and labels in place, then apply the new sort order once the gesture or overlay ends (`useOrderHold`, `J3List`, `J3CommandPalette`, `J3NavRail`).

**Why:** Live updates that move rows or buttons under a finger or pointer cause wrong taps.

**Do / Don't:** Do update row text and badges in place during a gesture or open palette. Don't re-sort a live list mid-gesture.

**Check:** `ui/composables.test.ts`, `ui/list.test.ts`, `ui/command-palette.test.ts`, `ui/nav-rail.test.ts`, `browser/list.spec.mjs`.

## mobile.one-rendering

**Rule:** Components keep their sizes on phones and touch: height, padding, font size, icon size and inner
gaps equal the desktop sizes. The exceptions are the app bar's place row (44 px on phones), the parent
breadcrumb, and the side padding of dialogs, drawers, the command palette and settings panes (12 px). Phones
rearrange instead: order, wrapping, spacing between components and distribution of space. Some components also
change their form: popups become bottom sheets, page numbers become "Load more", breadcrumbs show only the
parent, wide cards and rows reflow. Selected fills cover the whole control. Row neighbours keep their desktop
alignment unless the row wraps.

**Why:** the compact look is the theme; phones only rearrange it.

**Do / Don't:** Do wrap a toolbar. Don't enlarge a button for touch.

**Check:** each component's browser test; review.

## mobile.reach

**Rule:** Touch reach follows WCAG 2.2 target size: 24 × 24 px minimum, or the 24 px spacing alternative
(`--touch-size` 24 px). An invisible extension beyond that is used only where it fits without enlarging gaps;
it never changes box, baseline, alignment, fill or paint. Compact rows are not spread apart to make room for
reach areas; only flat sidebar rows (4 px) and the links of the docs outline (8 px) get a gap on touch. Larger
targets are kept for dragging: the scrollbar thumb (see `scroll.bar`) and the sheet viewer's selection
handles.

**Why:** reach without bigger controls.

**Do / Don't:** Do absolutely position hit layers. Don't pad a row for a finger.

**Check:** `browser/labels.spec.mjs`, `browser/choices.spec.mjs`, review.

## mobile.layout

**Rule:** Check every page and component at 360, 390, 412 and 768 px portrait and 844 × 390 landscape with
touch emulation; content reflows at 320 CSS px and 200 % text with no sideways page scroll. Hover looks sit
under `(hover: hover)`. Inputs keep their compact size and set the right `inputmode`, and `enterkeyhint` where
Enter acts; pinch zoom is never disabled for the page, while viewers, graphs, charts and drag handles handle
touch themselves. Dialogs, sheets and quick actions respect the safe-area insets. Layers that fill the screen
use dvh, not vh; dialogs fit the visible viewport; form dialogs and the command palette go full screen on
phones; popover and menu sheets are at most 494 px wide at the default text size, drawer sheets take the full
width.

**Why:** a phone pass that keeps desktop sizes still has to fit.

**Do / Don't:** Do test 320 px and 200 % text. Don't lock zoom.

**Check:** site quality run (overflow), `browser/dialog-drawer.spec.mjs`.

## mobile.text-scaling

**Rule:** Text sizes scale with the reader's setting (see `type.sizes`). Marks, coins, icons and avatars
beside text centre on their text block; where a measurement shows drift at equal text settings, that part is
sized relative to its text. Borders, hairlines, focus rings and sprites stay fixed. Ticks and crosses inside
boxes are drawn shapes. At text size 2 wrapping labels grow their rows and button labels end in "…"; a number
never splits. The text sizes to check are 0.8, 1, 1.15, 1.3 and 2.

**Why:** marks must stay with their text when users zoom text.

**Do / Don't:** Do measure before converting a size. Don't convert every size to em.

**Check:** `tests/v5-token-projection.test.js`, `browser/money.spec.mjs`, `browser/choices.spec.mjs` and the
other browser tests that set the text size; review.

## mobile.alignment

**Rule:** Controls sharing a line align their painted centres (at most 0.5 px apart); labels get their own
space and never shift the row. Equal height is required only among peers meant to match. Wrapped page controls
use the same gap as columns (small parts inside a component may sit closer), or the page regroups them:
secondary actions into a "⋯" menu, or a balanced 2 × 2 grid.

**Why:** misaligned controls are the most visible phone fault.

**Do / Don't:** Do regroup page actions. Don't leave a lone wrapped button.

**Check:** review.
