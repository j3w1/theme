# Links, buttons and copy

## link.text

**Rule:** Text links in running text are #f73f35 with an underline exactly one screen pixel thick
(`--link-underline-width`, from `--hair`), #f73f35 at 60 % at rest, offset 0.24em, painted by border or
gradient, never `text-decoration`. Hover and focus change only the underline to full red; never thicker, no
shift. No arrow slides in on hover. The underline never extends past the text: links in grid or flex cells
size to their text, and wrapped links underline each line. A wrapped line holding a link keeps the paragraph's
line height. Navigation links (sidebar, "On this page") are plain rose without an underline, light when
current or hovered.

**Why:** a hairline underline is the quietest clear link mark.

**Do / Don't:** Do fit a link to its text in a grid. Don't stretch the underline across a cell.

**Check:** `browser/link.spec.mjs`, `ui/link.test.ts`.

## link.icons

**Rule:** External links (leave the site or open a new tab) get a plain thin ↗ (no box) drawn at 70 % inside a
1em box, slightly raised, in the label's colour and state, never underlined, added automatically; the
accessible name adds "(opens in new tab)" when the link holds plain text, ordinary inline elements or an image
with alt text. Other links, and links named by `aria-labelledby`, are read as written; put the words in
`aria-label` there. Context-changing actions (Open in Playground, View all, Next) end in → that nudges 2 px on
hover with `--motion-fast`; back actions put ← first. Icon gap in links (`--link-icon-gap`): 0.25em from the
last letter to the icon's visible ink (same before a leading icon), icon box 1em trimmed to its ink, current
colour, centred; the underline stops at the text. Links in a row are 16 px apart.

**Why:** one gap and one arrow set make every link read the same.

**Do / Don't:** Do let J3Link add ↗. Don't type a space before an icon.

**Check:** `browser/link.spec.mjs`, `ui/link.test.ts`, `browser/skip-breadcrumbs.spec.mjs`.

## button.levels

**Rule:** Three levels kit-wide: primary = deep red #7d1310 fill with a 1 px #e53935 frame and a #ffa2a7
label; secondary = quiet outline (#482b2b frame, #ffa2a7 text, black; rose text when it shares a line with
other controls); tertiary = text button at the same height. Buttons are 24 px with 8 px side padding and 11.5
px labels. Paired actions share one height. Anything drawn as a button (fill or frame) is a button: button
style only, no underline, no arrow; it keeps ↗ at the button icon gap when it leaves the site. Buttons and
chips put 8 px between an icon and the label (`--control-icon-gap`). Danger buttons are #f07178 text on black.

**Why:** one look per level stops buttons and links blurring.

**Do / Don't:** Do give a bordered link the button look. Don't underline a button.

**Check:** `browser/button.spec.mjs`.

## button.states

**Rule:** Busy: the label is hidden at the same width, one 12 px spinner arc in the text colour, clicks
ignored. J3Switch turns a ring in its thumb instead (#2a1414 with one light side). Disabled: 38 % opacity, no
fill or hover, 1 px #2a1a1a border, not-allowed cursor; `aria-disabled` looks and behaves the same; a
stepper's − or + fades at its limit. Icon buttons: 20 px icons in ≥ 36 px targets for primary actions, 18–20
px icons in 32 px targets inside fields.

**Why:** states must not change the button's footprint.

**Do / Don't:** Do keep the width while busy. Don't append "…".

**Check:** `browser/button.spec.mjs`, `browser/icon-button.spec.mjs`, `browser/switch.spec.mjs`.

## button.groups

**Rule:** Grouped controls (J3Segmented, J3ButtonGroup, toggle groups, split and menu buttons, filter chips,
pagination, toolbars, fields with an action button, number-field segments, date ranges): soft-red outer frame
#6a1c1a, one shared 1 px border at every join, outer corners only. Inner dividers are slight red hairlines
inset to about 76 % of the height (a 12 %–88 % gradient); a divider belongs to the gap and shows only when
both neighbours rest unfilled, so any filled segment (primary, danger, selected, hover, pressed) hides the
dividers on both sides. Inside a group only the group draws a frame; the keyboard ring sits above neighbours.
A primary or danger split button fills both halves with #c81a1a, split by a 1 px #7d1310 seam; its menu hangs
from the whole button and closes when focus leaves it. An icon in a labelled grouped button is at most 16 px.
Separate actions sit 8 px apart and never seam-join; when space runs out they wrap, except a long joined row,
which scrolls inside its own frame and stays reachable by keyboard.

**Why:** a divider next to a fill looks like a crack.

**Do / Don't:** Do hide dividers beside a fill. Don't draw a segment's own border inside a group.

**Check:** `browser/segmented.spec.mjs`, `browser/split-button.spec.mjs`,
`browser/pagination-toolbar.spec.mjs`.

## button.selected

**Rule:** On/off and selected states use one layer: off = black, 1 px #482b2b frame, rose text; on = the whole
control fills wine #420f0c with its frame the same wine and #f4eeee text at 700; never an inner frame, inset
thumb, check mark or reserved check slot. In groups the fill reaches the group frame edge; labels are centred
and reserve their bold width; single-select selection slides with `--motion-regular` (140 ms). Hover on an
unselected segment: #140808 lift with #ffa2a7 text; hover on the selected one deepens the fill to #4a1614,
press to #3a1110. Primary buttons in a group keep their fill. Segmented controls rebalance their rows on
resize.

**Why:** a single fill reads as "on" at a glance.

**Do / Don't:** Do fill the whole segment. Don't draw a frame inside the fill.

**Check:** `browser/segmented.spec.mjs`, `browser/toggle-button.spec.mjs`.

## copy.inline

**Rule:** Inline code is one compact chip: about 12.6 px, #ffa2a7 text, padding 0.1em 0.3em, 2 px corners,
sized to its text, padding kept when wrapped, breaking only after / . _ -; background #070303 and a 1 px
#3d1412 inset frame that takes no space, #6a1c1a on hover and focus. Kinds: value and path/command (copies),
colour token (swatch + name, copies the token), key (J3Kbd), link (no fill or frame, link style, opens, does
not copy). A single click or tap copies (Enter or Space from the keyboard); a drag still selects. Feedback is
a small "Copied ✓" popup ("Copy failed ✕" on failure): 11 px #f4eeee on black, hairline frame, 2 px corners,
no tail, 6 px above the clicked line centred on the pointer, kept inside the viewport (flips below when there
is no room), in the top layer, hidden on scroll, `--motion-fast` fade with a 4 px rise, held 1.2 s, one at a
time, the same words once for screen readers. The chip itself never changes size or colour.

**Why:** copying a value should be one click with clear, quiet feedback.

**Do / Don't:** Do copy on click. Don't flash the chip green.

**Check:** `browser/code.spec.mjs`.

## copy.button

**Rule:** Copy buttons with an icon (J3CopyButton, code blocks, swatches, fields): the icon turns into a green
✓ for 1.2 s, or a red ✕ on failure; no tooltip, popup, toast or text; screen readers hear "Copied" or "Copy
failed". Labelled copy buttons keep their label and only the icon turns. One copy action per value: either the
value copies on click (an inline chip, no button) or it has a copy button (a one-line copy field with the icon
inside its right end), never both.

**Why:** two copy actions for one value are redundant.

**Do / Don't:** Do render a command as a copy field. Don't add a copy button beside a copyable chip.

**Check:** `browser/copy-button.spec.mjs`.
