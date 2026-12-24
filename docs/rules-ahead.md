# Rules ahead of the code

`spec/rules/` holds the approved 5.0 rules. This file lists the approved rules that the code does not follow yet, with the issue that closes each gap. A pull request that closes a gap deletes its row here. The file goes away with its last row.

These approved rules stay as written. The code is not there yet. Every row is closed before Job F, or dropped by j3w1's card. Checked against v5 at cae7a33f (Dec 24).

Three components are not on v5 yet: J3DocumentViewer, J3SheetViewer and J3PriceChart. Every sentence about one of them, in any rule, belongs to its row in A.

## A. Work that already has an issue

| Rule | What the code lacks today | Issue |
| --- | --- | --- |
| icon.set | the rest of the icon names through `app.use(J3w1UI)`, and the warning for a name that draws nothing | #656 (PR #657) |
| icon.set, icon.brand, overlay.hovercard | icon, brand, token and component cards with preview, search tags and copy fields | #381, #682 |
| type.reading | the page rhythm around H2, H3 and H4 | #375, #381 |
| type.sizes | a lead paragraph in the lead style | #381 |
| table.lines | token tables | #381 |
| pattern.dashboards | the three dashboards | #382 |
| finance.kit | the Finance patterns page | #382 |
| code.editor-pages | the six pages have short text but no specimens | #382 |
| code.block | docs examples with script, template and style tabs | #376 to #380 |
| component.tree | the Components overview | #375 |
| component.tree | 150 of the 153 components are on v5; the three above are missing | #291, #293, #539 |
| component.selectable | one docs page with all four ways | #381 |
| content.current-only | six component pages still print "changed from the old version" notes; they belong in the changelog | #376 to #380 |
| docs.pages, docs.foundation-pages, docs.agents | the Introduction's identity screen, live component pages, Playground, Tokens, Icons, Build a docs site, gallery pages, the copy-ready prompt | #376 to #381, #682 |
| docskit.layout, pkg.shape | the VitePress theme and its optional peer, with the 240/760/200 px layout, the Contents menu below 1200 px and the drawer inside the subpath | #703 |
| docs.speed-seo | the web fonts on the site | #375 |
| shell.sidebar-tree, text.keycaps | the count pill in a flat sidebar, and the full lit key | #683 (own kit PR) |
| chart.style | the treemap without a frame, and series without hatches or dashes outside forced colours | #755 (PR #758) |
| focus.ring, app themes | the solid ring in the Obsidian and Windows app themes; they still draw the dashed one | #746 |
| focus.ring | the light ring wherever a ring is drawn inside a primary or danger fill. It is still red and hard to see (2.52 or less): filled halves of J3SplitButton, and a primary button or a pressed danger J3ToggleButton inside J3ButtonGroup, J3Table or J3DataTable | #766 |
| colour.contrast, app themes | the disabled look with `color.v5.hint` and `color.v5.disabled-border` (`spec/foundations.md`, Interaction states, rule 5) | #746 |
| pattern.page-integrity, colour.white-mass, mobile.layout, pattern.phone | the site quality run, with its row and window measurement | #368 |
| readme.style | screenshots of the real pages, the pinned install line | #566 |
| doc.viewers, doc.sheet, doc.pdf, pkg.shape, pkg.deps, table.lines, component.behaviours, mobile.reach, pattern.phone, scroll.bar | J3DocumentViewer, J3SheetViewer and the contents of the `documents` subpath, which is an empty placeholder | #291, #293 |
| finance.kit, finance.arrows-coins, colour.red-jobs | J3PriceChart | #539 |
| component.vue-api, component.behaviours | the approved helpers `useToast`, `useConfirm`, `useClipboard`, `useHotkeys`, `useScrollArea`, `useBreakpoint`, `useTokens` and `v-j3-tooltip`; that PR adds their names to the rules | #697 (PR #706) |
| pattern.action-card | the wide form of J3FileInput from 480 px | #684 (PR #688) |

## B. Small gaps

| Rule | What the code lacks today | Issue and place |
| --- | --- | --- |
| component.selectable, component.basics | chrome isn't selectable by default (j3w1, "Text selection per component"): J3Button takes the provider's default, which is `true`, so its label can be selected. The other chrome on that list already does it right | #714; J3Button.vue:40, provider.ts:19 |
| button.states | `aria-disabled` alone does nothing on J3Button; j3w1's list says it equals disabled | #715; J3Button.vue, j3button.css:133 |
| nav.breadcrumbs-menus | the "…" button with the hidden levels. Until then a long trail wraps into two lines. The code says it waits for J3Menu, which has been there for a while | #716; J3Breadcrumbs.vue:30 |
| mobile.layout | hover looks outside `(hover: hover)` | #717; j3messagebubble.css:523, 552, 604; j3prose.css:228 |
| code.punctuation | brackets are red in JSON, tags and most TypeScript. Destructuring brackets, `${ }` in template strings, Vue's `{{ }}`, and CSS, Go, Rust, C, C# and SQL have none in red; Java, Python and Bash only some (j3w1: "why not use red for brackets parentheses and other symbols of the sort") | #718 (PR #737); code.ts, theme scopes |
| code.diff-terminal, platform.terminals | 15 of the 16 terminal colours are still the 4.x ones (ANSI 15 is #ffa2a7, the same as ANSI 7; approved is #f4eeee). j3w1 chose the new set | #719 (PR #745); exports/tokens.css:387 |
| type.files, platform.app-themes | Obsidian and Orca still set SauceCodePro. Job E | #720 (PR #743); ports/obsidian/dist/theme.css:143, ports/orca/dist/config.ghostty:26 |
| icon.j3w1 | favicon.svg is a placeholder; ICO, PNG, Apple icon and the mark in the social image, the top bar and the home hero are missing. Likely part of #381 or Job E | #721 (PR #739); site/public/, site/lib/seo.mjs |
| field.look | an invalid J3TimePicker looks like a valid one: it sets the class and `aria-invalid`, but no style uses them | #722; J3TimePicker.vue:459, 514, 540 |
| link.text | two links still use `text-decoration`: the pressed evidence link in J3Ledger, and a plain link in the text of J3MessageBubble (the browser's own underline) | #723; j3ledger.css:162, j3messagebubble.css:378 |
| link.icons | one wording: J3Link says "(opens in a new tab)", J3Prose "(opens in new tab)" | #724; J3Prose.vue:64, prose-render.ts:49 |
| platform.terminals | the editor themes of Codex, Orca and Obsidian still use the 4.x syntax colours (#82d9a0, #c7a0e8, #78d4d4). Job E | #725 (PR #743); ports/codex/dist/j3w1.tmTheme:55, ports/orca/dist/app-theme.json:88, ports/obsidian/dist/theme.css:133 |
| ci.fast-lane | tests of the removed 4.0 site are still there | #726 (PR #738); tests/dist/, tests/browser/portal.spec.js, reference-hub.spec.js |
| component.instance-marker, text.keycaps | the command palette draws its row keys with its own `<kbd>` and styles; they should be J3Kbd | #727; J3CommandPalette.vue:404, j3commandpalette.css:522 |
| mobile.layout | `enterkeyhint` is missing where Enter acts: the time picker's filter, J3DatePicker, J3EditorSearch, J3InlineEdit | #728; J3TimePicker.vue:572, J3DatePicker.vue:876, J3EditorSearch.vue:82, J3InlineEdit.vue:205 |
| mobile.reach | the expand buttons of J3JsonViewer are 16 px wide in 22 px rows, without a larger hit area | #729 (PR #741); j3jsonviewer.css:33, 66 |
| platform.release-scan | no scan of the built output for retired values and names | #730 (PR #747); scripts/ |
| docs.sync, pkg.distribution | the site deploy from a release tag is missing; the npm publish exists but has not run | #731; Job F |
| field.colour-file-tag | a single J3FileInput takes the first valid file and drops the others without a message | #733 (PR #736); J3FileInput.vue:96 |
| scroll.bar | J3JsonViewer, J3ButtonGroup and the table view of J3Chart still show the browser's own bar, and J3Money shows it in grey instead of thin and red | #734 (PR #741); j3jsonviewer.css:17, j3buttongroup.css:8, j3chart.css:553, j3money.css:71 |
| component.tree | the order "most used first" in the sidebar, overview, search groups, llms.txt and Markdown twins | #674 does the sidebar, the rest #375 |
| code.diff-terminal | comments and brackets on diff lines still use the editor colours (3.94 and 4.19 on added); a kit fix beside #746 | #746; j3diffview.css:13, :20 |
