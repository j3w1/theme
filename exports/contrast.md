# Contrast report (5.8.1, profile: default)

Measured on resolved sRGB values with the WCAG 2.x formula. A pass here is a design target for the named role, not an application-wide conformance claim. Waived pairs are listed with their reason.

| Pair | State | Kind | Foreground | Background | Ratio | Minimum | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| terminal foreground | — | text | `color.terminal.fg` #e99499 | `color.terminal.bg` #000000 | 9.16 | 4.5 | pass |
| text on the own-message fill of app ports (D-093) | — | text | `color.v5.text` #e99499 | `color.v5.message-own-app` #3d0c0a | 7.30 | 4.5 | pass |
| muted text on the own-message fill of app ports (D-093) | — | text | `color.v5.muted` #bd787d | `color.v5.message-own-app` #3d0c0a | 4.90 | 4.5 | pass |
| bright text on the own-message fill of app ports (D-093) | — | text | `color.v5.bright` #ffa2a7 | `color.v5.message-own-app` #3d0c0a | 8.74 | 4.5 | pass |
| link on the own-message fill of app ports (D-093) | — | text | `color.v5.link` #f73f35 | `color.v5.message-own-app` #3d0c0a | 4.55 | 4.5 | pass |
| Telegram Desktop sender name on the incoming bubble (D-094) | — | text | `color.v5.peer-name-app` #a3676b | `color.v5.message-other` #070303 | 4.60 | 4.5 | pass |
| v5 thumb indicator on canvas (D-052) | — | ui | `color.v5.thumb-indicator` #c81a1a | `color.v5.canvas` #000000 | 3.62 | 3 | pass |
| v5 thumb expanded on canvas (D-052) | — | ui | `color.v5.thumb-expanded` #9e231f | `color.v5.canvas` #000000 | 2.71 | 3 | waived: color.v5.thumb-expanded only shows while the pointer is on or dragging the thumb, which stays visible at rest as color.v5.thumb-indicator and meets the floor there; the expanded colour is a supplementary pointer cue and is never the only channel (D-047 waiver extended by D-052) |
| v5 pressed key legend on pressed key face (D-053) | — | text | `color.v5.key-legend-pressed` #ff4a3d | `color.v5.canvas` #000000 | 6.30 | 4.5 | pass |
| v5 lit key legend on lit key face (D-090) | — | text | `color.v5.ember` #ff5e73 | `color.v5.cap` #050303 | 6.96 | 4.5 | pass |
| v5 skeleton on canvas (decorative; D-057) | — | ui | `color.v5.skeleton` #160b0b | `color.v5.canvas` #000000 | 1.09 | 3 | waived: color.v5.skeleton is the base of a decorative loading placeholder (skeleton lines and shapes); aria-busy and the accessible name carry the loading state, so the skeleton is never the only boundary or channel (D-057) |
| v5 title line on canvas (decorative; D-058) | — | ui | `color.v5.title-line` #7d1310 | `color.v5.canvas` #000000 | 1.97 | 3 | waived: color.v5.title-line is a one-device-pixel decorative structural line under section, dialog, drawer, card, panel and level-2 page titles; the title text and its heading level carry the meaning, so the line is never the only boundary or channel (D-058) |
| v5 time underline on canvas (decorative; D-059) | — | ui | `color.v5.time-rule` #9e231f | `color.v5.canvas` #000000 | 2.71 | 3 | waived: color.v5.time-rule is the 1 px decorative underline under every J3RelativeTime, a cue that the time has a tooltip; the text in color.v5.text, the tooltip and the datetime attribute carry the time, so the underline is never the only channel (D-059) |
| v5 header strip label: subtle on strip (D-060) | — | text | `color.v5.subtle` #a66a6e | `color.v5.strip` #0d0707 | 4.67 | 4.5 | pass |
| v5 chosen item label: heading on on-hover (D-062) | — | text | `color.v5.heading` #f4eeee | `color.v5.on-hover` #4a1614 | 12.93 | 4.5 | pass |
| v5 chosen item label: bright on on-hover (D-062) | — | text | `color.v5.bright` #ffa2a7 | `color.v5.on-hover` #4a1614 | 7.75 | 4.5 | pass |
| v5 chosen item label: text on on-hover (D-062) | — | text | `color.v5.text` #e99499 | `color.v5.on-hover` #4a1614 | 6.47 | 4.5 | pass |
| v5 chosen item label: heading on on-press (D-062) | — | text | `color.v5.heading` #f4eeee | `color.v5.on-press` #3a1110 | 14.44 | 4.5 | pass |
| v5 chosen item label: bright on on-press (D-062) | — | text | `color.v5.bright` #ffa2a7 | `color.v5.on-press` #3a1110 | 8.66 | 4.5 | pass |
| v5 chosen item label: text on on-press (D-062) | — | text | `color.v5.text` #e99499 | `color.v5.on-press` #3a1110 | 7.23 | 4.5 | pass |
| v5 diff removed line: diff-remove-text on diff-remove (D-066) | — | text | `color.v5.diff-remove-text` #ff9d99 | `color.v5.diff-remove` #3a1110 | 8.31 | 4.5 | pass |
| v5 diff added word mark: heading on diff-word-add (D-067) | — | text | `color.v5.heading` #f4eeee | `color.v5.diff-word-add` #1f5a32 | 7.13 | 4.5 | pass |
| v5 diff removed word mark: heading on diff-word-remove (D-068) | — | text | `color.v5.heading` #f4eeee | `color.v5.diff-word-remove` #7a1f1c | 8.97 | 4.5 | pass |
| v5 terminal output text: terminal-text on canvas (D-069) | — | text | `color.v5.terminal-text` #f6c1c3 | `color.v5.canvas` #000000 | 13.34 | 4.5 | pass |
| v5 typing indicator dots: bright on typing-pill (D-070) | — | ui | `color.v5.bright` #ffa2a7 | `color.v5.typing-pill` #0d0707 | 10.45 | 3 | pass |
| v5 jump-to-latest unread count: heading on latest-count (D-071) | — | text | `color.v5.heading` #f4eeee | `color.v5.latest-count` #9e1d1a | 6.92 | 4.5 | pass |
| v5 filled danger button label and busy arc: heading on danger-fill (D-083) | — | text | `color.v5.heading` #f4eeee | `color.v5.danger-fill` #9e1d1a | 6.92 | 4.5 | pass |
| v5 filled danger button label under the pointer: heading on danger-fill-hover (D-083) | — | text | `color.v5.heading` #f4eeee | `color.v5.danger-fill-hover` #b72420 | 5.57 | 4.5 | pass |
| v5 filled danger button border: danger-fill-border on canvas (D-083) | — | ui | `color.v5.danger-fill-border` #ff6f61 | `color.v5.canvas` #000000 | 7.70 | 3 | pass |
| v5 unchosen toggle chip label: text on toggle-rest (D-074) | — | text | `color.v5.text` #e99499 | `color.v5.toggle-rest` #0d0707 | 8.72 | 4.5 | pass |
| v5 selected explorer row label: heading on explorer-selected (D-079) | — | text | `color.v5.heading` #f4eeee | `color.v5.explorer-selected` #4a1010 | 13.34 | 4.5 | pass |
| v5 tooltip text: heading on the canvas surface (J3Tooltip, overlay look) | — | text | `color.v5.heading` #f4eeee | `color.v5.canvas` #000000 | 18.31 | 4.5 | pass |
| v5 tooltip frame: control on the canvas surface (J3Tooltip, overlay look) | — | ui | `color.v5.control` #c81a1a | `color.v5.canvas` #000000 | 3.62 | 3 | pass |
| v5 popover text: text on the canvas surface (J3Popover, overlay look) | — | text | `color.v5.text` #e99499 | `color.v5.canvas` #000000 | 9.16 | 4.5 | pass |
| v5 popover frame: control on the canvas surface (J3Popover, overlay look) | — | ui | `color.v5.control` #c81a1a | `color.v5.canvas` #000000 | 3.62 | 3 | pass |
| v5 heading on canvas | — | text | `color.v5.heading` #f4eeee | `color.v5.canvas` #000000 | 18.31 | 4.5 | pass |
| v5 text on canvas | — | text | `color.v5.text` #e99499 | `color.v5.canvas` #000000 | 9.16 | 7 | pass |
| v5 muted on canvas | — | text | `color.v5.muted` #bd787d | `color.v5.canvas` #000000 | 6.15 | 4.5 | pass |
| v5 subtle on canvas | — | text | `color.v5.subtle` #a66a6e | `color.v5.canvas` #000000 | 4.91 | 4.5 | pass |
| v5 hint on canvas | — | text | `color.v5.hint` #a66a6e | `color.v5.canvas` #000000 | 4.91 | 4.5 | pass |
| v5 link on canvas | — | text | `color.v5.link` #f73f35 | `color.v5.canvas` #000000 | 5.72 | 4.5 | pass |
| v5 danger on canvas | — | text | `color.v5.danger` #f07178 | `color.v5.canvas` #000000 | 7.34 | 4.5 | pass |
| v5 bright on canvas | — | text | `color.v5.bright` #ffa2a7 | `color.v5.canvas` #000000 | 10.98 | 4.5 | pass |
| v5 green on canvas | — | text | `color.v5.green` #82d9a0 | `color.v5.canvas` #000000 | 12.38 | 4.5 | pass |
| v5 gold on canvas | — | text | `color.v5.gold` #f2c672 | `color.v5.canvas` #000000 | 13.10 | 4.5 | pass |
| v5 violet on canvas | — | text | `color.v5.violet` #d9a6ff | `color.v5.canvas` #000000 | 10.85 | 4.5 | pass |
| v5 sky on canvas | — | text | `color.v5.sky` #82b4ff | `color.v5.canvas` #000000 | 9.92 | 4.5 | pass |
| v5 status-info on canvas | — | text | `color.v5.status-info` #8ac4ff | `color.v5.canvas` #000000 | 11.42 | 4.5 | pass |
| v5 status-warn on canvas | — | text | `color.v5.status-warn` #e5c07b | `color.v5.canvas` #000000 | 12.16 | 4.5 | pass |
| v5 status-ok on canvas | — | text | `color.v5.status-ok` #6fd698 | `color.v5.canvas` #000000 | 11.75 | 4.5 | pass |
| v5 status-danger on canvas | — | text | `color.v5.status-danger` #ffacac | `color.v5.canvas` #000000 | 11.75 | 4.5 | pass |
| v5 status-quiet on canvas | — | text | `color.v5.status-quiet` #d8bbbe | `color.v5.canvas` #000000 | 11.77 | 4.5 | pass |
| v5 status-violet on canvas | — | text | `color.v5.status-violet` #e2afff | `color.v5.canvas` #000000 | 11.81 | 4.5 | pass |
| v5 heading on raised | — | text | `color.v5.heading` #f4eeee | `color.v5.raised` #000000 | 18.31 | 4.5 | pass |
| v5 text on raised | — | text | `color.v5.text` #e99499 | `color.v5.raised` #000000 | 9.16 | 7 | pass |
| v5 muted on raised | — | text | `color.v5.muted` #bd787d | `color.v5.raised` #000000 | 6.15 | 4.5 | pass |
| v5 subtle on raised | — | text | `color.v5.subtle` #a66a6e | `color.v5.raised` #000000 | 4.91 | 4.5 | pass |
| v5 hint on raised | — | text | `color.v5.hint` #a66a6e | `color.v5.raised` #000000 | 4.91 | 4.5 | pass |
| v5 link on raised | — | text | `color.v5.link` #f73f35 | `color.v5.raised` #000000 | 5.72 | 4.5 | pass |
| v5 danger on raised | — | text | `color.v5.danger` #f07178 | `color.v5.raised` #000000 | 7.34 | 4.5 | pass |
| v5 bright on raised | — | text | `color.v5.bright` #ffa2a7 | `color.v5.raised` #000000 | 10.98 | 4.5 | pass |
| v5 green on raised | — | text | `color.v5.green` #82d9a0 | `color.v5.raised` #000000 | 12.38 | 4.5 | pass |
| v5 gold on raised | — | text | `color.v5.gold` #f2c672 | `color.v5.raised` #000000 | 13.10 | 4.5 | pass |
| v5 violet on raised | — | text | `color.v5.violet` #d9a6ff | `color.v5.raised` #000000 | 10.85 | 4.5 | pass |
| v5 sky on raised | — | text | `color.v5.sky` #82b4ff | `color.v5.raised` #000000 | 9.92 | 4.5 | pass |
| v5 status-info on raised | — | text | `color.v5.status-info` #8ac4ff | `color.v5.raised` #000000 | 11.42 | 4.5 | pass |
| v5 status-warn on raised | — | text | `color.v5.status-warn` #e5c07b | `color.v5.raised` #000000 | 12.16 | 4.5 | pass |
| v5 status-ok on raised | — | text | `color.v5.status-ok` #6fd698 | `color.v5.raised` #000000 | 11.75 | 4.5 | pass |
| v5 status-danger on raised | — | text | `color.v5.status-danger` #ffacac | `color.v5.raised` #000000 | 11.75 | 4.5 | pass |
| v5 status-quiet on raised | — | text | `color.v5.status-quiet` #d8bbbe | `color.v5.raised` #000000 | 11.77 | 4.5 | pass |
| v5 status-violet on raised | — | text | `color.v5.status-violet` #e2afff | `color.v5.raised` #000000 | 11.81 | 4.5 | pass |
| v5 heading on hover | — | text | `color.v5.heading` #f4eeee | `color.v5.hover` #0d0707 | 17.43 | 4.5 | pass |
| v5 text on hover | — | text | `color.v5.text` #e99499 | `color.v5.hover` #0d0707 | 8.72 | 7 | pass |
| v5 muted on hover | — | text | `color.v5.muted` #bd787d | `color.v5.hover` #0d0707 | 5.85 | 4.5 | pass |
| v5 subtle on hover | — | text | `color.v5.subtle` #a66a6e | `color.v5.hover` #0d0707 | 4.67 | 4.5 | pass |
| v5 hint on hover | — | text | `color.v5.hint` #a66a6e | `color.v5.hover` #0d0707 | 4.67 | 4.5 | pass |
| v5 link on hover | — | text | `color.v5.link` #f73f35 | `color.v5.hover` #0d0707 | 5.44 | 4.5 | pass |
| v5 danger on hover | — | text | `color.v5.danger` #f07178 | `color.v5.hover` #0d0707 | 6.98 | 4.5 | pass |
| v5 bright on hover | — | text | `color.v5.bright` #ffa2a7 | `color.v5.hover` #0d0707 | 10.45 | 4.5 | pass |
| v5 green on hover | — | text | `color.v5.green` #82d9a0 | `color.v5.hover` #0d0707 | 11.79 | 4.5 | pass |
| v5 gold on hover | — | text | `color.v5.gold` #f2c672 | `color.v5.hover` #0d0707 | 12.47 | 4.5 | pass |
| v5 violet on hover | — | text | `color.v5.violet` #d9a6ff | `color.v5.hover` #0d0707 | 10.33 | 4.5 | pass |
| v5 sky on hover | — | text | `color.v5.sky` #82b4ff | `color.v5.hover` #0d0707 | 9.44 | 4.5 | pass |
| v5 status-info on hover | — | text | `color.v5.status-info` #8ac4ff | `color.v5.hover` #0d0707 | 10.87 | 4.5 | pass |
| v5 status-warn on hover | — | text | `color.v5.status-warn` #e5c07b | `color.v5.hover` #0d0707 | 11.57 | 4.5 | pass |
| v5 status-ok on hover | — | text | `color.v5.status-ok` #6fd698 | `color.v5.hover` #0d0707 | 11.18 | 4.5 | pass |
| v5 status-danger on hover | — | text | `color.v5.status-danger` #ffacac | `color.v5.hover` #0d0707 | 11.18 | 4.5 | pass |
| v5 status-quiet on hover | — | text | `color.v5.status-quiet` #d8bbbe | `color.v5.hover` #0d0707 | 11.20 | 4.5 | pass |
| v5 status-violet on hover | — | text | `color.v5.status-violet` #e2afff | `color.v5.hover` #0d0707 | 11.24 | 4.5 | pass |
| v5 heading on selected | — | text | `color.v5.heading` #f4eeee | `color.v5.selected` #140808 | 17.14 | 4.5 | pass |
| v5 text on selected | — | text | `color.v5.text` #e99499 | `color.v5.selected` #140808 | 8.58 | 7 | pass |
| v5 muted on selected | — | text | `color.v5.muted` #bd787d | `color.v5.selected` #140808 | 5.76 | 4.5 | pass |
| v5 subtle on selected | — | text | `color.v5.subtle` #a66a6e | `color.v5.selected` #140808 | 4.60 | 4.5 | pass |
| v5 hint on selected | — | text | `color.v5.hint` #a66a6e | `color.v5.selected` #140808 | 4.60 | 4.5 | pass |
| v5 link on selected | — | text | `color.v5.link` #f73f35 | `color.v5.selected` #140808 | 5.35 | 4.5 | pass |
| v5 danger on selected | — | text | `color.v5.danger` #f07178 | `color.v5.selected` #140808 | 6.87 | 4.5 | pass |
| v5 bright on selected | — | text | `color.v5.bright` #ffa2a7 | `color.v5.selected` #140808 | 10.28 | 4.5 | pass |
| v5 green on selected | — | text | `color.v5.green` #82d9a0 | `color.v5.selected` #140808 | 11.59 | 4.5 | pass |
| v5 gold on selected | — | text | `color.v5.gold` #f2c672 | `color.v5.selected` #140808 | 12.26 | 4.5 | pass |
| v5 violet on selected | — | text | `color.v5.violet` #d9a6ff | `color.v5.selected` #140808 | 10.16 | 4.5 | pass |
| v5 sky on selected | — | text | `color.v5.sky` #82b4ff | `color.v5.selected` #140808 | 9.29 | 4.5 | pass |
| v5 status-info on selected | — | text | `color.v5.status-info` #8ac4ff | `color.v5.selected` #140808 | 10.69 | 4.5 | pass |
| v5 status-warn on selected | — | text | `color.v5.status-warn` #e5c07b | `color.v5.selected` #140808 | 11.38 | 4.5 | pass |
| v5 status-ok on selected | — | text | `color.v5.status-ok` #6fd698 | `color.v5.selected` #140808 | 11.00 | 4.5 | pass |
| v5 status-danger on selected | — | text | `color.v5.status-danger` #ffacac | `color.v5.selected` #140808 | 11.00 | 4.5 | pass |
| v5 status-quiet on selected | — | text | `color.v5.status-quiet` #d8bbbe | `color.v5.selected` #140808 | 11.02 | 4.5 | pass |
| v5 status-violet on selected | — | text | `color.v5.status-violet` #e2afff | `color.v5.selected` #140808 | 11.06 | 4.5 | pass |
| v5 heading on message-own | — | text | `color.v5.heading` #f4eeee | `color.v5.message-own` #1a0908 | 16.85 | 4.5 | pass |
| v5 text on message-own | — | text | `color.v5.text` #e99499 | `color.v5.message-own` #1a0908 | 8.43 | 7 | pass |
| v5 muted on message-own | — | text | `color.v5.muted` #bd787d | `color.v5.message-own` #1a0908 | 5.66 | 4.5 | pass |
| v5 subtle on message-own | — | text | `color.v5.subtle` #a66a6e | `color.v5.message-own` #1a0908 | 4.52 | 4.5 | pass |
| v5 hint on message-own | — | text | `color.v5.hint` #a66a6e | `color.v5.message-own` #1a0908 | 4.52 | 4.5 | pass |
| v5 link on message-own | — | text | `color.v5.link` #f73f35 | `color.v5.message-own` #1a0908 | 5.26 | 4.5 | pass |
| v5 danger on message-own | — | text | `color.v5.danger` #f07178 | `color.v5.message-own` #1a0908 | 6.75 | 4.5 | pass |
| v5 bright on message-own | — | text | `color.v5.bright` #ffa2a7 | `color.v5.message-own` #1a0908 | 10.10 | 4.5 | pass |
| v5 green on message-own | — | text | `color.v5.green` #82d9a0 | `color.v5.message-own` #1a0908 | 11.40 | 4.5 | pass |
| v5 gold on message-own | — | text | `color.v5.gold` #f2c672 | `color.v5.message-own` #1a0908 | 12.05 | 4.5 | pass |
| v5 violet on message-own | — | text | `color.v5.violet` #d9a6ff | `color.v5.message-own` #1a0908 | 9.99 | 4.5 | pass |
| v5 sky on message-own | — | text | `color.v5.sky` #82b4ff | `color.v5.message-own` #1a0908 | 9.13 | 4.5 | pass |
| v5 status-info on message-own | — | text | `color.v5.status-info` #8ac4ff | `color.v5.message-own` #1a0908 | 10.51 | 4.5 | pass |
| v5 status-warn on message-own | — | text | `color.v5.status-warn` #e5c07b | `color.v5.message-own` #1a0908 | 11.19 | 4.5 | pass |
| v5 status-ok on message-own | — | text | `color.v5.status-ok` #6fd698 | `color.v5.message-own` #1a0908 | 10.81 | 4.5 | pass |
| v5 status-danger on message-own | — | text | `color.v5.status-danger` #ffacac | `color.v5.message-own` #1a0908 | 10.81 | 4.5 | pass |
| v5 status-quiet on message-own | — | text | `color.v5.status-quiet` #d8bbbe | `color.v5.message-own` #1a0908 | 10.83 | 4.5 | pass |
| v5 status-violet on message-own | — | text | `color.v5.status-violet` #e2afff | `color.v5.message-own` #1a0908 | 10.87 | 4.5 | pass |
| v5 syntax-plain on code-surface | — | text | `color.v5.syntax-plain` #d8bbbe | `color.v5.code-surface` #000000 | 11.77 | 4.5 | pass |
| v5 syntax-keyword on code-surface | — | text | `color.v5.syntax-keyword` #ff5e73 | `color.v5.code-surface` #000000 | 7.10 | 4.5 | pass |
| v5 syntax-property on code-surface | — | text | `color.v5.syntax-property` #ffa2a7 | `color.v5.code-surface` #000000 | 10.98 | 4.5 | pass |
| v5 syntax-string on code-surface | — | text | `color.v5.syntax-string` #7ee3a8 | `color.v5.code-surface` #000000 | 13.44 | 4.5 | pass |
| v5 syntax-function on code-surface | — | text | `color.v5.syntax-function` #82b4ff | `color.v5.code-surface` #000000 | 9.92 | 4.5 | pass |
| v5 syntax-number on code-surface | — | text | `color.v5.syntax-number` #f2c672 | `color.v5.code-surface` #000000 | 13.10 | 4.5 | pass |
| v5 syntax-type on code-surface | — | text | `color.v5.syntax-type` #d9a6ff | `color.v5.code-surface` #000000 | 10.85 | 4.5 | pass |
| v5 syntax-comment on code-surface | — | text | `color.v5.syntax-comment` #b06f73 | `color.v5.code-surface` #000000 | 5.37 | 4.5 | pass |
| v5 syntax-punctuation on code-surface | — | text | `color.v5.syntax-punctuation` #d4868b | `color.v5.code-surface` #000000 | 7.58 | 4.5 | pass |
| v5 syntax-bracket on code-surface | — | text | `color.v5.syntax-bracket` #f73f35 | `color.v5.code-surface` #000000 | 5.72 | 4.5 | pass |
| v5 syntax-operator on code-surface | — | text | `color.v5.syntax-operator` #d4868b | `color.v5.code-surface` #000000 | 7.58 | 4.5 | pass |
| v5 syntax-tag on code-surface | — | text | `color.v5.syntax-tag` #f07178 | `color.v5.code-surface` #000000 | 7.34 | 4.5 | pass |
| v5 syntax-plain on selected | — | text | `color.v5.syntax-plain` #d8bbbe | `color.v5.selected` #140808 | 11.02 | 4.5 | pass |
| v5 syntax-keyword on selected | — | text | `color.v5.syntax-keyword` #ff5e73 | `color.v5.selected` #140808 | 6.65 | 4.5 | pass |
| v5 syntax-property on selected | — | text | `color.v5.syntax-property` #ffa2a7 | `color.v5.selected` #140808 | 10.28 | 4.5 | pass |
| v5 syntax-string on selected | — | text | `color.v5.syntax-string` #7ee3a8 | `color.v5.selected` #140808 | 12.58 | 4.5 | pass |
| v5 syntax-function on selected | — | text | `color.v5.syntax-function` #82b4ff | `color.v5.selected` #140808 | 9.29 | 4.5 | pass |
| v5 syntax-number on selected | — | text | `color.v5.syntax-number` #f2c672 | `color.v5.selected` #140808 | 12.26 | 4.5 | pass |
| v5 syntax-type on selected | — | text | `color.v5.syntax-type` #d9a6ff | `color.v5.selected` #140808 | 10.16 | 4.5 | pass |
| v5 syntax-comment on selected | — | text | `color.v5.syntax-comment` #b06f73 | `color.v5.selected` #140808 | 5.03 | 4.5 | pass |
| v5 syntax-punctuation on selected | — | text | `color.v5.syntax-punctuation` #d4868b | `color.v5.selected` #140808 | 7.10 | 4.5 | pass |
| v5 syntax-bracket on selected | — | text | `color.v5.syntax-bracket` #f73f35 | `color.v5.selected` #140808 | 5.35 | 4.5 | pass |
| v5 syntax-operator on selected | — | text | `color.v5.syntax-operator` #d4868b | `color.v5.selected` #140808 | 7.10 | 4.5 | pass |
| v5 syntax-tag on selected | — | text | `color.v5.syntax-tag` #f07178 | `color.v5.selected` #140808 | 6.87 | 4.5 | pass |
| v5 diff line comment on diff-add | — | text | `color.v5.muted` #bd787d | `color.v5.diff-add` #0f2a17 | 4.51 | 4.5 | pass |
| v5 diff line bracket on diff-add | — | text | `color.v5.ember` #ff5e73 | `color.v5.diff-add` #0f2a17 | 5.21 | 4.5 | pass |
| v5 diff line syntax-keyword on diff-add | — | text | `color.v5.syntax-keyword` #ff5e73 | `color.v5.diff-add` #0f2a17 | 5.21 | 4.5 | pass |
| v5 diff line syntax-property on diff-add | — | text | `color.v5.syntax-property` #ffa2a7 | `color.v5.diff-add` #0f2a17 | 8.05 | 4.5 | pass |
| v5 diff line syntax-string on diff-add | — | text | `color.v5.syntax-string` #7ee3a8 | `color.v5.diff-add` #0f2a17 | 9.85 | 4.5 | pass |
| v5 diff line syntax-function on diff-add | — | text | `color.v5.syntax-function` #82b4ff | `color.v5.diff-add` #0f2a17 | 7.28 | 4.5 | pass |
| v5 diff line syntax-number on diff-add | — | text | `color.v5.syntax-number` #f2c672 | `color.v5.diff-add` #0f2a17 | 9.60 | 4.5 | pass |
| v5 diff line syntax-type on diff-add | — | text | `color.v5.syntax-type` #d9a6ff | `color.v5.diff-add` #0f2a17 | 7.96 | 4.5 | pass |
| v5 diff line syntax-punctuation on diff-add | — | text | `color.v5.syntax-punctuation` #d4868b | `color.v5.diff-add` #0f2a17 | 5.56 | 4.5 | pass |
| v5 diff line syntax-operator on diff-add | — | text | `color.v5.syntax-operator` #d4868b | `color.v5.diff-add` #0f2a17 | 5.56 | 4.5 | pass |
| v5 diff line syntax-tag on diff-add | — | text | `color.v5.syntax-tag` #f07178 | `color.v5.diff-add` #0f2a17 | 5.38 | 4.5 | pass |
| v5 diff line syntax-plain on diff-add | — | text | `color.v5.syntax-plain` #d8bbbe | `color.v5.diff-add` #0f2a17 | 8.63 | 4.5 | pass |
| v5 diff line code link on diff-add | — | text | `color.v5.sky` #82b4ff | `color.v5.diff-add` #0f2a17 | 7.28 | 4.5 | pass |
| v5 diff line comment on diff-remove | — | text | `color.v5.muted` #bd787d | `color.v5.diff-remove` #3a1110 | 4.85 | 4.5 | pass |
| v5 diff line bracket on diff-remove | — | text | `color.v5.ember` #ff5e73 | `color.v5.diff-remove` #3a1110 | 5.60 | 4.5 | pass |
| v5 diff line syntax-keyword on diff-remove | — | text | `color.v5.syntax-keyword` #ff5e73 | `color.v5.diff-remove` #3a1110 | 5.60 | 4.5 | pass |
| v5 diff line syntax-property on diff-remove | — | text | `color.v5.syntax-property` #ffa2a7 | `color.v5.diff-remove` #3a1110 | 8.66 | 4.5 | pass |
| v5 diff line syntax-string on diff-remove | — | text | `color.v5.syntax-string` #7ee3a8 | `color.v5.diff-remove` #3a1110 | 10.60 | 4.5 | pass |
| v5 diff line syntax-function on diff-remove | — | text | `color.v5.syntax-function` #82b4ff | `color.v5.diff-remove` #3a1110 | 7.83 | 4.5 | pass |
| v5 diff line syntax-number on diff-remove | — | text | `color.v5.syntax-number` #f2c672 | `color.v5.diff-remove` #3a1110 | 10.33 | 4.5 | pass |
| v5 diff line syntax-type on diff-remove | — | text | `color.v5.syntax-type` #d9a6ff | `color.v5.diff-remove` #3a1110 | 8.56 | 4.5 | pass |
| v5 diff line syntax-punctuation on diff-remove | — | text | `color.v5.syntax-punctuation` #d4868b | `color.v5.diff-remove` #3a1110 | 5.98 | 4.5 | pass |
| v5 diff line syntax-operator on diff-remove | — | text | `color.v5.syntax-operator` #d4868b | `color.v5.diff-remove` #3a1110 | 5.98 | 4.5 | pass |
| v5 diff line syntax-tag on diff-remove | — | text | `color.v5.syntax-tag` #f07178 | `color.v5.diff-remove` #3a1110 | 5.79 | 4.5 | pass |
| v5 diff line syntax-plain on diff-remove | — | text | `color.v5.syntax-plain` #d8bbbe | `color.v5.diff-remove` #3a1110 | 9.29 | 4.5 | pass |
| v5 diff line code link on diff-remove | — | text | `color.v5.sky` #82b4ff | `color.v5.diff-remove` #3a1110 | 7.83 | 4.5 | pass |
| v5 diff line comment on diff-change | — | text | `color.v5.muted` #bd787d | `color.v5.diff-change` #2a2210 | 4.61 | 4.5 | pass |
| v5 diff line bracket on diff-change | — | text | `color.v5.ember` #ff5e73 | `color.v5.diff-change` #2a2210 | 5.32 | 4.5 | pass |
| v5 diff line syntax-keyword on diff-change | — | text | `color.v5.syntax-keyword` #ff5e73 | `color.v5.diff-change` #2a2210 | 5.32 | 4.5 | pass |
| v5 diff line syntax-property on diff-change | — | text | `color.v5.syntax-property` #ffa2a7 | `color.v5.diff-change` #2a2210 | 8.23 | 4.5 | pass |
| v5 diff line syntax-string on diff-change | — | text | `color.v5.syntax-string` #7ee3a8 | `color.v5.diff-change` #2a2210 | 10.07 | 4.5 | pass |
| v5 diff line syntax-function on diff-change | — | text | `color.v5.syntax-function` #82b4ff | `color.v5.diff-change` #2a2210 | 7.43 | 4.5 | pass |
| v5 diff line syntax-number on diff-change | — | text | `color.v5.syntax-number` #f2c672 | `color.v5.diff-change` #2a2210 | 9.81 | 4.5 | pass |
| v5 diff line syntax-type on diff-change | — | text | `color.v5.syntax-type` #d9a6ff | `color.v5.diff-change` #2a2210 | 8.13 | 4.5 | pass |
| v5 diff line syntax-punctuation on diff-change | — | text | `color.v5.syntax-punctuation` #d4868b | `color.v5.diff-change` #2a2210 | 5.68 | 4.5 | pass |
| v5 diff line syntax-operator on diff-change | — | text | `color.v5.syntax-operator` #d4868b | `color.v5.diff-change` #2a2210 | 5.68 | 4.5 | pass |
| v5 diff line syntax-tag on diff-change | — | text | `color.v5.syntax-tag` #f07178 | `color.v5.diff-change` #2a2210 | 5.50 | 4.5 | pass |
| v5 diff line syntax-plain on diff-change | — | text | `color.v5.syntax-plain` #d8bbbe | `color.v5.diff-change` #2a2210 | 8.82 | 4.5 | pass |
| v5 diff line code link on diff-change | — | text | `color.v5.sky` #82b4ff | `color.v5.diff-change` #2a2210 | 7.43 | 4.5 | pass |
| v5 text on green-tint | — | text | `color.v5.text` #e99499 | `color.v5.green-tint` #07160d | 8.11 | 7 | pass |
| v5 text on red-tint | — | text | `color.v5.text` #e99499 | `color.v5.red-tint` #230b0a | 8.15 | 7 | pass |
| v5 text on sky-tint | — | text | `color.v5.text` #e99499 | `color.v5.sky-tint` #08121e | 8.21 | 7 | pass |
| v5 text on gold-tint | — | text | `color.v5.text` #e99499 | `color.v5.gold-tint` #191304 | 8.06 | 7 | pass |
| v5 text on violet-tint | — | text | `color.v5.text` #e99499 | `color.v5.violet-tint` #160e20 | 8.20 | 7 | pass |
| v5 heading on green-solid | — | text | `color.v5.heading` #f4eeee | `color.v5.green-solid` #175232 | 8.00 | 4.5 | pass |
| v5 heading on red-solid | — | text | `color.v5.heading` #f4eeee | `color.v5.red-solid` #701713 | 10.06 | 4.5 | pass |
| v5 heading on sky-solid | — | text | `color.v5.heading` #f4eeee | `color.v5.sky-solid` #214978 | 8.00 | 4.5 | pass |
| v5 heading on gold-solid | — | text | `color.v5.heading` #f4eeee | `color.v5.gold-solid` #674907 | 7.23 | 4.5 | pass |
| v5 heading on violet-solid | — | text | `color.v5.heading` #f4eeee | `color.v5.violet-solid` #57327e | 8.47 | 4.5 | pass |
| v5 heading on primary | — | text | `color.v5.heading` #f4eeee | `color.v5.primary` #7d1310 | 9.28 | 4.5 | pass |
| v5 heading on selection | — | text | `color.v5.heading` #f4eeee | `color.v5.selection` #5a1512 | 11.81 | 4.5 | pass |
| v5 heading on selection-inactive | — | text | `color.v5.heading` #f4eeee | `color.v5.selection-inactive` #420f0c | 14.03 | 4.5 | pass |
| v5 keyword on selection | — | text | `color.v5.keyword` #ff8a96 | `color.v5.selection` #5a1512 | 6.02 | 4.5 | pass |
| v5 string on selection | — | text | `color.v5.string` #7ee3a8 | `color.v5.selection` #5a1512 | 8.67 | 4.5 | pass |
| v5 syntax-type on selection | — | text | `color.v5.syntax-type` #d9a6ff | `color.v5.selection` #5a1512 | 7.00 | 4.5 | pass |
| v5 syntax-function on selection | — | text | `color.v5.syntax-function` #82b4ff | `color.v5.selection` #5a1512 | 6.40 | 4.5 | pass |
| v5 syntax-number on selection | — | text | `color.v5.syntax-number` #f2c672 | `color.v5.selection` #5a1512 | 8.45 | 4.5 | pass |
| v5 text on selection | — | text | `color.v5.text` #e99499 | `color.v5.selection` #5a1512 | 5.91 | 4.5 | pass |
| v5 status-info on sky-solid | — | text | `color.v5.status-info` #8ac4ff | `color.v5.sky-solid` #214978 | 4.99 | 4.5 | pass |
| v5 status-ok on green-solid | — | text | `color.v5.status-ok` #6fd698 | `color.v5.green-solid` #175232 | 5.13 | 4.5 | pass |
| v5 status-warn on gold-solid | — | text | `color.v5.status-warn` #e5c07b | `color.v5.gold-solid` #674907 | 4.80 | 4.5 | pass |
| v5 status-danger on red-solid | — | text | `color.v5.status-danger` #ffacac | `color.v5.red-solid` #701713 | 6.45 | 4.5 | pass |
| v5 status-violet on violet-solid | — | text | `color.v5.status-violet` #e2afff | `color.v5.violet-solid` #57327e | 5.46 | 4.5 | pass |
| v5 status-quiet on primary | — | text | `color.v5.status-quiet` #d8bbbe | `color.v5.primary` #7d1310 | 5.97 | 4.5 | pass |
| v5 bright on inline-tint | — | text | `color.v5.bright` #ffa2a7 | `color.v5.inline-tint` #000000 | 10.98 | 7 | pass |
| v5 control boundary on canvas | — | ui | `color.v5.control` #c81a1a | `color.v5.canvas` #000000 | 3.62 | 3 | pass |
| v5 active boundary on canvas | — | ui | `color.v5.active` #e53935 | `color.v5.canvas` #000000 | 4.97 | 3 | pass |
| v5 focus boundary on canvas | — | ui | `color.v5.focus` #e53935 | `color.v5.canvas` #000000 | 4.97 | 3 | pass |
| v5 edge boundary on canvas | — | ui | `color.v5.edge` #986f72 | `color.v5.canvas` #000000 | 4.85 | 3 | pass |
| v5 thumb-indicator boundary on canvas | — | ui | `color.v5.thumb-indicator` #c81a1a | `color.v5.canvas` #000000 | 3.62 | 3 | pass |
| v5 focus ring on raised | — | ui | `color.v5.focus` #e53935 | `color.v5.raised` #000000 | 4.97 | 3 | pass |
| v5 focus ring on hover | — | ui | `color.v5.focus` #e53935 | `color.v5.hover` #0d0707 | 4.73 | 3 | pass |
| v5 focus ring on selected | — | ui | `color.v5.focus` #e53935 | `color.v5.selected` #140808 | 4.65 | 3 | pass |
| v5 focus ring on select | — | ui | `color.v5.focus` #e53935 | `color.v5.select` #420f0c | 3.81 | 3 | pass |
| v5 focus ring on selection | — | ui | `color.v5.focus` #e53935 | `color.v5.selection` #5a1512 | 3.20 | 3 | pass |
| v5 control boundary on raised | — | ui | `color.v5.control` #c81a1a | `color.v5.raised` #000000 | 3.62 | 3 | pass |
| v5 control boundary on hover | — | ui | `color.v5.control` #c81a1a | `color.v5.hover` #0d0707 | 3.44 | 3 | pass |
| v5 accent graphic on canvas | — | ui | `color.v5.accent` #f73f35 | `color.v5.canvas` #000000 | 5.72 | 3 | pass |
| v5 heading on primary-hover | — | text | `color.v5.heading` #f4eeee | `color.v5.primary-hover` #911410 | 7.92 | 4.5 | pass |
| v5 heading on select | — | text | `color.v5.heading` #f4eeee | `color.v5.select` #420f0c | 14.03 | 4.5 | pass |
| v5 bright on primary | — | text | `color.v5.bright` #ffa2a7 | `color.v5.primary` #7d1310 | 5.57 | 4.5 | pass |
| v5 bright on primary-hover | — | text | `color.v5.bright` #ffa2a7 | `color.v5.primary-hover` #911410 | 4.75 | 4.5 | pass |
| v5 text on selection-inactive | — | text | `color.v5.text` #e99499 | `color.v5.selection-inactive` #420f0c | 7.02 | 4.5 | pass |
| v5 muted on select | — | text | `color.v5.muted` #bd787d | `color.v5.select` #420f0c | 4.71 | 4.5 | pass |
| v5 line number on code-surface | — | text | `color.v5.hint` #a66a6e | `color.v5.code-surface` #000000 | 4.91 | 4.5 | pass |
| v5 text on diff-add | — | text | `color.v5.text` #e99499 | `color.v5.diff-add` #0f2a17 | 6.72 | 4.5 | pass |
| v5 text on diff-remove | — | text | `color.v5.text` #e99499 | `color.v5.diff-remove` #3a1110 | 7.23 | 4.5 | pass |
| v5 text on diff-change | — | text | `color.v5.text` #e99499 | `color.v5.diff-change` #2a2210 | 6.86 | 4.5 | pass |
| v5 status-danger on red-tint | — | text | `color.v5.status-danger` #ffacac | `color.v5.red-tint` #230b0a | 10.46 | 4.5 | pass |
| v5 status-warn on gold-tint | — | text | `color.v5.status-warn` #e5c07b | `color.v5.gold-tint` #191304 | 10.70 | 4.5 | pass |
| v5 status-ok on green-tint | — | text | `color.v5.status-ok` #6fd698 | `color.v5.green-tint` #07160d | 10.40 | 4.5 | pass |
| v5 status-info on sky-tint | — | text | `color.v5.status-info` #8ac4ff | `color.v5.sky-tint` #08121e | 10.24 | 4.5 | pass |
| v5 heading on search-hit | — | text | `color.v5.heading` #f4eeee | `color.v5.search-hit` #503b10 | 9.27 | 4.5 | pass |
| v5 item-title on canvas | — | text | `color.v5.item-title` #e99499 | `color.v5.canvas` #000000 | 9.16 | 7 | pass |
| v5 item-title on raised | — | text | `color.v5.item-title` #e99499 | `color.v5.raised` #000000 | 9.16 | 7 | pass |
| v5 item-title on hover | — | text | `color.v5.item-title` #e99499 | `color.v5.hover` #0d0707 | 8.72 | 7 | pass |
| v5 item-title on selected | — | text | `color.v5.item-title` #e99499 | `color.v5.selected` #140808 | 8.58 | 7 | pass |
| v5 status-attention on canvas | — | text | `color.v5.status-attention` #f75b00 | `color.v5.canvas` #000000 | 6.45 | 4.5 | pass |
| v5 status-attention on raised | — | text | `color.v5.status-attention` #f75b00 | `color.v5.raised` #000000 | 6.45 | 4.5 | pass |
| v5 status-attention on hover | — | text | `color.v5.status-attention` #f75b00 | `color.v5.hover` #0d0707 | 6.14 | 4.5 | pass |
| v5 status-attention on selected | — | text | `color.v5.status-attention` #f75b00 | `color.v5.selected` #140808 | 6.04 | 4.5 | pass |
| v5 status-attention on orange-solid | — | text | `color.v5.status-attention` #f75b00 | `color.v5.orange-solid` #3b1500 | 4.99 | 4.5 | pass |
| v5 status-merged on canvas | — | text | `color.v5.status-merged` #a371f7 | `color.v5.canvas` #000000 | 6.26 | 4.5 | pass |
| v5 status-merged on raised | — | text | `color.v5.status-merged` #a371f7 | `color.v5.raised` #000000 | 6.26 | 4.5 | pass |
| v5 status-merged on hover | — | text | `color.v5.status-merged` #a371f7 | `color.v5.hover` #0d0707 | 5.96 | 4.5 | pass |
| v5 status-merged on selected | — | text | `color.v5.status-merged` #a371f7 | `color.v5.selected` #140808 | 5.86 | 4.5 | pass |
| v5 status-merged on merged-solid | — | text | `color.v5.status-merged` #a371f7 | `color.v5.merged-solid` #241242 | 5.05 | 4.5 | pass |
| v5 gold on gold-solid | — | text | `color.v5.gold` #f2c672 | `color.v5.gold-solid` #674907 | 5.17 | 4.5 | pass |
| v5 status-attention on select | — | text | `color.v5.status-attention` #f75b00 | `color.v5.select` #420f0c | 4.94 | 4.5 | pass |
| v5 status-attention on message-own | — | text | `color.v5.status-attention` #f75b00 | `color.v5.message-own` #1a0908 | 5.94 | 4.5 | pass |
| v5 status-merged on select | — | text | `color.v5.status-merged` #a371f7 | `color.v5.select` #420f0c | 4.80 | 4.5 | pass |
| v5 status-merged on message-own | — | text | `color.v5.status-merged` #a371f7 | `color.v5.message-own` #1a0908 | 5.76 | 4.5 | pass |
