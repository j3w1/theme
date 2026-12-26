# Obsidian port implementation and audit

Maintainer contract for the [installation guide](README.md). The port is
**experimental**, dark-only and unverified by the repository's real-import
protocol. The Windows Obsidian 1.13.7 import was reported by the user; that
report does not establish artifact digests or manual keyboard, zoom,
screen-reader or full protocol observations, so `testedVersions` and
`evidence` stay empty. No Android import is recorded; the mobile, tablet and
phone root rules are source-audited only. Structural source checks against
1.13.4 and 1.13.7 are not real imports.

## Scope and semantic mapping

`npm run generate` emits the manifest from `theme.json` and the CSS from
`mapping.json` and the resolved default profile; never edit `dist/` by hand.
`mapping.json` partitions every resolved token, including inspection-only
primitives; `capabilities.json` records mapped, inherited, unsupported and
out-of-scope distinctions. Its `themeRevision` identifies the canonical token
basis and proves no host execution. Pending uses remain use-and-report under
D-007 (control boundary) and D-008 (divider); this port does not approve them.

Native surface variables keep the Markdown canvas, sidebars, settings panels,
fields and bars true black on `color.v5.canvas`, and menus, popovers, command
surfaces and dialogs on `color.v5.raised`. Only the alternate background
(`--background-primary-alt`) uses `color.v5.strip`.

Typography follows D-033 with no port-only override. Reading View and CM6 note
bodies use `color.v5.text`; content titles (`--inline-title-color`) and
`--h1-color` through `--h6-color` use `color.v5.heading`. `--bold-color: inherit`
is a structural rule, not a color mapping: bold keeps its surrounding
foreground (rose body, muted text, links, near-white headings). Italic and
setting-group headings use `color.v5.bright`; links, syntax and controls keep
their own mappings. Secondary chrome is muted and metadata subtle; settings
descriptions, command results and other UI text stay rose. Android uses the
same generated theme; earlier implementation evidence remains historical.

File Explorer, Search and Backlinks inherit native variables. Navigation,
tabs and prompt results take `color.v5.select` with a two-pixel indicator;
window-inactive tabs use separate inactive fill/text/indicator. Native
core-plugin panels that consume semantic variables inherit them, with no claim
about every core-plugin view. PDF/print, Canvas/Graph data colors and
non-status callout colors are out of scope.

Text selection, CM6 selection and keyboard focus have separate assignments.
The CM6 scroller scopes the editor fill over `.cm-content` and its sibling
`.cm-selectionLayer`; native `::selection` and drawn selection inherit it.
Which layer a mode draws, table-widget exceptions and selected syntax
foregrounds remain native; uniform selection rendering is not claimed.
Obsidian keeps the same foreground during search and selection. Internal,
external and unresolved links use the v5 keyword rose and keep their
underline. Code comments use the muted syntax operator rose. On a search
match (`color.v5.diff-change`) the contrast ratios are 5.32:1 for links and
5.68:1 for comments. On selected text (`color.v5.select`) they are 5.44:1
and 5.81:1. The ordinary link and syntax comment roles fall below 4.5:1 on
both fills. Hover colors and the selection and match fills are unchanged.

Status/error/warning/success text and error/warning/success/info callouts use
matching status roles; host glyphs remain. Monochrome `--code-*` variables
cover editor and Reading View code. The host shares values/tags/regex
categories, so distinct constant/type/attribute categories are unsupported
rather than falsely mapped. Opt-in hued syntax is out of scope.

All three theme family variables carry the canonical mono fallback stack;
Obsidian's explicit user font overrides take precedence. No font binary is
bundled; font sizes, relative headings, line heights and zoom stay native.
Compact prompt rows use a minimum height, not a clipping height; the native
search input grows with text from a comfortable minimum, and only its start
padding is compact so the native clear-button end space stays. Selected prompt
notes, flair, faint text and actions use on-selection text. Tree rows and
main/sidebar tabs reserve transparent indicator borders at rest.

## Compatibility and deviations

The manifest's `minAppVersion` is **1.13.4**, the earliest public 1.13.x
source audited here, not a claim that earlier releases fail. Every emitted
native variable has a definition and consumer in 1.13.4 and 1.13.7 `app.css`;
selector hooks and cascade facts are audited in both. Definitions alone do not
count as mapping coverage. Inert warning tint, heading-formatting, modal-shadow
and touch-radius-l keys are omitted. Official developer documentation is
pinned to revision `c56c7e770ba25dd0ea392aacf4588f9425970d36`.

- Native focus geometry remains, as a host limit: the audited hooks expose the
  ring's color (`--background-modifier-border-focus`) but no variable for its
  width. Buttons write a three-pixel solid shadow ring as a literal, so the
  1px 5.0 ring (`v5.size.hair`) cannot be set there; fields/selects/radio/
  checkbox/slider/toggle retain host rings and timing. Rings take
  `color.v5.focus`; filled primary, checked, warning and destructive-confirmation controls recolor
  the same indicator to `color.v5.heading`. The prompt
  suppresses its ring, so only it gets the 5.0 ring on `:focus-visible`: one
  solid `v5.size.hair` line in `color.v5.focus`, inset by 2px because the
  prompt clips an outside ring.
  Fields also focus on pointer input; container/invalid offsets are inherited
  or unsupported.
- Geometry variables are square. Host-only tab joins, platform widgets,
  plugin geometry and mobile layout can diverge; native target sizes remain
  except bounded compact prompt rows. User/system dialogs stay native. No
  universal geometry or accessibility conformance is claimed.
- Plain destructive buttons keep danger text and an active border at rest and
  take the hover fill with heading text on hover and mobile tap. Their focus
  ring stays `color.v5.focus` there too. Destructive confirmations keep their
  `color.v5.red-solid` fill in every enabled state. Warning confirmations keep
  desktop error fills and mobile standard-button fills (`color.v5.canvas`),
  with danger text measured on that fill. Disabled and
  aria-disabled buttons share one look for every variant, with no hover or press
  change: a `color.v5.hint` label at full opacity, a transparent fill and a
  `color.v5.disabled-border` frame.
- Native action variables conflate pressed/hover states. Unmapped action,
  inactive-navigation, diagnostic stripe/underline and editor search/current-
  line roles have precise capability reasons; equal hex values add no coverage.
- Four audited contexts (phone raised Search, mobile drawer Search, metadata
  multi-select, side-dock Bases Search) clear the native field fill; scoped
  rules preserve the explicit input surface even where D-041 text now remains
  readable over the native underlay. They restore
  `color.v5.canvas` behind `color.v5.subtle` placeholders, including on mobile.
  Surrounding rows and panels keep native geometry and surfaces. A core input
  inside a mobile menu is not established by the audit; plugin-inserted
  controls are out of scope.
- Shadows and raised blur are disabled through native variables, retaining
  focus shadows and toggle outline. Animation stays native; complete reduced-
  motion and forced-colors behavior needs a real import. Forced-colors focus
  uses `Highlight`; host selection handling is inherited.
- User CSS snippets and font overrides may alter the result. Third-party
  plugins can inherit semantic variables but get no plugin-specific selectors.
  Non-status callouts and data colors are not reassigned as status hues.
- Global UI selection preserves its foreground. D-041 rose `--text-normal`
  meets the text floor on `--text-selection`; Search `:hover`, `.mobile-tap`
  and ordinary Reading View selection now retain readable text. The
  muted/faint UI foregrounds also meet the 4.5:1 text floor on the dark
  red `color.v5.select` fill. The port uses this fill, not the brighter
  `color.v5.selection`, because the host preserves
  foregrounds during selection; ordinary rose text must remain readable.
  CM6's scoped fill passes for ordinary text in synthetic cascade tests;
  selected syntax handling remains host-owned. This limitation is explicit,
  not a contrast waiver or a conformance claim. The canonical near-white
  selection pair passes.
- Known canonical syntax-selection limitations are in `spec/accessibility.md`.
  Automated mapping and contrast checks are structural, not Windows, keyboard
  or screen-reader evidence.

The CSS emits no RGB/HSL compatibility helpers, `!important`, `:has()`, network
calls, remote assets, telemetry, JavaScript or foreign-theme dependencies.
Semantic variables take priority over Obsidian's generic Accent setting for
mapped roles without changing that setting. Builds never fetch Obsidian or its
sources; vendor CSS is neither committed nor emitted.

Sources: [official theme tutorial](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Themes/App%20themes/Build%20a%20theme.md),
[theme guidelines](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Themes/App%20themes/Theme%20guidelines.md),
[colors](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/CSS%20variables/Foundations/Colors.md),
[typography](https://github.com/obsidianmd/obsidian-developer-docs/blob/c56c7e770ba25dd0ea392aacf4588f9425970d36/en/Reference/CSS%20variables/Foundations/Typography.md),
[1.13.4 application source](https://github.com/obsidianmd/obsidian-releases/releases/tag/v1.13.4),
[1.13.7 application source](https://github.com/obsidianmd/obsidian-releases/releases/tag/v1.13.7).

## Selector ledger

Keys containing ` | ` in `mapping.json` name an exact selector/property pair.
Every other mapped key is a native variable on `.theme-dark`; that root and
variable-only resets are documented extension points. Obsidian redeclares
mapped keys with higher specificity on four compound dark roots, so generated
CSS repeats only the existing mappings after the base root, at native
specificity. This keeps standard and tapped buttons, warning confirmations and
ordinary fields readable on mobile:

| Generated root | Native declaration it counters |
| --- | --- |
| `.theme-dark.is-mobile` | 11 mapped mobile variables, including standard button and form-field fills. |
| `.theme-dark.is-mobile.is-tablet` | Tablet settings background. |
| `.theme-dark.is-tablet` | Tablet titlebar backgrounds. |
| `.theme-dark.is-phone` | Phone modal sidebar background. |

These bounded gaps have no adequate global variable. Selectors are
source-audited, not validated in a running app; regression contracts pin scope.

| Selector | Why a variable alone is insufficient |
| --- | --- |
| `.theme-dark .markdown-preview-view` | Reading View shares `--text-normal` with UI; explicitly scope rose note text. |
| `.theme-dark.is-phone .search-input-container.mod-raised input` | Phone raised Search clears field fill; restore approved input surface behind placeholder. |
| `.theme-dark .workspace-drawer .search-input-container input` | Mobile drawer Search clears field fill; restore input surface behind placeholder. |
| `.theme-dark .metadata-property-value .multi-select-container input` | Metadata multi-select inputs are transparent; restore input surface behind placeholder. |
| `.theme-dark .bases-search-row .search-input-container input` | Side-dock Bases Search clears field fill; restore input surface. |
| `.theme-dark .markdown-source-view.mod-cm6 .cm-content` | CM6 content root explicitly scopes rose note text, separate from interface widgets. |
| `.theme-dark .markdown-source-view.mod-cm6 .cm-scroller` | CM6 scroller contains content and sibling drawn-selection layer; scope editor selection above both. |
| `.theme-dark .popover` | File preview popovers use canvas variable locally; raised content requires scoped value. |
| `.theme-dark .tooltip` | Native tooltip hardcodes white text and has no border variables. |
| `.theme-dark .tooltip.mod-error` | Error tooltip fills with `--background-modifier-error` and needs its own on-fill text. |
| `.theme-dark .prompt input.prompt-input` | Prompt field needs fill/border; compact start padding preserves clear-button end reservation. |
| `.theme-dark .prompt input.prompt-input:focus-visible` | Prompt suppresses focus shadows; add one inset solid ring. |
| `.theme-dark .prompt .suggestion-item` | Suggestions have fixed padding but no density or selection-indicator variable. |
| `.theme-dark .prompt .suggestion-item.is-selected` | Separate selection and indicator; scoped text keeps notes, flair, faint text and actions readable. |
| `.theme-dark .menu` | Menus consume the general hover fill; set the same hover role on the menu itself. |
| `.theme-dark .tree-item-self` | Reserve selected tree indicator in every state to prevent label movement. |
| `.theme-dark .tree-item-self.is-active` | Navigation active fill lacks selected-indicator variable. |
| `.theme-dark .tree-item-self.is-selected` | Navigation selected fill lacks selected-indicator variable. |
| `.theme-dark .workspace-tab-header-container .workspace-tab-header` | Reserve tab indicator in every state for main/sidebar tabs. |
| `.theme-dark .workspace-tab-header-container .workspace-tab-header.is-active` | Sidebar uses hover fill, main lacks indicator; named-state override covers both. |
| `.theme-dark button:not(.clickable-icon)` | Standard buttons use shadow as boundary; supply real outline edge. |
| `.theme-dark button.mod-cta` | Recolor native button focus shadow on primary fill. |
| `.theme-dark .checkbox-container.is-enabled` | Recolor native toggle outline on primary fill. |
| `.theme-dark input[type="checkbox"]:checked` | Recolor native checkbox focus shadow when checked. |
| `.theme-dark input[type="radio"]:checked` | Recolor native radio focus shadow when checked. |
| `.theme-dark button.mod-destructive` | Restore plain destructive text/border after standard-button rule. |
| `.theme-dark button.mod-destructive:hover` | Destructive hover takes the hover fill with heading text; the focus ring keeps its global color; only under `(hover: hover)`. |
| `.theme-dark button.mod-destructive.mobile-tap` | Mobile tap otherwise keeps danger text on the secondary hover fill; use the destructive hover pair; the focus ring keeps its global color. |
| `.theme-dark button.mod-warning` | Native warning keeps desktop error and mobile neutral fills; recolor text/focus. |
| `.theme-dark button.mod-destructive.mod-cta` | Confirmation keeps its red fill under hover and tap, with heading text/focus color. |
| `.theme-dark select` | Select uses decorative input shadow as edge; add real border. |
| `.theme-dark .dropdown` | Dropdown uses decorative input shadow as edge; add real border. |
| `.theme-dark .combobox-button` | Combobox uses decorative input shadow as edge; add real border. |
| `.theme-dark button:not(.clickable-icon)[disabled]` | Native disabled opacity replaced by one full-opacity look with a measurable label contrast. |
| `.theme-dark button:not(.clickable-icon)[aria-disabled="true"]` | Native aria-disabled opacity replaced by the same look. |
| `.theme-dark .prompt input.prompt-input:hover` | Native hover forces transparency; retain fill/border under `(hover: hover)`. |
| `.theme-dark .workspace-tab-header-container .workspace-tab-header.is-active:hover` | Active sidebar hover borrows hover fill; selection wins under `(hover: hover)`. |
| `.theme-dark:not(.is-focused) .workspace-tab-header-container .workspace-tab-header.is-active` | Inactive tabs have text but no inactive fill/indicator variables. |
| `.theme-dark .prompt .suggestion-action` | Actions use primary fill as text; use accent with selected-row on-selection text. |

The forced-colors block repeats `.theme-dark`, the same primary/destructive/
checked-control selectors and prompt `:focus-visible` selector solely to use
system `Highlight` focus color. It adds no host hook.

## Installers

Both platforms install the same two artifacts; there is no Android variant of
the theme. `OBSIDIAN_INSTALLERS` in `scripts/lib/obsidian-port.mjs` names the
two reviewed helpers the site serves byte-identically beside the artifacts:
`install.ps1` (Windows PowerShell) and `install-android.sh` (POSIX `sh`, for
Termux and device-storage vaults, see [ANDROID.md](ANDROID.md)). Neither is a
native artifact or listed in `port.json`.

Shared contract: resolve an existing vault and require `.obsidian`. Download
both live files to a temporary folder (or, with `install.ps1 -SourcePath`, read
a local directory with no network request). Require the `j3w1` name and
dotted versions in the manifest, and a non-empty CSS whose first line names
the same version. Stage the complete pair inside `themes/`, keep the previous
pair until replacement succeeds, restore it on failure, report retained
recovery copies when restoration fails, and remove temporary files. User-facing
messages match. Neither helper changes notes, plugins or appearance settings.

The replacement step differs. The Windows helper copies two files over the old
pair; two file replacements cannot be atomic, so Obsidian must stay closed.
The Android helper renames the whole `j3w1` folder aside and the staged folder
into place, so it refuses a `j3w1` folder that holds anything but the pair,
only one of the two files, or is a link. Because `mv` into an existing folder
nests instead of replacing, it claims success only when the pair is directly
in `j3w1` and the staged folder is gone. Between steps it checks that
`.obsidian` and `themes` are still real folders and that its own hidden
folders are still in `themes`, which also catches a `themes` folder moved or
replaced by another real folder.

Android failure handling:

- Before the old folder has moved aside, a failure or catchable signal
  (including a move attempt that left the old folder in place) leaves the
  previous theme where it was and removes only the helper's own staging and
  empty backup folders. The helper records the move, so at exit a run that
  never moved the old folder has nothing to recover.
- From that move until the new pair is verified in place, a signal, a failed
  restore or a noticed change removes nothing under `themes`, and the helper
  reports what it kept. If only the staged rename fails and the old folder
  moves back, it removes its own staging and empty backup folders.
- Whenever it notices that `.obsidian` or `themes` moved, it removes nothing
  under `themes`. Recovery advice names only paths that exist and depends on
  whether `j3w1` already holds a complete pair.
- Shell code cannot confine writes against an app changing the vault at the
  same moment, or clean up after an uncatchable stop; ANDROID.md states both
  limits and the manual recovery.

`tests/obsidian-android-install.test.js` runs the real Android script against
scratch vaults under `sh` and, when installed, dash and busybox, with stub
`curl`, `mv` and `rm` and a PATH holding only the declared tools. The stubs
also act as a concurrent app: they recreate `j3w1`, move or replace `themes`
or turn it into a link mid-swap, and signal the helper before and after the
new pair lands. BusyBox ash runs its own `mv` and `rm` applets rather than the
stubs, so under BusyBox those fault cases are skipped with that reason; its
install, update and refusal cases still run. `sh` and dash must run every
case. It proves the shell contract, not an Android import.
`tests/obsidian-port.test.js` holds the PowerShell text contract; no
PowerShell run of `install.ps1` is recorded.

## Verification before claiming a real import

Use a disposable vault on the intended host. Record app version, OS, font,
zoom and the exact two artifact digests. Inspect settings, File Explorer,
Search, Backlinks, CM6/Live Preview, Reading View, split panes and tabs, both
command prompts, menus, popovers, tooltips, dialogs, controls, status messages,
focus, selection and caret. Record actual observations and `NOT_RUN` checks in
the repository real-import protocol before changing `testedVersions` or status.

On Android, also record the device, Android version, Obsidian version, that the
vault is in device storage, and whether the phone or tablet layout ran (both
when available). Inspect the left and right drawers, the mobile toolbar, the
phone raised Search and drawer Search fields, tapped buttons (`.mobile-tap`),
warning and destructive confirmations, both prompts and settings. Touch input
does not normally show keyboard focus rings; record a hardware-keyboard focus
check separately or as `NOT_RUN`.

Record each platform in its own evidence file with its own `platform`
(`windows` or `android`); mobile CSS that passes a source audit is not an
Android import. `port.json` `evidence[]` may list both records, but
`capabilities.verificationPath` binds one protocol to the catalogue at a time.

`targetVersions` lists exactly the audited host versions, 1.13.4 and 1.13.7,
because verification requires the recorded application version to be both a
target and tested. A new Obsidian version becomes a target only after its hook
audit is added to `tests/fixtures/obsidian-hooks.json`.
