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
import { checkboxMetadata, switchMetadata } from "../../packages/ui/src/metadata/choice.ts";
import { textareaMetadata, textFieldMetadata } from "../../packages/ui/src/metadata/text-field.ts";
import { numberFieldMetadata } from "../../packages/ui/src/metadata/number-field.ts";
import { searchFieldMetadata } from "../../packages/ui/src/metadata/search-field.ts";
import { radioGroupMetadata } from "../../packages/ui/src/metadata/radio-group.ts";
import { segmentedMetadata } from "../../packages/ui/src/metadata/segmented.ts";
import { fileInputMetadata } from "../../packages/ui/src/metadata/file-input.ts";
import { copyButtonMetadata } from "../../packages/ui/src/metadata/copy-button.ts";
import { buttonGroupMetadata, toggleButtonMetadata } from "../../packages/ui/src/metadata/toggle-button.ts";
import { selectMetadata } from "../../packages/ui/src/metadata/select.ts";
// C2 components: metadata imports (C2 coordinator).
import { relativeTimeMetadata, textMetadata } from "../../packages/ui/src/metadata/text.ts";
import { splitterMetadata } from "../../packages/ui/src/metadata/splitter.ts";
import { pageHeaderMetadata, pageMetadata } from "../../packages/ui/src/metadata/page.ts";
// C3 components: metadata imports (C3 coordinator).
import { avatarMetadata, badgeMetadata, chipMetadata } from "../../packages/ui/src/metadata/labels.ts";
import { loadingIndicatorMetadata, progressMetadata, routeProgressMetadata, skeletonMetadata } from "../../packages/ui/src/metadata/progress.ts";
import { currencyCoinMetadata, moneyMetadata } from "../../packages/ui/src/metadata/money.ts";
import { emptyStateMetadata, errorStateMetadata, waitStateMetadata } from "../../packages/ui/src/metadata/states.ts";
// C5 components: metadata imports (C5 coordinator).
import { platformMarkMetadata } from "../../packages/ui/src/metadata/marks.ts";
import { barcodeMetadata } from "../../packages/ui/src/metadata/barcode.ts";
// C6 components: metadata imports (C5/C6 coordinator).
import { diffViewMetadata, terminalMetadata } from "../../packages/ui/src/metadata/devtools.ts";
import { logViewerMetadata } from "../../packages/ui/src/metadata/log-viewer.ts";
import { jsonViewerMetadata } from "../../packages/ui/src/metadata/json-viewer.ts";
import { diagnosticsMetadata } from "../../packages/ui/src/metadata/diagnostics.ts";
import { pruneOrphans, readJson, readText, stableJson, writeOrCheck } from "./fs.mjs";
import { buildPagesExport, getComponentPageText, loadPageText, renderComponentTwinText } from "./ui-page-text.mjs";

const layoutKeyboard = "The layout adds no tab stop. Its children keep their own keyboard behavior and source order.";
const textModelKeyboard = 'By default, the control emits update:modelValue on input. Use v-model.lazy to wait for change, v-model.trim to remove surrounding whitespace, or v-model.trim.lazy for both. For reactive modifiers, use v-model with :model-modifiers="{ trim: true, lazy: defer }". The model is a string, so omit .number. With either modifier, blur shows the committed model value, even if the parent declined the edit.';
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
    accessibility: "The default trigger is a J3Button showing the label and a chevron, with aria-expanded and aria-controls naming the panel; a trigger slot receives toggle and open and must set aria-expanded on its own control. The default trigger needs a label to have an accessible name; development builds warn when it has none. A trigger slot with no button, link, input or tabindex element anchors the panel to its first element. The panel has role group and is named by the label; its content scrolls inside a J3ScrollArea named by the label, else \"Details\". It opens in the top layer, so no clipping ancestor cuts it off. It is a black v5 canvas surface in one 1 px v5 control-red frame on all four sides, with v5 text, 8 px padding, square corners and no shadow, at least the trigger's width and at most 320 px less 6 px viewport margins. A trigger with a visible top border joins the panel: the panel overlaps its border by 1 px and the trigger takes the v5 control border while open; a frameless trigger opens 2 px clear. The panel aligns to the trigger's left edge, shifts to stay inside the visible viewport, opens below or flips above when below is too short and above has more room, and is never taller than the room on its side. It follows the trigger on scroll, resize, zoom and size changes and, while anchored, closes when the trigger leaves the screen or when the browser reports it wholly hidden by a scrolling or clipping ancestor, including a scroller inside an open shadow root, which it follows too; as a sheet it stays open when the page scrolls or an on-screen keyboard shrinks the viewport. Popovers nest: Escape and a press outside close only the top one. On a coarse pointer it is a bottom sheet over the v5 backdrop dim; a tap on the dim only closes the sheet and returns focus to its trigger: nothing on the page underneath gets the press, focus or click, however long the press is held, nor does a press that starts while the sheet fades out, even one held until the sheet has gone, or the second tap of a double tap, while presses on the sheet's own frame and padding stay in the sheet and a nested sheet's dim closes only that sheet. Known limit (#190): a mouse or pen double-click that lands within one frame of a finger lifting off a just-closed sheet loses its dblclick; it needs two pointers within one frame. Only a tap closes it: a drag, a cancelled touch or a long press that ends without a click leaves the sheet open, and a drag may scroll the page. An input in it is not focused on opening, so the on-screen keyboard does not cover it. Anchored, it rises 2 px as it fades in over v5.motion-fast and fades out with a 4 px move over v5.motion-regular; as a sheet it fades without moving; under reduced motion, or in a provider with motion reduce, it appears and goes at once. open (v-model:open) controls it; left unset, the popover keeps its own state. disabled disables the default trigger and closes the popover, emitting update:open false; an uncontrolled popover stays closed when re-enabled, while a bound open that its parent leaves true opens it again. A popover kept alive by KeepAlive closes when its page is hidden. The chevron is v5 rose at rest and when disabled, v5 bright on hover and v5 active while open, and under reduced motion it turns without a transition. count renders a J3Badge inside the default trigger beside the label, formatting finite numbers in the provider locale. Not yet ported from v1.38: the icon prop, which waits for C1-02. Selection follows the provider.",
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
    name: "J3CopyButton", ...copyButtonMetadata,
    keyboard: "Tab reaches the button unless disabled. Enter copies on press and Space on release. Focus stays on the button. The 1 px solid v5 focus ring sits 2 px outside the button and appears only on keyboard focus. A long visible value scrolls horizontally and has its own tab stop.",
    accessibility: "The label names the native button and showLabel also displays it. The icon-only button has an 18 px icon in a 32 px square with a v5 edge frame. The labelled button is 24 px tall with a 16 px icon, an 8 px gap and an 11.5 px rose label. Both use an 18 px line. A pointer hover fills the button and removes the icon-only frame. Disabled buttons stay at 38% opacity and keep their frame. The Clipboard API writes text, or the visible selectable value when supplied. Success emits copy with the copied string and shows a green check. Failure emits error with the original reason and shows a danger cross. The label stays in place. A shared polite status announces Copied or Copy failed. After 1.2 seconds the copy icon returns. Reduced motion skips the icon animation. Set state to preview a result.",
  },
  {
    name: "J3TextField", ...textFieldMetadata,
    keyboard: `Tab reaches the input unless it is disabled. A read-only input still takes focus. ${textModelKeyboard} With clearable and editable text, the next Tab stop is the clear ×. Enter, Space or a press clears the draft and model immediately and returns focus to the input. Escape leaves the draft intact so an enclosing dialog can still close.`,
    accessibility: "Inside a J3Field the field's label names the input through its for and the id the field gives (useId, so server and client renders match), the field's help or error line describes it, and the field's invalid, required and disabled reach the input; the text field then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. The autocomplete, name and inputmode props go to the native input, along with attributes such as maxlength and a standalone id. The input keeps native typing, selection and autofill. Its type is text, email, url, tel, password or search. loading sets aria-busy on the box and shows the 12 px arc, a status named Checking; under reduced motion it stops turning. The clear × is named Clear and the label: alone its own label, inside a J3Field the field's label (aria-labelledby). One control per J3Field is the supported use; every field control inside a J3Field takes its wiring. The look is v1.38's final computed cascade measured in Chromium (field.look): a grid with 4 px between the label and the box, the label in v5 muted at 11.5 px (v5.type.font-ui) / 18 px; the box 24 px tall (v5.size.control-height), a 1 px v5 edge frame on the v5 canvas, 8 px before the value and 6 px after, the value in v5 heading at 11.5 px in tabular figures, the placeholder in v5 muted. Hover turns the frame v5 control red, never a fill, except while read-only, invalid or disabled; any focus, keyboard or pointer, turns it v5 active red and draws no outline; invalid keeps it v5 active. Read-only shows the value in v5 muted. Disabled draws the v5 disabled-border frame on no fill at v5.state.disabled-opacity with the not-allowed cursor, and hover changes nothing. With clearable the box is at least 34 px and the clear × fills the 32 px trailing cell, a v5 icon glyph of 18 px with the v5 hover fill on hover, the v5 select fill while pressed, and a 1 px v5 focus ring 1 px inside on keyboard focus. Prefix and suffix sit outside the editable text, 8 px either side. Not ported here: v1.38's search and count props, which belong to J3SearchField. Selection follows the provider and defaults to on for content; the value stays selectable.",
  },
  {
    name: "J3Textarea", ...textareaMetadata,
    keyboard: `Tab reaches the textarea unless it is disabled. A read-only textarea still takes focus. Enter inserts a line. Control or Command plus Enter emits submit with the current text, trimmed if requested, without committing a lazy draft. The shortcut is ignored during composition. ${textModelKeyboard}`,
    accessibility: "Inside a J3Field the field's label names the textarea, its help or error line describes it, and its invalid, required and disabled reach the textarea, which then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. The autocomplete, name and inputmode props and other attributes go to the native textarea. The look is v1.38's final computed cascade measured in Chromium (field.look): a grid with 4 px between the label and the box, the label in v5 bright at 11.5 px (v5.type.font-ui) with v5.type.leading-ui; a 1 px v5 edge frame on the v5 canvas around exactly rows lines (rows × 18 px + 8 px, default 3, so 62 px) of 12 / 18 px text in v5 heading, 4 px above and below, 8 px before and 16 px after. Text wraps; longer text scrolls inside under the kit's own bar (v-j3-scroll), never a native bar or a resize grip, and the textarea stays the only tab stop. There is no hover change; any focus turns the frame v5 active red with no outline; invalid keeps it v5 active. Read-only shows the text in v5 muted on no fill. Disabled fades the box to v5.state.disabled-opacity, keeps its frame and shows the not-allowed cursor. The placeholder is v5 muted. maxLength limits the characters natively; lang sets the text's language. Not in v1.38 and not here: auto-grow. Selection follows the provider and defaults to on for content; the text stays selectable.",
  },
  {
    name: "J3Checkbox", ...checkboxMetadata,
    keyboard: "The checkbox is one tab stop. Space or Enter toggles it, emitting update:modelValue with the opposite of its value; bound with v-model the parent's value decides, and unbound the box keeps its own state, as defineModel does. A mixed box becomes checked when the parent sets modelValue true and clears indeterminate. A disabled checkbox is skipped. A readonly checkbox stays a tab stop and ignores the keys.",
    accessibility: "A button with role checkbox: aria-checked is true, false or mixed (indeterminate), named by its label or default slot. Class and style stay on the root; every other attribute goes to the checkbox button, so a box with no label is named by an aria-label or aria-labelledby attribute. error adds a × line under the row, announced (role alert), that describes the box, and sets aria-invalid; its × is hidden. readonly sets aria-readonly and required sets aria-required. Inside a J3Field the box takes the field's id (so the field label names it), its help or error line as the description, and its invalid, required and disabled state; with its own label too, it is named by the field label and then its own. Inside a disabled J3Fieldset it is disabled. The look is v1.38's final computed cascade, measured in Chromium: a 24 px row with 4 px right padding, a 16 px square box in a 1 px v5 control frame on the v5 canvas, 8 px before the label in v5 text at 12 / 18 px; checked and mixed fill the box v5 primary with a 2 px v5 bright tick or bar in a 14 px mark that grows in over v5.motion-fast; invalid turns the label v5 danger and the box v5 active on the v5 track fill with a 2 px v5 active halo at 25 %, which pulses once to 4 px v5 accent at 40 % over v5.motion-slow as the state appears (the submit pulse) and never under reduced motion; the error line in v5 danger at 11.5 / 18 px, 4 px under the row. Disabled fades the row to v5.state.disabled-opacity with a v5 disabled-border frame and no fill, with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 1 px around the whole row, never after a mouse press. Under forced colours the frame, the tick and the bar take the system colours, so on, off and mixed stay apart. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3Switch", ...switchMetadata,
    keyboard: "The switch is one tab stop. Space or Enter toggles it, emitting update:modelValue with the opposite of its value, except while busy; bound with v-model the parent's value decides, and unbound the switch keeps its own state, as defineModel does. A disabled switch is skipped.",
    accessibility: "A button with role switch: aria-checked is true or false and it is named by its label; there is no On or Off word, the switch alone shows its state. loading (v1.38's name, as on J3Button and J3TextField) sets aria-busy and ignores presses until the parent clears it; it speaks no busy word yet (#236). Every attribute goes to the switch button. Inside a J3Field the switch takes the field's id (so the field label names it), its help or error line as the description, and its invalid, required and disabled state; with its own label too, it is named by the field label and then its own. Inside a disabled J3Fieldset it is disabled. The look is v1.38's final computed cascade, measured in Chromium: a 24 px row with 2 px side padding; a 30 x 16 px pill in a 1 px v5 control frame with 2 px padding, the v5 canvas with a 10 px v5 text thumb when off, v5 primary with a v5 bright thumb moved 14 px when on, both over v5.motion-regular; the label 8 px after it in v5 text at 11.5 / 18 px. Busy keeps the state and turns the thumb into a ring, v5 track with a v5 heading top, that turns every v5.motion.busy-turn and stands still under the system reduced-motion setting or a provider's motion reduce (v1.38 draws the ring in a colour with no v5 role). Disabled fades the row to v5.state.disabled-opacity with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 2 px outside the row, never after a mouse press. Under forced colours the track and the thumb draw in system colours: off a CanvasText thumb at the start of a Canvas track in a CanvasText frame, on a HighlightText thumb at the end of a Highlight track; disabled draws in GrayText at full strength, and busy rings the thumb in its own colour. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3RadioGroup", ...radioGroupMetadata,
    keyboard: "The group is one tab stop: the chosen option, else the first enabled one. The arrow keys choose the next or previous enabled option and move focus to it, wrapping at either end (Down and Right go forward, Up and Left back); Home and End choose the first and last. Disabled options are skipped; a disabled group has no tab stop. Tab leaves the group. A press chooses an option. Focus follows the option value through reordering. If that value disappears or becomes disabled, focus moves to the chosen enabled option or the first enabled one. Recovery leaves selection and any new focus outside the group alone.",
    accessibility: "A fieldset named by its legend (legend, else label) around a radiogroup of buttons with role radio, each aria-checked true or false and named by its text or the item slot. The legend names the radiogroup. Without a legend, supply aria-label or aria-labelledby. The help or error line describes the group. An error adds a × line under the options, announced (role alert), and sets aria-invalid; its × is hidden. required sets aria-required. Inside a J3Field the group drops its legend and takes the field's id, its label as the name, its help or error line as the description, and its invalid, required and disabled state. Clicking the field label focuses the group’s Tab stop. A disabled group exposes aria-disabled and disables every option, including inside a disabled J3Fieldset. v-model sets the chosen value; a choice emits update:modelValue with the value and select with the item. The look is v1.38's final computed cascade, measured in Chromium: v5 text at 13 / 18 px; the legend in v5 muted at 12 / 18 px, 4 px above the rows; rows 24 px high on a single line at every text scale (growing by each extra line when a long label wraps so lines never overlap neighbours) with 4 px right padding (horizontal: one wrapping row with 16 px between options), each a 16 px round mark in a 1 px v5 control frame on the v5 canvas, 8 px before the label at 12 / 18 px; the chosen mark has a 2 px frame and an 8 px v5 control dot that grows in over v5.motion-fast (not under reduced motion); the help in v5 subtle at 11 / 16 px, 4 px under the rows. Invalid turns the legend and the line v5 danger and every mark's frame v5 active. Disabled fades a row to v5.state.disabled-opacity with a v5 disabled-border frame and no fill, with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 1 px around the whole row, never after a mouse press. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3Segmented", ...segmentedMetadata,
    keyboard: "The group is one tab stop: the chosen segment, else the first enabled one. The arrow keys choose the next or previous enabled segment and move focus to it, wrapping at either end; Home and End choose the first and last. Disabled segments are skipped; a disabled group has no tab stop. Tab leaves the group. A press chooses a segment. Focus follows the segment value through reordering. If that value disappears or becomes disabled, focus moves to the chosen enabled segment or the first enabled one. Recovery leaves selection and any new focus outside the group alone.",
    accessibility: "A radiogroup named by label, aria-label or aria-labelledby. Each button has role radio, aria-checked true or false and a name from its text and count. Inside a J3Field it takes the field's id, its label as the name (aria-labelledby), its help or error line as the description, and its invalid (aria-invalid), required (aria-required) and disabled state. Clicking the field label focuses the group’s Tab stop. An invalid field turns the frame v5 active. A disabled group exposes aria-disabled and disables every segment, including inside a disabled J3Fieldset. v-model sets the chosen value; a choice emits update:modelValue with the value. The look is v1.38's final computed cascade, measured in Chromium: a fixed 24 px row in a 1 px v5 structure frame on the v5 canvas with 22 px nowrap segments at every text scale (auto height from a 22 px minimum only when wrapped), with 8 px side padding and the label centred at 11.5 / 22 px in v5 muted, each reserving its bold width; the chosen segment on one v5 select thumb that slides between segments over v5.motion-regular (not under reduced motion), in v5 heading at 700. A slight v5 structure hairline, inset to 60 % of the height with a 12 % to 88 % gradient, divides resting neighbours and hides beside a chosen, hovered or pressed segment. Hover on another segment fills it v5 selected with v5 bright text (hover pointers only), and a press fills it v5 select; hover and press deepen the thumb (v1.38's wine-425 and wine-375, drawn with the v5 roles that hold those values). Disabled fades a segment to v5.state.disabled-opacity with the not-allowed cursor and no hover change; a disabled chosen segment fades the thumb too. Keyboard focus draws the 1 px solid v5 focus ring 1 px inside the segment, above its neighbours, never after a mouse press. When the segments do not fit they wrap into balanced rows (3 as 1 + 1 + 1, 4 as 2 + 2, 5 as 3 + 2, 6 as 3 + 3); on a coarse pointer the intact group scrolls sideways in a J3ScrollArea named by the label, else Choices. Known limits in #277 (Segmented layout updates) include pointer changes and automatic direction changes. The group reads (pointer: coarse) once at mount and keeps that layout until remounted. Changing text under an inherited dir=auto can leave the thumb out of place. The thumb and rows are measured after mount, so server and client renders match; until then the chosen segment fills itself. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3FileInput", ...fileInputMetadata,
    keyboard: "Tab reaches the visually hidden native file input. Enter or Space opens the chooser. Its keyboard ring appears on Browse or, in compact mode, Choose file. Tab also reaches a shortened name to show the full name and each Remove button. Disabled and readonly pickers are skipped. Paste files while the picker has focus.",
    accessibility: "Give the input a label or place it alone in a J3Field for its label, description, error, required and disabled states. Picks, drops and pastes replace the selection or append with multiple. The model starts empty and holds native File objects, each optionally carrying progress, done and error. File progress overrides the progress array. A polite status announces each accepted selection, including replacements with the same filename. Each row has its full filename and describes any upload error. Each rejected file emits reject and has an alert explaining the directory, format, size or count restriction. A zero maxFiles allows no files. A zero maxBytes allows only empty files. The native selection is ready for submission when update:modelValue fires. Readonly keeps selected files in form data while disabled excludes them. An uncancelled reset of the owning form clears the selection and rejection messages, including when the form attribute names the owner. One known limit affects native resets in the same task as a pending FileList update (#315). Cleared files can reappear or join the next selection. Remove emits the removed file. Compact shows the first file and clears the selection on removal. The v1.38 card measures up to 448 px wide with 12 px padding and gaps, a 1 px line frame on canvas, a 32 px rose icon, a bold 13/16 px heading and an 11/16 px hint. Dragging changes the border to v5 structure and raises the active red icon 2 px unless motion is reduced. Disabled fades the control to 38%.",
  },
  {
    name: "J3ToggleButton", ...toggleButtonMetadata(),
    keyboard: "Tab focuses the toggle. Enter toggles on press and Space on release. Disabled toggles are skipped. Loading keeps focus and blocks activation. Keyboard focus draws a 1 px solid ring 1 px outside the toggle or 3 px inside a group. A mouse press leaves no ring.",
    accessibility: "Bind v-model to a boolean. The native button exposes aria-pressed and emits update:modelValue before click. Keep the name stable. The default slot replaces label. Give an icon-only toggle an aria-label. J3Button supplies the icon, size, loading arc and levels. The default secondary toggle is 24 px tall with 8 px sides and an 11.5 px label. Off uses a rose label on black with a line frame and the selected fill on hover and mouse press. On uses a bold heading label and a select fill and frame that darken on press. Disabled content stays at 38% under the pointer. Loading sets aria-busy and aria-disabled. Announce the busy action in a polite status region mounted outside the button before loading starts. Under forced colours a pressed toggle uses Highlight and HighlightText when enabled and GrayText and Canvas when disabled. If a slotted child changes its own text, the group may reserve the old bold width until the toggle updates (#306, slotted text updates). Selection follows the provider and defaults to off.",
  },
  {
    name: "J3ButtonGroup", ...buttonGroupMetadata,
    keyboard: "Tab and Shift+Tab visit independent buttons in source order, skipping disabled members. Enter and Space activate the focused button. Busy members stay in the sequence and ignore activation. Arrow keys do not move focus. The keyboard ring sits 3 px inside each member and clears on a mouse press.",
    accessibility: "Name the group with label or aria-labelledby. Place J3Button and J3ToggleButton children in the default slot. Each member keeps its own accessible name and state. The group draws one 1 px structure frame around a single row of 22 px text buttons. A long row scrolls horizontally within its frame. A label wider than the available space ends in an ellipsis and wraps in full on keyboard focus. Toggle labels reserve their bold width and pressed primary toggles keep the primary fill. A 1 px gradient separates unfilled neighbours. Disabled labels fade to 38% while joins stay visible. A loading button keeps its width, shows a 12 px arc and sets aria-busy and aria-disabled. Announce progress in a nearby status region. Group selection follows the provider and defaults to off.",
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
  {
    name: "J3Select", ...selectMetadata,
    keyboard: "Tab reaches the trigger. Up, Down, Enter or Space opens the list. Arrow keys wrap through enabled options. Home and End jump to the first and last. In a list without search, type-ahead moves focus by prefix without choosing. Repeat an initial to cycle through matches. Enter chooses the focused option. In a list without search, Space also chooses it. In a searchable list, printable keys, Space included, move to the filter and edit it. Down moves from the filter to the first enabled match. Enter chooses the focused option or the first enabled match from the filter. With no enabled match, Enter in the filter leaves the form unsubmitted. Choosing or pressing Escape returns focus to the trigger.",
    accessibility: "Use label or place the select in a J3Field. The trigger names the current choice and exposes aria-expanded and aria-controls for the open listbox or empty status. One enabled option takes Tab focus. Every option has a 16 px leading slot. The chosen option has aria-selected and a check. Only divider entries separate groups. Options can be strings, numbers or objects. For objects, supply a unique value, id or key and a label, title or name. You can omit the key when the display text is a valid model value. The model receives the key before select emits the original item. Bind v-model:open to control the popup. A custom trigger gets open and toggle and must provide its own accessible name and expanded state. The option slot gets option, selected, query and highlight. Hover brightens the trigger border and leaves the fill unchanged. The default trigger has a 2 px outside focus offset and options draw the ring 1 px inside. Disabled controls fade to 38%. Errors appear below the trigger and describe it. On phones the popover opens a bottom sheet with search for five or more options. Set searchable to show the filter for any list. The trigger and rows stay 24 px tall.",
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
  {
    name: "J3Splitter", ...splitterMetadata,
    keyboard: "The divider is one tab stop. Left and Right move it two percentage points, Home and End move it to min and max. While dragging it with the pointer, Escape puts it back where the drag began.",
    accessibility: "The divider is a vertical separator named by label (default \"Resize panels\") with aria-valuenow, aria-valuemin and aria-valuemax in percent. The value is the first pane's share of the width, rounded to a whole percent and kept between min (default 15) and max (default 85). As v1.38 measures it: a 1 px v5 track frame on the canvas, panes inset 8 / 12 px, a 10 px divider column with a 1 px active-red line and a grip of three 4 px dots 7 px apart, both turning accent red with a 2 px line on hover and while dragging, and a 1 px v5 focus ring 2 px outside the divider on keyboard focus. On a touch screen every drag that starts on the divider moves it; the page scrolls from the panes. With stack, a screen 600 px wide or less shows the panes as one column with a 12 px gap and no divider.",
  },
  {
    name: "J3Page", ...pageMetadata,
    keyboard: "The page adds no tab stop. Its header, content and footer keep their own keyboard behavior and source order. With height set, the scroll area's viewport becomes one tab stop once its content scrolls.",
    accessibility: "Renders a main landmark, so use one page per document; to show a page inside another page, pass role=\"region\" with a name, or use a panel. A title, or an actions slot, draws a J3PageHeader with the page's one level 1 heading, the description under it and any count as a J3Badge beside it; the header slot replaces that header. v1.38 values: a one-column grid with 16 px padding and a 16 px gap between header, content and footer (v5.size.space-lg); text 13 px on 18 px at the 16 px default, in rem so it follows the reader's text size, in v5 text; long words wrap anywhere instead of widening the page. The footer slot is a row ending at the right edge, 8 px between items, with a 1 px v5 line above and 8 px padding over it. height (a positive number of pixels, or a CSS length as a string) fixes the content's height and scrolls it in a J3ScrollArea named by the title; 0 or an empty string leaves it unset, as in v1.38. The scroll viewport is a tab stop named only by the title, so a page with a height needs a title; with a custom header slot, pass the title too: it names the scroll region while the slot draws the visible heading. An aria-label or aria-labelledby on the page names the main landmark, not the viewport. It has no scrollKey, so it keeps no scroll position. compact is accepted as in v1.38 and changes nothing on a page. On touch the column may shrink to the page width. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3PageHeader", ...pageHeaderMetadata,
    keyboard: "The header adds no tab stop. The leading slot, the title and the actions keep their own keyboard behavior in source order.",
    accessibility: "A header element with the title as a heading, level 1 by default; choose the level from the surrounding document, 1 to 6 as a number or its numeric string, \"1\" to \"6\" (any other value falls back to 1). v1.38 styles levels 1 to 4; levels 5 and 6 keep the browser's heading look and inherit the row's colour and line height. Inside a page, section or article it is not a landmark; placed directly in the document body the browser exposes it as a banner. The default slot replaces the title text inside the heading; the description is a small line under it. count renders a default quiet J3Badge between the title and the actions (16 px tall with 0 4 px padding, a 1 px v5 line frame on v5 canvas, 11 / 14 px v5 muted text, centred on the row with 8 px gaps, non-selectable chrome), formatting finite numbers in the provider locale; 0 renders and undefined, null or an empty string draw none. v1.38 values: a wrapping row at least 28 px tall (the compact row height) with 8 px gaps; the title in v5 heading, bold, line height 1.3, 22, 18, 15 or 13 px for levels 1 to 4; the description 11 px on 16 px; the actions at the row's end, 11.5 px at 1.5, wrapping below the title on a narrow row. Text sizes are in rem, so they follow the reader's text size (13 px on 18 px at the 16 px default). A level 2 title takes the row's free width and the header adds 8 px below it, over the title line: one device pixel across the header's full width at its bottom edge, in v5 title-line (a 1 px bar scaled from the bottom at 1.25, 1.5, 1.75, 2 and 3 dppx), decorative only. Selection follows the provider and defaults to on for content.",
  },
  // C3 components (C3 coordinator).
  {
    name: "J3Badge", ...badgeMetadata,
    keyboard: "A static badge adds no tab stop. When pressed is boolean, the badge is one button tab stop (Enter and Space activate it, drawing a 1 px solid v5 focus ring 2 px outside its edge). When removable is set on a non-toggle badge, its remove button is a tertiary icon-only J3Button tab stop drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge. Disabled badges are skipped.",
    accessibility: "Renders a compact square label or count at 16 px min-height with 0 4 px padding, a 1 px v5 line frame on v5 canvas, and 11 / 14 px mono text (v5.type.font-caption). Finite number labels format in the provider locale; the default slot replaces label. quiet draws in v5 muted, ok in v5 green, warn in v5 gold, danger in v5 danger, info in v5 sky, and action in v5 accent with a matching v5 accent border; J3Status states resolve to their tones. Placed as a direct child of J3Chip, it renders as a 16 px rounded count pill (999 px radius, 10 / 16 px bold v5 heading on v5 track, switching to v5 canvas on a pressed chip, while tone action keeps v5 accent ink). When removable on a non-toggle badge, it renders a 32 px square tertiary icon-only J3Button with an 18 px close icon, labelled Remove plus the badge text (extracted from the default slot or label, else Remove); when using custom non-text slot content, supply label so the remove button names its target. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3Chip", ...chipMetadata,
    keyboard: "Static and unit chips add no tab stop. When pressed is boolean (on non-unit chips), the chip is a native button with aria-pressed (Tab reaches it, Enter and Space toggle it, drawing a 1 px solid v5 focus ring 2 px outside its edge). When removable is set on a non-toggle chip, its remove button is one tab stop (Enter or Space emits remove, drawing a 1 px solid v5 focus ring at 0 px offset). Disabled chips are skipped.",
    accessibility: "Renders a 22 px tall square tag, filter button, removable chip, or non-interactive currency unit at 11 / 20 px mono text (v5.type.font-caption) with 0 7 px padding. Static chips use a 1 px v5 line frame on v5 canvas with v5 hover under pointer and v5 text rose (or ok v5 green, warn v5 gold, danger v5 danger, info v5 sky, violet v5 violet, bright v5 heading); variant code uses v5 raised with v5 heading, variant version uses v5 raised with v5 text, and variant unit renders a non-interactive span sized with clamp(v5.type.font-caption, 0.7em, v5.type.font-h3) at 1.1 line-height so it scales beside monetary amounts. Toggle chips (pressed boolean) rest on v5 canvas with a 1 px v5 edge frame, take v5 ghost-hover under pointer when unpressed, and when aria-pressed is true fill with v5 select (with a v5 select border when enabled and a transparent border when disabled), v5 on-hover under pointer and v5 on-press while held (D-062), with bold v5 heading text. Removable chips draw a 7 px 1 px-stroke cross inside a 14 px square with an invisible 24 px hit target (v5 chip-remove at rest, v5 selected fill and v5 accent ink on hover and keyboard focus), labelled Remove plus the chip text (extracted from the default slot or label, else Remove); when using custom non-text slot content, supply label so the remove button names its target. Disabled chips fade to 38 % with cursor not-allowed and no hover lift. Selection follows the provider and defaults to off for chrome.",
  },
  {
    name: "J3Avatar", ...avatarMetadata,
    keyboard: "The avatar adds no tab stop.",
    accessibility: "Renders a circular span sized in rem from size (default 28 px) so it scales with root text size; draws a 1 px v5 line frame on v5 canvas with bold 12 / 12 px v5 heading initials (first two characters of name, or ? when unset). An informative portrait requires name (or an explicit aria-label or aria-labelledby): with name or presence it exposes role img and aria-label combining them with a middot (e.g. Ana · online), with only caller aria-label or aria-labelledby it exposes role img with that caller name, and without any name it is hidden from assistive technology as decorative (aria-hidden true, no role img). When src is provided it renders a covering image with empty alt and falls back to initials if the image fails to load (including a server-rendered image that already failed before hydration), resetting when src changes. Optional presence renders an 8 px bottom-right dot framed by a 1 px v5 canvas cutout ring, distinguished by both colour and shape: online filled v5 green, away half v5 gold, busy v5 danger with a horizontal v5 canvas bar, and offline a hollow v5 muted ring. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Skeleton", ...skeletonMetadata,
    keyboard: "The placeholder adds no tab stop.",
    accessibility: "Exposes role status with aria-label (default \"Loading\") to name the loading region while reserving the height of upcoming content. Draws 10 px pill lines in v1.38's repeating widths (86 %, 100 %, 67 %, 73 %) separated by 7 px gaps, and an optional 28 px circular avatar placeholder hidden from assistive technology with an 8 px gap. Uses color.v5.skeleton (#160b0b, D-057) as the base with one synchronized color.v5.track (#241414) sweep band locked to the block's inline-size container over a 2 s linear cycle (1.6 s sweep from 0 % to 80 %, then 0.4 s rest); under prefers-reduced-motion or a provider with motion reduce the sweep stops and leaves a static base. Empty data is never shown as a skeleton. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3LoadingIndicator", ...loadingIndicatorMetadata,
    keyboard: "The indicator adds no tab stop.",
    accessibility: "Exposes role status with a decorative spinning ring (aria-hidden) and a visible text label (default \"Loading\"); pass an empty string for icon-only placement inside a busy toast or control that supplies its own name. The ring draws a solid color.v5.accent top arc on color.v5.track sides, turning once every v5.motion-busy-turn (650 ms), at 16 px (default md), 12 px inline (sm, 1.5 px stroke) or 24 px block (lg), paired with v5.type.font-ui (11.5 px) text on 1.5 leading in v5 text rose with an 8 px gap. Under prefers-reduced-motion or a provider with motion reduce the ring stops turning and stays static. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Progress", ...progressMetadata,
    keyboard: "The progress bar adds no tab stop. When items includes a failed entry, its Retry J3Button is one tab stop and activates with Enter or Space.",
    accessibility: "Renders a native progressbar role with aria-label (label, else caption, else \"Progress\"), aria-valuemin 0 and aria-valuemax (normalized positive max defaulting to 100, or item count when items are given). When a finite value or items array (including an empty array as 0/0) is provided, aria-valuenow reports the clamped value and the 3 px pill fill in color.v5.accent on color.v5.track clamps to 0–100 % with tabular readout text; without value or items, it runs an indeterminate 30 % bar sliding over v5.motion-progress-slide (1.1 s) and exposes loadingText (default \"Loading\") via aria-valuetext and the visible readout. Under prefers-reduced-motion or a provider with motion reduce, the indeterminate bar stops centred and determinate transitions stop. caption switches to a 416 px grid with a 12 / 18 px heading row and 12 / 16 px tabular readout (aria-hidden so screen readers read the progressbar values once). Passing items renders per-item status rows with a Retry J3Button on failed items that emits retry(item), or the #item slot. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3RouteProgress", ...routeProgressMetadata,
    keyboard: "The progress bar adds no tab stop and takes no pointer events.",
    accessibility: "Draws a 2 px line in color.v5.accent pinned at top 40 px under the app bar (or inline at bottom 0 of a positioned host) with zero layout shift. The inner bar exposes role progressbar with aria-label (default \"Page loading\"), aria-valuemin 0 and aria-valuemax 100, setting aria-hidden true on the bar alone and omitting aria-valuenow while idle; a sibling role status polite live region stays outside the progressbar and remains exposed to assistive technology in every phase. Starting via loading, state \"loading\" or positive progress trickles from 14 % to 90 % every 180 ms (or holds explicit progress) and acquires reference-counted aria-busy true on the containing main or main[data-page] when not inline only if the host has not already set aria-busy, releasing only its own mark. Finishing fills to 100 %, releases aria-busy, announces \"Loaded\" in the live region, and fades in place over 200 ms; state \"error\" turns the fill color.v5.danger through the fade, releases aria-busy, and announces \"Navigation failed\". Under prefers-reduced-motion or a provider with motion reduce (including mid-route changes), trickle stops at a static 48 % and transitions disable. All timers, media listeners and aria-busy clean up on unmount and no timers start on the server. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Money", ...moneyMetadata,
    keyboard: "The amount adds no tab stop.",
    accessibility: "Formats a monetary balance or movement in one consistent convention across every locale: comma thousands with no spaces, dot decimals, S/ for Peruvian soles (PEN), a true minus sign (−) and the sign before the currency symbol, with the numeric run isolated left-to-right so RTL containers keep host direction on the unit code or note. Movements never rely on colour alone: inflows carry a + sign in v5 money-in green, outflows a − sign in v5 money-out red, and zero, neutral, balance, category and masked amounts stay neutral in v5 money-neutral without a plus sign; directly disabled amounts render in v5 money-note at 38 % opacity with aria-disabled, while figures inside an aria-disabled ancestor shift to v5 money-note without adding a local opacity or aria-disabled attribute. Every figure exposes its spoken wording (or \"masked amount\" when masked) through visually hidden screen-reader text with aria-hidden on the visual digits and mask, never through a prohibited aria-label on a bare span. Four sizes follow v1.38 on D-061 rem scales with weight 700 and tabular figures: row 12 / 16 px, list 14 / 18 px (default), card 20 / 24 px and hero 32 / 36 px (−0.02em tracking); decimals sit at 0.72em in 75 % of the amount's colour mixed with canvas (77 % on outflow per A42 / D-048 to meet 4.5:1 contrast), aligned to the top on card and hero. code adds a non-interactive unit chip sized with clamp(caption, 0.70em, 15 px) and centred on the digits (hovering takes v5 hover); masked (or an injected Ref<boolean> provided under the exported J3_PRIVACY_KEY) hides the digits behind width-preserving dots (••••) sized via CSS grid so short figures never overflow, omitting clear amounts and change pills from both server HTML and hydrated DOM deterministically. Amount changes hold a 22 % money tint for 600 ms and then ease out over 600 ms once the flash class clears (matching v1.38; no --v5-motion-flash-hold token exists yet), suppressing both tint and transition immediately when masked or disabled, and skipping under non-finite values, prefers-reduced-motion or provider motion reduce. At hero size, change renders a wrapping J3Status change pill with one decorative arrow, visually hidden direction text (Up, Down or Unchanged) and unsigned magnitudes (hidden while masked or non-finite), and sparkline renders a compact SVG trend line from finite points. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3CurrencyCoin", ...currencyCoinMetadata,
    keyboard: "The currency mark adds no tab stop.",
    accessibility: "Renders one circular 1:1 currency mark or an overlapping FX pair (base in front with a 2 px canvas cut ring, quote overlapped by −4 px) with role img and a spoken aria-label naming the currency or pair. Size is clamped to 16..48 px (finite negative values clamp to 16 px; omitted, 0 or non-finite values default to 24 px) and stays a fixed-pixel sprite under text scaling so coins keep crisp circular geometry beside scaled text. Known currencies show their symbol on pairs and single coins (or their uppercase code on a single coin when showCode is true); empty or omitted codes fall back to USD, while unknown or short non-empty codes are uppercased and sliced up to three characters scaled to fit without clipping (for example XTS renders as XTS and a renders as A). Every hairline ring and foreground derives from approved v5 colour roles with zero literal colours. The coin is chrome, so selection defaults to off unless selectable overrides it.",
  },
  {
    name: "J3EmptyState", ...emptyStateMetadata,
    keyboard: "Standard empty states add no tab stops of their own; controls placed in the actions slot keep their own keyboard behaviour and focus order. In the inline form, the optional details toggle draws a 1 px solid v5 focus ring 1 px inside its edge (Highlight under forced colours) and optional Retry and Dismiss buttons are native J3Button tab stops.",
    accessibility: "Exposed with role status (or alert when an inline empty state carries a danger state). The standard form (inline false) uses title, message or the default slot, actions slot and selectable to render v1.38's three-track action card (32 px decorative file icon hidden from assistive technology and tight-cropped on mount, bold heading title at 13 / 16 px, supporting caption or default slot at 11 / 16 px, and an actions slot in the trailing column that moves under the copy at 479 px and narrower) on the v5 canvas with a 1 px v5 line frame, 12 px padding and square corners; hovering brightens the frame to v5 structure and lifts the icon in v5 active unless reduced motion is set. The compact inline form (inline true) additionally applies state, details (private inline disclosure swapped for J3Disclosure when C2-10 lands), retry and closable on a frameless 56 px row with 4 / 8 px padding showing a wrapping J3Status chip, optional message, details disclosure, Retry button and Dismiss button. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3ErrorState", ...errorStateMetadata,
    keyboard: "Tab moves through Retry, any actions-slot controls, the Show details / Hide details toggle and Dismiss in source order. Enter and Space activate each button; toggling details updates aria-expanded and reveals or hides the linked details block.",
    accessibility: "Always exposed with role alert when displaying an error so assistive technology announces it. Also acts as a client-side Vue 3 onErrorCaptured error boundary: any error thrown by a descendant in the default slot on the client is captured (stopping propagation to app.config.errorHandler), emits error, renders the block error fallback exposing the error message, stack in details (unless details prop is explicitly passed, including details=\"\" to suppress details), and Retry, and recovers via Retry or the exposed reset() method; during SSR, child errors propagate to the server error handler rather than being suppressed without a fallback. With boundary true, healthy default-slot children render transparently with no error chrome until a descendant throws. The block form (inline false, and any captured boundary error) applies title, message or default slot, details, retry, closable, boundary and actions slot, centred vertically and horizontally within a 32ch copy measure (decision 287 / Analyst A35), rendering a 16 px decorative danger warning triangle with a soft v5 accent drop shadow, bold heading title at 13 / 20 px (defaulting to \"Couldn’t finish\"), rose message or default slot at 13 / 18 px, a primary Retry button, optional actions slot, a tertiary Show details / Hide details toggle wired to the details pre block with aria-expanded and aria-controls (and a rotating triangle indicator that turns v5 active when open), and an optional Dismiss button labelled \"Dismiss\". Technical details live in their own full-width left-aligned black monospace pre block with a 1 px v5 track frame at 12 / 18 px, never inside the message prose. The inline form (inline true, when no boundary error is captured) renders one frameless 24 px quiet line with a 14 px danger warning icon, danger title (falling back to the default slot or message when title is omitted, else \"Couldn’t finish\"), muted middot separator hidden from assistive technology, heading-ink tertiary Retry button, actions slot and optional Dismiss button; both block and inline layouts always render the danger warning icon, and details apply to the block form and to captured boundary errors. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3WaitState", ...waitStateMetadata,
    keyboard: "Adds no tab stop when rendered without actions or details. Optional details toggle, Retry and Dismiss buttons are reachable by Tab and activated with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).",
    accessibility: "Exposed with role status (or alert when state resolves to a danger tone). Framed on the v5 canvas with a 1 px v5 line border, 8 / 12 px padding, 56 px minimum height and 11.5 px / 1.5 UI typography, with the wrapping status chip (default state queued, labelled by title) and message or default slot centred vertically and horizontally within a 32ch measure (decision 287). Optional technical details currently render through a private internal inline toggle (not exported) that matches v1.38's disclosure layout (11.5 px / 1.6 mono inline code inside the indented disclosure body) and will be swapped for J3Disclosure when the C2-10 slice lands. Optional Retry and Dismiss buttons use J3Button. Selection follows the provider and defaults to on for content.",
  },
  // C5 components (C5 coordinator).
  {
    name: "J3PlatformMark", ...platformMarkMetadata,
    keyboard: "The platform mark adds no tab stop.",
    accessibility: "Identifies a source platform or payment brand while preserving its approved brand colour. Pair the mark with a visible text name when several platforms share one list. Renders a 16 px square inline-grid (customisable via size) with isolation isolate, role img, and aria-label set to the non-empty caller aria-label or the platform/name prop (or aria-hidden true when unnamed and no caller aria-label or aria-labelledby is supplied). App-registered marks added via registerMarks({ name: { svg, color } }) validate complete well-formed SVG markup, inject the SVG namespace on the root element when absent, and render as centred contain CSS masks isolated from surrounding text tone; aliwangwang is pre-registered in color.v5.aliwangwang. Built-in brand marks render inline SVG with SSR-safe gradient and mask IDs scoped by mark key and useId(); when multiple independent Vue apps render the same mark into one document, configure a distinct app.config.idPrefix per app root. With brand true (default), built-in and registered marks render in their real brand colours; with brand false, marks switch to currentColor (monochrome variants where provided) while black-and-white marks (tiktok, apple, x, github, ios, apple-pay) stay white and j3w1 retains its active-red dots. Unknown or missing marks fall back to J3Icon grid. Artwork provenance, versions, licences and the Android CC BY 3.0 attribution are recorded in docs/brand-sources.md and packages/ui/README.md. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3BarcodeLabel", ...barcodeMetadata,
    keyboard: "The barcode label adds no tab stop. Put print, download or export controls in the surrounding view.",
    accessibility: "Renders a figure holding a print-resolution canvas with role img and an accessible name from label (else \"Barcode label <code>\" or \"Carton mark <code>\"). The white printed artefact uses D-064 color.v5.print-surface inside a 1 px v5 line outline at a 3 px offset, and prints at exact widthMm by heightMm while hiding the on-screen 11 px v5 rose metadata caption. Encodes real CODE128 bars with a zero-dependency auto-mode encoder (JsBarcode 3.12.3 MIT); label canvas typography keeps Arial and Microsoft YaHei per the carton-label font exception. Generic ASCII CODE128 validation accepts an optional pattern RegExp or anchored pattern string; invalid input or a dpi outside 1 to 1,200 draws nothing, emits error with the message, and announces it in a 12 px v5 danger figcaption with role alert. Exposed methods toBlob() (writes a PNG pHYs chunk, e.g. 300 dpi = 11,811 px/m, and returns null when no label is drawn) and toSVG() (self-contained SVG with mm dimensions, bars, text and cropped logo data URL) reject or throw J3BarcodeError (code invalid-dpi) on out-of-range dpi. logo accepts only local data (a data:image/... URL, an image Blob or File, or an ImageBitmap) and never fetches remote URLs. When src is set, renders an img.j3-print-label with alt from label (else \"Barcode\"). Selection follows the provider and defaults to on for content.",
  },
  // C6 components (C5/C6 coordinator).
  {
    name: "J3DiffView", ...diffViewMetadata,
    keyboard: "Scrolls inside J3ScrollArea: when lines overflow, the viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Rows add no tab stops of their own.",
    accessibility: "Renders unified or side-by-side Before and After diffs on v5 canvas in a 1 px v5 track frame with tabular 12 / 20 px mono rows (D-061 rem products). Each row shows its gutter line number in 11 px v5 muted separated by a 1 px v5 line border, a bold sign (+ for added, − for removed, ~ for changed, space for context) so state never relies on colour alone, and the line text (highlighting line.mark inside a mark element on v5 diff-word-add or v5 diff-word-remove with v5 heading text). Added rows use v5 diff-add fill and v5 green text, removed rows use v5 diff-remove fill and v5 diff-remove-text, and changed rows use v5 diff-change fill and v5 bright text. Split mode lays out Before and After sections in two columns separated by 12 px and collapses to one column at 540 px or narrower. Syntax highlighting is loaded lazily through @j3w1/ui/code when language is set (never bundling Shiki into the main entry); server renders and environments without the optional highlighter render plain text immediately with word marks preserved. The scrolling region is named by label (default \"Difference\"). Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Terminal", ...terminalMetadata,
    keyboard: "Scrolls inside J3ScrollArea: when lines overflow height (default 240 px), the viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Transcript lines add no tab stops of their own.",
    accessibility: "Renders a read-only command session transcript inside J3ScrollArea on v5 canvas with a 1 px v5 track frame, 10 / 12 px padding, 12 px content end gutter and tabular 12 / 18 px mono lines (D-061 rem products). Supports plain strings, structured shell prompts (user, path, branch, $ sigil and command), inline ANSI and session tones drawn directly from approved v5 colour roles (no Shiki), determinate inline progress bars (120 x 6 px), blank spacer lines, 7 ch severity level columns with an 8 px end margin, and an optional trailing block cursor (hidden from assistive technology). When running is provided, draws a 3 px indeterminate progressbar inside the bottom edge with role progressbar and aria-label set to running; under prefers-reduced-motion or a provider with motion reduce, the bar becomes a static 100 % bar at 60 % opacity. The scrolling region is named by label (default \"Terminal\"). Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3LogViewer", ...logViewerMetadata,
    keyboard: "Tab moves from the filter J3SearchField (and its clear × while a query is present) to the Follow tail J3Switch, then to the virtualized J3VirtualList viewport when rows overflow height (default 240 px). Inside the viewport, arrow keys, Page Up, Page Down, Home, End and Space scroll natively.",
    accessibility: "Combines a J3SearchField filter bar and a Follow tail J3Switch above a virtualized J3VirtualList window named \"Log\" on v5 canvas in a 1 px v5 line frame. Each 26 px tabular-nums line renders its 1-based index in v5 muted, its 5 ch bold severity badge (WARN, ERR, OK, INFO) in approved v5 semantic roles, and message text with J3Match highlighting (or custom #line slot content). Turning Follow tail off or scrolling upward pauses tailing and preserves the current reading position without snapping back. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3JsonViewer", ...jsonViewerMetadata,
    keyboard: "Roving tabindex keeps the tree as one tab stop on the active treeitem row (plus the visible Copy $ or Copy path button when copyable is true). ArrowDown and ArrowUp move between visible tree rows; Home and End jump to the first and last rows; ArrowRight expands a collapsed branch or moves to its first child; ArrowLeft collapses an expanded branch or moves to its parent; Enter and Space select the row and toggle branches.",
    accessibility: "Exposes role tree named by label (default \"JSON\") with role treeitem rows carrying aria-level, aria-selected and aria-expanded on collapsible branches (pure closing-brace lines use role presentation). Renders on v5 canvas in a 1 px v5 line frame (up to 480 px) with 12 / 19 px mono text (D-061 rem products), 22 px minimum row height, 16 px indentation per level and syntax roles for properties, strings, numbers, brackets, operators and sky boolean/null keywords. Circular references render safely as \"[Circular]\". Copy $ copies the formatted root value and Copy path appears on the selected nested row. Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Diagnostics", ...diagnosticsMetadata,
    keyboard: "Each diagnostic row is a native button in document order. Tab moves between rows and Enter or Space emits select with the row's diagnostic item. A clean list (0 problems) adds no tab stop.",
    accessibility: "Renders a section on v5 canvas in a 1 px v5 line frame (up to 420 px) with a Problems header showing exact error and warning counts. Each row uses a 16 px / 1fr / max-content grid with a hidden severity glyph (× in money-out, ! in gold, i in sky), a message in v5 rose that turns heading on keyboard focus (with bold gold warning prefix on warnings), and a tabular-nums file:line[:column] location in v5 subtle. When items is empty, renders a polite status region (role status, aria-live polite) with a money-in ✓ glyph and \"0 problems\". Selection follows the provider and defaults to on for content.",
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

const readUiStylesheet = async (rel = "packages/ui/src/styles/index.css") => {
  const text = await readText(rel);
  const dir = rel.slice(0, rel.lastIndexOf("/") + 1);
  const parts = [];
  for (const line of text.split("\n")) {
    const match = line.match(/^@import\s+["'](\.\/[^"']+)["'];\s*$/);
    if (match) {
      parts.push(await readUiStylesheet(`${dir}${match[1].slice(2)}`));
    } else {
      parts.push(line);
    }
  }
  return parts.join("\n");
};

const loadComponents = async (manifest, pageText) => {
  const navigation = await readJson("packages/ui/src/metadata/navigation.json");
  const css = postcss.parse(await readUiStylesheet("packages/ui/src/styles/index.css"));
  const remaining = new Map(records.map((record) => [record.name.toLowerCase(), record]));
  if (remaining.size !== records.length) throw new Error("Duplicate UI metadata in navigation registry");
  const components = navigation.map(({ id, group, route }) => {
    const record = remaining.get(id);
    if (!record || route !== `/components/${id}/` || !group) throw new Error(`Invalid UI navigation entry: ${id}`);
    remaining.delete(id);
    const docsUrl = new URL(route.slice(1), manifest.site.url).href;
    const text = getComponentPageText(pageText, id);
    return { ...record, ...text, id, group, import: ui.name, tokens: tokensUsed(css, record.name),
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

const twin = async (item, version, ctx) => {
  const example = await readText(`packages/ui/examples/${item.name}.vue`);
  const { usageLines, statesLines, relatedLines, changeLines } = renderComponentTwinText(item, ctx);
  return [
    `# ${ui.name} ${ui.version} — ${item.name}`, "", `Theme ${version} · ${item.group}`, "",
    `[Documentation](${item.docsUrl})`, "", item.purpose, "", "## Example", "", "```vue", example.trimEnd(), "```", "",
    ...usageLines, ...statesLines,
    "## Keyboard", "", item.keyboard, "", "## Accessibility", "", item.accessibility, "", ...focusSection(item.name),
    "## API", "", apiSection(item), "## Tokens", "", ...item.tokens.map((token) => `- ${code(token)}`), "",
    ...relatedLines, ...changeLines,
  ].join("\n");
};

export const uiMetadataGenerator = {
  name: "ui metadata",
  async run({ manifest, check }) {
    const pageText = await loadPageText();
    const components = await loadComponents(manifest, pageText);
    const shippedIds = new Set(components.map((c) => c.id));
    const twinCtx = { pageText, shippedIds, siteUrl: manifest.site.url };
    const twins = await Promise.all(components.map((item) => twin(item, ui.version, twinCtx)));
    const outputs = {
      "exports/ui/components.json": stableJson({ schemaVersion: 1, package: { name: ui.name, version: ui.version }, version: ui.version, components }),
      "exports/ui/pages.json": stableJson(buildPagesExport({ pageText, pkg: ui, manifest, shippedIds })),
      "exports/ui/focus.md": focusTable(ui.version),
      "exports/ui/api.md": [
        `# ${ui.name} ${ui.version} — Component API`, "", `Theme ${ui.version}`, "",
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
        schemaVersion: 1, package: { name: ui.name, version: ui.version }, version: ui.version, component,
      });
      outputs[`exports/ui/contracts/${id}.json`] = stableJson(contract);
      outputs[`exports/ui/briefs/${id}.md`] = [
        `# ${ui.name} ${ui.version} — ${name} brief`, "", `Theme ${ui.version} · ${component.group}`, "",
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
