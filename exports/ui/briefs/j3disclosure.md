# @j3w1/ui 5.0.0-alpha.0 — J3Disclosure brief

Theme 5.0.0-alpha.0 · Navigation > In the page

Import `J3Disclosure` from `@j3w1/ui`.

The disclosure trigger is a native button tab stop. Enter and Space toggle the expanded state and emit update:open. Disabled disclosures cannot be focused or toggled.

Renders a native button with aria-expanded true or false (and aria-controls pointing to the expanded body) above a conditionally rendered content body. The default full-width row draws a bold 13 px / 1.4 v5 heading trigger with 6 x 12 px padding, a trailing 16 px v5 rose chevron (›) that rotates 90 deg when open, v5 selected hover fill on hover-capable pointers, and an indented 11.5 px / 1.6 v5 rose reading body bounded by the reading measure. Setting variant="summary" or passing summaryItems switches to the compact summary form with a leading 14 px v5 rose chevron, 12 px / 1.4 v5 rose trigger (lifting to v5 heading on v5 selected under hover) formatted as "<summaryPrefix>: <first items> and N more", and a 12 px v5 subtle indented body listing all items unless the default slot overrides it. Disabled disclosures dim to 38 % with cursor not-allowed and no hover lift. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside the trigger (Highlight under forced colours), never after a mouse press. Reduced motion disables chevron and background transitions. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3disclosure.md) · [JSON contract](../contracts/j3disclosure.json) · [Documentation](https://j3w1.github.io/theme/components/j3disclosure/)
