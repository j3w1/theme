import postcss from "postcss";
import valueParser from "postcss-value-parser";
import { z } from "zod";
import { uiContractSchema } from "../../schemas/ui-contract.mjs";
import { UI_RULES } from "./ui-rules.mjs";
import ui from "../../packages/ui/package.json" with { type: "json" };
import { buttonMetadata } from "../../packages/ui/src/metadata/button.ts";
import { iconMetadata } from "../../packages/ui/src/metadata/icon.ts";
import { kbdMetadata, matchMetadata, statusMetadata } from "../../packages/ui/src/metadata/display.ts";
import { clusterMetadata, gridMetadata, stackMetadata } from "../../packages/ui/src/metadata/layout.ts";
import { providerMetadata } from "../../packages/ui/src/metadata/provider.ts";
import { scrollAreaMetadata } from "../../packages/ui/src/metadata/scroll-area.ts";
import { thumbnailMetadata } from "../../packages/ui/src/metadata/thumbnail.ts";
import { tooltipMetadata } from "../../packages/ui/src/metadata/tooltip.ts";
import { popoverMetadata } from "../../packages/ui/src/metadata/popover.ts";
import { virtualListMetadata } from "../../packages/ui/src/metadata/virtual-list.ts";
import { focusRings } from "../../packages/ui/src/metadata/focus.ts";
// C1 components: metadata imports (C1 coordinator).
import { fieldMetadata, fieldsetMetadata } from "../../packages/ui/src/metadata/field.ts";
import { textareaMetadata, textFieldMetadata } from "../../packages/ui/src/metadata/text-field.ts";
import { numberFieldMetadata } from "../../packages/ui/src/metadata/number-field.ts";
import { searchFieldMetadata } from "../../packages/ui/src/metadata/search-field.ts";
// C2 components: metadata imports (C2 coordinator).
import { relativeTimeMetadata, textMetadata } from "../../packages/ui/src/metadata/text.ts";
import { pruneOrphans, readJson, readText, stableJson, writeOrCheck } from "./fs.mjs";

const layoutKeyboard = "The layout adds no tab stop. Its children keep their own keyboard behavior and source order.";
const records = [
  {
    name: "J3ScrollArea", ...scrollAreaMetadata,
    keyboard: "When the content overflows, the viewport is one tab stop; arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The custom bar is pointer-only and hidden from assistive technology.",
    accessibility: "Give a label to expose the viewport as a named region. Without one it has no role. On keyboard focus the scrolling viewport draws a 1 px focus-red ring 3 px inside its edge, never after a mouse press. The 12 px gutter shows a 4 px indicator while the pointer or keyboard focus is inside and while scrolling, then fades after 1 s idle; using the gutter widens it to 8 px with arrows (none under 160 px). On touch the indicator shows only while scrolling and the thumb target is at least 44 px. Forced colours use the system scrollbar. Only an area with a scrollKey remembers its position: it is kept per history entry under exactly that key and restored on Back, Forward and reload, also when content arrives up to 1.5 s later (restore, default on). A label never makes an area remember, so give every area that should keep its place (a sidebar, a table of contents, a code block) its own scrollKey. Each scrollKey must be unique among mounted areas, and a kept-alive inactive area counts as mounted: while one area holds a key, a later area with the same key waits and remembers nothing until the first unmounts or changes its scrollKey, then takes the key; development builds warn about an area still waiting once an update is done. Keys may move between areas in one update, as in a list rendered by index: each area then shows the position stored for its new key. Changing scrollKey shows the position stored for the new key. An area kept alive shows its position again when reactivated, and an area that stays mounted across a navigation shows on Back and Forward what it showed in each entry. History writes share one budget of at most 80 in any 30 s, below the strictest browser limit, so the app's own navigation always has room; a position still waiting for the budget is written as the page is left, which may add one write per leave. Page areas never contain overscroll, so the page keeps scrolling at their edges; on touch, a swipe that latches to an area resting on its edge is handed on to the page after 24 px. It is deliberately not handed on where the touch-action forbids panning, the app cancels the swipe, the swipe starts on a nested scroller, or it is mostly sideways, and never on a page locked with overflow hidden or clip on html or body, which includes app shells whose body scrolls. For an element that scrolls itself (a code block, a table wrapper, a list), use v-j3-scroll instead of wrapping it: the directive draws the same bar over the element's padding box from an overlay placed as its next sibling, with no wrapper and no layout change, follows the element's own overflow for its axes, and hides the native bar only once it has mounted, so a page without JavaScript keeps the browser's bar. On platforms with classic scrollbars, hiding the native bar gives its width back to the content. The overlay is a sibling, so :last-child and + selectors on that parent see it; it is placed again after every patch of the element itself, before it shows and on every frame while shown, so it follows layout shifts, moves and ancestor scrolling, clipped to the ancestors between the element and its own containing block; while hidden it takes no pointer events, so an overlay left behind by a move that patches no element (a component whose root carries the directive, or a TransitionGroup leave) is inert until it shows. The overlay takes the element's kind of positioning, fixed for a fixed element, so an ancestor clips both or neither. It adds no tab stop or role; the browser makes a scroller keyboard-focusable on its own. Not for html or body: the page bar comes with the docs shell.",
  },
  {
    name: "J3Stack", ...stackMetadata,
    keyboard: layoutKeyboard,
    accessibility: "Arranges children in one column without adding a role or landmark. Reading and focus order follow the source. The gap defaults to v5.size.gap; gap and padding take pixels. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Cluster", ...clusterMetadata,
    keyboard: layoutKeyboard,
    accessibility: "Arranges children in a wrapping row without adding a role or landmark. Reading and focus order follow the source, never reversed. The gap defaults to v5.size.gap; gap and padding take pixels. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Grid", ...gridMetadata,
    keyboard: layoutKeyboard,
    accessibility: "Arranges children in equal columns without adding a role or landmark. Reading and focus order follow the source. Columns take a count (a number or a string of digits) or a grid template; a min above 0 makes as many columns of at least that many pixels as fit. Cells may shrink below their content width. The gap defaults to v5.size.gap; gap and padding take pixels. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Icon", ...iconMetadata,
    keyboard: "The decorative icon adds no tab stop. Put the accessible name on the control.",
    accessibility: "Pair symbols with visible text. The icon is hidden from assistive technology. Size follows density unless specified in pixels. The icon draws in currentColor: the element that holds it supplies the colour role, and brand adds only the j3-icon-brand class. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3Kbd", ...kbdMetadata,
    keyboard: "The key cap is not focusable and adds no tab stop. It only names a key; the shortcut itself belongs to the control or page.",
    accessibility: "Use one J3Kbd per key, never \"Ctrl+K\" as plain text; assistive technology reads the key's text. The quiet key is 20 px tall with 3 px corners, a black face, a 1 px line frame and its legend at 11 px in the mono face. pressed (or holding it down) lights the legend red with a glow on the text and a faint red glare of about 2 px around the key, and sinks it 1 px, changing with v5.motion-fast; under reduced motion only the colour changes. variant \"lit\" is the opt-in showcase key. The key is chrome, so selection is off unless selectable turns it on.",
  },
  {
    name: "J3Match", ...matchMetadata,
    keyboard: "The text adds no tab stop.",
    accessibility: "Marks the characters of text that match the query words with a mark element, in the heading colour and bold with no fill, so the match does not rely on colour alone. Each word matches across accents and case, in any order; a word of 3 or more letters that does not occur whole matches its letters in order. Whole characters are marked, so an accent is never split from its letter and, where the browser provides Intl.Segmenter, an emoji sequence is never split; final sigma matches sigma. An empty query, or one that matches nothing, shows the plain text. The text stays in reading order, with each marked part exposed as a mark. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Button", ...buttonMetadata,
    keyboard: "Tab to the button. Enter activates it on press and Space on release. A disabled button is skipped. A busy (loading) button keeps its tab stop and its focus, but Enter, Space and clicks do nothing, and a busy submit button does not submit its form. The ring shows on keyboard focus only, never after a mouse press: 1 px solid v5 focus red 2 px outside the button, or 1 px outside a primary button, whose frame turns transparent while the ring shows; under forced colours it is Highlight.",
    accessibility: "A native button: name the action with a verb in the default slot. An icon-only button (an icon and no default slot) needs aria-label, aria-labelledby or title; development builds warn when it has none. Levels follow v1.38: primary is a deep red fill (#7d1310) in a 1 px v5 active frame (#e53935) with a bright label in bold; secondary is a black fill in a 1 px v5 line frame with a bright label; tertiary has no fill or frame and a bright label; danger has no fill, a 1 px v5 active frame and a v5 danger label in bold. Every level is 24 px tall with 8 px sides, 11.5 px mono labels and square corners; colours change over v5.motion-fast. Under a hovering pointer, primary takes the v5 primary-hover fill and the others the v5 hover fill, and danger's label turns heading; a mouse press keeps that look, while Space held with the pointer away fills tertiary and danger with the v5 select fill. icon draws a 16 px J3Icon 8 px before the label in the v5 icon colour (danger and disabled buttons keep the label colour); the icon slot takes its place. Without a label the button is an 18 px icon in a 32 px square, or 20 px in 36 px for primary. disabled uses the native disabled state and aria-disabled: 38 % opacity, a 1 px v5 disabled border, no fill and a not-allowed cursor, unchanged under the pointer. loading sets aria-busy and aria-disabled, hides the label at the same width (the button keeps its label colour, primary's turns transparent, as v1.38; an element in the label is hidden by opacity, so a text or element label still names the button) and turns one 12 px arc in its middle once every v5.busy-turn (650 ms), in heading on primary, v5 active on secondary, the label colour on tertiary and v5 danger on danger; the arc stops under reduced motion. A busy button keeps its level's look under the pointer, on keyboard focus and when pressed, including the row look below and the v5 select fill of a tertiary or danger button held with Space. Announce the busy action's result yourself; the button does not speak. A button that shares a line with other controls (in a J3Cluster, a button group, a split button or a toolbar even when it wraps, or beside another control in any other parent) takes v1.38's row look once mounted: secondary and tertiary labels turn v5 text rose, heading on hover, keyboard focus and when pressed, selected, expanded or current (a touch press keeps the rose label, as v1.38), and icons on every level take the label colour; a standalone button keeps its bright label and heading icon. Each row container shares one ResizeObserver and one MutationObserver among its buttons, released with the last; server-rendered markup shows the standalone look until it hydrates, with no layout change. Not ported from v1.38: its mark slot (drawn before the icon), which no v1.38 specimen or rule draws, so it has no look to match. Selection follows the provider.",
  },
  {
    name: "J3VirtualList", ...virtualListMetadata,
    keyboard: "The list scrolls inside J3ScrollArea: when the rows overflow, its viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Rows add no tab stops of their own.",
    accessibility: "Draws only the visible rows plus the overscan on each side, each placed at its index times itemHeight (26 px by default). The rows form a list; each row is a listitem with aria-setsize and aria-posinset for its place in the whole list, so assistive technology reports the full count. The scroll region is named by label (default \"Rows\"); give each list its own. It is 240 px tall unless the height prop or your CSS sizes it (height: 100% inside a sized parent, a grid cell or a flex row, or flex: 1 in a column); before it can measure (on the server) the window assumes that height or 240 px. Rows are keyed by itemKey, else the item's id, else the index. Lists of 6 or more rows use zebra rows (v5 zebra on even rows); shorter lists separate rows with a v5 hairline, none after the last. An empty list shows the empty slot (default \"No items\") and no list role. Selection follows the provider and defaults to on for content. The component is not generic: items and the item slot's item are typed unknown, so cast the item to your row type inside the slot.",
  },
  {
    name: "J3Status", ...statusMetadata,
    keyboard: "The status adds no tab stop.",
    accessibility: "Shows one glyph and a word, never colour alone: the word is the default slot, else the label, else the state's word (Down for state down); a failed, fail, error or absent state labelled offline keeps that label but takes the failed glyph and tone. Each state has one glyph (a check only for ok and success); presence states (online, away, busy, offline, also set by those labels) show an 8 px presence dot told apart by shape (filled, half, bar, hollow ring) as their only glyph. The glyph is hidden from assistive technology. The glyph is 9 px at the chip's 11.5 px text (8 px at sm) and scales with the text. The chip is 16 px tall (14 px at size sm) on a 12 % tint of its tone, never truncated or wrapped; variants plain, tinted (default), boxed (a 1 px frame) and solid. live pulses the same glyph or dot with v5.motion-progress-slide and stops under reduced motion. A count is shown in the chip and read as its number only, formatted in the provider locale. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Provider", ...providerMetadata,
    keyboard: "The wrapper adds no tab stop. Its children keep their own keyboard behavior.",
    accessibility: "Set locale to the language of the content. Use reduced motion when needed. Omitted timeZone and icons inherit from the enclosing provider or app. Set the app selection default with `app.use(J3w1UI, { selectable: true })`. Use the provider for a subtree, v-j3-selectable for one element and useSelectable() for custom content. The plugin also registers v-j3-scroll, the J3ScrollArea bar on an element that scrolls itself. Editable fields remain selectable. In development, Vue skips its hydration attribute check on an element that uses v-j3-selectable, so check that element's server and client attributes yourself.",
  },
  {
    name: "J3Thumbnail", ...thumbnailMetadata,
    keyboard: "With an image the thumbnail is one button: Tab to it and press Enter or Space to open the image (the zoom event). A disabled thumbnail is skipped. The fallback box adds no tab stop.",
    accessibility: "The button is named \"Zoom \" and the alt text, else \"Zoom image\"; the image inside it has the alt text. It is 72 px wide at 4:3 with a 1 px v5 edge border, the image filling the box: fit cover (default) crops it, contain shows it whole. Hover turns the border v5 active red; keyboard focus shows the one 1 px solid v5 focus ring 2 px outside the edge, never after a mouse press; leave at least 3 px between thumbnails and from a clipping edge so the ring is never cut off. Disabled fades to v5.state.disabled-opacity with the v5 disabled border and the not-allowed cursor, and never emits zoom. When the image fails to load the thumbnail emits error and shows \"Preview unavailable\" until the src changes; state failed shows the same. Known limit, as in v1.38: a server-rendered image that fails before the page hydrates has already fired its error event, so it stays a button showing the broken image and emits no error. The fallback replaces the button, so if it had focus, focus returns to the page. Without a src it shows the empty text, else \"Name needed\". state loading shows the busy box with aria-busy and the text \"Loading preview\" until J3Skeleton is promoted. Fallback boxes are 100 px wide at 4:3 with 11 px muted centred text. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3Tooltip", ...tooltipMetadata,
    keyboard: "The tooltip adds no tab stop. Focusing the trigger shows it at once, and leaving or blurring the trigger hides it unless open holds it. While it is shown, Escape hides it wherever focus is, so a tip shown by hover can be dismissed too; that Escape is spent on the tip, so a popover or dialog under it stays open until the next one. Escape during the 500 ms hover delay cancels it without being spent. A tip that open holds shows again after Escape when its text changes.",
    accessibility: "Use the tooltip for an extra hint on a control whose name already makes sense, never as its only name, and never for buttons, links or other content people must reach; use a popover for that. While shown, the trigger (the first button, link, input or tabindex element in the slot, else the wrapper) is described by the tooltip through aria-describedby, which is removed again when it hides. Hover shows it after 500 ms; a mouse that leaves before then never shows it. On a touch screen a tap shows it, any press outside the trigger hides it unless open holds it, and the gap grows so the hint clears a 44 px touch target. It sits 8 px above the trigger, or below when it does not fit, centred on the trigger and kept 8 px inside the visible viewport; it hides when the trigger leaves the screen or neither side fits, and follows the trigger on scroll, resize and zoom. It is a black surface in a 1 px v5 control-red frame with v5 heading text at 12 / 16 px, 4 / 8 px padding, no arrow, no shadow and at most 320 px wide less the viewport margins. shortcut adds the key after the text as a J3Kbd. open holds it shown, so a control can change its one hint in place (for example \"Copied\"). It rises 4 px as it fades in over v5.motion-fast; under reduced motion it just appears. It opens in the top layer, so no clipping ancestor cuts it off, and it never takes the pointer, so the pointer cannot move onto it: keep the hint short enough to read without that. Its text is set at weight 400, upright, with no letter spacing or case change, whatever its trigger's text uses. When one page mounts several Vue apps, give each its own app.config.idPrefix so tooltip ids stay unique. Selection follows the provider.",
  },
  {
    name: "J3Popover", ...popoverMetadata,
    keyboard: "The default trigger is a button: Tab to it and press Enter or Space to open or close the panel. Opening moves focus to the first input, menu item or option in the panel, else its first button or link, else the panel itself. Tab moves through the panel natively. Escape closes the top open popover and returns focus to its trigger, as the close function the default slot receives does; a press outside the panel and the whole trigger closes it and leaves focus where the press put it, so a toggle that is not the trigger's first control still closes what it opened.",
    accessibility: "The default trigger is a J3Button showing the label and a chevron, with aria-expanded and aria-controls naming the panel; a trigger slot receives toggle and open and must set aria-expanded on its own control. The default trigger needs a label to have an accessible name; development builds warn when it has none. A trigger slot with no button, link, input or tabindex element anchors the panel to its first element. The panel has role group and is named by the label; its content scrolls inside a J3ScrollArea named by the label, else \"Details\". It opens in the top layer, so no clipping ancestor cuts it off. It is a black v5 canvas surface in one 1 px v5 control-red frame on all four sides, with v5 text, 8 px padding, square corners and no shadow, at least the trigger's width and at most 320 px less 6 px viewport margins. A trigger with a visible top border joins the panel: the panel overlaps its border by 1 px and the trigger takes the v5 control border while open; a frameless trigger opens 2 px clear. The panel aligns to the trigger's left edge, shifts to stay inside the visible viewport, opens below or flips above when below is too short and above has more room, and is never taller than the room on its side. It follows the trigger on scroll, resize, zoom and size changes and, while anchored, closes when the trigger leaves the screen or when the browser reports it wholly hidden by a scrolling or clipping ancestor, including a scroller inside an open shadow root, which it follows too; as a sheet it stays open when the page scrolls or an on-screen keyboard shrinks the viewport. Popovers nest: Escape and a press outside close only the top one. On a coarse pointer it is a bottom sheet over the v5 backdrop dim; a tap on the dim only closes the sheet and returns focus to its trigger: nothing on the page underneath gets the press, focus or click, however long the press is held, nor does a press that starts while the sheet fades out, even one held until the sheet has gone, or the second tap of a double tap, while presses on the sheet's own frame and padding stay in the sheet and a nested sheet's dim closes only that sheet. Known limit (#190): a mouse or pen double-click that lands within one frame of a finger lifting off a just-closed sheet loses its dblclick; it needs two pointers within one frame. Only a tap closes it: a drag, a cancelled touch or a long press that ends without a click leaves the sheet open, and a drag may scroll the page. An input in it is not focused on opening, so the on-screen keyboard does not cover it. Anchored, it rises 2 px as it fades in over v5.motion-fast and fades out with a 4 px move over v5.motion-regular; as a sheet it fades without moving; under reduced motion, or in a provider with motion reduce, it appears and goes at once. open (v-model:open) controls it; left unset, the popover keeps its own state. disabled disables the default trigger and closes the popover, emitting update:open false; an uncontrolled popover stays closed when re-enabled, while a bound open that its parent leaves true opens it again. A popover kept alive by KeepAlive closes when its page is hidden. The chevron is v5 rose at rest and when disabled, v5 bright on hover and v5 active while open, and under reduced motion it turns without a transition. Not yet ported from v1.38: the icon and count props, which wait for a J3Button icon and for J3Badge. Selection follows the provider.",
  },
  // C1 components (C1 coordinator).
  {
    name: "J3Field", ...fieldMetadata,
    keyboard: "The field adds no tab stop of its own; Tab reaches the control in its slot, which keeps its own keys. A disabled control is skipped. A press on the label focuses the control.",
    accessibility: "The label names the control through its for and the id the default slot passes (scope.id, from useId, so server and client renders match); a control named by aria-labelledby takes scope.labelId. The line under the control describes it: bind scope.describedBy to aria-describedby, scope.invalid to aria-invalid, scope.required to required and scope.disabled to disabled. An error replaces the help, marks the control invalid and is announced (role alert); its × glyph is hidden, so the description is the message alone. required adds a red * after the label, hidden from assistive technology, so the control's own required state is what is announced. With max, the label row shows count / max at its right, announced politely, in danger red above max. A field component nested in the slot reads the same wiring without the slot. The layout is v1.38's final computed cascade, measured in Chromium: a grid with 4 px between the label row, the control and the line under it, at most 240 px wide; the label row 18 px with the label in v5 muted at 13 px (v5.type.font-panel) / 18 px; the help in v5 muted at 11 px (v5.type.font-caption) / 16 px; the error in v5 danger at 13 / 18 px; the * in v5 active; the counter in v5 muted at 11 / 16 px with tabular figures. Disabled (by the prop or an enclosing disabled J3Fieldset) leaves the label and help in their colours and tells the control, which draws its own 38 % fade. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Fieldset", ...fieldsetMetadata,
    keyboard: "The fieldset adds no tab stop; Tab moves through its controls in source order. While disabled every control inside is disabled natively and skipped.",
    accessibility: "A native fieldset named by its legend, so assistive technology announces the group with each control. disabled disables every form control inside natively and tells each J3Field inside, so its slot's disabled is true. The look is v1.38's final computed cascade, measured in Chromium: a grid with 12 px between children, 12 px top and bottom and 14 px side padding, a 1 px v5 line frame on the v5 canvas, square corners; the legend in the top border at 12 px bold in v5 heading with 4 px either side; disabled turns the frame to the v5 disabled border and fades the legend to v5.state.disabled-opacity, while each control draws its own disabled look. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3TextField", ...textFieldMetadata,
    keyboard: "Tab reaches the input; a disabled field is skipped and a read-only one still takes focus. Typing edits the value and emits update:modelValue on every input; v-model modifiers such as .trim apply. With clearable and a value that can change, the next Tab stop is the clear ×, which empties the value and returns focus to the input on Enter, Space or a press. Escape leaves the draft intact, so an enclosing dialog can still close.",
    accessibility: "Inside a J3Field the field's label names the input through its for and the id the field gives (useId, so server and client renders match), the field's help or error line describes it, and the field's invalid, required and disabled reach the input; the text field then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. Every other attribute (name, autocomplete, inputmode, maxlength, an id when alone) goes to the native input, which keeps native typing, selection and autofill; type is text, email, url, tel, password or search. loading sets aria-busy on the box and shows the 12 px arc, a status named Checking; under reduced motion it stops turning. The clear × is named Clear and the label: alone its own label, inside a J3Field the field's label (aria-labelledby). One control per J3Field is the supported use; every field control inside a J3Field takes its wiring. The look is v1.38's final computed cascade measured in Chromium (field.look): a grid with 4 px between the label and the box, the label in v5 muted at 11.5 px (v5.type.font-ui) / 18 px; the box 24 px tall (v5.size.control-height), a 1 px v5 edge frame on the v5 canvas, 8 px before the value and 6 px after, the value in v5 heading at 11.5 px in tabular figures, the placeholder in v5 muted. Hover turns the frame v5 control red, never a fill, except while read-only, invalid or disabled; any focus, keyboard or pointer, turns it v5 active red and draws no outline; invalid keeps it v5 active. Read-only shows the value in v5 muted. Disabled draws the v5 disabled-border frame on no fill at v5.state.disabled-opacity with the not-allowed cursor, and hover changes nothing. With clearable the box is at least 34 px and the clear × fills the 32 px trailing cell, a v5 icon glyph of 18 px with the v5 hover fill on hover, the v5 select fill while pressed, and a 1 px v5 focus ring 1 px inside on keyboard focus. Prefix and suffix sit outside the editable text, 8 px either side. Not ported here: v1.38's search and count props, which belong to J3SearchField. Selection follows the provider and defaults to on for content; the value stays selectable.",
  },
  {
    name: "J3Textarea", ...textareaMetadata,
    keyboard: "Tab reaches the textarea; a disabled one is skipped and a read-only one still takes focus. Enter inserts a line; Control or Command plus Enter emits submit with the value (not while an input method is composing). Typing emits update:modelValue on every input.",
    accessibility: "Inside a J3Field the field's label names the textarea, its help or error line describes it, and its invalid, required and disabled reach the textarea, which then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. Every other attribute goes to the native textarea. The look is v1.38's final computed cascade measured in Chromium (field.look): a grid with 4 px between the label and the box, the label in v5 bright at 11.5 px (v5.type.font-ui) with v5.type.leading-ui; a 1 px v5 edge frame on the v5 canvas around exactly rows lines (rows × 18 px + 8 px, default 3, so 62 px) of 12 / 18 px text in v5 heading, 4 px above and below, 8 px before and 16 px after. Text wraps; longer text scrolls inside under the kit's own bar (v-j3-scroll), never a native bar or a resize grip, and the textarea stays the only tab stop. There is no hover change; any focus turns the frame v5 active red with no outline; invalid keeps it v5 active. Read-only shows the text in v5 muted on no fill. Disabled fades the box to v5.state.disabled-opacity, keeps its frame and shows the not-allowed cursor. The placeholder is v5 muted. maxLength limits the characters natively; lang sets the text's language. Not in v1.38 and not here: auto-grow. Selection follows the provider and defaults to on for content; the text stays selectable.",
  },
  {
    name: "J3NumberField", ...numberFieldMetadata,
    keyboard: "Tab reaches the input; the − and + buttons sit outside the tab order, and a disabled field is skipped. Up and Down Arrow move one step, with Shift ten; Page Up and Page Down move ten steps; Home goes to min and End to the highest step within max. Steps start at min and may be fractional. If a JavaScript number cannot represent the exact last step, End can leave the value unchanged and Increase can stay disabled below the limit (see #326, step grid precision). From an off-grid model, the first step reaches the next grid point in the requested direction. Only values on the grid within the bounds emit update:modelValue. While the editable field has focus, each vertical wheel event takes one step up or down and prevents scrolling. Horizontal scrolling, including sideways motion with slight vertical drift and Shift+wheel, passes through. Ctrl+wheel, pinch and the wheel without focus also pass through. Typing edits a local draft with comma grouping. An invalid draft blocks native form submission and keeps its text. Enter or leaving the field shows the range message. Read-only takes focus and blocks edits and stepping.",
    accessibility: "The text input uses inputmode numeric (decimal for a fractional min or step) and role spinbutton, with aria-valuemin, aria-valuemax and aria-valuenow, and aria-valuetext set to the draft while it is not a valid value. Inside a J3Field the field's label names it through its for and the id the field gives (useId, so server and client renders match), the field's help or error line describes it, and the field's invalid, required and disabled reach it; the number field then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. The buttons are named Decrease and Increase with the input's label, aria-label or aria-labelledby references, and are disabled at their limit and while the field is read-only or disabled. A draft out of range or off a step shows \"Enter min to max\" (with \"in steps of\" when step differs from 1) under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby, with aria-invalid; error shows its own message the same way. When draft validity changes, the input updates its native validity before emitting the validity event. Holding a button repeats after 400 ms every 80 ms. The look is v1.38's final computed cascade measured in Chromium (field.look, field.number): a grid as wide as its parts with 4 px between the label and the box, the label in v5 muted at 12 / 18 px; one 24 px row, a 1 px v5 edge frame on the v5 canvas holding a 24 x 22 px − cell, the value and a 24 x 22 px + cell with no divider; the value centred in v5 heading at 11.5 px in tabular figures, as wide as the longest allowed value plus 8 px either side; the 18 px glyphs in v5 text, the v5 hover fill under the pointer and the v5 select fill while pressed. At a limit a button fades to v5.state.disabled-opacity with its glyph at 80 %. Hover and any focus inside the box, keyboard or pointer, turn the frame v5 active and draw no outline; a mouse press on a button focuses it without a ring. Invalid keeps the frame v5 active. Disabled draws the v5 disabled-border frame on no fill at v5.state.disabled-opacity with the not-allowed cursor, and hover changes nothing. Prefix and suffix sit outside the numeric value, 8 px either side. Reversed bounds show a configuration error, disable stepping and omit spinbutton range semantics. In forced colours the focused input frame uses Highlight. Selection follows the provider and defaults to on for content; the value stays selectable.",
  },
  {
    name: "J3SearchField", ...searchFieldMetadata,
    keyboard: "Tab reaches the input; a disabled field is skipped and a read-only one still takes focus. Typing edits the query and emits update:modelValue on every input. Enter emits search with the query. Escape from the input or Clear empties an editable query and returns focus to the input. When the query is empty, Escape passes on to an enclosing dialog. With a query, the next Tab stop is the clear ×, which empties the query and returns focus to the input on Enter, Space or a press.",
    accessibility: "A J3TextField with search: the input keeps native typing, selection and autofill, with inputmode search and enterkeyhint search. label names it for screen readers only; inside a J3Field the field's label names it instead, through its for and the id the field gives (useId), the field's help or error line describes it, and the field's invalid, required and disabled reach the input. Without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. loading sets aria-busy on the box and updates a persistent status outside it with the text Checking. The decorative 12 px arc stops turning under reduced motion. count shows the number before the clear × and is read as the number and results (\"12 results\"). The clear × shows whenever there is a query that can change and is named Clear with the input's label, aria-label or aria-labelledby references. In forced colours the focused input frame uses Highlight. Every other attribute goes to the native input. The look is v1.38's final computed cascade measured in Chromium (field.look) on J3TextField's: the box at least 34 px tall, a 1 px v5 edge frame on the v5 canvas, its glyphs in v5 text; the 18 px lens 8 px inside the leading edge with 8 px to the query, and once the clear × shows 6 px inside with the query 8 px either side; the query in v5 heading at 11.5 px in tabular figures, the placeholder in v5 muted; the count in v5 subtle at 11 / 16 px, 2 px before and 4 px after it, 8 px from the query while the × shows; the clear × the 32 px trailing cell, a v5 icon glyph of 18 px, the v5 hover fill on hover, the v5 select fill and v5 heading while pressed, and a 1 px v5 focus ring 1 px inside on keyboard focus. Hover turns the frame v5 active unless disabled, and any focus inside the box, keyboard or pointer, does too, with no outline; invalid keeps it v5 active. Read-only shows the query in v5 muted. Disabled draws the v5 disabled-border frame on no fill at v5.state.disabled-opacity with the not-allowed cursor, and hover changes nothing. Selection follows the provider and defaults to on for content; the query stays selectable.",
  },
  // C2 components (C2 coordinator).
  {
    name: "J3Text", ...textMetadata,
    keyboard: "The text adds no tab stop.",
    accessibility: "Renders the text in the element its kind names: h1 to h4 for headings, p, strong, small, code, pre or em, else a span, so assistive technology gets the real heading level and emphasis; pick the kind for its meaning, not its size. The default slot replaces text; a number text is shown with grouped digits in the provider locale and a true minus sign, and with neither the text is a dash. It sets no margin. Headings are bold at 1.3 line height: h1 22 px, h2 18 px, h3 15 px, h4 13 px; small is the 11 px caption on a 16 px line; strong is bold, em italic, code and pre use the mono face and pre keeps its spaces and line breaks. Other kinds take their size and line height from where they sit. The normal tone is the rest body in v5 text rose, except that a normal heading (h1 to h4) takes v5 heading, the same ink as bright; violet is v5 violet, and the status tones colour any kind: ok v5 green, warn v5 gold, danger v5 danger, info v5 sky, quiet v5 muted. A J3Status state as the tone takes that state's tone (failed is danger, waiting is warn). Colour adds emphasis only: say a status in the words too. truncate keeps the text on one line and ends it with an ellipsis where its box is narrower, so give it a block or a flex or grid cell to fill, and keep the whole text reachable some other way (a tooltip or a details view). lang marks text in another language. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3RelativeTime", ...relativeTimeMetadata,
    keyboard: "The time is one tab stop. Focusing it shows its short local time in the tooltip at once; Escape hides the tooltip, and leaving the time hides it.",
    accessibility: "Renders a time element whose datetime attribute holds the exact instant in ISO 8601 and whose text is the elapsed time in whole minutes: Now (also for a future time), then 3 min ago under an hour, 4 hr ago under a day, the weekday and 24-hour time (Wed 19:02) under six days, then the month and day (Nov 3). Hovering for 500 ms, focusing or tapping the time shows a J3Tooltip with the short local time: the weekday and 24-hour time (Thu 07:57) under six days, the month, day and time (Nov 3, 19:02) from six days; while shown the time is described by it. Times are shown in the provider's timeZone, else in the reader's own zone; a zone Intl does not know counts as none, and development builds warn once about it. The wording is English by default, the weekday and 24-hour time as en-GB writes them and the month and day as en-US does, also for an English provider locale. When the provider locale is not English, the label and tooltip use that language through Intl: the weekday, time and date from Intl.DateTimeFormat, and Now, minutes and hours from Intl.RelativeTimeFormat (numeric auto, short), so de-DE shows vor 3 Min. and Do., 07:57. The label reads the clock and the reader's zone only once mounted. The server and the hydrating first render show the short date and time in the provider's timeZone (Dec 31, 07:57) or, with none, in UTC marked so (Dec 31, 23:57 UTC); both depend only on time, the zone and the locale, so hydration matches as long as the time prop is the same on the server and the client; pass a fixed instant from your data, never a Date.now() read while rendering. Server-rendered apps should set the provider timeZone so the first label is in their zone. On mount it shows the relative label and reads the clock again every 30 s, and the timer stops when it unmounts. A time that names no instant shows Unknown time with no tooltip and no tab stop. The time is v5 text rose at 12 px on an 18 px line with tabular figures and a 1 px v5 time-rule line under it; keyboard focus draws the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press. Selection follows the provider and defaults to on for content.",
  },
];

const twinPath = (id) => `exports/ui/components/${id}.md`;

const tokensUsed = (css, name) => {
  const selector = new RegExp(`\\.j3-${name.slice(2).replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}(?=--|[^\\w-]|$)`);
  const tokens = new Set();
  css.walkRules((rule) => {
    if (!selector.test(rule.selector)) return;
    rule.walkDecls(({ value }) => {
      valueParser(value).walk((node) => {
        if (node.type !== "function" || node.value !== "var") return;
        const token = node.nodes[0].value;
        if (!token.startsWith("--_")) tokens.add(token);
      });
    });
  });
  return [...tokens].sort();
};

const loadComponents = async (manifest) => {
  const navigation = await readJson("packages/ui/src/metadata/navigation.json");
  const css = postcss.parse(await readText("packages/ui/src/styles/index.css"));
  const remaining = new Map(records.map((record) => [record.name.toLowerCase(), record]));
  if (remaining.size !== records.length) throw new Error("Duplicate UI metadata in navigation registry");
  const components = navigation.map(({ id, group, route }) => {
    const record = remaining.get(id);
    if (!record || route !== `/components/${id}/` || !group) throw new Error(`Invalid UI navigation entry: ${id}`);
    remaining.delete(id);
    const docsUrl = new URL(route.slice(1), manifest.site.url).href;
    return { ...record, id, group, import: ui.name, tokens: tokensUsed(css, record.name),
      docsUrl, markdownUrl: docsUrl.slice(0, -1) + ".md" };
  });
  if (remaining.size) throw new Error(`Missing UI navigation: ${[...remaining.keys()].join(", ")}`);
  return components;
};

const code = (text) => {
  const fence = "`".repeat(1 + Math.max(0, ...Array.from(text.matchAll(/`+/g), ([run]) => run.length)));
  const value = text.replaceAll("|", "\\|").replace(/\r?\n/g, " ");
  return fence + (value.startsWith("`") || value.endsWith("`") ? ` ${value} ` : value) + fence;
};

const parameters = (labels) => labels.length ? code(labels.join(", ")) : "—";

const propDefault = (prop) => {
  if (prop.inherits) return `Inherited (fallback ${code(JSON.stringify(prop.fallback))})`;
  return prop.default === undefined ? "—" : code(JSON.stringify(prop.default));
};

const apiSection = (component) => {
  const lines = [`Import from ${code(component.import)}.`, ""];
  const table = (headers, members, cells) => {
    if (!Object.keys(members).length) return;
    const row = (values) => lines.push(`| ${values.join(" | ")} |`);
    row(headers);
    row(headers.map(() => "---"));
    for (const [name, member] of Object.entries(members)) row([code(name), ...cells(member)]);
    lines.push("");
  };
  table(["Prop", "Type", "Required", "Default"], component.props,
    (prop) => [code(prop.type), prop.required ? "Yes" : "No", propDefault(prop)]);
  table(["Slot", "Props"], component.slots, (slot) => [parameters(slot.props)]);
  table(["Event", "Payload"], component.events, (event) => [parameters(event.payload)]);
  table(["Method", "Parameters", "Returns"], component.methods,
    (method) => [parameters(method.parameters), code(method.returns)]);
  return lines.join("\n");
};

const buildLlms = (manifest, components) => {
  const tag = `v${manifest.version}`;
  const raw = manifest.sourceRevision.rawBase.replace("{rev}", tag);
  return [
    `# ${ui.name} ${ui.version} — j3w1 UI Theme Spec`,
    "",
    `> Versioned design tokens and component rules for the j3w1 identity: True Black / Rose, rose foregrounds, dark-red actions, square borders and monospace typography. Version ${manifest.version}. Agents: use pinned canonical contracts and official package or complete copy distributions.`,
    "",
    "Pin a tag or commit and use the same revision for every file. Never read `main`.",
    "",
    UI_RULES,
    "",
    "## Start here",
    "",
    `- [Reading protocol](${raw}agents/consume.md): the seven steps, what you may not do, the lock and report formats`,
    `- [Manifest](${raw}theme.json): profiles, entry points, export paths`,
    `- [Compact spec](${raw}exports/theme.compact.md): approved values, state rules, ten component briefs`,
    `- [Component catalogue](${raw}exports/ui/components.json)`,
    `- [Component API](${raw}exports/ui/api.md)`,
    `- [Focus rings](${raw}exports/ui/focus.md): where each component draws its keyboard focus ring`,
    `- [Default token roles](${raw}exports/token-tables/default.md)`,
    `- [Full component reference](${raw}exports/llms-full.txt)`,
    "",
    "## Components",
    "",
    ...components.map(({ name, id }) => `- [${name}](${raw}${twinPath(id)})`),
    "",
    "## Data",
    "",
    `- [Resolved tokens](${raw}exports/tokens.resolved.json): every profile, every alias resolved`,
    `- [Token CSS](${raw}exports/tokens.css): the same values as custom properties`,
    `- [Component JSON](https://github.com/j3w1/theme/tree/${tag}/exports/components): one file per component`,
    `- [Digests](${raw}exports/digests.json): sha256 per export for theme.lock.json`,
    "",
    "## Optional",
    "",
    `- [Full spec](${raw}exports/theme.full.md): everything concatenated`,
    `- [Contrast report](${raw}exports/contrast.md): every declared pair, unrounded`,
    `- [Website](${manifest.site.url}): rendered specimens for visual confirmation`,
    "",
  ].join("\n");
};

const ringText = (ring) => ring === null ? "no ring, as a programmatic focus target"
  : typeof ring === "string" ? `${ring}'s ring`
  : "frame" in ring ? "no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer"
  : `1 px solid v5 focus red, ${Math.abs(ring.offset)} px ${ring.offset < 0 ? "inside" : "outside"} its edge`;

// The focus-ring table (spec focus.ring), from packages/ui/src/metadata/focus.ts.
const focusSection = (name) => {
  const parts = focusRings[name];
  if (!parts) return [];
  return ["## Focus ring", "", parts.length
    ? parts.map(({ part, ring }) => `- ${part}: ${ringText(ring)}.`).join("\n")
    : "It adds no focusable element of its own, so it draws no focus ring.", ""];
};

const focusTable = (version) => [
  `# ${ui.name} ${ui.version} — focus rings`, "", `Theme ${version}`, "",
  "A component's own ring is 1 px solid v5 focus red, shown on keyboard focus only, never after a mouse click; a part built from another component draws that component's ring. Offsets are v1.38's exact values, outside or inside the part's edge. The check is packages/ui/tests/browser/focus.spec.mjs.", "",
  "| Component | Part | Ring |", "| --- | --- | --- |",
  ...Object.entries(focusRings).flatMap(([name, parts]) => parts.length
    ? parts.map(({ part, ring }) => `| ${name} | ${part} | ${ringText(ring)} |`)
    : [`| ${name} | none | no focusable element of its own |`]),
  "",
].join("\n");

const twin = async (item, version) => {
  const example = await readText(`packages/ui/examples/${item.name}.vue`);
  return [
    `# ${ui.name} ${ui.version} — ${item.name}`, "", `Theme ${version} · ${item.group}`, "",
    `[Documentation](${item.docsUrl})`, "", "## Example", "", "```vue", example.trimEnd(), "```", "",
    "## Keyboard", "", item.keyboard, "", "## Accessibility", "", item.accessibility, "", ...focusSection(item.name),
    "## API", "", apiSection(item), "## Tokens", "", ...item.tokens.map((token) => `- ${code(token)}`), "",
  ].join("\n");
};

export const uiMetadataGenerator = {
  name: "ui metadata",
  async run({ manifest, check }) {
    const components = await loadComponents(manifest);
    const twins = await Promise.all(components.map((item) => twin(item, manifest.version)));
    const outputs = {
      "exports/ui/components.json": stableJson({ schemaVersion: 1, package: { name: ui.name, version: ui.version }, version: manifest.version, components }),
      "exports/ui/focus.md": focusTable(manifest.version),
      "exports/ui/api.md": [
        `# ${ui.name} ${ui.version} — Component API`, "", `Theme ${manifest.version}`, "",
        ...components.flatMap((item) => [`## ${item.name}`, "", apiSection(item)]),
      ].join("\n"),
      ...Object.fromEntries(components.map(({ id }, index) => [twinPath(id), twins[index]])),
      "exports/llms.txt": buildLlms(manifest, components),
      "exports/llms-full.txt": twins.join("\n"),
    };
    const schema = uiContractSchema(z);
    for (const component of components) {
      const { id, name, keyboard, accessibility, docsUrl } = component;
      const contract = schema.parse({
        schemaVersion: 1, package: { name: ui.name, version: ui.version }, version: manifest.version, component,
      });
      outputs[`exports/ui/contracts/${id}.json`] = stableJson(contract);
      outputs[`exports/ui/briefs/${id}.md`] = [
        `# ${ui.name} ${ui.version} — ${name} brief`, "", `Theme ${manifest.version} · ${component.group}`, "",
        `Import ${code(name)} from ${code(component.import)}.`, "",
        keyboard, "", accessibility, "",
        `[Example and API](../components/${id}.md) · [JSON contract](../contracts/${id}.json) · [Documentation](${docsUrl})`, "",
      ].join("\n");
    }
    const files = Object.keys(outputs);
    const changed = [];
    for (const file of files) {
      if (await writeOrCheck(file, outputs[file], { check })) changed.push(file);
    }
    const orphans = await pruneOrphans("exports/ui", files, { check });
    return { files, changed, orphans };
  },
};
