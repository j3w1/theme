# @j3w1/ui 5.0.0-alpha.0 — J3VersionSwitch brief

Theme 5.0.0-alpha.0 · Docs kit > Navigation

Import `J3VersionSwitch` from `@j3w1/ui/docs`.

Tab reaches the version trigger button. Enter, Space, ArrowDown or ArrowUp opens the J3Menu popover (or bottom sheet on coarse pointers), Arrow keys move across releases, Enter or Space selects a release, and Escape closes the menu and restores focus to the trigger. The trigger draws J3Button's 1 px solid v5 focus ring 2 px outside its edge and menu items draw J3Menu's 1 px inset ring, on keyboard focus only.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Wraps J3Menu in a compact version-chip shell (min-height 18 px, 0 6 px padding, 1 px v5 line frame, v5 bright caption text) showing the active release label and listing available releases with optional id, href, disabled and checked flags. Unsafe href schemes are refused by J3Menu. select emits the normalized release option with its preserved id; open supports controlled v-model:open or uncontrolled state. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3versionswitch.md) · [JSON contract](../contracts/j3versionswitch.json) · [Documentation](https://j3w1.github.io/theme/components/j3versionswitch/)
