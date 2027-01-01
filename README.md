<p align="center">
  <img src="packages/ui/src/icons/j3w1-mark.svg" alt="j3w1 mark" width="72" />
</p>

<h1 align="center">j3w1/theme</h1>

<p align="center">
  Compact black-and-red UI kit for Vue 3.5: <code>@j3w1/ui</code> components, design tokens and app themes, with docs built for AI agents.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@j3w1/ui"><img src="https://img.shields.io/badge/npm-%40j3w1%2Fui-c81a1a?style=flat-square&labelColor=000000" alt="npm @j3w1/ui" /></a>
  <a href="https://j3w1.github.io/theme/"><img src="https://img.shields.io/badge/docs-j3w1.github.io%2Ftheme-c81a1a?style=flat-square&labelColor=000000" alt="Docs portal" /></a>
  <a href="https://github.com/j3w1/theme/actions/workflows/ci.yml"><img src="https://img.shields.io/badge/CI-release--gate-c81a1a?style=flat-square&labelColor=000000" alt="CI release-gate" /></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/license-MIT%20%2F%20CC%20BY%204.0-c81a1a?style=flat-square&labelColor=000000" alt="License MIT and CC BY 4.0" /></a>
</p>

<table>
  <tr>
    <td width="72%">
      <img src="docs/assets/readme/showcase-desktop.png" alt="The Dashboards page of the j3w1/theme docs: sidebar, order pipeline, receivables by age and two waterfall charts in rose, green and red on black" />
    </td>
    <td width="28%">
      <img src="docs/assets/readme/showcase-mobile.png" alt="The J3Button page of the j3w1/theme docs on a phone: page actions, a sample with buttons of each kind, and the import line" />
    </td>
  </tr>
</table>

<!-- short-start:start -->
**I use the theme** · [Choose a release](https://github.com/j3w1/theme/releases) · [Consumer guide for 5.7.0](https://github.com/j3w1/theme/blob/v5.7.0/agents/consume.md)
New app or fresh redesign? Choose the current stable release first. Old locks describe the existing app. Small change? Keep its compatible pin. Read the guide at the chosen commit.
Start with the person's task. Black page and navigation, soft warm-grey text with bold rose item titles, compact controls. Reserve tint for its named role.
Menu and navigation links use `J3Link` with `variant="navigation"` (no underline; `aria-current="page"` for the current page).
[Principles](https://github.com/j3w1/theme/blob/v5.7.0/spec/rules/principles.md) · [Page patterns](https://github.com/j3w1/theme/blob/v5.7.0/spec/rules/patterns.md) · [Chat](https://github.com/j3w1/theme/blob/v5.7.0/spec/rules/messaging.md) · [Components](https://github.com/j3w1/theme/blob/v5.7.0/exports/llms.txt)
Choose the screen pattern, then read the chosen briefs and contracts. Use the shipped kit. The guide covers Vue, one HTML file and host limits.
Before showing it, report the pin, check scope, pictures, keyboard path, recovery and deviations.
**I change the theme** · [Contributor instructions](https://github.com/j3w1/theme/blob/v5.7.0/AGENTS.md) · [Approved rules](https://github.com/j3w1/theme/blob/v5.7.0/spec/rules/README.md)
<!-- short-start:end -->

## Quick start

Starting with `5.0.0`, `@j3w1/ui` is published to npm (see [`docs/release.md`](docs/release.md)). While npm does not have a version yet, install the `.tgz` named in its [GitHub release](https://github.com/j3w1/theme/releases).

<!-- install:start -->
```sh
pnpm add @j3w1/ui@5.7.0 --save-exact
```
<!-- install:end -->

```ts
import "@j3w1/ui/styles.css";
import { J3Button } from "@j3w1/ui";
```

```vue
<J3Button variant="primary">Save</J3Button>
```

## Docs and agent files

- **Docs portal:** [j3w1.github.io/theme](https://j3w1.github.io/theme/)
- **Repository instructions:** [`AGENTS.md`](AGENTS.md) · **Consumer guide:** [`agents/consume.md`](agents/consume.md)
- **LLM discovery:** [`exports/llms.txt`](exports/llms.txt) · **Full index:** [`exports/llms-full.txt`](exports/llms-full.txt)
- **Component catalogue:** [`exports/ui/components.json`](exports/ui/components.json) · **Design tokens:** [`exports/tokens.css`](exports/tokens.css) · [`exports/tokens.resolved.json`](exports/tokens.resolved.json)

## App themes

<!-- ports-list:start -->
- [Antigravity CLI](ports/antigravity-cli/README.md) — antigravity-cli
- [ChatGPT desktop app (Appearance)](ports/chatgpt/README.md) — chatgpt
- [Claude Code (custom theme)](ports/claude-code/README.md) — claude-code
- [Codex CLI (tmTheme)](ports/codex/README.md) — codex
- [Ghostty theme](ports/ghostty/README.md) — ghostty
- [Obsidian theme](ports/obsidian/README.md) — obsidian
- [Orca (app, editor and terminal)](ports/orca/README.md) — orca
- [Telegram Android and Desktop](ports/telegram/README.md) — telegram
- [Warp theme YAML (also Orca's Import from YAML)](ports/warp/README.md) — warp
- [Windows 11 native and Windhawk theme](ports/windows/README.md) — windows
<!-- ports-list:end -->

<!-- version:start -->
Specification version **5.7.0** (release; default: approved).

Use the pinned approved default profile. Pending roles in that profile use-and-report their decision IDs; this does not approve them. Proposed profiles are preview-only and blocked for delivery. Deprecated roles are blocked for new approved-profile mappings. Consume roles within their documented scope, never primitives. Release numbering does not approve profiles or tokens.
<!-- version:end -->

## License

Code, tokens, schemas, tests, and `@j3w1/ui` are [MIT](LICENSE.md). Specification prose and documentation are [CC BY 4.0](LICENSE.md). See [`LICENSE.md`](LICENSE.md) for license boundaries and third-party notices.
