# @j3w1/ui 5.0.0-alpha.0 — J3Field brief

Theme 5.0.0-alpha.0 · Forms > Form structure

Import `J3Field` from `@j3w1/ui`.

The field adds no tab stop of its own; Tab reaches the control in its slot, which keeps its own keys. A disabled control is skipped. A press on the label focuses the control.

The label names the control through its for and the id the default slot passes (scope.id, from useId, so server and client renders match); a control named by aria-labelledby takes scope.labelId. The line under the control describes it: bind scope.describedBy to aria-describedby, scope.invalid to aria-invalid, scope.required to required and scope.disabled to disabled. An error replaces the help, marks the control invalid and is announced (role alert); its × glyph is hidden, so the description is the message alone. required adds a red * after the label, hidden from assistive technology, so the control's own required state is what is announced. With max, the label row shows count / max at its right, announced politely, in danger red above max. A field component nested in the slot reads the same wiring without the slot. The layout is v1.38's final computed cascade, measured in Chromium: a grid with 4 px between the label row, the control and the line under it, at most 240 px wide; the label row 18 px with the label in v5 muted at 13 px (v5.type.font-panel) / 18 px; the help in v5 muted at 11 px (v5.type.font-caption) / 16 px; the error in v5 danger at 13 / 18 px; the * in v5 active; the counter in v5 muted at 11 / 16 px with tabular figures. Disabled (by the prop or an enclosing disabled J3Fieldset) leaves the label and help in their colours and tells the control, which draws its own 38 % fade. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3field.md) · [JSON contract](../contracts/j3field.json) · [Documentation](https://j3w1.github.io/theme/components/j3field/)
