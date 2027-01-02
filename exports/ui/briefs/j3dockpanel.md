# @j3w1/ui 5.8.1 — J3DockPanel brief

Theme 5.8.1 · Overlays > Dialogs

Import `J3DockPanel` from `@j3w1/ui`.

While closed, the panel adds no tab stop; open it via v-model:open (or the exposed open() and close() methods). Opening moves focus to the panel (tabindex -1) without scrolling. Tab moves through header actions, the Close or Back button, body controls and footer actions in source order. Pressing Escape closes the panel unless persistent, an open modal dialog, or an open popup inside the panel handles it first. Closing returns focus to the element that was focused before opening.

A full-height docked side panel with zero margin, zero shadow, square corners and true-black v5 canvas. In docked mode (>= 1024 px) it renders in normal document flow as role="complementary" beside the page content so the content shrinks beside it, separated by a quiet 1 px v5 divider hairline on its inner edge, with a header title, optional title-extra and header-actions slots, a tertiary Close J3IconButton, a J3ScrollArea body and an optional footer. When room narrows, right panels switch to content-fill (600-1023 px, filling the content area beside railOffset) and narrow viewports (< 600 px, or < 1024 px on the left) switch to full-screen with zero margin, exposing role="dialog", aria-modal="true" and a tertiary Back J3Button. Reduced motion disables slide-in animations; forced colours draw CanvasText borders. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3dockpanel.md) · [JSON contract](../contracts/j3dockpanel.json) · [Documentation](https://j3w1.github.io/theme/components/j3dockpanel/)
