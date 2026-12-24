# Rules ahead of the code

`spec/rules/` holds the approved 5.0 rules. This file lists the approved rules that the code does not follow yet, with the issue that closes each gap. A pull request that closes a gap deletes its row here. The file goes away with its last row.

These approved rules stay as written. The code is not there yet. Every row is closed before the 5.0.0 release, or dropped by j3w1's card; the last row closes on the release run itself. Checked against the code at 6692e2ef (Dec 24).

## A. Work that already has an issue

| Rule | What the code lacks today | Issue |
| --- | --- | --- |
| overlay.hovercard | component cards with copy fields | #381, #682 |
| type.reading | the page rhythm around H2, H3 and H4 | #375, #381 |
| type.sizes | a lead paragraph in the lead style | #381 |
| pattern.dashboards | the three dashboards | #382 |
| finance.kit | the Finance patterns page | #382 |
| code.block | the style tab of docs examples; script and template tabs are there | #381 |
| pattern.page-integrity, colour.white-mass, mobile.layout, pattern.phone | the site quality run, with its row and window measurement | #368 |
| readme.style | screenshots of the real pages, the pinned install line | #566 |

## B. Small gaps

| Rule | What the code lacks today | Issue and place |
| --- | --- | --- |
| docs.sync, pkg.distribution | the site deploy and the npm publish exist but have not run for a release | closes on the 5.0.0 release run; npm later (#731) |
