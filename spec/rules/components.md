# Every component

## component.tree

**Rule:** Components are grouped by job: Layout, Text and content, Actions, Forms, Navigation, Data display,
Charts, Feedback and Overlays; then, under a Kits caption, Finance, Documents and media, Messaging, Docs kit
and Developer tools, in that order. Subgroups hold at most 8, most used first; each component has one home and
links to neighbours under Related; group titles show a count; the Components overview mirrors the tree. The
kit has 153 components, among them J3Provider, J3ConfirmDialog, J3VirtualList, J3ShortcutsDialog,
J3RelativeTime, J3JsonViewer, J3LogViewer and J3Prose. Exports, docs pages, examples and search list the same
set.

**Why:** people look for a component by what they are doing.

**Do / Don't:** Do link a component from its second home. Don't list it twice or drop one by inference.

**Check:** `tests/site-docs-data.test.js`, `tests/ui-page-text.test.js`, review.

## component.basics

**Rule:** Names are `J3` + PascalCase, files `J3<Name>.vue`, CSS classes `j3-*`; token names stay stable. Vue
3.5 + TypeScript; one template or render function per component, and component styles in
`packages/ui/src/styles/components/` (layout, provider and wrapper components share a stylesheet). A new style
does not reach into another component: the owner offers a documented custom property or prop, and the
container that needs it sets it. Every component takes `selectable` (`true`, `false`, `'all'`): chrome is not
selectable, content is. Only 5.0 styles and values render. Native browser pickers never appear: no `<select>`,
`<datalist>` or native date, time, colour or number inputs; native elements stay underneath only for
semantics, fully restyled. The one exception is J3FileInput's file bridge: a hidden native file input that the
kit opens from its own Browse action, never shown.

**Why:** one predictable kit for people and agents.

**Do / Don't:** Do use J3Select. Don't ship a native `<select>` or a visible file input.

**Check:** `tests/css-prefix.test.js`, `ui/css-split.test.ts`, `tests/ui-cli-check.test.js`.

## component.a11y

**Rule:** Every control is reachable by Tab; composite widgets (tabs, menu, listbox, segmented, date grid,
tree) are one tab stop with arrow keys inside, by roving tabindex or by `aria-activedescendant` when an input
drives the list; stepper buttons sit outside the tab order; Esc closes overlays, unless they are persistent or
busy, and returns focus to the opener; Home/End where a list has them. Busy controls set `aria-busy`; a switch
says "Saving" with its name ("Saving: Email alerts") and a field says "Checking", politely, through a status
element that is there before the work starts and stays the same element. Status is never colour alone. Each
component page lists its keyboard and ARIA rows.

**Why:** a public kit must work without a mouse.

**Do / Don't:** Do follow the WAI-ARIA pattern for the widget. Don't invent key bindings.

**Check:** keyboard journeys in the browser tests, and axe where a test runs it.

## component.vue-api

**Rule:** The kit uses current Vue patterns: `v-model` through `modelValue` and `update:modelValue`; generic
typed components where the value type varies (`J3Select<T>`, `J3Multiselect<T>`, `J3WorkspaceSwitcher<T>`);
scoped slots; provide/inject for J3Provider; composables `useToast`, `useConfirm`, `useClipboard`,
`useHotkeys`, `useScrollArea`, `useBreakpoint`, `useTokens`, `useSelectable`, `useJ3Config` and
`usePrivacyMode`; directives `v-j3-tooltip`, `v-j3-selectable` and `v-j3-scroll`; the browser's top layer for popups, dialogs and drawers;
optional engines loaded on demand; J3ErrorState as an error boundary (`onErrorCaptured`); `useId` for stable
ids; exposed methods through `defineExpose` (such as `focus()` and `open()`). Links, sidebar items and
breadcrumbs accept a vue-router `to`, without the kit importing vue-router. Docs examples are typed, and
generic where the component is.

**Why:** agents and people expect a Vue kit to work like Vue.

**Do / Don't:** Do type the slot props. Don't require a global event bus.

**Check:** `vue-tsc` in the `check` job, `tests/ui-api.test.js`, `ui/composables.test.ts`.

## component.selectable

**Rule:** `selectable` has role defaults: content is selectable, chrome is not; editable fields are always
selectable. It is set four ways, all shown on one docs page: `<J3Provider :selectable>`, `app.use(J3w1UI, {
selectable })`, the `v-j3-selectable` directive and the `useSelectable()` composable. The DOM shows the result
as `data-j3-selectable`.

**Why:** one switch per app, with per-component overrides.

**Do / Don't:** Do let a value in a table be selectable. Don't make button labels selectable.

**Check:** `ui/provider.test.ts`.

## component.instance-marker

**Rule:** Every instance is rendered by its component, from one source, and carries the component's `j3-`
class. Most components also put `data-j3-cmp="J3Name"` on their root, so tools can find them. An element that
looks like a kit component but was not rendered by one is a defect.

**Why:** a private copy of a component is the first step to drift.

**Do / Don't:** Do render through the component. Don't copy its markup.

**Check:** `j3w1-ui check` finds copied core styles in apps (`tests/ui-cli-check.test.js`); review.

## component.behaviours

**Rule:** Kit behaviours that apps rely on: J3Provider sets `selectable`, motion, locale, time zone and icons
for its subtree; without a time zone, times use the reader's own. J3ConfirmDialog asks before a destructive
action and names it; `await confirm({ title, danger })` from `useConfirm` opens the one the app draws and
resolves true or false. Long lists render only what is near the view: J3VirtualList for rows of one height;
J3MessageList above 200 messages, with measured heights; a read-only J3DataTable with a `rowKey` above 200
rows without pages, keeping its real table; J3LogViewer for its lines. J3Splitter has a keyboard handle.
J3ShortcutsDialog lists the shortcuts it is given; the text, image, document and sheet viewers open theirs on
"?", and `useHotkeys` registers an app's shortcuts and opens their list on "?". J3RelativeTime shows "Now", "3 min ago", "4 hr ago", then "Wed 19:02" under six days and "Nov 3" after
that, and on hover the weekday with the time, or the short date with the time after six days, in the
provider's locale and time zone. J3InlineEdit saves on Enter and cancels on Escape. J3JsonViewer copies a
row's path or the whole document. J3LogViewer has levels, a filter, follow-tail and virtual scroll. J3Prose
renders its slot, or a Markdown string through `markdown`; raw HTML in that string shows as text.

**Why:** these behaviours are the reason the components exist.

**Do / Don't:** Do use `useConfirm` or J3ConfirmDialog instead of a hand-made dialog. Don't pass HTML to J3Prose and expect it
to render.

**Check:** `browser/virtual-list.spec.mjs`, `browser/chat-messages.spec.mjs`, `browser/tables.spec.mjs`,
`browser/splitter.spec.mjs`, `browser/text.spec.mjs`, `browser/inline-edit.spec.mjs`,
`browser/runtime-tools.spec.mjs`, `browser/shortcuts-dialog.spec.mjs`,
`browser/composables.spec.mjs`, `ui/markdown.test.ts`.


## component.multi-select

**Rule:** Listing components (`J3List`/`J3ListRow`, `J3Table` including `stack` card mode, `J3DataTable`,
`J3VirtualList`, `J3FileBrowser` explorer rows, `J3MessageList`, and `J3DocumentGallery`) share one optional
multi-select behaviour via `multiSelect` (default `false`; `J3DataTable.selectRows` and `J3MessageList.selection`
remain compatible aliases) backed by `useMultiSelect`. When off, existing behaviour is unchanged. When on:
checkboxes stay hidden at rest (`opacity: 0`, keeping Tab and screen-reader reachability), reveal on fine-pointer
row hover or keyboard focus with **0 px layout shift** (showing or hiding checkboxes or the selection bar moves
nothing horizontally or vertically in any listing component — including `J3Table` `stack` card mode, `J3DataTable`,
`J3List` with `#toolbar`, and rows with thumbnails or ID text — across mouse, keyboard, touch long press, selection
mode entry/exit, and narrow 412 px wrapping), and all appear once selection mode starts on the first tick or a touch/pen long press
(~520 ms, cancelled by scroll or >9 px movement); when a component has a toolbar (`J3List` `#toolbar`,
`J3DocumentGallery`, `J3FileBrowser`), the selection bar takes the exact place and height of the toolbar it replaces
and overlays downward if buttons wrap, and otherwise floats out of flow so content moves 0 px; row clicks toggle in selection mode; `Shift+click` and
`Shift+Space` select the contiguous enabled range from the last anchor (including off-DOM rows in virtualised
lists); `Escape` or `Done` clears and exits selection mode; a persistent `aria-live="polite"` status announces the
count; "Select all" targets only the currently visible/filtered enabled rows, and filtering prunes hidden selected
rows. A label-less `J3Checkbox` draws its `:focus-visible` indicator flush on its 16 px box so keyboard focus
never reads as a second concentric square, and a plain mouse press never draws it.

**Why:** one predictable multi-select behaviour across every list in the kit, without per-app reimplementation (D-100).

**Do / Don't:** Do pass `multi-select` with `v-model:selected` and `#selectionActions`. Don't show permanent
checkboxes at rest or keep hidden filtered rows selected.

**Check:** `browser/multi-select.spec.mjs`, `browser/chat-messages.spec.mjs`, `ui/multi-select.test.ts`.
