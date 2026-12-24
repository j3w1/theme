# Scrolling

## scroll.bar

**Rule:** Every scrolling element uses the j3w1 scrollbar (the Windows 11 bar in j3w1 colours) through
J3ScrollArea or `v-j3-scroll`: 12 px gutter; 4 px #c81a1a indicator at rest; 8 px #9e231f bar with ▲▼ arrows
when the gutter is used; fades after 1 s idle. The indicator shows while the pointer is inside, while
scrolling and while keyboard focus is inside. The arrows' space is reserved in both states, so nothing moves
when they appear. Under 160 px tall or in rounded parts: no arrows and a 4 px inset (16 px otherwise). Hover
and press go darker (#9e231f), never lighter. On touch only the thin indicator shows, and only while
scrolling. On a coarse pointer the thumb's drag target is the full 12 px gutter across and at least 44 px
along; a tap outside the gutter never grabs the bar; native momentum stays. Forced-colours mode uses the
system bar. Once mounted, `v-j3-scroll` hides the native bar (`scrollbar-width: none`); before that, and
without JavaScript, the browser's own bar stays, so content is always reachable. `scrollbar-color` is never
used to tint it. Code blocks, API and prose tables, chat lists and every overflow box scroll inside
J3ScrollArea; composer text areas keep a hidden bar.

**Why:** the grey browser bar is the last foreign element on a black page.

**Do / Don't:** Do wrap a long table in J3ScrollArea. Don't tint the browser's own bar.

**Check:** `browser/scroll-area.spec.mjs`, `browser/scroll-directive.spec.mjs`.

## scroll.behaviour

**Rule:** Nothing traps the wheel or touch: an inner area scrolls to its edge and then the page continues. The
one exception is an open modal dialog, drawer or sheet, which contains its scroll so the page behind never
moves. The page restores its position on Back, Forward and reload. J3ScrollArea, J3Panel and J3SidebarNav do
the same when the app gives them a `scrollKey`: the place is stored per history entry, never in web storage,
and the app's own navigation state is never overwritten. Two areas with the same key: only the first
remembers, and development builds warn. Content that arrives more than 1.5 seconds after opening does not move
the area. The saved place is kept for the next visit, unless the reader scrolls; then the new place is saved.
A pane that is too short to reach the saved place never overwrites it. Back to top always goes to the top and
moves focus to the page title. Every page ends at its footer, with no scrollable empty space below.

**Why:** people expect the browser's own scroll behaviour, kept.

**Do / Don't:** Do give each area its own `scrollKey`. Don't use localStorage for positions.

**Check:** `browser/scroll-memory.spec.mjs`, `browser/scroll-memory-limit.spec.mjs`.
