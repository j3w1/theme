# App themes and exports

## platform.app-themes

**Rule:** The repo ships app themes for ChatGPT, Claude Code, Codex, Ghostty, Obsidian, Orca, Telegram, Warp
and Windows. Each maps the token roles its app can show, sets Hack Nerd Font where the theme sets a font, and
carries a `tokenDigest` (sha256 of `exports/tokens.resolved.json`) written by the generate step, never by
hand; a stale digest fails its check. On pull requests the checks of the affected app themes run; release tags
and manual runs run all nine. Ports are regenerated before their digests are checked.

**Why:** apps stay in step with the tokens without hand edits.

**Do / Don't:** Do regenerate digests with the tokens. Don't edit a digest by hand.

**Check:** `tests/token-digest.test.js`, `tests/port-artifacts.test.js`, `tests/ci-select.test.js`.

## platform.exports

**Rule:** A small non-Vue export stays stable in name and shape: `exports/tokens.css`,
`exports/theme.compact.md`, `exports/digests.json`, `exports/tokens.resolved.json`,
`exports/port-capabilities.json` and `schemas/json/theme.lock.schema.json`.

**Why:** consumers and ports read these files by name.

**Do / Don't:** Do generate them; never edit one by hand. Don't rename a field.

**Check:** `pnpm run check`, `tests/exports.test.js`.

## platform.terminals

**Rule:** Editor themes use the code colour roles. Ordinary terminal and agent prose uses
`color.terminal.fg` (D-097). Terminal themes use the 16 ANSI slots toned to the palette,
with bright white #f4eeee, and #420f0c selection with #f4eeee text where the app allows it. Terminals keep
their own scrollbars.

**Why:** one scheme across every app a person uses.

**Do / Don't:** Do map ANSI 15 to #f4eeee. Don't reuse ANSI 7 for it.

**Check:** `tests/port-contrast.test.js` for contrast; review.

## platform.release-scan

**Rule:** The release scans the built site, the exports and all nine ports for retired values, names and
assets and fails on any hit. Ports are regenerated in the release. Where an app needs a manual step (Telegram
re-imports its theme), the release notes state it for the owner.

**Why:** a retired value that survives in one place undoes the release.

**Do / Don't:** Do scan the built output, not only the source. Don't release with a hit.

**Check:** release review; `tests/private-material.test.js` covers private files.

## platform.consumer-site

**Rule:** After each release the consumer site (the owner's public pages) re-pins to the new version, takes
the new styling and passes a smoke check of its pages in a real browser; the theme's own docs stay reachable
under `/theme/`.

**Why:** the first consumer proves the release works outside the repo.

**Do / Don't:** Do pin the exact version. Don't point the consumer at a branch.

**Check:** the consumer site's own smoke check in a real browser.
