---
id: portability
title: Portability
order: 40
summary: How the theme travels to other applications and frameworks, what a port must reproduce, what it may declare unsupported, and how support is catalogued truthfully.
---

## Scope of a port

A port themes only what the host documents as customisable. Editor colours,
application chrome, terminal colours and plugin surfaces are separate scopes;
a file that changes one does not claim the others. A port never:

- patches binaries or injects unsupported hacks (D-034 permits only the pinned, compatibility-checked Windows Windhawk styling adapter);
- overwrites a user's whole settings file;
- replaces keybindings, credentials or unrelated preferences.

It installs under a unique name beside the host's defaults and documents the
rollback.

## What every port must reproduce

1. The surface ladder: canvas, default, raised, overlay, input.
2. The text ladder: rose default, bright, prose, muted, subtle and disabled; white document headings and exceptional highlights; bold inherits color. Ordinary UI labels remain rose.
3. Focus as a ring distinct from selection as a fill, with the ring recoloured
   on fills.
4. Selection, inactive selection and hover as three distinguishable fills.
5. The status hues with their glyphs where the host renders glyphs.
6. Zero radii and 1px borders where the host allows geometry; otherwise a
   recorded deviation.
7. The monospace family by name, honouring the user's size.

Every required role is mapped, explicitly inherited from the host, marked
unsupported with a reason, or intentionally out of scope. A coverage
percentage means something only with its denominator.

## Fallbacks by host capability

| Host capability | Fallback |
| --- | --- |
| No dashed outlines (many native toolkits) | solid 1px ring in `focus.ring`; record the deviation |
| No separate inactive selection | selection fill everywhere; record it |
| No read-only styling hook | treat as default text with a dotted bottom edge if borders are available, else as default |
| No pattern fills (charts) | keep the glyph or label channel; never colour alone |
| Sixteen-colour terminal | `default` (the semantic sixteen, D-089); `heritage-ansi` only for historical fidelity; `extended` remains proposed; document bold-as-bright and whether 256/24-bit colours bypass the slots |
| Fixed radii in the host | document; do not fight the toolkit |
| Host forbids removing its focus indicator | keep the host's indicator; never draw two |

## Shared component defaults

Components whose Portability section links here follow these rules; their
`responsive` and `portability.nativeFallbacks` fields carry them into the
exports.

- Wrap labels and actions without changing source order.
- Use logical spacing in RTL.
- Preserve native target sizes at compact density; only bounded data regions
  may scroll horizontally.
- Use equivalent native semantics and approved roles; record any unsupported
  behavior as a mapping deviation.
- The host owns application data, persistence, permissions and services.

## Web consumers

`exports/tokens.css` exposes every role as a custom property. Consume roles
(`--color-text-default`), never primitives. A framework integration maps roles
onto the framework's theme keys and lists what it cannot express.
`agents/consume.md` gives the reading order and the deviation report format;
`theme.lock.json` pins the revision.

Hover helpers (tooltips, previews, inspectors) follow one algorithm
(`spec/foundations.md`, Elevation and layering; D-042): 12px right of and
below the pointer and following it, flipping inside an 8px viewport gutter,
anchored to the trigger without a pointer, closing as soon as the pointer
leaves the trigger, capped at 40vh by 24rem with the wheel over the trigger
scrolling an overflowing helper, and pinned as a popover by a click, tap or
Enter when it overflows or holds a link or control. Use
`@j3w1/ui/enhance/hover-helper`, or reproduce it exactly and record any
difference as a deviation. A native toolkit's own tooltip keeps the host's
placement; record whether it follows the pointer and how a long one is read.

## Native ports

A port lives at `ports/<slug>/` with a README, `port.json`, `mapping.json` and
importable artifacts under `dist/`. Add `src/` only for real generator inputs
that these sources cannot express, and `evidence/` only for actual evidence;
neither needs a placeholder directory. `templates/port/` is a starting aid
when work begins.

- `capabilities.json` refines each role into mapped, inherited, unsupported,
  out-of-scope or not-implemented, with a surface and a reason (D-018). A
  legacy unmapped reason stays unclassified, never guessed. One generated
  catalogue feeds the summaries, drill-downs and task kits; private parity
  records never enter it.
- Every port classifies a new role, even when only one maps it. Telegram takes
  `color.v5.message-own-app` for outgoing bubbles (D-093; incoming take
  `color.v5.raised`, timestamps on both `color.v5.muted`, selected bubbles on
  both sides `color.v5.selection`), `color.v5.primary-hover` at 50% for
  Android text selection (Desktop takes `color.v5.selection` with
  near-white text), `color.v5.quote-bar-app` for decorative quote and reply bars so Telegram's
  12% derived quote fill stays dark (D-043, D-094), and `color.v5.peer-name-app` for Desktop
  sender names `historyPeer1NameFg`..`historyPeer8NameFg` and the
  received-message quote bar and 12% derived quote fill they drive.
  Claude Code's `userMessageBackground` takes `color.v5.message-own-app`
  (D-093). Obsidian, which keeps the text colour, would suit the tint; adopting
  it is a separate change with its own import check (D-036).
- Statuses are `experimental`, `verified` and `deprecated`. Reference
  implementations and roadmap candidates are not statuses.
- `verified` needs a real import into the recorded application version, with
  matching evidence and a token digest equal to the current default profile.
  Import verification is separate from mapping state and declared status: a
  relevant change to the target, tokens, mappings, capabilities or artifact
  bytes makes evidence stale, and a failed or missing check never passes. A
  successful XML or JSON parse is a structural pass, not verification.
- Never hand-edit a generated hex. Fix the mapping or the approved token and
  regenerate.
- `npm run generate` writes `dist/` for every port whose `format` has an
  emitter in `scripts/lib/port-artifacts.mjs` (`warp-yaml`, `ghostty-config`,
  `claude-theme-json`, `codex-tmtheme`, `chatgpt-appearance`, `orca-theme`,
  `obsidian-theme`, `windows-theme` and `telegram-theme` today). Each emitter
  returns the complete declared array of text or byte artifacts. Binary files
  are hashed and copied byte for byte; text files retain the existing line-ending
  convention. Unsafe or duplicate paths and missing/extra outputs fail before
  any port artifact is written. Obsidian emits a manifest and CSS together;
  Telegram emits Android text and a Desktop zip. Orca emits its app/editor and
  terminal data-theme plugin alongside the compatible Ghostty export; the
  Ghostty file alone does not configure full application appearance.
- The README downloads table links each file at the release tag; the site
  serves a copy at `ports/<slug>/<file>`.

For JetBrains, an editor scheme (`.icls`) and a UI theme plugin are separate
capabilities; the scheme alone does not recolour toolbars or dialogs. For
Notepad++, a style-theme XML, the dark-mode chrome setting and User Defined
Languages are three separate mechanisms. Read the vendor documentation for the
tested version before mapping.

## The reference implementation

`j3w1/j3w1.github.io` is the flagship web implementation and the source of the
observed values. Nothing is scraped at build time or synchronised in either
direction. An integration there pins a release of this theme through a
separate reviewed change and records its site-specific values (window-manager
geometry, wallpaper gradients) as such.
