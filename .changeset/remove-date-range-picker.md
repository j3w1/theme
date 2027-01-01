---
"@j3w1/ui": major
---

Remove `J3DateRangePicker` and its `startPlaceholder`/`endPlaceholder` props. Use `<J3DatePicker range />` instead to pick a date range (`{ start, end }`) in one compact 24 px content-width field with one calendar popover on desktop and a stacked scrollable bottom sheet with a Confirm button on touch/narrow screens. Also tighten `J3DatePicker` (single and range) to 24 px pointer-screen height and content-sized widths.
