# Overlays, keys and splitter

## overlay.look

**Rule:** Overlays come in two kinds. Anchored popups (popover, menu, select list, tooltip, hover card) are
placed next to their trigger and flip or shift only to stay on screen; on touch the popover, menu, select list
and hover card become bottom sheets. Viewport overlays (dialog, drawer, command palette) are placed by the
viewport; a toast sits where the app draws its list. The surface is black (a toast has a faint tint of its
status hue), without shadow or glow; modal ones dim the page. The usual frame is one 1 px #c81a1a line; the
hover card uses the focus red (the usual line as a sheet), the calendar and a start-side drawer the quiet
#482b2b, a toast its status hue, and full-screen layers on phones have none. Dialog header at least 40 px with
the title at 13 px bold #f4eeee on the left and close as a 32 px icon button; the title line per `line.title`;
footer actions on the right, 8 px apart, only the primary or destructive one filled; the footer is at least 40
px tall. Dialogs are 400, 560 or 720 px wide (less 28 px margin on narrow screens), at most 85dvh tall (the
visible viewport on phones; form dialogs fill a phone screen); Esc closes unless the dialog is persistent or
busy, focus is trapped and returned to the opener. Drawers are 320 px (480 px for the medium and large sizes);
from the end side they become a bottom sheet on phones. Popover padding 8 px, at most 320 px wide or as wide
as its trigger (option lists: see `field.pickers`). Tooltip: 12 px / 16 px #f4eeee, padding 4 px 8 px, no
arrow, at most 320 px wide (less the viewport margins), 8 px from its trigger (more on touch), never holds
buttons or links. Toast: a status glyph, or a ring while busy, no stripe.

**Why:** one overlay family with one frame and one header.

**Do / Don't:** Do anchor popups to the trigger. Don't add a drop shadow.

**Check:** `browser/dialog-drawer.spec.mjs`, `browser/popover.spec.mjs`, `browser/tooltip.spec.mjs`,
`browser/overlay-frame.spec.mjs`.

## overlay.dock-panel

**Rule:** J3DockPanel is the non-modal docked side panel on true-black `#000000` canvas with zero margin, zero
shadow and square corners. In docked mode (`>= 1024` px) it renders in normal document flow (`role="complementary"`)
beside page content so the content shrinks beside it, separated only by a quiet 1 px `#2a1a1a` (`color.v5.divider`)
hairline on its inner edge. On narrower viewports it switches to `content-fill` (600-1023 px right, covering the
content area beside `railOffset`) or `fullscreen` (`< 600` px, or `< 1024` px left) with zero margin,
`role="dialog"`, `aria-modal="true"` and a Back button. Opening moves focus to the panel; Escape closes (unless
`persistent` or an inner popup/modal handles it first) and returns focus to the opener. Docked panels never repeat
the rail's buttons.

**Why:** inspectors and detail panes sit cleanly beside the workspace instead of floating over it with margins.

**Do / Don't:** Do place J3DockPanel in the workspace grid beside main content. Don't repeat rail buttons inside it.

**Check:** `browser/nav-rail-dock-panel.spec.mjs`, `ui/dock-panel.test.ts`.

## overlay.sheet-drilldown

**Rule:** Multi-choice filter and view options on phones open in one flush, true-black bottom sheet with `Reset` (only
when changed), a title, and `Done`. Tapping an option with sub-choices slides inside the same sheet with a Back button,
plus a search box when there are five or more choices. Mark the active choice with a soft wine fill (`#420f0c`) and
white bold text (`#f4eeee`), never a checkmark or bright inner frame.

**Why:** one sheet with in-place drill-down avoids stacked popups and crowded filter rows on narrow screens.

**Do / Don't:** Do keep all filter choices inside one sheet on phones. Don't stack a second sheet over the first or draw trailing checkmarks.

**Check:** `browser/filter-sheet.spec.mjs`, `ui/tables.test.ts`.

## overlay.hovercard

**Rule:** J3HoverCard opens after 300 ms hover, on focus, or on tap, and stays open while the pointer or the
focus is inside it; on touch it stays open until dismissed (outside tap, Close, Escape, another card, a
followed link) and becomes a bottom sheet. On the docs site, token, component and icon cards show code values
as one-line copy fields with one copy each. Long content scrolls inside the card.

**Why:** a card that vanishes after a tap is unusable.

**Do / Don't:** Do keep it open after a tap. Don't close it on a timer.

**Check:** `browser/hovercard.spec.mjs`.

## overlay.match-highlight

**Rule:** Filtered lists (J3Select, J3Multiselect, J3TagInput, the command palette, docs search, menus, chat
search, tree and table filters) show matched characters in #f4eeee at 700 inside rose text (a chosen or active
option is light throughout), no background, case- and accent-insensitive, for every query word. Find in
J3TextViewer and J3LogViewer marks its matches the same way; J3TextViewer also tints the matching line.

**Why:** people scan for what they typed.

**Do / Don't:** Do bold the match. Don't add a background block.

**Check:** `browser/select.spec.mjs`, `browser/command-palette.spec.mjs`, review.

## text.keycaps

**Rule:** J3Kbd is one minimal black key, hints included: 20 px tall (16 px in menus and palette rows), 3 px
corners, #000 face, 1 px #482b2b frame, rose legend at 11 px, no glow at rest. Pressed: the legend lights red
(#ff4a3d) with a glow on the text, the frame turns #c81a1a with a faint red glare of about 2 px around it, and
the key sinks 1 px, changing with `--motion-fast`; under reduced motion only the colours change.
`variant="lit"` is the opt-in showcase look: a #050303 face, a bold backlit red legend at 12 px, a red rim and
a soft red glow under the key.

**Why:** keys appear in many places and must stay quiet.

**Do / Don't:** Do use one J3Kbd per key in menus and shortcut lists. Don't write "Ctrl+K" as plain text.

**Check:** `browser/display.spec.mjs`, `browser/shortcuts-dialog.spec.mjs`, review.

## layout.splitter

**Rule:** J3Splitter: one thin quiet 1 px `#482b2b` (`color.v5.line`) vertical line at rest (no red dots),
brightening to 1 px `#986f72` (`color.v5.edge`) on hover, and turning 2 px accent red (`#f73f35`) only while
dragged (D-106); keyboard focus ring stays 1 px `#e53935` 2 px outside; a keyboard handle (arrow keys move it,
Home/End to the limits); Escape during a drag restores the start position. With `stack` the panes sit under
each other on phones, without a divider.

**Why:** a pane divider stays quiet at rest and turns red only while actively dragged.

**Do / Don't:** Do support arrow keys and keep the divider quiet at rest. Don't draw a bright red line or red dots at rest.

**Check:** `browser/splitter.spec.mjs`.
