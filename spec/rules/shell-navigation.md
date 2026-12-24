# App shell and navigation

## shell.sidebar

**Rule:** J3SidebarNav is the public sidebar: a flat `items` API (v-model, select event, item slot) plus
optional groups with stable ids, captions, nested items, icons, counts and badges, following the ARIA
disclosure-navigation pattern (native buttons, `aria-expanded`, real links, one current page, focus back to
the toggle on collapse and to the opener when the drawer closes). With a `scrollKey` it remembers its scroll
position per history entry (no web storage). Opening the nav, a new page or a deep link expands the current
item's branch; a remembered position wins, otherwise the current item is revealed by the smallest scroll.
Disabled items do not react to hover. Filter text is not remembered. On phones the sidebar is a drawer.

**Why:** people come back to where they left the nav.

**Do / Don't:** Do give the nav a `scrollKey`. Don't destroy drawer contents on close.

**Check:** `browser/sidebar-nav.spec.mjs`, `ui/sidebar-nav.test.ts`.

## shell.sidebar-tree

**Rule:** Tree lists (sidebars, overviews): rows are 28 px; a flat sidebar without groups uses 24 px rows. A
group title is rose 700 with an arrow and a count; a subgroup caption is 10 px uppercase, tracking 0.1em,
#bd787d, 16 px above and 4 px below, and the first caption in a group gets 4 px above and 4 px below; items
are rose 400 at 11.5 px, indented 8 px under their caption; the current item is #f4eeee 700 on #0d0707. Badge
and count share one trailing group with an 8 px gap and a 12 px inset from the row's end; disclosure arrows
keep their own fixed 12 px slot. Gaps are measured from visible text.

**Why:** groups, subgroups and items must read as three clear levels.

**Do / Don't:** Do keep the parent and its first caption together. Don't push badge and count apart.

**Check:** `browser/sidebar-nav.spec.mjs`.

## shell.app-bar

**Rule:** J3AppBar is black, shows a status tooltip only when its status text is clipped, and hosts
J3RouteProgress: a 2 px line pinned under the bar, over the content, never moving; it grows and trickles to 90
%, then fills and fades in place on finish. Single-row bars (app bar, tabs, chip rows) keep the active item in
view and fade the edge that has more. J3SkipLink is hidden until keyboard focus. When space runs out the app
bar tightens in steps, then wraps; the group at its end stays on one row. It never overflows.

**Why:** the shell stays still while pages load and change.

**Do / Don't:** Do pin progress under the bar. Don't move it between top and bottom.

**Check:** `browser/app-bar.spec.mjs`, `browser/skip-breadcrumbs.spec.mjs`.

## shell.press-feedback

**Rule:** An actionable surface that highlights on hover shows the same border, fill and title highlight while
pressed on touch, using native `:active`, cancelled by scroll, lost capture or pointer cancel. Activation
happens on click; real hover stays under `(hover: hover)`; the keyboard ring stays distinct.

**Why:** touch users need the same feedback mouse users get.

**Do / Don't:** Do reuse the hover look for press. Don't add a press hold delay.

**Check:** `browser/focus.spec.mjs`, `browser/surface.spec.mjs`.

## shell.drag-capture

**Rule:** Every drag and pan uses pointer capture: it follows the pointer outside the area and the window
until release; lost capture ends cleanly. Escape during a drag cancels it and restores the value from before
the drag. This covers viewers, sliders, ranges, splitters, sortable lists, graph and chart pan, the colour
picker and drawer swipe. Viewers follow the pointer exactly and resist past the picture's edge; on release
they glide with the speed of the last 80 ms, at most 0.55 px per ms, not at all after a 50 ms rest, and settle
in 180 ms.

**Why:** a drag that stops at the edge, or cannot be undone, feels broken.

**Do / Don't:** Do call setPointerCapture and keep the starting value. Don't listen on the element only.

**Check:** `browser/splitter.spec.mjs`, `browser/range-slider.spec.mjs`, `browser/image-viewer.spec.mjs`,
`ui/viewer-motion.test.ts`.

## nav.disclosure

**Rule:** Tree and sidebar arrows are solid triangles: the open arrow red, closed ones secondary. J3Tree: no
frame, no selected bar, faint indent guides, arrows on folders only, 26 px rows, selected = #0d0707 with light
bold text. File-browser rows are also 26 px; their selection is #4a1010 with a #b23a32 frame. J3Disclosure is
the collapsible: a full-width row with the title left and a rose chevron right (› closed, ⌄ open,
`--motion-fast`), wine hover, the 1 px ring on the whole row, the body indented to the title text, inset
hairlines between stacked rows, and a summary variant ("Included: … and 3 more"). J3Timeline: round nodes on a
muted line, current = red node + bold title, done nodes carry a green ✓; no row fill and no side bar.

**Why:** each expanding pattern keeps one familiar arrow.

**Do / Don't:** Do colour only the open tree arrow red. Don't add a selected side bar.

**Check:** `browser/disclosure-tree.spec.mjs`, `browser/sidebar-nav.spec.mjs`, `browser/timeline.spec.mjs`,
`browser/file-browser.spec.mjs`.

## nav.breadcrumbs-menus

**Rule:** Collapsed breadcrumb levels become one "…" icon button with a menu of the hidden levels in path
order. Menus from frameless triggers follow `field.pickers`. Command palette rows: name first, purpose
truncated with "…", shortcut keys small and right-aligned (at most a third of the row, one key per J3Kbd); its
index passes only name, purpose, icon, group and tags.

**Why:** long paths and commands stay one line each.

**Do / Don't:** Do collapse middle levels into "…". Don't wrap a breadcrumb into two lines.

**Check:** `browser/skip-breadcrumbs.spec.mjs`, `browser/command-palette.spec.mjs`.
