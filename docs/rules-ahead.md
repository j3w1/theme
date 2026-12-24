# Rules ahead of the code

`spec/rules/` holds the approved 5.0 rules. This file lists the approved rules that the code does not follow yet, with the issue that closes each gap. A pull request that closes a gap deletes its row here. The file goes away with its last row.

These approved rules stay as written. The code is not there yet. Every row is closed before Job F, or dropped by j3w1's card. Checked against the code at 6692e2ef (Dec 24).

## A. Work that already has an issue

| Rule | What the code lacks today | Issue |
| --- | --- | --- |
| code.block | docs examples with script, template and style tabs | #376 to #380 |
| docs.pages, docs.foundation-pages, docs.agents | live component pages, gallery pages | #376 to #381, #682 |
| readme.style | screenshots of the real pages, the pinned install line | #566 |

## B. Small gaps

| Rule | What the code lacks today | Issue and place |
| --- | --- | --- |
| docs.sync, pkg.distribution | the site deploy and the npm publish exist but have not run for a release | Job F |
| pattern.page-integrity, colour.white-mass, mobile.layout, pattern.phone | the site quality run measures white rows and windows at 1440, 1024 and 412 px and reflow at 360 and 320 px; still by review only: 360 px with touch, the phone drawer and pop-ups opened, 390 and 768 px and 844 × 390, an empty column, a missing scroll cue, and the "On phones" note. Dropped from 5.0.0 by j3w1's card of Dec 25, automated after the release | #990 |
