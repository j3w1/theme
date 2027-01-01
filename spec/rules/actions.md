# Links, buttons and copy

## link.text

**Rule:** Text links in running text are #f73f35 with an underline exactly one screen pixel thick
(`--link-underline-width`, from `--hair`), #f73f35 at 60 % at rest, offset about 0.24em, painted by border or
gradient instead of `text-decoration` (which stays in terminal output and in forced colours). Hover and focus
turn the underline full red, never thicker, no shift; keyboard focus adds the ring. No arrow slides in on
hover. The underline never extends past the text: links in grid or flex cells size to their text, and wrapped
links underline each line. A wrapped line holding a link keeps the paragraph's line height. Navigation links
(sidebar, "On this page") are plain rose without an underline, light when current or hovered.

**Why:** a hairline underline is the quietest clear link mark.

**Do / Don't:** Do fit a link to its text in a grid. Don't stretch the underline across a cell.

**Check:** `browser/link.spec.mjs`, `ui/link.test.ts`.

## link.icons

**Rule:** External text links and menu rows (J3Link, J3Prose, J3Menu, J3SidebarNav, breadcrumbs
and page actions; they leave the site or open a new tab) get a plain thin ↗ (no box) drawn at 70 % inside a 1em box,
slightly raised in J3Link and page actions, in the label's colour and state, never underlined, added
automatically. J3Link, J3Menu and J3SidebarNav always tell screen readers that the link opens in a new tab.
J3Prose does the same for Markdown links, for slotted links that hold only text and for links with an
`aria-label`; its other links, and links named by `aria-labelledby`, are read as written, so put the words in
the name you give them. A J3Ledger evidence link gets the ↗ and the spoken text only when the app does not listen to `evidence`; with a
listener a plain click stays on the page. "Open in Playground" on the example frame ends in →, which nudges 2 px on hover with
`--motion-fast`. Icon gap in links (`--link-icon-gap`): 0.25em from the last letter to the icon's visible ink,
icon box 1em trimmed to its ink, current colour, centred; the underline stops at the text. Put a leading icon beside
J3Link, not in its slot, or the underline runs under it. Links side by side in a row of a page sit 16 px apart.

**Why:** one gap and one arrow set make every link read the same.

**Do / Don't:** Do let J3Link add ↗. Don't type a space before an icon.

**Check:** `browser/link.spec.mjs`, `ui/link.test.ts`, `browser/prose.spec.mjs`,
`browser/example-frame.spec.mjs`, `browser/menu.spec.mjs`,
`browser/sidebar-nav.spec.mjs`, `browser/ledger-reconcile.spec.mjs`, `ui/ledger.test.ts`.

## button.levels

**Rule:** Three levels kit-wide: primary = deep red #7d1310 fill with a 1 px #e53935 frame and a #ffa2a7
label; secondary = quiet outline (#482b2b frame, #ffa2a7 text, black; rose text when it shares a line with
other controls); tertiary = text button at the same height. Buttons are usually 24 px with 8 px side padding
and 11.5 px labels. Paired actions share one height. Anything drawn as a button (fill or frame) is a button:
button style only, no underline, no →; it keeps ↗ when it leaves the site. Buttons and chips usually put 8 px
between an icon and the label (`--control-icon-gap`); toolbar items and removable chips use 4 px. Danger
buttons are #f07178 text on black; the confirm dialog fills its destructive button.

**Why:** one look per level stops buttons and links blurring.

**Do / Don't:** Do give a bordered link the button look. Don't underline a button.

**Check:** `browser/button.spec.mjs`.

## button.states

**Rule:** Busy: the label is hidden at the same width, one 12 px spinner arc turns in its place, clicks
ignored. J3Switch turns a ring in its thumb instead (#2a1414 with one light side). Disabled: 38 % opacity, no
hover, no fill (a selected segment or toolbar item keeps a faded one), 1 px #2a1a1a border, not-allowed
cursor; `aria-disabled` looks and behaves the same; a stepper's − or + fades at its limit. Icon buttons: 20 px
icons in 36 px targets for primary actions, usually 18 px icons in 32 px targets otherwise, 14 px icons in 20
px targets in code headers.

**Why:** states must not change the button's footprint.

**Do / Don't:** Do keep the width while busy. Don't append "…".

**Check:** `browser/button.spec.mjs`, `browser/icon-button.spec.mjs`, `browser/switch.spec.mjs`.

## button.groups

**Rule:** Joined controls (J3Segmented, J3ButtonGroup, split buttons, pagination, number fields, toggle
toolbars) share one 1 px border at every join and keep only their outer corners. J3Segmented, J3ButtonGroup
and toggle toolbars have the soft-red frame #6a1c1a; pagination and fields use the field border #986f72. Inner
dividers are slight red hairlines, 60 % of the height; a divider belongs to the gap and shows only when both
neighbours rest unfilled, so any filled segment (primary, selected, hover, pressed), and any danger button,
hides the dividers on both sides. Inside a group only the group draws a frame; the keyboard ring sits above
neighbours. A primary split button fills both halves with #c81a1a, split by a 1 px #7d1310 seam; a danger one
with #7d1310 and a #420f0c seam. Its menu hangs from the whole button and closes when focus leaves it. An icon
in a labelled grouped button is at most 16 px. Separate actions usually sit 8 px apart and never seam-join;
when space runs out they wrap. J3Segmented wraps into balanced rows, or scrolls on touch; J3ButtonGroup
shortens its labels, then scrolls inside its frame and stays reachable by keyboard.

**Why:** a divider next to a fill looks like a crack.

**Do / Don't:** Do hide dividers beside a fill. Don't draw a segment's own border inside a group.

**Check:** `browser/segmented.spec.mjs`, `browser/split-button.spec.mjs`,
`browser/pagination-toolbar.spec.mjs`.

## button.selected

**Rule:** On/off and selected states use one layer in J3ToggleButton, J3Segmented, J3ButtonGroup and toggle
toolbars: off = black with quiet text; on = the whole control fills wine #420f0c with its frame the same wine
and #f4eeee text at 700; never an inner frame, inset thumb, check mark or reserved check slot. Danger toggles,
standalone primary toggles and a pressed J3IconButton have their own fill. In groups the fill reaches the
group frame edge; labels are centred, and J3Segmented and the toggles in J3ButtonGroup reserve their bold
width; the selection of J3Segmented slides with `--motion-regular` (140 ms). Hover on an unselected segment:
#140808 lift with #ffa2a7 text; hover on the selected one deepens the fill to #4a1614, press to #3a1110.
Primary buttons in a group keep their fill. Segmented controls rebalance their rows on resize.

**Why:** a single fill reads as "on" at a glance.

**Do / Don't:** Do fill the whole segment. Don't draw a frame inside the fill.

**Check:** `browser/segmented.spec.mjs`, `browser/toggle-button.spec.mjs`.

## copy.inline

**Rule:** Inline code is one compact chip: about 12.6 px, #ffa2a7 text, padding 0.1em 0.3em, 2 px corners,
sized to its text, padding kept when wrapped, a long path breaking after / . _ - first; background #000000 (D-103) and
a 1 px #3d1412 inset frame that takes no space, #6a1c1a on hover; keyboard focus shows the red ring instead.
Kinds: value and path/command (copies), key (J3Kbd), link (no fill or frame, link style, opens, does not
copy). A single click or tap copies (Enter or Space from the keyboard); a drag still selects. Feedback is a
small "Copied ✓" popup ("Copy failed ✕" on failure): 11 px #f4eeee on black, hairline frame, 2 px corners, no
tail, 6 px above the clicked line centred on the pointer, kept inside the viewport (flips below when there is
no room), in the top layer, hidden on scroll, `--motion-fast` fade with a 4 px rise, held 1.2 s, one at a
time, the same words once for screen readers. The chip itself never changes size or colour.

**Why:** copying a value should be one click with clear, quiet feedback.

**Do / Don't:** Do copy on click. Don't flash the chip green.

**Check:** `browser/code.spec.mjs`.

## copy.button

**Rule:** Copy buttons with an icon (J3CopyButton, code blocks, swatches, fields): the icon turns into a green
✓ for 1.2 s, or a red ✕ on failure; no tooltip, popup, toast or text; screen readers hear "Copied" or "Copy
failed". Labelled copy buttons keep the words of their label; the icon turns green, and the label with it
except in J3PageActions. One copy action per value: either the value copies on click (an inline chip, no
button) or it has a copy button (a one-line copy field with the icon inside its right end), never both.

**Why:** two copy actions for one value are redundant.

**Do / Don't:** Do render a command as a copy field. Don't add a copy button beside a copyable chip.

**Check:** `browser/copy-button.spec.mjs`.
