---
name: j3w1-ui
description: Build or update Vue interfaces with @j3w1/ui using the shipped components, layouts, sidebars and theme colours. Use for j3w1 web UI work, not native theme installation.
---

# @j3w1/ui 5.0.0-alpha.0

Reuse shipped components, layouts, sidebars and tokens as they are. Extend only through props, slots, tokens and scoped styles. Do not restyle a core component. Fonts live in `fonts/`.

Choose the closest shipped component before writing markup. Use semantic colour tokens for the intended role. If the kit lacks a layout or sidebar, report the gap before creating a substitute.

Start with the [theme index](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/llms.txt) and check the [component catalogue](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/components.json) for imports, props and events.

- [j3provider brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3provider.md)
- [j3scrollarea brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3scrollarea.md)
- [j3stack brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3stack.md)
- [j3cluster brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3cluster.md)
- [j3grid brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3grid.md)
- [j3icon brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3icon.md)
- [j3kbd brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3kbd.md)
- [j3match brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3match.md)
- [j3button brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3button.md)
- [j3field brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3field.md)
- [j3fieldset brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3fieldset.md)
- [j3checkbox brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3checkbox.md)
- [j3switch brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3switch.md)
- [j3textfield brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3textfield.md)
- [j3textarea brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3textarea.md)
- [j3numberfield brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3numberfield.md)
- [j3searchfield brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3searchfield.md)
- [j3wizard brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3wizard.md)
- [j3radiogroup brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3radiogroup.md)
- [j3segmented brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3segmented.md)
- [j3fileinput brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3fileinput.md)
- [j3copybutton brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3copybutton.md)
- [j3togglebutton brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3togglebutton.md)
- [j3buttongroup brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3buttongroup.md)
- [j3select brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3select.md)
- [j3timepicker brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3timepicker.md)
- [j3range brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3range.md)
- [j3rangeslider brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3rangeslider.md)
- [j3multiselect brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3multiselect.md)
- [j3virtuallist brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3virtuallist.md)
- [j3status brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3status.md)
- [j3thumbnail brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3thumbnail.md)
- [j3tooltip brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3tooltip.md)
- [j3popover brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3popover.md)
- [j3text brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3text.md)
- [j3relativetime brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3relativetime.md)
- [j3splitter brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3splitter.md)
- [j3page brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3page.md)
- [j3pageheader brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3pageheader.md)
- [j3commandpalette brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3commandpalette.md)
- [j3tabs brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3tabs.md)
- [j3badge brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3badge.md)
- [j3chip brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3chip.md)
- [j3avatar brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3avatar.md)
- [j3skeleton brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3skeleton.md)
- [j3loadingindicator brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3loadingindicator.md)
- [j3progress brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3progress.md)
- [j3routeprogress brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3routeprogress.md)
- [j3money brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3money.md)
- [j3currencycoin brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3currencycoin.md)
- [j3emptystate brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3emptystate.md)
- [j3errorstate brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3errorstate.md)
- [j3waitstate brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3waitstate.md)
- [j3platformmark brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3platformmark.md)
- [j3barcodelabel brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3barcodelabel.md)
- [j3code brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3code.md)
- [j3diffview brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3diffview.md)
- [j3terminal brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3terminal.md)
- [j3codeeditor brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3codeeditor.md)
- [j3editorsearch brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3editorsearch.md)
- [j3logviewer brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3logviewer.md)
- [j3jsonviewer brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3jsonviewer.md)
- [j3diagnostics brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3diagnostics.md)
- [j3exampleframe brief](https://raw.githubusercontent.com/j3w1/theme/v4.0.0/exports/ui/briefs/j3exampleframe.md)

Run `j3w1-ui check` before finishing consumer work.
