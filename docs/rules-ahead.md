# Rules ahead of the code

`spec/rules/` holds the approved 5.0 rules. This file lists the approved rules that the code does not follow yet, with the issue that closes each gap. A pull request that closes a gap deletes its row here. The file goes away with its last row.

These approved rules stay as written. The code is not there yet. Every row is closed before the 5.0.0 release, or dropped by j3w1's card; the last row closes on the release run itself. Checked against the code at 6692e2ef (Dec 24).

## A. Work that already has an issue

None is open.

## B. Small gaps

| Rule | What the code lacks today | Issue and place |
| --- | --- | --- |
| docs.sync, pkg.distribution | the site deploy and the npm publish exist but have not run for a release | closes on the 5.0.0 release run; npm later (#731) |
