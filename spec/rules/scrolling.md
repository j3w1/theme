# Scrolling

## scroll.bar

**Rule:** Every scrolling area uses the thin quiet j3w1 scrollbar (red not used, D-106) through
J3ScrollArea or `v-j3-scroll`: 12 px gutter; 2 px quiet `#482b2b` (`color.v5.line`) indicator at rest; 4 px
`#986f72` (`color.v5.edge`) bar with ▲▼ arrows following the thumb colour (`#986f72`, `color.v5.edge`) when the gutter is used;
fades after 1 s idle. The indicator shows while the pointer is inside, while
scrolling and while keyboard focus is inside. The arrows' space is reserved in both states, so nothing moves
when they appear. Where the area is under 160 px along the scroll direction: no arrows and a 4 px inset (16 px
otherwise). On touch only the thin indicator shows, while
scrolling, and it widens while it is dragged; overflowing tabs, J3Gantt and the sheet viewer keep it. A
vertical bar's drag target on touch is the full 12 px gutter across and at least 44 px along; a tap outside
the gutter never grabs the bar; native momentum stays. Forced-colours mode uses the system bar. Once mounted,
`v-j3-scroll` hides the native bar (`scrollbar-width: none`); before that, and without JavaScript, the
browser's own bar stays, so content is always reachable. `scrollbar-color` never tints it, with one exception:
J3Money. An amount wider than its place keeps the browser's own bar, thin and in quiet `color.v5.line`,
visible as long as part of the amount is hidden, because the kit bar would cover the digits. Code blocks, API
and prose tables, chat lists and the composer's text area scroll inside J3ScrollArea.

**Why:** the grey browser bar is the last foreign element on a black page.

**Do / Don't:** Do wrap a long table in J3ScrollArea. Don't tint the browser's own bar outside J3Money.

**Check:** `browser/scroll-area.spec.mjs`, `browser/scroll-directive.spec.mjs`.

## scroll.behaviour

**Rule:** A scrolling pane never traps the wheel: it scrolls to its edge and then the page continues. An open
modal dialog, drawer or sheet contains its scroll, so the page behind never moves. Where the wheel or a
sideways swipe has its own job, the component keeps it: a focused number field, a picture (scrolling up zooms
in; scrolling down moves the page while it isn't zoomed), a wide table or board on touch. The page restores
its position on Back, Forward and reload. J3ScrollArea, J3Panel, J3SidebarNav and J3MessageList do the same
when the app gives them a `scrollKey`: the place is stored per history entry, never in web storage, and the
app's own navigation state is never overwritten. Two areas with the same key: only the first remembers while
it is mounted, and development builds warn. An area opened before its content has arrived goes to the saved place as
soon as there is room for it, however late. The wait ends when the reader scrolls, or opens or closes something in
the area with a press; and, once 1.5 seconds have passed, when a new page opens or the address changes
(at once in browsers without the Navigation API). A script that wants a J3ScrollArea at the top ends the wait with `toTop()`. An area that already shows its place doesn't
wait again unless the app sets `refreshing` while replacing its content in place: then the saved place stays until the refreshed content returns, and ends at once if the reader scrolls, or opens or closes something in the area with a press, or if `toTop()` runs, a new page opens (with or without the Navigation API), or the address changes in the same entry. Without `refreshing`, when content goes and comes back, the place it then shows is the saved one. J3MessageList looks for its saved message until the reader scrolls, and follows new
messages at the end. The saved place is kept for the next visit, unless the reader scrolls; then the new
place is saved. A pane that opens too short to reach the saved place doesn't overwrite it. On the docs site, Back
to top goes to the top and moves focus to the page title, and every page ends at its footer.

**Why:** people expect the browser's own scroll behaviour, kept.

**Do / Don't:** Do give each area its own `scrollKey`. Don't use localStorage for positions.

**Check:** `browser/scroll-memory.spec.mjs`, `browser/scroll-memory-limit.spec.mjs`, `browser/scroll-memory-late.spec.mjs`, `browser/scroll-memory-refresh.spec.mjs`.
