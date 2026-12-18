# @j3w1/ui 5.0.0-alpha.0 — Default token roles

Theme 4.0.0 · Profile `default`

Source: [resolved tokens](../tokens.resolved.json) (`sha256-0zWz4D0WQmNsrhd/05/vNtbPlZI46z8E1S0C9zhVWdA=`).

Use the pinned approved default profile. Pending roles in that profile use-and-report their decision IDs; this does not approve them. Proposed profiles are preview-only and blocked for delivery. Heritage profiles are historical-only. Deprecated or heritage roles are blocked for new approved-profile mappings. Consume roles within their documented scope, never primitives. Release numbering does not approve profiles or tokens.

## color.surface

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.surface.desktop` | `--color-surface-desktop` | `#000000` | observed | use |
| `color.surface.canvas` | `--color-surface-canvas` | `#000000` | approved | use |
| `color.surface.chrome` | `--color-surface-chrome` | `#000000` | approved | use |
| `color.surface.chrome-alt` | `--color-surface-chrome-alt` | `#140b0b` | approved | use |
| `color.surface.sunken` | `--color-surface-sunken` | `#000000` | approved | use |
| `color.surface.default` | `--color-surface-default` | `#0d0707` | approved | use |
| `color.surface.raised` | `--color-surface-raised` | `#140b0b` | approved | use |
| `color.surface.overlay` | `--color-surface-overlay` | `#1c1010` | approved | use |
| `color.surface.accent` | `--color-surface-accent` | `#3d0c0a` | approved | use |
| `color.surface.input` | `--color-surface-input` | `#000000` | approved | use |
| `color.surface.backdrop` | `--color-surface-backdrop` | `rgb(0 0 0 / 65%)` | proposed | use-and-report (D-008) |
| `color.surface.code` | `--color-surface-code` | `#000000` | approved | use |
| `color.surface.terminal` | `--color-surface-terminal` | `#000000` | approved | use |

## color.text

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.text.default` | `--color-text-default` | `#e99499` | approved | use |
| `color.text.bright` | `--color-text-bright` | `#ffa2a7` | approved | use |
| `color.text.prose` | `--color-text-prose` | `#e99499` | approved | use |
| `color.text.muted` | `--color-text-muted` | `#d4868b` | approved | use |
| `color.text.subtle` | `--color-text-subtle` | `#bd787d` | approved | use |
| `color.text.disabled` | `--color-text-disabled` | `#a3676b` | approved | use |
| `color.text.placeholder` | `--color-text-placeholder` | `#bd787d` | approved | use |
| `color.text.accent` | `--color-text-accent` | `#e53935` | observed | use |
| `color.text.accent-strong` | `--color-text-accent-strong` | `#f73f35` | observed | use |
| `color.text.link` | `--color-text-link` | `#f73f35` | approved | use |
| `color.text.link-underline` | `--color-text-link-underline` | `#dc282e` | observed | use |
| `color.text.link-hover` | `--color-text-link-hover` | `#f4eeee` | observed | use |
| `color.text.on-selection` | `--color-text-on-selection` | `#f4eeee` | observed | use |
| `color.text.on-action` | `--color-text-on-action` | `#ffa2a7` | approved | use |
| `color.text.on-danger` | `--color-text-on-danger` | `#f9faf9` | observed | use |
| `color.text.on-light` | `--color-text-on-light` | `#000000` | approved | use |
| `color.text.inverse` | `--color-text-inverse` | `#000000` | approved | use |
| `color.text.heading` | `--color-text-heading` | `#f4eeee` | approved | use |
| `color.text.highlight` | `--color-text-highlight` | `#f4eeee` | approved | use |
| `color.text.peer-name` | `--color-text-peer-name` | `#a3676b` | approved | use |

## color.border

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.border.divider` | `--color-border-divider` | `#482b2b` | approved | use |
| `color.border.default` | `--color-border-default` | `#482b2b` | approved | use |
| `color.border.strong` | `--color-border-strong` | `#9e231f` | observed | use |
| `color.border.control` | `--color-border-control` | `#c81a1a` | approved | use |
| `color.border.active` | `--color-border-active` | `#e53935` | observed | use |
| `color.border.overlay` | `--color-border-overlay` | `#c81a1a` | approved | use |
| `color.border.disabled` | `--color-border-disabled` | `#482b2b` | approved | use |
| `color.border.selected-indicator` | `--color-border-selected-indicator` | `#e53935` | observed | use |
| `color.border.selected-indicator-inactive` | `--color-border-selected-indicator-inactive` | `#9e231f` | observed | use |
| `color.border.quote-bar` | `--color-border-quote-bar` | `#6e4448` | approved | use |

## color.interaction

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.interaction.focus.ring` | `--color-interaction-focus-ring` | `#e53935` | observed | use |
| `color.interaction.focus.ring-container` | `--color-interaction-focus-ring-container` | `#ffa2a7` | observed | use |
| `color.interaction.selection.bg` | `--color-interaction-selection-bg` | `#531310` | approved | use |
| `color.interaction.selection.text` | `--color-interaction-selection-text` | `#f4eeee` | observed | use |
| `color.interaction.selection.inactive-bg` | `--color-interaction-selection-inactive-bg` | `#420f0c` | observed | use |
| `color.interaction.selection.inactive-text` | `--color-interaction-selection-inactive-text` | `#e99499` | approved | use |
| `color.interaction.text-selection.bg` | `--color-interaction-text-selection-bg` | `#420f0c` | observed | use |
| `color.interaction.text-selection.text` | `--color-interaction-text-selection-text` | `#f4eeee` | observed | use |
| `color.interaction.text-selection.tint` | `--color-interaction-text-selection-tint` | `rgb(145 20 16 / 50%)` | approved | use |
| `color.interaction.hover.bg` | `--color-interaction-hover-bg` | `#1c1010` | approved | use |
| `color.interaction.hover.bg-strong` | `--color-interaction-hover-bg-strong` | `#1c1010` | approved | use |
| `color.interaction.pressed.bg` | `--color-interaction-pressed-bg` | `#420f0c` | observed | use |
| `color.interaction.disabled.bg` | `--color-interaction-disabled-bg` | `#0d0707` | approved | use |
| `color.interaction.marquee` | `--color-interaction-marquee` | `rgb(145 20 16 / 12%)` | observed | use |
| `color.interaction.drop-target` | `--color-interaction-drop-target` | `#e53935` | observed | use |
| `color.interaction.scrollbar.track` | `--color-interaction-scrollbar-track` | `#000000` | approved | use |
| `color.interaction.scrollbar.thumb` | `--color-interaction-scrollbar-thumb` | `#c81a1a` | approved | use |
| `color.interaction.scrollbar.thumb-hover` | `--color-interaction-scrollbar-thumb-hover` | `#9e231f` | approved | use |

## color.action

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.action.primary.bg` | `--color-action-primary-bg` | `#7d1310` | approved | use |
| `color.action.primary.text` | `--color-action-primary-text` | `#ffa2a7` | approved | use |
| `color.action.primary.hover-bg` | `--color-action-primary-hover-bg` | `#911410` | observed | use |
| `color.action.primary.pressed-bg` | `--color-action-primary-pressed-bg` | `#630f0d` | observed | use |
| `color.action.primary.border` | `--color-action-primary-border` | `#9e231f` | observed | use |
| `color.action.secondary.bg` | `--color-action-secondary-bg` | `rgb(0 0 0 / 0%)` | observed | use |
| `color.action.secondary.text` | `--color-action-secondary-text` | `#ffa2a7` | approved | use |
| `color.action.secondary.border` | `--color-action-secondary-border` | `#986f72` | approved | use |
| `color.action.secondary.hover-bg` | `--color-action-secondary-hover-bg` | `#630f0d` | observed | use |
| `color.action.secondary.pressed-bg` | `--color-action-secondary-pressed-bg` | `#420f0c` | observed | use |
| `color.action.tertiary.text` | `--color-action-tertiary-text` | `#e99499` | approved | use |
| `color.action.tertiary.hover-bg` | `--color-action-tertiary-hover-bg` | `#1c0a09` | observed | use |
| `color.action.destructive.text` | `--color-action-destructive-text` | `#f07178` | observed | use |
| `color.action.destructive.border` | `--color-action-destructive-border` | `#e53935` | observed | use |
| `color.action.destructive.hover-bg` | `--color-action-destructive-hover-bg` | `#dc282e` | observed | use |
| `color.action.destructive.hover-text` | `--color-action-destructive-hover-text` | `#f9faf9` | observed | use |
| `color.action.destructive.pressed-bg` | `--color-action-destructive-pressed-bg` | `#ae1914` | observed | use |
| `color.action.destructive.filled-bg` | `--color-action-destructive-filled-bg` | `#dc282e` | observed | use |
| `color.action.destructive.filled-text` | `--color-action-destructive-filled-text` | `#f9faf9` | observed | use |

## color.status

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.status.danger.text` | `--color-status-danger-text` | `#f07178` | observed | use |
| `color.status.danger.fill` | `--color-status-danger-fill` | `#dc282e` | observed | use |
| `color.status.danger.on-fill` | `--color-status-danger-on-fill` | `#f9faf9` | observed | use |
| `color.status.danger.tint` | `--color-status-danger-tint` | `#2b0e0d` | observed | use |
| `color.status.danger.border` | `--color-status-danger-border` | `#e53935` | observed | use |
| `color.status.warning.text` | `--color-status-warning-text` | `#e5c07b` | approved | use |
| `color.status.warning.fill` | `--color-status-warning-fill` | `#e5c07b` | approved | use |
| `color.status.warning.on-fill` | `--color-status-warning-on-fill` | `#000000` | approved | use |
| `color.status.warning.tint` | `--color-status-warning-tint` | `#1f1a0c` | approved | use |
| `color.status.warning.border` | `--color-status-warning-border` | `#e5c07b` | approved | use |
| `color.status.success.text` | `--color-status-success-text` | `#82d9a0` | approved | use |
| `color.status.success.fill` | `--color-status-success-fill` | `#82d9a0` | approved | use |
| `color.status.success.on-fill` | `--color-status-success-on-fill` | `#000000` | approved | use |
| `color.status.success.tint` | `--color-status-success-tint` | `#0f1a0e` | approved | use |
| `color.status.success.border` | `--color-status-success-border` | `#82d9a0` | approved | use |
| `color.status.info.text` | `--color-status-info-text` | `#82b4ff` | approved | use |
| `color.status.info.fill` | `--color-status-info-fill` | `#82b4ff` | approved | use |
| `color.status.info.on-fill` | `--color-status-info-on-fill` | `#000000` | approved | use |
| `color.status.info.tint` | `--color-status-info-tint` | `#0f141c` | approved | use |
| `color.status.info.border` | `--color-status-info-border` | `#82b4ff` | approved | use |
| `color.status.neutral.text` | `--color-status-neutral-text` | `#d4868b` | approved | use |
| `color.status.neutral.fill` | `--color-status-neutral-fill` | `#986f72` | approved | use |
| `color.status.neutral.on-fill` | `--color-status-neutral-on-fill` | `#000000` | observed | use |
| `color.status.neutral.tint` | `--color-status-neutral-tint` | `#140b0b` | approved | use |
| `color.status.neutral.border` | `--color-status-neutral-border` | `#986f72` | approved | use |

## color.code

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.code.bg` | `--color-code-bg` | `#000000` | approved | use |
| `color.code.current-line` | `--color-code-current-line` | `#0d0707` | approved | use |
| `color.code.gutter-bg` | `--color-code-gutter-bg` | `#000000` | approved | use |
| `color.code.line-number` | `--color-code-line-number` | `#bd787d` | approved | use |
| `color.code.line-number-active` | `--color-code-line-number-active` | `#e99499` | approved | use |
| `color.code.gutter-rule` | `--color-code-gutter-rule` | `#482b2b` | approved | use |
| `color.code.caret` | `--color-code-caret` | `#ffa2a7` | approved | use |
| `color.code.selection-bg` | `--color-code-selection-bg` | `#420f0c` | observed | use |
| `color.code.search-match-bg` | `--color-code-search-match-bg` | `#630f0d` | observed | use |
| `color.code.search-current-bg` | `--color-code-search-current-bg` | `#ffa2a7` | observed | use |
| `color.code.search-current-text` | `--color-code-search-current-text` | `#000000` | approved | use |
| `color.code.bracket-match` | `--color-code-bracket-match` | `#e53935` | observed | use |
| `color.code.indent-guide` | `--color-code-indent-guide` | `#482b2b` | approved | use |
| `color.code.whitespace` | `--color-code-whitespace` | `#986f72` | approved | use |
| `color.code.syntax.keyword` | `--color-code-syntax-keyword` | `#c7a0e8` | approved | use |
| `color.code.syntax.string` | `--color-code-syntax-string` | `#82d9a0` | approved | use |
| `color.code.syntax.comment` | `--color-code-syntax-comment` | `#bd787d` | approved | use |
| `color.code.syntax.number` | `--color-code-syntax-number` | `#e5c07b` | approved | use |
| `color.code.syntax.constant` | `--color-code-syntax-constant` | `#e5c07b` | approved | use |
| `color.code.syntax.function` | `--color-code-syntax-function` | `#82b4ff` | approved | use |
| `color.code.syntax.variable` | `--color-code-syntax-variable` | `#e99499` | approved | use |
| `color.code.syntax.type` | `--color-code-syntax-type` | `#78d4d4` | approved | use |
| `color.code.syntax.operator` | `--color-code-syntax-operator` | `#e99499` | approved | use |
| `color.code.syntax.punctuation` | `--color-code-syntax-punctuation` | `#d4868b` | approved | use |
| `color.code.syntax.property` | `--color-code-syntax-property` | `#78d4d4` | approved | use |
| `color.code.syntax.heading` | `--color-code-syntax-heading` | `#f4eeee` | approved | use |
| `color.code.syntax.tag` | `--color-code-syntax-tag` | `#f07178` | approved | use |
| `color.code.syntax.attribute` | `--color-code-syntax-attribute` | `#e5c07b` | approved | use |
| `color.code.syntax.escape` | `--color-code-syntax-escape` | `#e5c07b` | approved | use |
| `color.code.syntax.invalid` | `--color-code-syntax-invalid` | `#f07178` | approved | use |
| `color.code.syntax.deprecated` | `--color-code-syntax-deprecated` | `#bd787d` | approved | use |
| `color.code.hued.string` | `--color-code-hued-string` | `#82d9a0` | approved | use |
| `color.code.hued.number` | `--color-code-hued-number` | `#e5c07b` | approved | use |
| `color.code.hued.constant` | `--color-code-hued-constant` | `#e5c07b` | approved | use |
| `color.code.hued.function` | `--color-code-hued-function` | `#82b4ff` | approved | use |
| `color.code.hued.attribute` | `--color-code-hued-attribute` | `#e5c07b` | approved | use |
| `color.code.hued.escape` | `--color-code-hued-escape` | `#e5c07b` | approved | use |
| `color.code.hued.type` | `--color-code-hued-type` | `#78d4d4` | approved | use |
| `color.code.hued.property` | `--color-code-hued-property` | `#78d4d4` | approved | use |
| `color.code.hued.operator` | `--color-code-hued-operator` | `#e99499` | approved | use |

## color.diagnostic

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.diagnostic.error.underline` | `--color-diagnostic-error-underline` | `#e53935` | observed | use |
| `color.diagnostic.error.text` | `--color-diagnostic-error-text` | `#f73f35` | observed | use |
| `color.diagnostic.error.stripe` | `--color-diagnostic-error-stripe` | `#e53935` | observed | use |
| `color.diagnostic.error.bg` | `--color-diagnostic-error-bg` | `#2b0e0d` | observed | use |
| `color.diagnostic.warning.underline` | `--color-diagnostic-warning-underline` | `#e5c07b` | approved | use |
| `color.diagnostic.warning.text` | `--color-diagnostic-warning-text` | `#e5c07b` | approved | use |
| `color.diagnostic.warning.stripe` | `--color-diagnostic-warning-stripe` | `#e5c07b` | approved | use |
| `color.diagnostic.info.underline` | `--color-diagnostic-info-underline` | `#82b4ff` | approved | use |
| `color.diagnostic.info.text` | `--color-diagnostic-info-text` | `#82b4ff` | approved | use |
| `color.diagnostic.hint.underline` | `--color-diagnostic-hint-underline` | `#bd787d` | approved | use |
| `color.diagnostic.unused.text` | `--color-diagnostic-unused-text` | `#d4868b` | approved | use |

## color.diff

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.diff.added.bg` | `--color-diff-added-bg` | `#0f1a0e` | approved | use |
| `color.diff.added.gutter` | `--color-diff-added-gutter` | `#82d9a0` | approved | use |
| `color.diff.added.emphasis` | `--color-diff-added-emphasis` | `#82d9a0` | approved | use |
| `color.diff.added.shared-word` | `--color-diff-added-shared-word` | `#2c6540` | approved | use |
| `color.diff.removed.bg` | `--color-diff-removed-bg` | `#2b0e0d` | observed | use |
| `color.diff.removed.gutter` | `--color-diff-removed-gutter` | `#e53935` | observed | use |
| `color.diff.removed.emphasis` | `--color-diff-removed-emphasis` | `#e53935` | observed | use |
| `color.diff.removed.shared-word` | `--color-diff-removed-shared-word` | `#953d46` | approved | use |
| `color.diff.modified.bg` | `--color-diff-modified-bg` | `#1f1a0c` | approved | use |
| `color.diff.modified.gutter` | `--color-diff-modified-gutter` | `#e5c07b` | approved | use |
| `color.diff.conflict-border` | `--color-diff-conflict-border` | `#f73f35` | observed | use |
| `color.diff.header-bg` | `--color-diff-header-bg` | `#241010` | observed | use |

## color.terminal

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.terminal.bg` | `--color-terminal-bg` | `#000000` | approved | use |
| `color.terminal.fg` | `--color-terminal-fg` | `#ffa2a7` | approved | use |
| `color.terminal.cursor` | `--color-terminal-cursor` | `#ffa2a7` | approved | use |
| `color.terminal.selection-bg` | `--color-terminal-selection-bg` | `#420f0c` | observed | use |
| `color.terminal.selection-text` | `--color-terminal-selection-text` | `#f4eeee` | observed | use |
| `color.terminal.prompt-bg` | `--color-terminal-prompt-bg` | `#000000` | approved | use |
| `color.terminal.prompt-text` | `--color-terminal-prompt-text` | `#ffa2a7` | approved | use |
| `color.terminal.ansi.0` | `--color-terminal-ansi-0` | `#000000` | approved | use |
| `color.terminal.ansi.1` | `--color-terminal-ansi-1` | `#f07178` | approved | use |
| `color.terminal.ansi.2` | `--color-terminal-ansi-2` | `#82d9a0` | approved | use |
| `color.terminal.ansi.3` | `--color-terminal-ansi-3` | `#e5c07b` | approved | use |
| `color.terminal.ansi.4` | `--color-terminal-ansi-4` | `#82b4ff` | approved | use |
| `color.terminal.ansi.5` | `--color-terminal-ansi-5` | `#c7a0e8` | approved | use |
| `color.terminal.ansi.6` | `--color-terminal-ansi-6` | `#78d4d4` | approved | use |
| `color.terminal.ansi.7` | `--color-terminal-ansi-7` | `#ffa2a7` | approved | use |
| `color.terminal.ansi.8` | `--color-terminal-ansi-8` | `#bd787d` | approved | use |
| `color.terminal.ansi.9` | `--color-terminal-ansi-9` | `#ff9095` | approved | use |
| `color.terminal.ansi.10` | `--color-terminal-ansi-10` | `#a2edb8` | approved | use |
| `color.terminal.ansi.11` | `--color-terminal-ansi-11` | `#f2d49b` | approved | use |
| `color.terminal.ansi.12` | `--color-terminal-ansi-12` | `#a4caff` | approved | use |
| `color.terminal.ansi.13` | `--color-terminal-ansi-13` | `#dec0f4` | approved | use |
| `color.terminal.ansi.14` | `--color-terminal-ansi-14` | `#a0e7e7` | approved | use |
| `color.terminal.ansi.15` | `--color-terminal-ansi-15` | `#ffa2a7` | approved | use |

## color.chart

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.chart.series-1` | `--color-chart-series-1` | `#ffa2a7` | observed | use |
| `color.chart.series-2` | `--color-chart-series-2` | `#f73f35` | observed | use |
| `color.chart.series-3` | `--color-chart-series-3` | `#bd787d` | observed | use |
| `color.chart.series-4` | `--color-chart-series-4` | `#a3676b` | observed | use |
| `color.chart.axis` | `--color-chart-axis` | `#9e231f` | observed | use |
| `color.chart.grid` | `--color-chart-grid` | `#2b0e0d` | observed | use |
| `color.chart.label` | `--color-chart-label` | `#d4868b` | approved | use |

## color.icon

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.icon.default` | `--color-icon-default` | `#e99499` | approved | use |
| `color.icon.decorative` | `--color-icon-decorative` | `#986f72` | approved | use |

## color.v5

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `color.v5.canvas` | `--color-v5-canvas` | `#000000` | proposed | use-and-report (D-048) |
| `color.v5.surface` | `--color-v5-surface` | `#000000` | proposed | use-and-report (D-048) |
| `color.v5.raised` | `--color-v5-raised` | `#070303` | proposed | use-and-report (D-048) |
| `color.v5.line` | `--color-v5-line` | `#482b2b` | proposed | use-and-report (D-048) |
| `color.v5.muted` | `--color-v5-muted` | `#d4868b` | proposed | use-and-report (D-048) |
| `color.v5.subtle` | `--color-v5-subtle` | `#bd787d` | proposed | use-and-report (D-048) |
| `color.v5.text` | `--color-v5-text` | `#e99499` | proposed | use-and-report (D-048) |
| `color.v5.rose` | `--color-v5-rose` | `#e99499` | proposed | use-and-report (D-048) |
| `color.v5.bright` | `--color-v5-bright` | `#ffa2a7` | proposed | use-and-report (D-048) |
| `color.v5.heading` | `--color-v5-heading` | `#f4eeee` | proposed | use-and-report (D-048) |
| `color.v5.active` | `--color-v5-active` | `#e53935` | proposed | use-and-report (D-048) |
| `color.v5.control` | `--color-v5-control` | `#c81a1a` | proposed | use-and-report (D-048) |
| `color.v5.accent` | `--color-v5-accent` | `#f73f35` | proposed | use-and-report (D-048) |
| `color.v5.select` | `--color-v5-select` | `#420f0c` | proposed | use-and-report (D-048) |
| `color.v5.money-in` | `--color-v5-money-in` | `#82d9a0` | proposed | use-and-report (D-048) |
| `color.v5.money-out` | `--color-v5-money-out` | `#f07178` | proposed | use-and-report (D-048) |
| `color.v5.money-out-fill` | `--color-v5-money-out-fill` | `#e53935` | proposed | use-and-report (D-048) |
| `color.v5.money-neutral` | `--color-v5-money-neutral` | `#f4eeee` | proposed | use-and-report (D-048) |
| `color.v5.money-note` | `--color-v5-money-note` | `#b06f73` | proposed | use-and-report (D-048) |
| `color.v5.money-label` | `--color-v5-money-label` | `#d4868b` | proposed | use-and-report (D-048) |
| `color.v5.green` | `--color-v5-green` | `#82d9a0` | proposed | use-and-report (D-048) |
| `color.v5.danger` | `--color-v5-danger` | `#f07178` | proposed | use-and-report (D-048) |
| `color.v5.edge` | `--color-v5-edge` | `#986f72` | proposed | use-and-report (D-048) |
| `color.v5.hover` | `--color-v5-hover` | `#0d0707` | proposed | use-and-report (D-048) |
| `color.v5.primary` | `--color-v5-primary` | `#7d1310` | proposed | use-and-report (D-048) |
| `color.v5.primary-hover` | `--color-v5-primary-hover` | `#911410` | proposed | use-and-report (D-048) |
| `color.v5.ghost-hover` | `--color-v5-ghost-hover` | `#0d0707` | proposed | use-and-report (D-048) |
| `color.v5.disabled-border` | `--color-v5-disabled-border` | `#2a1a1a` | proposed | use-and-report (D-048) |
| `color.v5.thumb-expanded` | `--color-v5-thumb-expanded` | `#9e231f` | proposed | use-and-report (D-048) |
| `color.v5.thumb-indicator` | `--color-v5-thumb-indicator` | `#c81a1a` | proposed | use-and-report (D-048) |
| `color.v5.sky` | `--color-v5-sky` | `#82b4ff` | proposed | use-and-report (D-048) |
| `color.v5.gold` | `--color-v5-gold` | `#f2c672` | proposed | use-and-report (D-048) |
| `color.v5.violet` | `--color-v5-violet` | `#d9a6ff` | proposed | use-and-report (D-048) |
| `color.v5.ember` | `--color-v5-ember` | `#ff5e73` | proposed | use-and-report (D-048) |
| `color.v5.keyword` | `--color-v5-keyword` | `#ff8a96` | proposed | use-and-report (D-048) |
| `color.v5.string` | `--color-v5-string` | `#7ee3a8` | proposed | use-and-report (D-048) |
| `color.v5.cap` | `--color-v5-cap` | `#070303` | proposed | use-and-report (D-048) |
| `color.v5.track` | `--color-v5-track` | `#241414` | proposed | use-and-report (D-048) |
| `color.v5.message-own` | `--color-v5-message-own` | `#1a0908` | proposed | use-and-report (D-048) |
| `color.v5.wechat` | `--color-v5-wechat` | `#07c160` | proposed | use-and-report (D-048) |
| `color.v5.taobao` | `--color-v5-taobao` | `#fc6420` | proposed | use-and-report (D-048) |
| `color.v5.1688-brand` | `--color-v5-1688-brand` | `#ff4000` | proposed | use-and-report (D-048) |
| `color.v5.whatsapp` | `--color-v5-whatsapp` | `#25d366` | proposed | use-and-report (D-048) |
| `color.v5.tmall` | `--color-v5-tmall` | `#ff0036` | proposed | use-and-report (D-048) |
| `color.v5.alipay` | `--color-v5-alipay` | `#1677ff` | proposed | use-and-report (D-048) |
| `color.v5.facebook` | `--color-v5-facebook` | `#0866ff` | proposed | use-and-report (D-048) |
| `color.v5.instagram` | `--color-v5-instagram` | `#e4405f` | proposed | use-and-report (D-048) |
| `color.v5.tiktok` | `--color-v5-tiktok` | `#fe2c55` | proposed | use-and-report (D-048) |
| `color.v5.xiaohongshu` | `--color-v5-xiaohongshu` | `#ff2442` | proposed | use-and-report (D-048) |
| `color.v5.pinduoduo` | `--color-v5-pinduoduo` | `#e02e24` | proposed | use-and-report (D-048) |
| `color.v5.jd` | `--color-v5-jd` | `#e1251b` | proposed | use-and-report (D-048) |
| `color.v5.telegram` | `--color-v5-telegram` | `#26a5e4` | proposed | use-and-report (D-048) |
| `color.v5.yape` | `--color-v5-yape` | `#742284` | proposed | use-and-report (D-048) |
| `color.v5.code-surface` | `--color-v5-code-surface` | `#070303` | proposed | use-and-report (D-048) |
| `color.v5.code-line` | `--color-v5-code-line` | `#482b2b` | proposed | use-and-report (D-048) |
| `color.v5.callout-warning` | `--color-v5-callout-warning` | `#f2c672` | proposed | use-and-report (D-048) |
| `color.v5.hint` | `--color-v5-hint` | `#b06f73` | proposed | use-and-report (D-048) |
| `color.v5.link` | `--color-v5-link` | `#f73f35` | proposed | use-and-report (D-048) |
| `color.v5.selected` | `--color-v5-selected` | `#140808` | proposed | use-and-report (D-048) |
| `color.v5.panel` | `--color-v5-panel` | `#1a0908` | proposed | use-and-report (D-048) |
| `color.v5.divider` | `--color-v5-divider` | `#2a1a1a` | proposed | use-and-report (D-048) |
| `color.v5.hairline` | `--color-v5-hairline` | `#1a1010` | proposed | use-and-report (D-048) |
| `color.v5.structure` | `--color-v5-structure` | `#6a1c1a` | proposed | use-and-report (D-048) |
| `color.v5.focus` | `--color-v5-focus` | `#e53935` | proposed | use-and-report (D-048) |
| `color.v5.selection` | `--color-v5-selection` | `#5a1512` | proposed | use-and-report (D-048) |
| `color.v5.zebra` | `--color-v5-zebra` | `#0d0707` | proposed | use-and-report (D-048) |
| `color.v5.frame-hover` | `--color-v5-frame-hover` | `#6b2a28` | proposed | use-and-report (D-048) |
| `color.v5.selection-inactive` | `--color-v5-selection-inactive` | `#420f0c` | proposed | use-and-report (D-048) |
| `color.v5.inline-tint` | `--color-v5-inline-tint` | `#070303` | proposed | use-and-report (D-048) |
| `color.v5.status-info` | `--color-v5-status-info` | `#8ac4ff` | proposed | use-and-report (D-048) |
| `color.v5.status-warn` | `--color-v5-status-warn` | `#e5c07b` | proposed | use-and-report (D-048) |
| `color.v5.status-ok` | `--color-v5-status-ok` | `#6fd698` | proposed | use-and-report (D-048) |
| `color.v5.status-danger` | `--color-v5-status-danger` | `#ffacac` | proposed | use-and-report (D-048) |
| `color.v5.status-quiet` | `--color-v5-status-quiet` | `#d8bbbe` | proposed | use-and-report (D-048) |
| `color.v5.status-violet` | `--color-v5-status-violet` | `#e2afff` | proposed | use-and-report (D-048) |
| `color.v5.diff-add` | `--color-v5-diff-add` | `#0f2a17` | proposed | use-and-report (D-048) |
| `color.v5.diff-remove` | `--color-v5-diff-remove` | `#3a1110` | proposed | use-and-report (D-048) |
| `color.v5.search-hit` | `--color-v5-search-hit` | `#503b10` | proposed | use-and-report (D-048) |
| `color.v5.syntax-plain` | `--color-v5-syntax-plain` | `#d8bbbe` | proposed | use-and-report (D-048) |
| `color.v5.syntax-keyword` | `--color-v5-syntax-keyword` | `#ff5e73` | proposed | use-and-report (D-048) |
| `color.v5.syntax-property` | `--color-v5-syntax-property` | `#ffa2a7` | proposed | use-and-report (D-048) |
| `color.v5.syntax-string` | `--color-v5-syntax-string` | `#7ee3a8` | proposed | use-and-report (D-048) |
| `color.v5.syntax-function` | `--color-v5-syntax-function` | `#82b4ff` | proposed | use-and-report (D-048) |
| `color.v5.syntax-number` | `--color-v5-syntax-number` | `#f2c672` | proposed | use-and-report (D-048) |
| `color.v5.syntax-type` | `--color-v5-syntax-type` | `#d9a6ff` | proposed | use-and-report (D-048) |
| `color.v5.syntax-comment` | `--color-v5-syntax-comment` | `#b06f73` | proposed | use-and-report (D-048) |
| `color.v5.syntax-punctuation` | `--color-v5-syntax-punctuation` | `#d4868b` | proposed | use-and-report (D-048) |
| `color.v5.green-tint` | `--color-v5-green-tint` | `#07160d` | proposed | use-and-report (D-048) |
| `color.v5.green-line` | `--color-v5-green-line` | `#164527` | proposed | use-and-report (D-048) |
| `color.v5.green-solid` | `--color-v5-green-solid` | `#175232` | proposed | use-and-report (D-048) |
| `color.v5.sky-tint` | `--color-v5-sky-tint` | `#08121e` | proposed | use-and-report (D-048) |
| `color.v5.sky-line` | `--color-v5-sky-line` | `#1e365a` | proposed | use-and-report (D-048) |
| `color.v5.sky-solid` | `--color-v5-sky-solid` | `#214978` | proposed | use-and-report (D-048) |
| `color.v5.gold-tint` | `--color-v5-gold-tint` | `#191304` | proposed | use-and-report (D-048) |
| `color.v5.gold-line` | `--color-v5-gold-line` | `#503b10` | proposed | use-and-report (D-048) |
| `color.v5.gold-solid` | `--color-v5-gold-solid` | `#674907` | proposed | use-and-report (D-048) |
| `color.v5.violet-tint` | `--color-v5-violet-tint` | `#160e20` | proposed | use-and-report (D-048) |
| `color.v5.violet-line` | `--color-v5-violet-line` | `#402b55` | proposed | use-and-report (D-048) |
| `color.v5.violet-solid` | `--color-v5-violet-solid` | `#57327e` | proposed | use-and-report (D-048) |
| `color.v5.red-tint` | `--color-v5-red-tint` | `#230b0a` | proposed | use-and-report (D-048) |
| `color.v5.red-line` | `--color-v5-red-line` | `#3d100f` | proposed | use-and-report (D-048) |
| `color.v5.red-solid` | `--color-v5-red-solid` | `#701713` | proposed | use-and-report (D-048) |
| `color.v5.inline-frame` | `--color-v5-inline-frame` | `#3d1412` | proposed | use-and-report (D-048) |
| `color.v5.divider-start` | `--color-v5-divider-start` | `#4a1614` | proposed | use-and-report (D-048) |
| `color.v5.divider-accent` | `--color-v5-divider-accent` | `#7a201d` | proposed | use-and-report (D-048) |
| `color.v5.chip-remove` | `--color-v5-chip-remove` | `#c8322b` | proposed | use-and-report (D-048) |
| `color.v5.syntax-bracket` | `--color-v5-syntax-bracket` | `#f73f35` | proposed | use-and-report (D-048) |
| `color.v5.syntax-operator` | `--color-v5-syntax-operator` | `#d4868b` | proposed | use-and-report (D-048) |
| `color.v5.syntax-tag` | `--color-v5-syntax-tag` | `#f07178` | proposed | use-and-report (D-048) |
| `color.v5.diff-change` | `--color-v5-diff-change` | `#2a2210` | proposed | use-and-report (D-048) |
| `color.v5.header-separator` | `--color-v5-header-separator` | `#3a1110` | proposed | use-and-report (D-048) |

## space

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `space.0` | `--space-0` | `0px` | observed | use |
| `space.1` | `--space-1` | `1px` | observed | use |
| `space.2` | `--space-2` | `2px` | observed | use |
| `space.4` | `--space-4` | `4px` | observed | use |
| `space.8` | `--space-8` | `8px` | observed | use |
| `space.12` | `--space-12` | `12px` | observed | use |
| `space.16` | `--space-16` | `16px` | observed | use |
| `space.24` | `--space-24` | `24px` | observed | use |
| `space.32` | `--space-32` | `32px` | observed | use |
| `space.48` | `--space-48` | `48px` | observed | use |

## border

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `border.width.default` | `--border-width-default` | `1px` | observed | use |
| `border.width.emphasis` | `--border-width-emphasis` | `2px` | observed | use |

## radius

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `radius.none` | `--radius-none` | `0px` | observed | use |

## font

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `font.family.mono` | `--font-family-mono` | `"SauceCodePro NFM", "Source Code Pro", "Cascadia Mono", "Consolas", "Liberation Mono", "DejaVu Sans Mono", monospace` | observed | use |
| `font.weight.regular` | `--font-weight-regular` | `400` | observed | use |
| `font.weight.bold` | `--font-weight-bold` | `700` | observed | use |
| `font.size.ui-sm` | `--font-size-ui-sm` | `12px` | observed | use |
| `font.size.ui-md` | `--font-size-ui-md` | `13px` | observed | use |
| `font.size.ui-lg` | `--font-size-ui-lg` | `14px` | observed | use |
| `font.size.reading` | `--font-size-reading` | `15px` | observed | use |
| `font.size.code` | `--font-size-code` | `13px` | observed | use |
| `font.size.terminal` | `--font-size-terminal` | `13px` | observed | use |
| `font.size.display` | `--font-size-display` | `32px` | approved | use |
| `font.size.title` | `--font-size-title` | `24px` | approved | use |
| `font.size.h1` | `--font-size-h1` | `20px` | observed | use |
| `font.size.h2` | `--font-size-h2` | `16px` | observed | use |
| `font.size.h3` | `--font-size-h3` | `13px` | observed | use |
| `font.size.caption` | `--font-size-caption` | `11px` | observed | use |
| `font.line-height.ui-sm` | `--font-line-height-ui-sm` | `16px` | observed | use |
| `font.line-height.ui-md` | `--font-line-height-ui-md` | `18px` | observed | use |
| `font.line-height.ui-lg` | `--font-line-height-ui-lg` | `20px` | observed | use |
| `font.line-height.reading` | `--font-line-height-reading` | `24px` | observed | use |
| `font.line-height.code` | `--font-line-height-code` | `19px` | observed | use |
| `font.line-height.terminal` | `--font-line-height-terminal` | `19px` | observed | use |
| `font.line-height.display` | `--font-line-height-display` | `40px` | approved | use |
| `font.line-height.title` | `--font-line-height-title` | `32px` | approved | use |
| `font.line-height.h1` | `--font-line-height-h1` | `28px` | observed | use |
| `font.line-height.h2` | `--font-line-height-h2` | `24px` | observed | use |
| `font.line-height.h3` | `--font-line-height-h3` | `18px` | observed | use |
| `font.line-height.caption` | `--font-line-height-caption` | `16px` | observed | use |
| `font.letter-spacing.terminal` | `--font-letter-spacing-terminal` | `-0.5px` | observed | use |

## density

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `density.compact.control-height` | `--density-compact-control-height` | `24px` | observed | use |
| `density.compact.row-height` | `--density-compact-row-height` | `28px` | observed | use |
| `density.compact.control-padding-x` | `--density-compact-control-padding-x` | `8px` | observed | use |
| `density.compact.icon` | `--density-compact-icon` | `12px` | observed | use |
| `density.compact.gap` | `--density-compact-gap` | `2px` | observed | use |
| `density.comfortable.control-height` | `--density-comfortable-control-height` | `32px` | observed | use |
| `density.comfortable.row-height` | `--density-comfortable-row-height` | `36px` | observed | use |
| `density.comfortable.control-padding-x` | `--density-comfortable-control-padding-x` | `12px` | observed | use |
| `density.comfortable.icon` | `--density-comfortable-icon` | `16px` | observed | use |
| `density.comfortable.gap` | `--density-comfortable-gap` | `4px` | observed | use |

## focus

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `focus.ring` | `--focus-ring` | `1px dashed #e53935` | observed | use |
| `focus.ring-container` | `--focus-ring-container` | `2px solid #ffa2a7` | observed | use |
| `focus.ring-contrast` | `--focus-ring-contrast` | `1px dashed #ffa2a7` | approved | use |
| `focus.offset` | `--focus-offset` | `-2px` | observed | use |
| `focus.offset-container` | `--focus-offset-container` | `-3px` | observed | use |
| `focus.offset-invalid` | `--focus-offset-invalid` | `-4px` | observed | use |

## motion

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `motion.duration.fast` | `--motion-duration-fast` | `80ms` | observed | use |
| `motion.duration.base` | `--motion-duration-base` | `120ms` | observed | use |
| `motion.duration.slow` | `--motion-duration-slow` | `150ms` | observed | use |

## shadow

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `shadow.floating` | `--shadow-floating` | `0px 6px 22px 0px rgb(0 0 0 / 55%)` | observed | use |

## layout

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `layout.measure` | `--layout-measure` | `72` | observed | use |
| `layout.content-max` | `--layout-content-max` | `680px` | observed | use |
| `layout.app-max` | `--layout-app-max` | `1440px` | observed | use |

## breakpoint

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `breakpoint.xs` | `--breakpoint-xs` | `320px` | observed | use |
| `breakpoint.sm` | `--breakpoint-sm` | `600px` | observed | use |
| `breakpoint.md` | `--breakpoint-md` | `900px` | observed | use |
| `breakpoint.lg` | `--breakpoint-lg` | `1280px` | observed | use |

## icon

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `icon.size.sm` | `--icon-size-sm` | `12px` | observed | use |
| `icon.size.md` | `--icon-size-md` | `16px` | observed | use |
| `icon.size.lg` | `--icon-size-lg` | `20px` | observed | use |
| `icon.stroke` | `--icon-stroke` | `1.5px` | observed | use |

## z

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `z.canvas` | `--z-canvas` | `0` | observed | use |
| `z.raised` | `--z-raised` | `1` | observed | use |
| `z.popover` | `--z-popover` | `10` | observed | use |
| `z.drawer` | `--z-drawer` | `20` | observed | use |
| `z.dialog` | `--z-dialog` | `30` | observed | use |
| `z.toast` | `--z-toast` | `40` | observed | use |
| `z.skip-link` | `--z-skip-link` | `1000` | observed | use |

## v5

| Role | CSS variable | Default value | Status | Eligibility |
| --- | --- | --- | --- | --- |
| `v5.size.control-height` | `--v5-size-control-height` | `24px` | proposed | use-and-report (D-049) |
| `v5.size.control-padding` | `--v5-size-control-padding` | `8px` | proposed | use-and-report (D-049) |
| `v5.size.chip-height` | `--v5-size-chip-height` | `22px` | proposed | use-and-report (D-049) |
| `v5.size.option-height` | `--v5-size-option-height` | `24px` | proposed | use-and-report (D-049) |
| `v5.size.option-touch-height` | `--v5-size-option-touch-height` | `24px` | proposed | use-and-report (D-049) |
| `v5.size.option-inset` | `--v5-size-option-inset` | `2px` | proposed | use-and-report (D-049) |
| `v5.size.check-slot` | `--v5-size-check-slot` | `16px` | proposed | use-and-report (D-049) |
| `v5.size.touch-size` | `--v5-size-touch-size` | `24px` | proposed | use-and-report (D-049) |
| `v5.size.gap` | `--v5-size-gap` | `8px` | proposed | use-and-report (D-049) |
| `v5.size.panel-padding` | `--v5-size-panel-padding` | `12px` | proposed | use-and-report (D-049) |
| `v5.size.gutter` | `--v5-size-gutter` | `12px` | proposed | use-and-report (D-049) |
| `v5.size.indicator` | `--v5-size-indicator` | `4px` | proposed | use-and-report (D-049) |
| `v5.size.expanded` | `--v5-size-expanded` | `8px` | proposed | use-and-report (D-049) |
| `v5.size.bubble` | `--v5-size-bubble` | `18px` | proposed | use-and-report (D-049) |
| `v5.size.joined` | `--v5-size-joined` | `6px` | proposed | use-and-report (D-049) |
| `v5.size.composer-radius` | `--v5-size-composer-radius` | `10px` | proposed | use-and-report (D-049) |
| `v5.size.key-radius` | `--v5-size-key-radius` | `3px` | proposed | use-and-report (D-049) |
| `v5.size.arc-size` | `--v5-size-arc-size` | `12px` | proposed | use-and-report (D-049) |
| `v5.size.progress-height` | `--v5-size-progress-height` | `3px` | proposed | use-and-report (D-049) |
| `v5.size.icon-size` | `--v5-size-icon-size` | `14px` | proposed | use-and-report (D-049) |
| `v5.size.space-xs` | `--v5-size-space-xs` | `4px` | proposed | use-and-report (D-049) |
| `v5.size.space-lg` | `--v5-size-space-lg` | `16px` | proposed | use-and-report (D-049) |
| `v5.size.space-xl` | `--v5-size-space-xl` | `24px` | proposed | use-and-report (D-049) |
| `v5.size.space-2` | `--v5-size-space-2` | `2px` | proposed | use-and-report (D-049) |
| `v5.size.space-4` | `--v5-size-space-4` | `4px` | proposed | use-and-report (D-049) |
| `v5.size.space-6` | `--v5-size-space-6` | `6px` | proposed | use-and-report (D-049) |
| `v5.size.space-8` | `--v5-size-space-8` | `8px` | proposed | use-and-report (D-049) |
| `v5.size.space-10` | `--v5-size-space-10` | `10px` | proposed | use-and-report (D-049) |
| `v5.size.space-12` | `--v5-size-space-12` | `12px` | proposed | use-and-report (D-049) |
| `v5.size.space-16` | `--v5-size-space-16` | `16px` | proposed | use-and-report (D-049) |
| `v5.size.space-20` | `--v5-size-space-20` | `20px` | proposed | use-and-report (D-049) |
| `v5.size.space-24` | `--v5-size-space-24` | `24px` | proposed | use-and-report (D-049) |
| `v5.size.hair` | `--v5-size-hair` | `1px` | proposed | use-and-report (D-049) |
| `v5.size.link-underline-width` | `--v5-size-link-underline-width` | `1px` | proposed | use-and-report (D-049) |
| `v5.size.link-icon-gap` | `--v5-size-link-icon-gap` | `0.25em` | proposed | use-and-report (D-049) |
| `v5.size.control-icon-gap` | `--v5-size-control-icon-gap` | `8px` | proposed | use-and-report (D-049) |
| `v5.type.font-ui` | `--v5-type-font-ui` | `11.5px` | proposed | use-and-report (D-049) |
| `v5.type.font-caption` | `--v5-type-font-caption` | `11px` | proposed | use-and-report (D-049) |
| `v5.type.font-panel` | `--v5-type-font-panel` | `13px` | proposed | use-and-report (D-049) |
| `v5.type.font-reading` | `--v5-type-font-reading` | `13px` | proposed | use-and-report (D-049) |
| `v5.type.font-h1` | `--v5-type-font-h1` | `22px` | proposed | use-and-report (D-049) |
| `v5.type.font-h2` | `--v5-type-font-h2` | `18px` | proposed | use-and-report (D-049) |
| `v5.type.leading-ui` | `--v5-type-leading-ui` | `1.5` | proposed | use-and-report (D-049) |
| `v5.type.leading-reading` | `--v5-type-leading-reading` | `1.6` | proposed | use-and-report (D-049) |
| `v5.type.leading-heading` | `--v5-type-leading-heading` | `1.3` | proposed | use-and-report (D-049) |
| `v5.type.font-h3` | `--v5-type-font-h3` | `15px` | proposed | use-and-report (D-049) |
| `v5.type.font-h4` | `--v5-type-font-h4` | `13px` | proposed | use-and-report (D-049) |
| `v5.type.measure` | `--v5-type-measure` | `72ch` | proposed | use-and-report (D-049) |
| `v5.type.font-mono` | `--v5-type-font-mono` | `"Hack Nerd Font", "Hack Nerd Font Mono"` | proposed | use-and-report (D-049) |
| `v5.type.font-cjk` | `--v5-type-font-cjk` | `"J3 CJK", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "HarmonyOS Sans SC", "Noto Sans CJK SC", "Source Han Sans SC"` | proposed | use-and-report (D-049) |
| `v5.type.font-sans` | `--v5-type-font-sans` | `"Inter", "J3 CJK", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "HarmonyOS Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif` | proposed | use-and-report (D-049) |
| `v5.type.font-lead` | `--v5-type-font-lead` | `14px` | proposed | use-and-report (D-049) |
| `v5.type.font-inline` | `--v5-type-font-inline` | `12.6px` | proposed | use-and-report (D-049) |
| `v5.type.mono` | `--v5-type-mono` | `"Hack Nerd Font", "Hack Nerd Font Mono", "J3 CJK", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "HarmonyOS Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", monospace` | proposed | use-and-report (D-049) |
| `v5.motion.motion-fast` | `--v5-motion-motion-fast` | `100ms` | proposed | use-and-report (D-049) |
| `v5.motion.quick` | `--v5-motion-quick` | `100ms` | proposed | use-and-report (D-049) |
| `v5.motion.motion-regular` | `--v5-motion-motion-regular` | `140ms` | proposed | use-and-report (D-049) |
| `v5.motion.regular` | `--v5-motion-regular` | `140ms` | proposed | use-and-report (D-049) |
| `v5.motion.motion-slow` | `--v5-motion-motion-slow` | `240ms` | proposed | use-and-report (D-049) |
| `v5.motion.slow` | `--v5-motion-slow` | `240ms` | proposed | use-and-report (D-049) |
| `v5.motion.expand-time` | `--v5-motion-expand-time` | `80ms` | proposed | use-and-report (D-049) |
| `v5.motion.collapse-time` | `--v5-motion-collapse-time` | `200ms` | proposed | use-and-report (D-049) |
| `v5.motion.rest-delay` | `--v5-motion-rest-delay` | `1000ms` | proposed | use-and-report (D-049) |
| `v5.motion.busy-turn` | `--v5-motion-busy-turn` | `650ms` | proposed | use-and-report (D-049) |
| `v5.motion.progress-slide` | `--v5-motion-progress-slide` | `1100ms` | proposed | use-and-report (D-049) |
| `v5.motion.motion` | `--v5-motion-motion` | `140ms` | proposed | use-and-report (D-049) |
| `v5.motion.motion-ease` | `--v5-motion-motion-ease` | `cubic-bezier(0.2, 0, 0, 1)` | proposed | use-and-report (D-049) |
| `v5.motion.copy-hold` | `--v5-motion-copy-hold` | `1200ms` | proposed | use-and-report (D-049) |
| `v5.state.disabled-opacity` | `--v5-state-disabled-opacity` | `0.38` | proposed | use-and-report (D-049) |
