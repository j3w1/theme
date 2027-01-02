# @j3w1/ui 5.8.1 — J3ActivityRow brief

Theme 5.8.1 · Data display > Lists

Import `J3ActivityRow` from `@j3w1/ui`.

A static activity row adds no tab stop. When interactive, href (passing URL safety), or an activate listener is present, the row renders a full-row overlay control (.j3-row-action) as a single tab stop drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only; nested controls such as Retry in actions remain independent tab stops, and on coarse pointers the mobile actions toggle (.j3-row-more) draws J3Button's focus ring. Disabled rows set aria-disabled on the hit-testable root, keep static text exposed to assistive technology, mark the actions container inert, disable the built-in row action and mobile toggle, and remove slotted controls in leading, content and trailing slots from the tab order while blocking activation and moving focus out if already focused.

Shares the compact row layout (5 / 10 px padding, 8 px gaps, 1 px v5 line bottom border, 11.5 px mono text at 1.5 line height) tailored for activity and sync history: leading J3Status state (or leading slot), bold v5 item-title at rest, a leading 6 px unread dot (non-colour mark, preserved under forced-colors) plus brighter bold v5 bright rose title when unread, 11 / 16 px v5 subtle darker-rose metadata and short trailing timestamp, and an actions slot for recovery actions such as Retry. Active rows expose aria-current="true" (with Highlight/HighlightText under forced-colors on enabled rows). Safe href handling, clickable v5 hover lift, disabled guard (38 % opacity, 1 px v5 disabled border, not-allowed cursor on the hit-testable root, never lifts on hover), and coarse-pointer swipe/toggle row actions match J3ListRow. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3activityrow.md) · [JSON contract](../contracts/j3activityrow.json) · [Documentation](https://j3w1.github.io/theme/components/j3activityrow/)
