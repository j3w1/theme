# @j3w1/ui 5.0.0-alpha.0 — J3Splitter brief

Theme 5.0.0-alpha.0 · Layout > Page

Import `J3Splitter` from `@j3w1/ui`.

The divider is one tab stop. Left and Right move it two percentage points, Home and End move it to min and max. While dragging it with the pointer, Escape puts it back where the drag began.

The divider is a vertical separator named by label (default "Resize panels") with aria-valuenow, aria-valuemin and aria-valuemax in percent. The value is the first pane's share of the width, rounded to a whole percent and kept between min (default 15) and max (default 85). As v1.38 measures it: a 1 px v5 track frame on the canvas, panes inset 8 / 12 px, a 10 px divider column with a 1 px active-red line and a grip of three 4 px dots 7 px apart, both turning accent red with a 2 px line on hover and while dragging, and a 1 px v5 focus ring 2 px outside the divider on keyboard focus. On a touch screen every drag that starts on the divider moves it; the page scrolls from the panes. With stack, a screen 600 px wide or less shows the panes as one column with a 12 px gap and no divider.

[Example and API](../components/j3splitter.md) · [JSON contract](../contracts/j3splitter.json) · [Documentation](https://j3w1.github.io/theme/components/j3splitter/)
