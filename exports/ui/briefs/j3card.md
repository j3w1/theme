# @j3w1/ui 5.0.0-alpha.0 — J3Card brief

Theme 4.0.0 · Layout > Surface

Import `J3Card` from `@j3w1/ui`.

A static card adds no tab stop. A link card (href) is one link: Tab to it and press Enter to follow it. Do not put buttons, links or fields inside a link card.

A section that frames one item: the header slot, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). Its resting frame is 1 px v5 control red on the v5 surface, with v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow, as measured on the v1.38 card. A static card has no hover. href makes the whole card one link: on hover it lifts to the v5 hover fill with a v5 edge border, and on keyboard focus it shows the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press; leave at least 3 px around it so the ring is never cut off. loading marks the card busy with aria-busy; the loading skeleton waits for J3Skeleton. The footer is a row aligned to the end with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A card inside a card or a panel draws no frame, fill or padding. Use the header slot for the heading; the title, description and actions props of v1.38 come with J3PageHeader and the count with J3Badge. Build kit surfaces such as a balance hero from J3Card rather than a private card style. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3card.md) · [JSON contract](../contracts/j3card.json) · [Documentation](https://j3w1.github.io/theme/components/j3card/)
