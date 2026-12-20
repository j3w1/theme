# @j3w1/ui 5.0.0-alpha.0 — J3CopyButton brief

Theme 5.0.0-alpha.0 · Actions > Buttons

Import `J3CopyButton` from `@j3w1/ui`.

Tab reaches the button unless disabled. Enter copies on press and Space on release. Focus stays on the button. The 1 px solid v5 focus ring sits 2 px outside the button and appears only on keyboard focus. A long visible value scrolls horizontally and has its own tab stop.

The label names the native button and showLabel also displays it. The icon-only button has an 18 px icon in a 32 px square with a v5 edge frame. The labelled button is 24 px tall with a 16 px icon, an 8 px gap and an 11.5 px rose label. Both use an 18 px line. A pointer hover fills the button and removes the icon-only frame. Disabled buttons stay at 38% opacity and keep their frame. The Clipboard API writes text, or the visible selectable value when supplied. Success emits copy with the copied string and shows a green check. Failure emits error with the original reason and shows a danger cross. The label stays in place. A shared polite status announces Copied or Copy failed. After 1.2 seconds the copy icon returns. Reduced motion skips the icon animation. Set state to preview a result.

[Example and API](../components/j3copybutton.md) · [JSON contract](../contracts/j3copybutton.json) · [Documentation](https://j3w1.github.io/theme/components/j3copybutton/)
