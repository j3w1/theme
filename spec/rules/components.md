# Every component

## component.tree

**Rule:** Components are grouped by job: Layout, Text and content, Actions, Forms, Navigation, Data display,
Charts, Feedback and Overlays; then, under a Kits caption, Finance, Documents and media, Messaging, Docs kit
and Developer tools, in that order. Subgroups hold at most 8, most used first; each component has one home and
links to neighbours under Related; group titles show a count; the Components overview mirrors the tree. The
component inventory names all 153 components, including J3Provider, J3ConfirmDialog, J3VirtualList,
J3ShortcutsDialog, J3RelativeTime, J3JsonViewer, J3LogViewer and J3Prose, and gives each one its docs route,
states to test and rules. Exports, docs pages, examples and search list the same set.

**Why:** people look for a component by what they are doing.

**Do / Don't:** Do link a component from its second home. Don't list it twice or drop one by inference.

**Check:** `tests/site-page-map.test.js`, `ui/exports.test.ts`, `tests/ui-page-text.test.js`.

## component.basics

**Rule:** Names are `J3` + PascalCase, files `J3<Name>.vue`, CSS classes `j3-*`; token names stay stable. Vue
3.5 + TypeScript; one template and one stylesheet per component (`packages/ui/src/styles/components/`), every
instance rendered from it. A stylesheet never reaches into another component: the owner offers a documented
custom property or prop, and the container that needs it sets it. Every component takes `selectable` (`true`,
`false`, `'all'`): chrome is not selectable, content is. Only 5.0 styles and values render; the release scan
fails on retired values. Native browser popups never appear: no `<select>`, `<datalist>` or native date, time,
colour or number inputs; native elements stay underneath only for semantics, fully restyled. The one exception
is J3FileInput's file bridge: a hidden native file input that the kit opens from its own Browse action, never
shown.

**Why:** one predictable kit for people and agents.

**Do / Don't:** Do use J3Select. Don't ship a native `<select>` or a visible file input.

**Check:** `tests/css-prefix.test.js`, `ui/css-split.test.ts`, `tests/ui-cli-check.test.js`.

## component.a11y

**Rule:** Every control is reachable by Tab; composite widgets (tabs, menu, listbox, segmented, date grid,
tree) are one tab stop with roving tabindex and arrow keys inside; stepper buttons sit outside the tab order;
Esc closes overlays and returns focus to the opener; Home/End where a list has them. Busy controls set
`aria-busy` and announce "Saving" (or the action's word) politely, through a status element that exists before
the work starts and stays the same element; a switch names itself ("Saving: Email alerts"). Status is never
colour alone. Each component page lists its keyboard and ARIA rows.

**Why:** a public kit must work without a mouse.

**Do / Don't:** Do follow the WAI-ARIA pattern for the widget. Don't invent key bindings.

**Check:** axe and keyboard journeys in each component's browser test.

## component.vue-api

**Rule:** The kit uses current Vue patterns: `defineModel` for v-model; generic typed components where the
value type varies (`J3Select<T>`, `J3DataTable<Row>`); scoped slots; provide/inject for J3Provider;
composables `useToast`, `useConfirm`, `useClipboard`, `useHotkeys`, `useScrollArea`, `useSelectable`,
`useBreakpoint`, `useTokens`, `useJ3Config` and `usePrivacyMode`; directives `v-j3-tooltip`,
`v-j3-selectable` and `v-j3-scroll`; the browser's top layer for overlays; optional engines loaded on demand; J3ErrorState as an
error boundary (`onErrorCaptured`); `useId` for stable ids; exposed methods through `defineExpose` (such as
`focus()` and `open()`). Links, tabs, sidebar items and breadcrumbs accept a vue-router `to`, without the kit
importing vue-router. Docs examples are typed and generic where the component is.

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

**Rule:** Every component instance carries `data-j3-cmp="J3Name"` from its one source. An element that looks
like a kit component but has no marker is a defect.

**Why:** a private copy of a component is the first step to drift.

**Do / Don't:** Do render through the component. Don't copy its markup.

**Check:** each component's unit test in `packages/ui/tests/`, review.

## component.behaviours

**Rule:** Kit behaviours that apps rely on: J3Provider sets `selectable`, motion, locale (which also sets the
time zone for times) and icons for its subtree. J3ConfirmDialog asks before a destructive action and names it;
`await confirm({ title, danger })` from `useConfirm` opens it and resolves true or false.
Long lists render only what is near the view: J3VirtualList for rows of one height; J3MessageList above 200
messages, with measured heights; J3DataTable above 200 rows without pages, keeping its real table; J3LogViewer
for its lines. J3Splitter has a keyboard handle. J3ShortcutsDialog lists the shortcuts it is given: those
registered with `useHotkeys`, whose list opens on "?", or a viewer's own, which the viewer opens on "?". J3RelativeTime shows "Now", "3 min ago", "4 hr ago", then "Wed 19:02" under six
days and "Nov 3" after that, and the full short date and time on hover, in the provider's locale and time
zone. J3InlineEdit saves on Enter and cancels on Escape. J3JsonViewer copies a path or a value. J3LogViewer
has levels, a filter, follow-tail and virtual scroll. J3Prose renders its slot, or a Markdown string through
`markdown`; raw HTML in that string shows as text.

**Why:** these behaviours are the reason the components exist.

**Do / Don't:** Do use `useConfirm` instead of a hand-made dialog. Don't pass HTML to J3Prose and expect it
to render.

**Check:** `browser/virtual-list.spec.mjs`, `browser/inline-edit.spec.mjs`, `browser/runtime-tools.spec.mjs`,
`browser/shortcuts-dialog.spec.mjs`, `browser/composables.spec.mjs`, `ui/markdown.test.ts`.
