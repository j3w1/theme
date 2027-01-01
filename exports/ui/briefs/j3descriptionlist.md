# @j3w1/ui 5.8.0 — J3DescriptionList brief

Theme 5.8.0 · Data display > Lists

Import `J3DescriptionList` from `@j3w1/ui`.

The description list adds no tab stop. Any interactive control placed inside the value slot keeps its own tab order.

Renders a native semantic dl of dt terms and dd values on v5 canvas with a 1 px v5 line border, 10 px 12 px padding, 8 px 16 px gaps, baseline alignment, subtle darker-rose terms in a minmax(80 px, 32 %) column and wrapping text-rose values (overflow-wrap anywhere) on 12 / 18 px text. Accepts either an array of objects or a plain record, formatting finite numbers with comma grouping and a true minus sign and exposing the value scoped slot with { item }. An array item can set labelTone to violet, sky or link to colour and bold its term. Set selectable to "all" on hashes, commit SHAs or identifiers for one-click copy-whole selection. loading sets aria-busy true and renders a three-line J3Skeleton placeholder. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3descriptionlist.md) · [JSON contract](../contracts/j3descriptionlist.json) · [Documentation](https://j3w1.github.io/theme/components/j3descriptionlist/)
