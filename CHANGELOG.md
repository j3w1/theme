# Changelog

## [Unreleased]

- **The 4.x tokens are gone** (D-095). Every 4.x role and primitive is removed
  (`color.surface.*`, `color.text.*`, `color.border.*`, `color.interaction.*`,
  `color.action.*`, `color.status.*`, `color.code.*`, `color.diagnostic.*`,
  `color.diff.*`, `color.chart.*`, `color.icon.*`, the 4.x primitives, and the
  `space`, `border`, `font.size`, `font.line-height`, `font.family`, `focus`,
  `motion`, `shadow`, `layout`, `breakpoint`, `icon` and `z` groups), with the
  profiles `heritage-ansi` and `extended` and every `[data-profile]` block.
  Migration: use `--color-v5-*` for colours and `--v5-*` for sizes, type and
  motion. `--color-terminal-*`, `--font-weight-*`, `--radius-none` and
  `--density-compact-*` keep their names and values.
- **J3MessageList's empty thread.** The `empty` slot is drawn as it is; the
  list no longer puts padding, centring and a muted colour around it.
  Migration: slot text is now start-aligned, in the normal text colour and at
  the reading size; an app that wants the old look sets it on its own content.
  Without the slot the list now shows a `J3EmptyState` titled "No messages"
  instead of a plain line.
- **`focus.ring-contrast`** (D-040): the 1px dashed control ring in
  `interaction.focus.ring-container`, for controls on a fill and invalid
  fields beside the danger border. Twelve components use it instead of the
  written-out ring; rendering is unchanged. Every port classifies it.
- **Code and terminal backgrounds** (D-039). `surface.code` and
  `surface.terminal` describe what a code block or terminal pane sits on;
  `code.bg` and `terminal.bg` the inside of an editor and a terminal grid.
  Values are unchanged.
- **Hover helpers follow the pointer; long ones scroll and pin** (D-042).
  Following the pointer is the standard for every hover helper: the tooltip,
  the colour-circle preview and the token inspector sit 12px right of and
  below the pointer, follow it, flip at the viewport edges inside an 8px
  gutter, and anchor to the trigger for keyboard focus and touch. They close
  as soon as the pointer leaves the trigger. Fixed: a helper long enough to
  scroll could not be scrolled, and the colour preview cut its list off.
  Helpers are capped at 40vh and scroll; the wheel over the trigger scrolls
  an overflowing helper before the page. A click, tap or Enter pins a helper
  that overflows or holds links as a popover with a close button; Escape
  returns focus. The shared algorithm ships as
  `@j3w1/ui/enhance/hover-helper`, and the tooltip gains a long-description
  variant. This replaces the 300 ms close grace period added earlier in this
  release.
- **Specs.** A loading indicator's label is always visible. The progress spec
  no longer suggests a track that fails 3:1. CI selection rules moved from
  D-031 to `docs/ci.md`.
- **Display and title type sizes** (D-037): `font.size.display` 32/40 and
  `font.size.title` 24/32 with their line heights, for page heroes, metric
  figures and page titles.
- **Compact is the only density** (D-038, D-087). `:root` and bare recipe
  wrappers carry the compact density values. Migration: the larger mode and
  its `density.comfortable.*` tokens (`--density-comfortable-*`) are removed.
  An app that sets `data-density="comfortable"` now gets compact, and the
  attribute can be deleted.
- **Components follow the spec.** Ordinary controls and rows draw their
  focus ring at `focus.offset` (−2px), as foundations rule 2 says (D-006,
  proposed); containers and invalid fields keep their own offsets. A
  selected item takes the ordinary 1px dashed ring on the selection fill,
  and links hover on `interaction.hover.bg` (D-027). Composite actions reuse
  the button tone slots; field parts share one partial.
- **Site.** One shell built from the documented components, one primary
  action per view, and calls to action as standalone links. `/reference/`
  is a static hub (about 0.5 MB, from 4.6 MB); state matrices, token tables
  and computed contrast pairs live on `/components/<id>/`, and the contrast
  report, decision log and fixtures on their own `/reference/` pages. Every
  published anchor still resolves. The per-row copy buttons of the reference
  token tables are gone: each token's page, `/tokens/<path>/`, copies its
  path and CSS variable, and the surface and text grids still copy values.
- **Documentation.** The decision log is grouped by topic. Entries keep the
  choice, reason and status, and most rule detail moved to the spec section
  it governs. README, guides and component specs drop most repeated text.
- **Fixed.** The install guide pins the released package version. Control
  enhancement no longer restyles component buttons. Contents search and the
  family filter keep each other's results, and search retries a failed index
  load. Copy labels cannot stick. The surface and text grids' hex values get
  their swatches. The token inspector adds no tab stops and 404 ships no
  inspector data. Generated form workflows have one primary action.
  Foundation and component spec prose no longer states measured contrast
  ratios; the computed report carries them, and the decision log keeps its
  historical measurements.
- **`color.surface.accent`** (D-035). A new surface for the user's own content,
  such as outgoing chat messages, on the new primitive `color.primitive.red.40`
  (`#3d0c0a`), chosen by the owner from a side-by-side comparison; links keep
  4.55:1 on it, and secondary text on it uses `text.muted`. Every port classifies it. Telegram uses it for
  outgoing bubbles, with bubble timestamps in `text.muted`.
- **`color.interaction.text-selection.tint`** (D-036). Text selection on
  hosts that keep the text colour inside a selection; it is translucent, so
  it also suits hosts that paint the fill over their content. The
  text-selection red `#911410` at 50%, the new primitive
  `color.primitive.alpha.red-50`. Text drawn on it stays at 4.5:1 or above.
  Text it is painted over (about 3:1), links and some code colours do not,
  while selected. Every port classifies it. Telegram uses it for Android
  text selection.
- **Telegram port**, experimental after integration with D-033; the prior
  3.1.0 files were accepted on Telegram for Android 12.10.6 and Telegram Desktop
  7.2.9 on Windows (cloud route, 2026-10-06). Both regenerated files need new
  import checks; direct file import and Linux/macOS were not exercised. It retains Android text selection with the
  D-036 tint. `ports/telegram/` generates the official
  Telegram for Android `.attheme` and Telegram Desktop `.tdesktop-theme`
  (palette plus a 1×2 background in a stored, fixed-date zip) from one
  mapping of default roles. Every upstream key at the pinned DrKLO/Telegram and
  lib_ui revisions is mapped, inherits from a mapped key or is listed with a
  reason, so unmapped keys cannot fall back to Telegram's light defaults
  unnoticed. Rose body text, bright-rose names, dark bubbles above a black to
  red-black wallpaper. It consumes canonical roles only, including D-035's
  accent surface, with no blends or alpha of its own.
- One Telegram Cloud Theme serves both clients from one `t.me/addtheme/<slug>`
  link. The owner fills it with Telegram's own Theme Editor (Import file, then
  save; no API application), or optionally with `npm run telegram:publish`.
  The publisher needs `api_id`/`api_hash`, adopts the same recorded theme and
  verifies both documents by download. `cloud.json` records the theme the owner
  created in the editor; the README leads with file import until the owner has
  verified the link on both clients. Because the editor fills every key a file
  leaves out with Telegram's stock colours, the files now write inherited keys
  with the value they inherit. They also set the 77 legacy Android keys the
  editor still writes, so no Telegram blue or green enters the cloud theme. The
  Android file and voice buttons draw the canonical on-action foreground on a
  dark-red circle, as Desktop does, instead of rose on rose. An opt-in `telegram` job publishes changed
  files after `release-gate` on `main` only; it is not configured. The pinned
  `teleproto` MTProto client is used only by the publisher.
- Port emitters may return byte artifacts (`{path, bytes}`), written and
  drift-checked byte for byte.

## [4.0.0] - 2026-09-28

- Windows: admit the first existing native Notepad caption without touching its
  public title API, tabs, geometry or window buttons. Under the owner-approved
  Notepad-only policy, an unknown original caption resets to Windows' default
  on rollback; known originals and later app requests keep exact restoration.

- Windows: admit the measured WebView2 154.0.4258.62 public rendering boundaries
  after its runtime update left Markdown previews in native gray. Preserve full
  module identity checks, document bytes and existing background restoration.

- Windows: attach Notepad's system-composition dependency to its existing WinUI
  dispatcher before creating the tab-island brush. WinUI owns queue shutdown;
  exact original backdrop restoration and native caption boundaries remain.

- Windows: retain Notepad's tab ContentIsland as a strong COM peer; the observed
  object does not support weak references. Preserve closed-target and recovery
  guards, and cover non-weak-reference lifetime in the native regression.

- Windows: theme the observed Notepad tab ContentIsland backing through its
  public composition property, reusing exact brush ownership and recovery.
  The separate first-window native caption strip remains unresolved.

- Windows: map the input-language picker outer control and popup border through
  the existing pinned taskbar adapter and single installer journal.

- Windows: map hardware volume/brightness flyout backgrounds and tracks and
  input-language picker backgrounds and native list states through the existing
  pinned taskbar adapter and single installer journal.

- Windows: correct Paint Selection and Brushes' custom split-button outer
  transitions and cached neutral edge stops, preserving exact native recovery,
  protected artwork resources and later application color writes.

- Windows: remove owned cosmetic button background transitions instead of
  assigning zero duration, which still permits compositor interpolation.
  Retain native transition objects for recovery and refuse later app replacements.

- Windows: retain the original transition contract when normalizing transparent
  button backgrounds after the owned hover-transition replacement, avoiding
  interference between the two corrections while preserving native recovery.

- Windows: refresh stable SplitButton parent brush bindings through the existing
  owned chrome-property lifecycle, preserving native hover states and exact
  local-value recovery rather than painting over each inner button.

- Windows: route Calculator caption and toggle controls through the shared
  button hover correction and theme cached checked-state storyboards with the
  same state palette as setters in Calculator, Notepad, Paint and Terminal;
  include independently animated RootGrid fills in the owned transition scope.

- Windows: prevent the observed neutral button-background interpolation in
  admitted templates using a private immediate transition, preserving exact
  original objects for the existing single-script rollback lifecycle.

- Site: restore the token inspector when a native token link receives focus
  before enhancement startup; retain that focus and the existing keyboard order.

- Windows: render exact generic folder glyphs in Explorer clipped-label popups
  through the existing owner-checked folder renderer and single-script lifecycle.

- Windows: preserve transparent button hit testing and native animation while
  normalizing observed white transition endpoints to the mapped normal
  background RGB, with exact local-value rollback.

- Rose prose and inherited bold across the canonical theme; dedicated heading
  and highlight roles (D-033), with audited selection/on-fill exceptions.
- Generated Windows native and Windhawk port with pinned installation lifecycle
  (D-034). See the Windows guide and typography migration note.
- Windows classic-menu keyboard focus uses the strong red menu fill and a red
  outline on the recorded host. Downstream installations receive this bounded
  correction through the existing single-script update and rollback actions.

- Settings standard-button templates use the complete secondary-action state
  ladder instead of retaining native accent/gray brushes. Commands and layout
  remain native; setup and offline rollback share the existing installer.

- Settings owns its focus and tooltip resource overrides, preserving native
  focus geometry and leaving the other shell stylers unchanged. The existing
  single installer applies and restores these mappings.

- Settings tooltips map the observed template brush aliases and owning control,
  preserving native timing and content while using square raised/rose surfaces.

- Settings maps native switch state brushes and ordinary progress track/fill
  resources to existing component roles, retaining values and status semantics.

## [3.1.0] - 2026-09-27

Additive minor preparation, following the first downloadable application-port
precedent (1.2.0): Obsidian joins the public port contract. This prepares
`v3.1.0`; no tag, release, Community-directory submission or publication is
performed. `theme.json.release` continues to identify the published v3.0.0.

- **Obsidian port** (experimental). `ports/obsidian/` generates native
  `manifest.json` and dark-only `theme.css` from default semantic roles, with a
  complete mapping/capability partition. The visible theme and author are
  j3w1. Public minimum 1.13.4 is backed by source audits of 1.13.4 and 1.13.7;
  status stays experimental and `testedVersions` empty until a real import.
- Native variables preserve the surface/text hierarchy, separate focus and
  selection, square geometry, monochrome code and all mono fallback families.
  Scoped gaps cover prose roots, compact command results, selected indicators
  and filled-focus colors; user font sizes/zoom and keyboard behavior remain
  native. The README records every selector and host deviation.
- Emitters now return complete arrays of text artifacts. Safe, unique declared
  and emitted paths must agree before writing any port artifact. Same-input
  hashes preserve all six existing port files; version-only headers/metadata
  and current token-export digests change separately for 3.1.0.
- Downloads, capabilities, usage and site copies follow existing generators.
  Downstream: native Obsidian installation copies two files at one pinned
  revision into the vault theme folder and selects the Dark base scheme;
  restore the previous two files or select the previous theme to roll back.
  Published v3.1.0 links require the separately authorized release action.
  Canonical roles, values, focus/selection rules and licensing do not change.
- **Obsidian on Android** uses the same port and the same two artifacts. A
  reviewed POSIX `sh` helper, `ports/obsidian/install-android.sh`, is served
  beside `install.ps1` for Termux and device-storage vaults. It keeps the
  Windows helper's checks and messages, and replaces the whole `j3w1` folder
  by renaming within `themes/`. It refuses a folder holding anything but the
  pair, reports success only once the pair is exactly in `j3w1`, and deletes
  nothing when a swap fails, is stopped by a signal it can catch, or notices
  the vault folders changed. `ANDROID.md` covers storage, a manual fallback,
  recovery after an abrupt stop and rollback. Its tests run the real script
  against scratch vaults; no Android import is recorded.
- Ports and real-import evidence can name `android` as a platform. Obsidian's
  `targetVersions` are now the audited 1.13.4 and 1.13.7 instead of `1.13.x`,
  which no recorded version could ever match.

## [3.0.0] - 2026-09-26

Major under the versioning rule: D-032 changes approved values (terminal slot
6 and the prompt text) and removes `color.primitive.ansi-readable.6`.
Consumers pinned to 2.x keep the old values until they upgrade. The terminal
kit is replaced by one folder per app under `ports/`. Backups made by the
v2.0.0 terminal kit restore with the new installers (on the devbox, set
`J3W1_THEME_STATE_DIR` first; see Downstream below).

- **ChatGPT port** (experimental). `ports/chatgpt/` sets the ChatGPT desktop
  app's Appearance to two presets: **j3w1 Signature** (bright rose
  `color.text.bright` on true black, contrast 46, recommended) and **j3w1
  Reading** (`color.text.default`, contrast 52). Each has a settings table and
  a `codex-theme-v1` import string, generated from `ports/chatgpt/src/presets.json`
  and checked by a strict schema. A theme string ChatGPT itself exported can be
  recorded in `ports/chatgpt/evidence/`; generation then stops if the port's
  format differs from the newest one. Until then the port stays experimental,
  and the strings count as verified only once imported into a real build.
- D-031 **Faster CI.** CI now picks the checks each change needs
  (`scripts/ci/select.mjs`, `scripts/ci/proofs.json`), and `release-gate` is the
  only required check. On `main`, a change to the site runs the whole browser
  matrix in parallel jobs by project, merged into one evidence report; a change that
  does not touch the site deploys nothing. Tests run in parallel, and the page
  axe scan is split into two halves that together cover the same rules.
- **One folder per app.** Everything for Orca is in `ports/orca/`, for Claude
  Code in `ports/claude-code/`, for Codex in `ports/codex/`: the theme file,
  the installer and one plain guide (install, update, restore, what it
  changes, limits). `ports/README.md` says which one you need.
  `tools/terminal-kit/` is removed; its role maps are now each port's
  `host.json`, its devbox library is `scripts/lib/host-install/`, and its tests
  are `tests/orca-install.test.js` and `tests/host-install.test.js`.
- **Values come from the same commit as the installer.** `kit.json` and its
  separate release pin are gone. The Windows bootstrap, now
  `ports/orca/install/Get-J3w1Orca.ps1`, downloads `ports/orca` and the export
  at one commit into `%LOCALAPPDATA%\j3w1-theme\orca\releases\`, checks the
  export against `exports/digests.json` from that commit, and with `-Apply`
  installs and checks in one step. The devbox installers read git objects at
  HEAD, at `--revision`, or at a release tag. Update takes tags from v3.0.0
  on (earlier tags have no installer and are refused). The Windows state
  folder is unchanged, so backups made by the terminal kit still restore.
- **Claude Code and Codex are ports** (experimental): generated
  `ports/claude-code/dist/j3w1.json` and `ports/codex/dist/j3w1.tmTheme`, a
  full role mapping and capabilities, and installers
  (`node ports/claude-code/install.mjs`, `node ports/codex/install.mjs`) that
  share one implementation with the emitters. Each installer restores only its
  own host. Their state defaults to `${XDG_STATE_HOME:-~/.local/state}/j3w1-theme`
  (`J3W1_THEME_STATE_DIR`; the old `J3W1_TERMINAL_KIT_STATE_DIR` still works,
  with a warning). `schemas/port.mjs` now lists the port formats as a closed
  list.
- `theme.json` gains an optional `release` (tag and commit). The port guides
  print copy-paste install commands pinned to that commit, with nothing to
  fill in; until it is recorded they say the commands come with v3.0.0.
- The Orca Test specimen shows the Agnoster prompt in the D-032 prompt roles,
  and its Codex preview follows the Codex theme's own scopes.
- Downstream: install from the new guides. On the devbox, set
  `J3W1_THEME_STATE_DIR` to the folder `J3W1_TERMINAL_KIT_STATE_DIR` named.
- D-032 **Coral slot 6 and a fixed prompt background.** Terminal slot 6 is coral
  `#ff7a66` (7.77:1), so names that code highlighters draw in slot 6, such as
  PowerShell cmdlets in Claude Code, stand apart from the rose text. A new role,
  `color.terminal.prompt-bg`, keeps the Agnoster prompt on the heritage
  `#8c1212` in every profile; its text, `color.terminal.prompt-text`, is bright
  rose `#ffa2a7` in the default profile. `heritage-ansi` values are unchanged.
  Downstream: set your prompt's directory segment to these two colours (24-bit),
  not to slot 4. Major under the versioning rule: this changes approved values
  (slot 6, prompt text) and removes `color.primitive.ansi-readable.6`.

## [2.0.0] - 2026-09-26

Major under the versioning rule: D-029 changes approved values (ten terminal
slots and five syntax reds). Consumers pinned to 1.x keep the old values until
they upgrade.


- D-029 **Readable terminal and code reds.** The default profile's terminal
  roles now carry the readable heritage sixteen: every slot that fell below
  4.5:1 keeps its hue and saturation with its lightness raised, and slot 8
  stays the deliberately dim tier (3.01:1). Slots 1 `#e84b4b`, 4 `#e53131`,
  6 `#bb696c`, 8 `#b71c17`, 9 `#ea3833`, 10 `#dc4f49`, 12 `#db433a`,
  13 `#ed5360`, 14 `#e6565a`, 15 `#b17e81`; slots 0, 2, 3, 5, 7 and 11 are
  unchanged. Inline code, links and keywords that programs draw in slots 4
  and 12 become readable (2.1:1 → 4.6:1).
- The code editor's syntax reds lift slightly so they stay readable inside a
  selection: keywords and tags `#f73f35` → `#f7463c`, properties, headings
  and invalid text `#e53935` → `#e95551` (4.51–4.52:1 in the selection, up
  from 3.81–4.38:1). Interface reds are unchanged.
- D-030 **Hued syntax roles.** `color.code.hued.*` is an opt-in set for hosts
  that want coloured code: strings green `#86a46f`; numbers, constants,
  functions, attributes and escapes amber `#c9973f`; types and properties blue
  `#7e9ebb`; operators `#ffa2a7`. The reference code editor stays monochrome;
  the terminal kit's Codex theme opts in with its 2.0.0 pin.
- New role `color.terminal.prompt-text` (D-029): the prompt's path segment draws
  dark text on the brighter slot 4 in the default profile and keeps the
  historical light text in `heritage-ansi`.
- The `heritage-ansi` profile keeps every historical value byte for byte;
  `color.primitive.ansi.*` is unchanged, and the new values live in
  `color.primitive.ansi-readable.*`, `color.primitive.red.810` and
  `color.primitive.red.860`.
- The Orca, Ghostty and Warp ports regenerate with the new slots. Hosts that
  set their own palette (CE Devbox's shell palette, an Agnoster prompt's
  directory text) follow in their own repositories.
- `tools/terminal-kit/`: installs the default profile into Orca on Windows,
  Claude Code and Codex, with backups, verification and key-level restore
  (#53). In this release it still pins 1.2.0; a follow-up moves the pin to
  2.0.0 and maps the Codex theme to `code.hued.*`.
- Downstream: consumers of `color.terminal.ansi.*` and the five `code.syntax`
  reds receive new values; hosts that mirror the palette (shell palettes,
  prompts with light text on slot 4) should update with the release.
- Install pins in `docs/ui-consumption.md` and the package README now name
  2.0.0. The version moves to 2.0.0, so version-stamped exports and every
  component's version and implementation id regenerate once.

## [1.2.0] - 2026-09-25

- Add the first application ports, all experimental, for the default profile's
  terminal colours:
  - `ports/orca/`: a Ghostty-format config for Orca's **Import from Ghostty**.
    It carries the colours, selection, pane divider, and the terminal font
    family and size. That import has no parse time limit, unlike Orca's YAML
    import, which can time out on slower Windows machines.
  - `ports/warp/`: a Warp custom theme, which Orca's **Import from YAML** and
    **Import from Warp** also read.
  - `ports/ghostty/`: a Ghostty theme file.

  Each role a format cannot carry is recorded with a reason. The files pass
  Orca 1.4.209's own parsers, but no real import is recorded yet, so none is
  verified.
- `npm run generate` now writes port files from their mappings
  (`scripts/lib/port-artifacts.mjs`), so no port hex is hand-edited.
- Make theme files easy to download:
  - a generated Downloads table in the README with links pinned to the release tag
  - a copy of each file served at `/theme/ports/<id>/<file>`
  - a download link on the Ports page
- `@j3w1/ui`: each component's `implementationId` now hashes its definition
  and the exact emitted modules its class reaches, instead of the whole
  lockfile and every build script (#50). A dependency or tooling change that
  leaves a component's runtime code alone no longer changes its id. Repeat
  registration still requires identical runtime code.
- `@j3w1/ui`: the bundled `entities` licence notice now comes from the copy
  parse5 actually bundles. The licence text is unchanged.
- Install pins in `docs/ui-consumption.md` and the package README now name
  1.2.0.
- Downstream: no token values change. The version moves to 1.2.0, so
  version-stamped exports and every component's version and implementation
  id regenerate once.

- #2: add pinned semantic release comparisons, explicit dependency impact,
  Markdown/JSON migration reports, and static historical specimen comparisons.
  Missing historical evidence remains unsupported; proposed/heritage status
  remains visible. Downstream: additive derived report schemas and build-time
  diagnostics only; no token values, consumer writes or port verification.

## [1.1.0] - 2026-09-09

- D-025: theme single and multiple choice controls in the package, portal and
  Vue demo. Preserve native form ownership, constraints, events and reset behind
  the themed interface, with the original control as a no-JavaScript fallback.
  Provide a supported enhancement for existing application controls and document
  its lifecycle. Keep the immutable 1.0.0 package and tag intact.
- Give command palettes a full-width search field beneath a clear label.
- Add a themed date calendar, time editor and step buttons, including explicit
  parsing and constraint support where the browser treats date/time inputs as text.
  Theme checkbox, radio, range and file-button chrome with the shared control styles.

## [1.0.0] - 2026-09-09

- Correct the Vue demo's shared grid minimum size at narrow widths and use
  semantic command actions for its navigation palette. Verify every demo
  destination at desktop, narrow and zoom widths. This website correction
  leaves the versioned component package and canonical token values unchanged.

- **#37:** ship all 67 inventory entries through `@j3w1/ui`, with typed modular
  exports, complete standalone copy bundles, framework examples and bounded
  package/copy/mapping task kits. Agents can consume the release tarball without
  reconstructing component behavior or dependencies. npm publication remains an
  owner release action.
- Replace the homepage with a static design-system portal and retain the full
  specification at `/theme/reference/`. Add the Vue 3 JavaScript demo at
  `/theme/demo/`, with resettable synthetic workflows and complete component
  discovery. Document installation, copying, native forms, framework binding,
  lifecycle, dependency closure, migration and artifact verification.
- **D-024:** give links the existing strong red `#f73f35` role, persistent
  underlines and near-white hover text. Preserve the heritage link assignment.
  Use existing approved roles for red graphs, bright rose table headings,
  regular rose table values, near-white page titles and muted supporting text.
  Downstream: update token and component styles together; pinned consumers retain
  their previous appearance until they deliberately upgrade.
- Add isolated packed HTML/Vue/React/Astro consumers, cross-browser runtime and
  copy checks, payload budgets, and evidence tied to the exact tarball and
  verification protocol. CI requires these checks before Pages deployment.

- **1.0.0 / #37 / D-023:** adopt the owner-selected True Black / Rose foundation.
  Canvas, sunken, input, surface-code and surface-terminal become true black;
  chrome becomes `#090707` and panels become `#100c0c`. Preserve original
  foreground, red accents, other semantic colors and historical ANSI profile.
  This is a major contract change. Existing pinned consumers do not update
  automatically; see `docs/true-black-rose-migration.md` for the exact impact.

- #15, #16, #19: add a pinned one-way Figma Variables bridge with external
  ownership receipts, a local validation/recovery composition, and a draft
  five-field form builder. Reuse canonical field templates and bounded JSON
  definitions; preserve values through recovery and exclude them from exports.
  Publish explicit API, account, no-JS and simulation limits. No token values,
  profile approvals, native port claims or persistence behavior change.

- #3: preserve optional target Sass settings through the private framework
  style plugin, verify its installed/locked toolchain, and record adapter
  entry points and aliases for reproducibility.

- #14: generate a capability explorer and shared task-kit mapping catalogue
  from real port inputs. Keep empty catalogues honest, require explicit role
  classifications, separate declared status from fresh import evidence, and
  withhold resolved artifact values when their token digest is stale.
- #3: add an independently authored private framework diagnostic command.
  Licensed prerequisites and results stay private; public checks exercise
  prerequisite reporting, exact mismatch detection and guarded preparation.
  A completed diagnostic run does not certify an application port.

- #6, #8, #9, #10, #12, #17, #18: add bounded component workbenches,
  isolated revision-aware previews, real viewport comparisons, anatomy
  measurements, contrast and motion inspection, and reviewed public issue
  drafts for components and tokens. Shared links omit entered specimen text
  by default; reporting always omits it. Static normative content remains
  available without JavaScript. These are diagnostic tools, not new theme
  rules or accessibility certification.
- Apply the owner-directed D-015 clarification while preserving current
  component appearance: document actual pressed button borders and focus
  roles, distinguish dialog semantics from destructive tone, and correct the
  default confirmation's alertdialog role. Formal decision status remains
  owner-managed. Complete overflow-tab panel relationships and share parsed
  specimen ID rewriting with recipe generation.

- Fix inline swatch interaction when hover media queries report false despite
  working mouse input. CSS hover controls the morph; mouse and pen events
  control the popup, excluding touch. Downstream: D-014 compatibility only;
  the 16px to 17.4px scale and token values are unchanged.

- #13: add a deterministic task-kit builder shared by the browser and CLI,
  with selected contracts, preserved global rules, token closure, pinned
  source hashes and separate derived-file digests. Standard/minimal modes
  differ only in optional recipes. Both kit commands refuse existing output
  directories and redirected paths; legacy `--strict` keeps its meaning.

- #7: generate scoped standalone button, text-field and dialog references from
  maintained sources, with token closure, source digests, license notices and
  no-JavaScript downloads. Copying with distinct instance prefixes preserves
  labels and ARIA relationships. Dialog modal behavior remains host-owned.

- Make inline color-match popups follow the pointer within their circle and
  dismiss on hover loss, with post-scroll hit testing. Document this D-014
  feature on the single-page specification. Downstream: presentation only;
  token values and the keyboard token inspector retain their contracts.

- #5: generate a semantic token usage index with source locations, aliases,
  declared component/port references and contrast declarations. Add exact
  filters and persistent token detail pages with a static no-JavaScript path.
  Downstream: additive schema-version-1 `exports/token-usage.json`; consumers
  fetch it at the same revision as their existing contracts.

- Keep specification tables compact with readable columns, intact copy labels
  and keyboard-accessible local scrolling, including tables rendered from
  Markdown. Token and component values are unchanged.

- #11: preserve test-file coverage and publish separate, digest-bound execution
  evidence with a static matrix, explicit manual gaps and progressive filtering.
  Downstream: schemaVersion 1 coverage adds `testImplemented`; `tested` keeps
  its original meaning. Execution evidence has its own schema and is published
  after tests without changing the specimen artifact.

- #1: generate exact inline hex previews throughout the static page and token
  inspector, including alpha, all matching token paths and reduced motion.
  Downstream: presentation only; copy text, token values and CSS exports are
  unchanged. D-014 records the owner-authorized preview geometry exception.

- #4: unify pending-role consumption around pinned use-and-report, separate
  approval from deprecation and release numbering, and expose decision links.
  Downstream: resolved tokens and component values gain additive `decisionId`
  and `eligibility` metadata; existing status/value fields and schemaVersion 1
  retain their meanings. Blocked mappings have no automatic replacement.

All notable changes to the j3w1 theme specification. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow the
policy in `README.md` (roles and approved values are the public contract).

## [0.1.0] - 2026-09-06

The first public specification: the j3w1 identity as versioned tokens,
component rules, one generated page and machine exports for agents.

### Added

- **Tokens.** `default` (approved), `heritage-ansi` (the sixteen historical
  slots, exact) and the proposed `extended` overlay, in DTCG 2025.10 form with
  provenance on every primitive. The D-001 status hues (amber, green, blue)
  and the D-003 text corrections (`text.subtle`, `text.disabled`).
- **Specification.** Identity, foundations with the state rules and the focus
  contract, accessibility with the recorded limitations, portability, and the
  decision log D-000 to D-012.
- **Components.** 47 across nine families, every one specified and
  demonstrated with a full state matrix; ten core components carry browser
  tests. Four composed specimens: settings panel, administrative form,
  filterable table, i3 window frame.
- **The page.** One long specification at https://j3w1.github.io/theme/ with
  token tables, specimens, stress fixtures, sixteen non-examples, the contrast
  report and the coverage ledger. Everything normative is in the initial HTML.
- **For agents.** `agents/consume.md`, the compact and full Markdown exports,
  per-component JSON and briefs, resolved tokens, CSS custom properties,
  `llms.txt`, digests, and the `theme.lock.json` convention. The fresh-agent
  consumption test passes on `text-field`.
- **Gates.** 853 declared contrast pairs measured unrounded; base-path,
  consistency, private-material, keyboard, axe, reflow, reduced-motion, no-JS
  and print checks; generated artifacts committed and drift-checked.

### Notes

- No native application ports are published. Historical implementations are
  catalogued in `references/` and are not supported downloads.
- Decisions D-005 to D-012 are still `proposed`; the roles they cover are
  implemented as listed and named in the compact export.

[0.1.0]: https://github.com/j3w1/theme/releases/tag/v0.1.0
[1.0.0]: https://github.com/j3w1/theme/releases/tag/v1.0.0
