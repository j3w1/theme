# @j3w1/ui 5.0.0-alpha.0 — J3SkipLink brief

Theme 5.0.0-alpha.0 · Navigation > App shell

Import `J3SkipLink` from `@j3w1/ui`.

The link is a tab stop: place J3SkipLink first in the page, before the app bar, so the first Tab reaches it. Enter follows it: focus moves to the target and the next Tab continues from there unless a click handler calls preventDefault().

A link, hidden until it has keyboard focus: at rest it is clipped to nothing and takes no pointer events, but stays in the tab order and the accessibility tree, so never hide it with display none or visibility hidden. href defaults to "#main" and label to "Skip to content". Following it emits click, scrolls to the target, puts the fragment in the address and moves focus to the target; if a click listener on the link or an ancestor cancels navigation (for example @click.prevent), focus stays where it is. A target that takes no focus of its own (a main or a section) gets tabindex -1 until it loses focus again, and shows no ring. External http or https destinations open in a new tab with rel="noopener noreferrer", append the shared inline aria-hidden 1em arrow spaced by v5.size.link-icon-gap (0.25em), and include visually hidden " (opens in a new tab)" text inside the anchor. A destination the link rule refuses (javascript:, data: and the like) renders the label as text without a link. The look: absolute at 4 px from the top-left of its positioned ancestor, above the page (z-index 20), a 24 px box with 0 / 10 px padding and 12 px / 18 px bold v5 heading text in the mono face, its colours easing over v5.motion-quick (0.1 s); at rest clip-path inset(50%) on the v5 message-own fill with no frame (125 x 24 px for "Skip to results"); focused, unclipped, a 1 px v5 control frame on the v5 primary fill, 2 px wider (127 x 24 px), with the link ring outside: 1 px solid v5 focus at a 2 px offset. On phones it stays available for hardware keyboards and switch access. The link is chrome, so selection is off unless selectable turns it on.

[Example and API](../components/j3skiplink.md) · [JSON contract](../contracts/j3skiplink.json) · [Documentation](https://j3w1.github.io/theme/components/j3skiplink/)
