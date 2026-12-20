# @j3w1/ui 5.0.0-alpha.0 — J3Fieldset brief

Theme 5.0.0-alpha.0 · Forms > Form structure

Import `J3Fieldset` from `@j3w1/ui`.

The fieldset adds no tab stop; Tab moves through its controls in source order. While disabled every control inside is disabled natively and skipped.

A native fieldset named by its legend, so assistive technology announces the group with each control. disabled disables every form control inside natively and tells each J3Field inside, so its slot's disabled is true. The look is v1.38's final computed cascade, measured in Chromium: a grid with 12 px between children, 12 px top and bottom and 14 px side padding, a 1 px v5 line frame on the v5 canvas, square corners; the legend in the top border at 12 px bold in v5 heading with 4 px either side; disabled turns the frame to the v5 disabled border and fades the legend to v5.state.disabled-opacity, while each control draws its own disabled look. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3fieldset.md) · [JSON contract](../contracts/j3fieldset.json) · [Documentation](https://j3w1.github.io/theme/components/j3fieldset/)
