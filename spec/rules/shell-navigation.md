# App shell and navigation

## shell.sidebar

**Rule:** J3SidebarNav is the public sidebar: a flat `items` API (v-model, select event, item slot) plus
optional groups with stable ids, captions, nested items, icons and counts, following the ARIA
disclosure-navigation pattern (native buttons, `aria-expanded`, real links, one current page, focus back to
the toggle on collapse). With a `scrollKey` it remembers its scroll position per history entry (no web
storage). Opening the nav, a new page or a deep link expands the current item's branch; a remembered position
wins, otherwise the current item is revealed by the smallest scroll. Disabled items do not react to hover. On
phones the docs site shows it in a drawer.

**Why:** people come back to where they left the nav.

**Do / Don't:** Do give the nav a `scrollKey`. Don't keep its position in web storage.

**Check:** `browser/sidebar-nav.spec.mjs`, `ui/sidebar-nav.test.ts`.

## shell.nav-rail

**Rule:** J3NavRail is the icon-and-word workspace rail on true-black `#000000` canvas. Buttons are separated by
thin red hairlines (not boxed tiles) and each holds both its icon and word inside one button. The rail resizes
with the viewport: 76 px wide (`>= 1280` px), 68 px tablet (`>= 900` px), 60 px fold (`>= 600` px), and a 52 px
horizontal scrollable bottom strip on narrow phones (`< 600` px, including Fold 7 closed at 412 px) with non-overlapping scroll
cues so every destination stays reachable with no "More" entry. Hover keeps pure black and
brightens icon and word to `#f4eeee` with no tint and no side line; the active destination sets
`aria-current="page"`, fades in a soft dark red tint, brightens to `#f4eeee` with 0 px horizontal text shift,
scales its icon slightly (off under reduced motion), and draws no coloured side line (D-106). Each button shows
at most one live mark in urgency order (`failed` red count > `needs-you` orange count > `working` 2×4 moving
yellow dots locked to one clock and still under reduced motion). When `searchShortcut` is set, vertical rail
modes show a top Search button that reveals the shortcut on hover or keyboard focus without shifting text; closed
phones omit it so search stays in the page header. When `reorderable` is set, primary buttons can be reordered on
both desktop and phone by pointer drag (using pointer capture, with Escape cancelling) or keyboard (`Alt+Arrow`,
`Alt+Home`, `Alt+End`) with polite status announcements, persisted only through optional app-supplied `storage`.
Keyboard focus draws a 1 px solid focus ring 2 px inside the button.

**Why:** one compact, responsive navigation rail without boxed tiles, overflow menus or jumping labels.

**Do / Don't:** Do keep one icon, one short word and at most one live mark per button. Don't add a "More" entry, a coloured side line or built-in browser storage.

**Check:** `browser/nav-rail-dock-panel.spec.mjs`, `ui/nav-rail.test.ts`.

## shell.nav-reorder

**Rule:** `J3NavRail` buttons may be reordered on phones, open foldables, and desktops without adding a "More" button. Reorder through a "Button order" sheet or dialog (grip drag plus Pin, Up, and Down buttons, with Reset and live bar preview); on vertical rails also allow direct drag, right-click menu, and `Alt` + arrow keys. Keep `Search` and utility items anchored, freeze live marks while dragging, cancel on `Escape`, mark a dragged row with white text on a soft tint and a quiet frame (no bright frame), and show a 2 px red drop line only while dragging. Selecting a button never scrolls the bottom bar. Remember order per device, separately for the phone bottom strip and the vertical rail, using storage supplied by the app.

**Why:** People put the screens they open most within easy reach on each device without hiding the rest behind a menu.

**Do / Don't:** Do keep live preview and full keyboard and screen-reader moves. Don't add a "More" tab, swipe-drag the horizontal phone strip, or import browser storage inside the kit.

**Check:** `browser/nav-rail-dock-panel.spec.mjs`, `ui/nav-rail.test.ts`.

## shell.sidebar-tree

**Rule:** Tree lists (sidebars, overviews): rows are 28 px; a flat sidebar without groups uses 24 px rows with
12 px text. A group title is rose 700 with an arrow and a count; a subgroup caption is 10 px uppercase,
tracking 0.1em, #a66a6e, 16 px above and 4 px below, and the first caption in a group gets 4 px above and 4 px
below; links and nested items in a group are rose 400 at 11.5 px, indented 8 px under their caption; the
current item is #f4eeee 700 on #0d0707 (no side line; hover brightens text to #f4eeee without a background tint, D-106). In a flat sidebar a count is an 18 px #9e1d1a pill with a #f4eeee
number. In a grouped one it sits 12 px from the row's end, or 8 px before the arrow in a top-level group
title; disclosure arrows keep their own fixed 12 px slot. Gaps are measured from visible text.

**Why:** groups, subgroups and items must read as three clear levels.

**Do / Don't:** Do keep the parent and its first caption together. Don't give rows of one tree different
heights.

**Check:** `browser/sidebar-nav.spec.mjs`.

## shell.app-bar

**Rule:** J3AppBar is black. Its version stamp shows the full version in a tooltip, and its `route` slot takes
J3RouteProgress with `inline`: a 2 px line at the bar's bottom edge, over the content, never moving; without a
`progress` value it grows and trickles to 90 % (it stands still under reduced motion), then fills and fades in
place on finish. J3SkipLink is hidden until keyboard focus. When space runs out the app bar tightens in steps
with a mouse, then wraps; on touch it wraps. It never overflows. J3Tabs keeps the active tab in view and, on
touch, fades its edges while it overflows.

**Why:** the shell stays still while pages load and change.

**Do / Don't:** Do put progress in the `route` slot. Don't move it between top and bottom.

**Check:** `browser/app-bar.spec.mjs`, `browser/tabs.spec.mjs`, `browser/skip-breadcrumbs.spec.mjs`.

## shell.press-feedback

**Rule:** A press answers at once: tertiary buttons with a label (not in dialogs), danger, grouped and toolbar
buttons, selected chips, grouped sidebar rows and asset rows show a press look through native `:active` while
they are held, on touch too; the other buttons and chips keep their look. J3Button also drops it on scroll,
lost capture or pointer cancel. Activation happens on click; the keyboard ring stays distinct.

**Why:** touch users need the same feedback mouse users get.

**Do / Don't:** Do use `:active` for press. Don't add a press hold delay.

**Check:** `browser/button.spec.mjs`, `browser/segmented.spec.mjs`, `ui/primitives.test.ts`.

## shell.drag-capture

**Rule:** Drags and pans use pointer capture: a drag follows the pointer outside the area and the window until
release; lost capture ends cleanly. Escape during a drag cancels it and restores the value from before the
drag. This covers viewers, sliders, ranges, splitters, sortable lists, graph pan, chart scrubbing, the colour
picker and drawer swipe. The swipes of chat, list and activity rows use touch events instead. Viewers follow
the pointer exactly and resist past the picture's edge; on release they glide with the speed of the last 80
ms, at most 0.55 px per ms, not at all after a 50 ms rest, and settle in 180 ms.

**Why:** a drag that stops at the edge, or cannot be undone, feels broken.

**Do / Don't:** Do call setPointerCapture and keep the starting value. Don't listen on the element only.

**Check:** `browser/splitter.spec.mjs`, `browser/range-slider.spec.mjs`, `browser/image-viewer.spec.mjs`,
`ui/viewer-motion.test.ts`.

## nav.disclosure

**Rule:** Tree and sidebar arrows are solid triangles: the open arrow red, closed ones secondary (nested
sidebar arrows stay red). J3Tree: no frame, no selected bar, levels shown by indent, arrows on folders only,
26 px rows, selected = #0d0707 with light bold text. J3FileBrowser lists its files with J3Tree; with
`explorer`, its rows are also 26 px and a selected one is #0d0707 with a #986f72 frame and #f4eeee text (D-106). J3Disclosure is the
collapsible: a full-width row with the title left and a rose chevron right (› closed, ⌄ open,
`--motion-regular`), wine hover, the 1 px ring on the whole row, the body indented 12 px past the title, and a
summary variant ("Included: … and 3 more"). J3Timeline: round nodes, joined by short lines in the steps
layout; current = red node + bold title, done nodes carry a green ✓; no row fill and no side bar.

**Why:** each expanding pattern keeps one familiar arrow.

**Do / Don't:** Do colour only the open tree arrow red. Don't add a selected side bar.

**Check:** `browser/disclosure-tree.spec.mjs`, `browser/sidebar-nav.spec.mjs`, `browser/timeline.spec.mjs`,
`browser/file-browser.spec.mjs`.

## nav.breadcrumbs-menus

**Rule:** Collapsed breadcrumb levels become one "…" icon button with a menu of the hidden levels in path
order; on touch the trail shows only the parent. Menus from frameless triggers follow `field.pickers`. Command
palette rows: name first, purpose truncated with "…", shortcut keys small and right-aligned (at most a third
of the row, one key per key cap).

**Why:** long paths and commands stay one line each.

**Do / Don't:** Do collapse middle levels into "…". Don't wrap a breadcrumb into two lines.

**Check:** `browser/skip-breadcrumbs.spec.mjs`, `browser/command-palette.spec.mjs`, review.
