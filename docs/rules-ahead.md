# Rules ahead of the code

`spec/rules/` holds the approved 5.0 rules. This file lists the approved rules that the code does not follow yet, with the issue that closes each gap. A pull request that closes a gap deletes its row here. The file goes away with its last row.

These approved rules stay as written. The code is not there yet. Every row is closed before Job F, or dropped by j3w1's card. Checked against the code at 6692e2ef (Dec 24).

One component is not on v5 yet: J3SheetViewer. Every sentence about it, in any rule, belongs to its row in A.

## A. Work that already has an issue

| Rule | What the code lacks today | Issue |
| --- | --- | --- |
| icon.set, icon.brand, overlay.hovercard | icon, brand, token and component cards with preview, search tags and copy fields | #381, #682 |
| type.reading | the page rhythm around H2, H3 and H4 | #375, #381 |
| type.sizes | a lead paragraph in the lead style | #381 |
| table.lines | token tables | #381 |
| pattern.dashboards | the three dashboards | #382 |
| finance.kit | the Finance patterns page | #382 |
| code.editor-pages | the six pages have short text but no specimens | #382 |
| code.block | docs examples with script, template and style tabs | #376 to #380 |
| component.tree | the Components overview | #375 |
| component.tree | 152 of the 153 components are on v5; J3SheetViewer is missing | #293 |
| component.selectable | one docs page with all four ways | #381 |
| content.current-only | six component pages still print "changed from the old version" notes; they belong in the changelog | #376 to #380 |
| docs.pages, docs.foundation-pages, docs.agents | the Introduction's identity screen, live component pages, Playground, Tokens, Icons, Build a docs site, gallery pages, the copy-ready prompt | #376 to #381, #682 |
| docskit.layout, pkg.shape | the VitePress theme and its optional peer, with the 240/760/200 px layout, the Contents menu below 1200 px and the drawer inside the subpath | #703 |
| docs.speed-seo | the web fonts on the site | #375 |
| shell.sidebar-tree, text.keycaps | the count pill in a flat sidebar, and the full lit key | #683 (own kit PR) |
| chart.style | series without hatches or dashes outside forced colours | #755 (PR #758) |
| pattern.page-integrity, colour.white-mass, mobile.layout, pattern.phone | the site quality run, with its row and window measurement | #368 |
| readme.style | screenshots of the real pages, the pinned install line | #566 |
| doc.viewers, doc.sheet, doc.pdf, pkg.shape, pkg.deps, table.lines, component.behaviours, mobile.reach, pattern.phone, scroll.bar | J3SheetViewer | #293 (PR #573) |
| pattern.action-card | the wide form of J3FileInput from 480 px | #684 (PR #688) |

## B. Small gaps

| Rule | What the code lacks today | Issue and place |
| --- | --- | --- |
| mobile.reach | the expand buttons of J3JsonViewer are 16 px wide in 22 px rows, without a larger hit area | #729 (PR #741); j3jsonviewer.css:33, 66 |
| docs.sync, pkg.distribution | the site deploy from a release tag is missing; the npm publish exists but has not run | #731; Job F |
| scroll.bar | J3JsonViewer, J3ButtonGroup and the table view of J3Chart still show the browser's own bar, and J3Money shows it in grey instead of thin and red | #734 (PR #741); j3jsonviewer.css:17, j3buttongroup.css:8, j3chart.css:553, j3money.css:71 |
| component.tree | the order "most used first" in the sidebar, overview, search groups, llms.txt and Markdown twins | #674 does the sidebar, the rest #375 |
