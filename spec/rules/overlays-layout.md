# Overlays, keys and splitter

## overlay.look

**Rule:** Overlays come in two kinds. Anchored popups (popover, menu, select list, tooltip, hover card) are
placed next to their trigger and flip or shift only to stay on screen. Viewport overlays (dialog, drawer,
command palette, toast) are placed by the viewport. All have a black surface, one 1 px #c81a1a frame, no
shadow or glow; modal ones dim the page. Header 40 px with the title at 13 px bold #f4eeee on the left and
close as a 24 px rose icon button; the title line per `line.title`; footer actions on the right, 8 px apart,
only the primary filled; the footer is at least 40 px tall, and buttons that stack keep 8 px above and below.
Dialogs are 400, 560 or 720 px wide (less 28 px margin on narrow screens), at most 85dvh tall (the visible
viewport on phones); Esc closes, focus is trapped and returned to the opener. Drawers are 320 px (480 px for
the medium and large sizes) from the end side, a bottom sheet on phones. Popover padding 8 px, at most 320 px
wide (option lists: see `field.pickers`). Tooltip: 12 px / 16 px #f4eeee, padding 4 px 8 px, no arrow, at most
320 px wide (less the viewport margins), 8 px from its trigger, never holds buttons or links. Toast: a status
glyph, no stripe.

**Why:** one overlay family with one frame and one header.

**Do / Don't:** Do anchor popups to the trigger. Don't add a drop shadow.

**Check:** `browser/dialog-drawer.spec.mjs`, `browser/popover.spec.mjs`, `browser/tooltip.spec.mjs`,
`browser/overlay-frame.spec.mjs`.

## overlay.hovercard

**Rule:** J3HoverCard opens after 300 ms hover, on focus, or on tap, and stays open while the pointer or the
focus is inside it; on touch it stays open until dismissed (outside tap, Close, Escape, another card) and
becomes a bottom sheet on phones. Token, component and icon cards show code values as one-line copy fields
with one copy each. Long content scrolls inside the card.

**Why:** a card that vanishes after a tap is unusable.

**Do / Don't:** Do keep it open after a tap. Don't close it on a timer.

**Check:** `browser/hovercard.spec.mjs`.

## overlay.match-highlight

**Rule:** Every filtered list (selects, comboboxes, palette, docs search, icon picker, chat search, tree and
table filters) shows matched characters in #f4eeee at 700 inside rose text, no background, case- and
accent-insensitive, for every query word. Find-in-text in documents and code keeps the gold highlight.

**Why:** people scan for what they typed.

**Do / Don't:** Do bold the match. Don't add a background block.

**Check:** `browser/select.spec.mjs`, `browser/command-palette.spec.mjs`, review.

## text.keycaps

**Rule:** J3Kbd is one minimal black key everywhere, hints included: 20 px tall, 3 px corners, #000 face, 1 px
#482b2b frame, rose legend at 11 px, no glow at rest. Pressed: the legend lights red (#ff4a3d) with a glow on
the text and a faint red glare of about 2 px around the key, whose edge turns #801f1a, changing with
`--motion-fast`; colour change only under reduced motion. `variant="lit"` is the opt-in showcase look.

**Why:** keys appear in many places and must stay quiet.

**Do / Don't:** Do use one J3Kbd per key. Don't write "Ctrl+K" as plain text.

**Check:** `browser/text.spec.mjs`, review.

## layout.splitter

**Rule:** J3Splitter: a red grip (three 4 px #e53935 dots) on the divider at rest, brighter and 2 px on hover
and drag; a keyboard handle (arrow keys move it, Home/End to the limits); Escape during a drag restores the
start position.

**Why:** a resize handle must be found without hunting.

**Do / Don't:** Do support arrow keys. Don't hide the grip.

**Check:** `browser/splitter.spec.mjs`.
