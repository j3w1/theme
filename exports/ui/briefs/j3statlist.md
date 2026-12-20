# @j3w1/ui 5.0.0-alpha.0 — J3StatList brief

Theme 5.0.0-alpha.0 · Data display > Values

Import `J3StatList` from `@j3w1/ui`.

The stat list adds no tab stop.

Renders a framed section on v5 canvas with a 1 px v5 control border, container-type inline-size, an optional level-2 heading underlined by a one-device-pixel v5 title line (D-058), and a role list of role listitem key-value rows. Consecutive items whose group changes receive an inset 1 px top divider in v5 data-rule (D-073) rather than rules between every row. Rows with money true or a numeric amount render J3Money at size row; plain values format numbers with tabular figures and optional in, out or warn tone classes. Long labels and right-aligned values wrap cleanly at 412 px and 200 % text scale without horizontal overflow. loading sets aria-busy true and renders a three-line J3Skeleton inside the card; an empty items array renders the centred finance empty block with a 1 px v5 data-rule hairline, neutral 0 figure, title and caption. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3statlist.md) · [JSON contract](../contracts/j3statlist.json) · [Documentation](https://j3w1.github.io/theme/components/j3statlist/)
