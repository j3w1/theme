# @j3w1/ui 5.0.0-alpha.0 — J3Tooltip brief

Theme 4.0.0 · Overlays > Floating

Import `J3Tooltip` from `@j3w1/ui`.

The tooltip adds no tab stop. Focusing the trigger shows it at once, and leaving or blurring the trigger hides it unless open holds it. Escape hides it.

Use the tooltip for an extra hint on a control whose name already makes sense, never as its only name, and never for buttons, links or other content people must reach; use a popover for that. While shown, the trigger (the first button, link, input or tabindex element in the slot, else the wrapper) is described by the tooltip through aria-describedby, which is removed again when it hides. Hover shows it after 500 ms; a mouse that leaves before then never shows it. On a touch screen a tap shows it and the gap grows so the hint clears a 44 px touch target. It sits 8 px above the trigger, or below when it does not fit, centred on the trigger and kept 8 px inside the visible viewport; it hides when the trigger leaves the screen or neither side fits, and follows the trigger on scroll, resize and zoom. It is a black surface in a 1 px v5 control-red frame with v5 heading text at 12 / 16 px, 4 / 8 px padding, no arrow, no shadow and at most 320 px wide less the viewport margins. shortcut adds the key after the text as a J3Kbd. open holds it shown, so a control can change its one hint in place (for example "Copied"). It rises 4 px as it fades in over v5.motion-fast; under reduced motion it just appears. It opens in the top layer, so no clipping ancestor cuts it off, and it never takes the pointer. Selection follows the provider.

[Example and API](../components/j3tooltip.md) · [JSON contract](../contracts/j3tooltip.json) · [Documentation](https://j3w1.github.io/theme/components/j3tooltip/)
