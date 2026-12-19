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
// C2 components: metadata imports (C2 coordinator).
import { pageHeaderMetadata, pageMetadata } from "../../packages/ui/src/metadata/page.ts";
import { cardMetadata, panelMetadata } from "../../packages/ui/src/metadata/surface.ts";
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
    keyboard: "Tab to the button. Press Enter or Space to activate it. Disabled buttons are skipped.",
    accessibility: "Use a visible action label in the default slot. The native button exposes its disabled state.",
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
    accessibility: "The default trigger is a J3Button showing the label and a chevron, with aria-expanded and aria-controls naming the panel; a trigger slot receives toggle and open and must set aria-expanded on its own control. The default trigger needs a label to have an accessible name; development builds warn when it has none. A trigger slot with no button, link, input or tabindex element anchors the panel to its first element. The panel has role group and is named by the label; its content scrolls inside a J3ScrollArea named by the label, else \"Details\". It opens in the top layer, so no clipping ancestor cuts it off. It is a black v5 canvas surface in one 1 px v5 control-red frame on all four sides, with v5 text, 8 px padding, square corners and no shadow, at least the trigger's width and at most 320 px less 6 px viewport margins. A trigger with a visible top border joins the panel: the panel overlaps its border by 1 px and the trigger takes the v5 control border while open; a frameless trigger opens 2 px clear. The panel aligns to the trigger's left edge, shifts to stay inside the visible viewport, opens below or flips above when below is too short and above has more room, and is never taller than the room on its side. It follows the trigger on scroll, resize, zoom and size changes and, while anchored, closes when the trigger leaves the screen or when the browser reports it wholly hidden by a scrolling or clipping ancestor, including a scroller inside an open shadow root, which it follows too; as a sheet it stays open when the page scrolls or an on-screen keyboard shrinks the viewport. Popovers nest: Escape and a press outside close only the top one. On a coarse pointer it is a bottom sheet over the v5 backdrop dim; a press on the dim closes it, and that press also reaches the page underneath (a known limit, j3w1/theme#190). An input in it is not focused on opening, so the on-screen keyboard does not cover it. Anchored, it rises 2 px as it fades in over v5.motion-fast and fades out with a 4 px move over v5.motion-regular; as a sheet it fades without moving; under reduced motion, or in a provider with motion reduce, it appears and goes at once. open (v-model:open) controls it; left unset, the popover keeps its own state. disabled disables the default trigger and closes the popover, emitting update:open false; an uncontrolled popover stays closed when re-enabled, while a bound open that its parent leaves true opens it again. A popover kept alive by KeepAlive closes when its page is hidden. The chevron is v5 rose at rest and when disabled, v5 bright on hover and v5 active while open, and under reduced motion it turns without a transition. Not yet ported from v1.38: the icon and count props, which wait for a J3Button icon and for J3Badge. Selection follows the provider.",
  },
  // C1 components (C1 coordinator).
  // C2 components (C2 coordinator).
  {
    name: "J3Page", ...pageMetadata,
    keyboard: "The page adds no tab stop. Its header, content and footer keep their own keyboard behavior and source order. With height set, the scroll area's viewport becomes one tab stop once its content scrolls.",
    accessibility: "Renders a main landmark, so use one page per document; to show a page inside another page, pass role=\"region\" with a name, or use a panel. A title, or an actions slot, draws a J3PageHeader with the page's one level 1 heading and the description under it; the header slot replaces that header. v1.38 values: a one-column grid with 16 px padding and a 16 px gap between header, content and footer (v5.size.space-lg); text 13 px on 18 px at the 16 px default, in rem so it follows the reader's text size, in v5 text; long words wrap anywhere instead of widening the page. The footer slot is a row ending at the right edge, 8 px between items, with a 1 px v5 line above and 8 px padding over it. height (a positive number of pixels, or a CSS length as a string) fixes the content's height and scrolls it in a J3ScrollArea named by the title; 0 or an empty string leaves it unset, as in v1.38. The scroll viewport is a tab stop, so a page with a height and no title needs an aria-label (or aria-labelledby) to give it a name. It has no scrollKey, so it keeps no scroll position. compact is accepted as in v1.38 and changes nothing on a page. On touch the column may shrink to the page width. Not yet ported from v1.38: the count prop, which waits for J3Badge (C3). Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3PageHeader", ...pageHeaderMetadata,
    keyboard: "The header adds no tab stop. The leading slot, the title and the actions keep their own keyboard behavior in source order.",
    accessibility: "A header element with the title as a heading, level 1 by default; choose the level from the surrounding document, 1 to 6 as a number or its numeric string, \"1\" to \"6\" (any other value falls back to 1). v1.38 styles levels 1 to 4; levels 5 and 6 keep the browser's heading look and inherit the row's colour and line height. Inside a page, section or article it is not a landmark; placed directly in the document body the browser exposes it as a banner. The default slot replaces the title text inside the heading; the description is a small line under it. v1.38 values: a wrapping row at least 28 px tall (the compact row height) with 8 px gaps; the title in v5 heading, bold, line height 1.3, 22, 18, 15 or 13 px for levels 1 to 4; the description 11 px on 16 px; the actions at the row's end, 11.5 px at 1.5, wrapping below the title on a narrow row. Text sizes are in rem, so they follow the reader's text size (13 px on 18 px at the 16 px default). A level 2 title takes the row's free width and the header adds 8 px below it, over the title line: one device pixel across the header's full width at its bottom edge, in v5 title-line (1 px, scaled to 0.5 at 2 dppx and 0.3334 at 3 dppx), decorative only. Not yet ported from v1.38: the count prop, which waits for J3Badge (C3). Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Panel", ...panelMetadata,
    keyboard: "The panel adds no tab stop of its own; its content keeps its own keyboard behavior and source order. With a height, content that overflows scrolls: Firefox makes the scrolling content one tab stop; Chromium does so only when the content holds no focusable control, and otherwise Tab reaches the controls inside it; Safari is not verified, and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The j3w1 bar is pointer-only and hidden from assistive technology.",
    accessibility: "A section that frames related content: its header, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). As in v1.38, a title (or an actions slot) draws the header as a J3PageHeader at level 2: the title as a level 2 heading, the description under it, the actions at the row's end, and the level 2 title line, one device pixel in v5 title-line across the header's bottom edge, 8 px under its text; the header slot replaces that header. It is drawn with a 1 px v5 line border on the v5 canvas, v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow, as measured on the v1.38 panel; its text follows the page around it. The footer is a row of its content aligned to the end, with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A panel or card inside a panel draws no frame, fill or padding. height (a positive number of pixels, or a CSS length) fixes the content's height; 0 or an empty string leaves it unset, as in v1.38; taller content scrolls through v-j3-scroll with the j3w1 bar, and without JavaScript the browser's own bar shows. label names that scrolling content as a region, and the title names it when label is unset. Only a panel with a height and a scrollKey remembers its scroll position, under exactly that key and with the same rules as J3ScrollArea's scrollKey: kept per history entry, restored on Back, Forward and reload, and unique among mounted areas. Its keyboard focus ring is the scroll area's: 1 px v5 focus red, 3 px inside the edge, never after a mouse press. Not yet ported from v1.38: the count prop, which waits for J3Badge (C3). Selection follows the provider and defaults to on for content.",
  },
  {
    name: "J3Card", ...cardMetadata,
    keyboard: "A static card adds no tab stop. A link card (href) is one link: Tab to it and press Enter to follow it. Do not put buttons, links or fields inside a link card.",
    accessibility: "A section that frames one item: its header, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). As in v1.38, a title (or an actions slot) draws the header as a J3PageHeader at level 2: the title as a level 2 heading, the description under it, the actions at the row's end, and the level 2 title line, one device pixel in v5 title-line across the header's bottom edge, 8 px under its text; the header slot replaces that header. Its resting frame is 1 px v5 control red on the v5 surface, with v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow, as measured on the v1.38 card; its own text is v5 text, regular, 13 px on 18 px at the 16 px default, in rem so it follows the reader's text size. A static card has no hover. href makes the whole card one link: on hover, where the pointer can hover (not on touch), it lifts to the v5 hover fill with a v5 edge border, and on keyboard focus it shows the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press; leave at least 3 px around it so the ring is never cut off. loading marks the card busy with aria-busy and draws v1.38's skeleton in place of the content, a status named Loading (role status), as v1.38's J3Skeleton, which assistive technology lists by that name; whether a screen reader speaks it when loading starts is not verified: three decorative lines, hidden from assistive technology, at 86, 100 and 67 % of the width, 10 px tall pills 7 px apart on the v5 skeleton colour, with one soft band (40 % of the width, peaking at v5 track) sweeping all lines together in 1.6 s, then 0.4 s of rest, for ever; under reduced motion the lines stay still on the base colour. A card that is not loading never shows a skeleton, even with no content. The footer is a row aligned to the end with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A card inside a card or a panel draws no frame, fill or padding. Do not put buttons, links or fields inside a link card. Build kit surfaces such as a balance hero from J3Card rather than a private card style. Not yet ported from v1.38: the count prop, which waits for J3Badge (C3). Selection follows the provider and defaults to on for content.",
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
