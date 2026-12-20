# @j3w1/ui 5.0.0-alpha.0 — J3Drawer brief

Theme 5.0.0-alpha.0 · Overlays > Dialogs

Import `J3Drawer` from `@j3w1/ui`.

Built on J3Dialog: while closed, the drawer adds no tab stop; open it via v-model:open (the exposed open() and close() methods request a parent-owned update:open change). Opening shows a modal dialog in the top layer, locks background scroll without layout shift, traps Tab and Shift+Tab across all sequential tab stops inside the drawer, and returns focus to the opener on close. Escape gives any topmost open popup first refusal, cancels an active header swipe without closing, and otherwise closes the drawer unless persistent or busy; backdrop presses, header swipes past the threshold, the Close button, and slot close callbacks obey the same busy guard. KeepAlive deactivation releases the scroll lock and reactivation resumes while open stays true.

A full-height modal side panel built on J3Dialog (role dialog, aria-modal true, named by its title, defaulting to "Details", with aria-busy="true" and a polite status announcement when busy=true) on v5 canvas over color.v5.backdrop (D-055). side="right" (default) uses a 1 px v5 control frame, docks to the right edge at 320 px (480 px for md or lg) and full viewport height on desktop, and becomes a bottom sheet (full width, anchored above the visual viewport bottom, auto height up to 85 dvh) on narrow phones (600 px and below) with swipe-down dismissal on the header. side="left" uses a 1 px v5 line frame (v1.38 html:2194) and stays a full-height side panel on the left edge at every viewport (capped at 100 vw minus 48 px on narrow phones, used for mobile navigation drawers). Reuses J3Dialog's wrapping 40 px min-height header, one-device-pixel title line, tertiary icon-only J3Button Close action, J3ScrollArea body, and optional header-actions and footer slots with the scroll-aware footer divider. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3drawer.md) · [JSON contract](../contracts/j3drawer.json) · [Documentation](https://j3w1.github.io/theme/components/j3drawer/)
