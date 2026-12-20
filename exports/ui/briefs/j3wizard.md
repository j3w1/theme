# @j3w1/ui 5.0.0-alpha.0 — J3Wizard brief

Theme 5.0.0-alpha.0 · Forms > Form structure

Import `J3Wizard` from `@j3w1/ui`.

Tab moves through the step content, Back when enabled, any extra actions and Next or Finish. Enter and Space activate the focused button. Focus stays on the button while it remains enabled. If it becomes disabled, focus moves to an available action or, if none is available, to the step content. Back has a 2 px focus offset, the primary action 1 px, and the step body fallback 1 px inside its edge (tabindex -1, out of Tab order), all with a 1 px solid v5 focus ring on keyboard focus only (Highlight under forced colours).

Name the section with aria-label or aria-labelledby. The ordered list marks the current step with aria-current=step and a solid dot, completed steps with a check and hidden done text, and future steps with an open circle. Separate polite live regions announce the step number, total and name, and the busy action. Supply the required steps prop as an array of strings, numbers or objects with label, title or name. Bind the zero-based index with v-model. The default slot receives the index and original step. An empty list or invalid index leaves no current step and disables both navigation buttons. The slot then receives index -1 and step undefined. Use the actions slot before the primary button. Back is disabled on the first step. disabled blocks only the forward action. busy disables Back and keeps the primary action focused with aria-busy, aria-disabled and a 12 px arc. Finish emits finish without changing the index. The 520 px maximum width frame has a 1 px v5 line on canvas, 13 px text on an 18 px line, 10 by 12 px list padding, 8 px gaps, 12 px body padding and 8 by 12 px action padding. Selection defaults to on for content.

[Example and API](../components/j3wizard.md) · [JSON contract](../contracts/j3wizard.json) · [Documentation](https://j3w1.github.io/theme/components/j3wizard/)
