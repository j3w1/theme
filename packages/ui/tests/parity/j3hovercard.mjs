// J3HoverCard against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// v1.38 #j3hovercard renders one live example: a closed .j3-hovercard-wrap holding .j3-hovercard-trigger >
// a[href="#tokens"] ("--accent"), whose card is a child of the wrapper once open.
//
// - rest: the closed trigger, crop and values.
// - focus (fine pointers only, A210): real keyboard focus opens the card on both sides. The card must exist while the
//   wrapper has focus, or its parts match nothing and the capture fails. It compares the anchored card's box, frame,
//   colours and type by value (the crop is the wrapper: the tool needs its root before the input that opens the card).
//   On a phone focus opens the sheet that tap compares; hovercard.spec.mjs checks that it is the same one.
// - tap (touch only, A191): v138Open taps the live v1.38 trigger and the crop is the open sheet. The tool then blurs it
//   on both sides, so a sheet that did not stay open fails.
// - tap-anchored (fine pointers only, A191): a finger's tap opens the card pinned on any screen (v1.38 hovercard.js),
//   anchored on a fine one, and the crop is that open card. v138Open sends the touch pointerdown and click in the page,
//   because a mouse click follows v1.38's link; the kit fixture opens its card the same way.
//
// Ruled difference: the scrim is color.v5.backdrop (65 %) where v1.38 dims at 60 % (D-055, A12). Hover-open (300 ms) has no state here: the tool measures right after the pointer
// move. It draws the same card as focus, and tests/browser/hovercard.spec.mjs covers its timing.
const exampleWrap = "#example .usage-spec[data-example=J3HoverCard] > .j3-hovercard-wrap";
const kit = "#parity-hovercard";
const closed = ":scope:not(:has(> .j3-hovercard)):not(:focus-within) > .j3-hovercard-trigger";

// Parts of every state but tap-anchored, whose root is the anchored card: it holds no trigger link and no sheet head,
// and its own box is the root's.
const parts = {
  link: ":scope:not(:has(> .j3-hovercard:is(.sheet, [data-sheet]))) > .j3-hovercard-trigger > a, :scope .j3-hovercard-sheet-head button",
  card: `:scope > .j3-hovercard, ${closed}, :scope.j3-hovercard > .j3-hovercard-sheet-head`,
};

export default {
  id: "j3hovercard",
  route: "/components/j3hovercard/",
  v138: { hash: "j3hovercard" },
  kit: {
    fixture: "/tests/browser/parity-hovercard.ts",
    component: "J3HoverCard",
    props: { id: "parity-hovercard", label: "Token accent" },
    // A15: v1.38's wrapper is an item of the docs example grid, which stretches it; the kit takes the same page layout.
    width: "container",
  },
  // These parts serve every state, and each must match exactly once: a part of the card reads the trigger while the
  // card is closed and unfocused, and the root of the tap states is the card itself.
  parts: {
    root: ":scope",
    trigger: ":scope > .j3-hovercard-trigger, :scope.j3-hovercard > :is(.hover-scroll, .j3-hovercard-scroll)",
    title: `:scope .j3-stack > :first-child, ${closed}`,
    text: `:scope .j3-stack > :last-child, ${closed}`,
  },
  states: {
    rest: { inventory: "Rest (closed trigger)", drive: "rest", parts, v138: exampleWrap, kit },
    focus: {
      inventory: "Focused trigger (opens hover card)", drive: "focus", target: "link", parts, v138: exampleWrap, kit,
      pointer: { only: "fine", ruling: "A210 (A191)" },
    },
    tap: {
      inventory: "Tapped trigger (phone bottom sheet, stays open)",
      drive: "rest",
      parts,
      v138: `${exampleWrap} > .j3-hovercard.sheet:popover-open`,
      v138Open: { trigger: `${exampleWrap} > .j3-hovercard-trigger > a`, whenHidden: true },
      kit: `${kit} > .j3-hovercard[data-sheet]:popover-open`,
      props: { tap: true },
      pointer: { only: "touch", ruling: "A191" },
    },
    "tap-anchored": {
      inventory: "Tapped trigger (anchored card, stays open)",
      drive: "rest",
      v138: `${exampleWrap} > .j3-hovercard:not(.sheet):popover-open`,
      v138Open: { trigger: `${exampleWrap} > .j3-hovercard-trigger > a`, whenHidden: true, pointer: "touch" },
      kit: `${kit} > .j3-hovercard:not([data-sheet]):popover-open`,
      props: { tap: true },
      pointer: { only: "fine", ruling: "A191 (A182)" },
    },
  },
  allow: [
    {
      id: "a12-tap-sheet-scrim",
      ruling: "Analyst A12 (accepted D-055): phone sheets dim the page at 65 % like every dialog and drawer; compared by value under A168",
      cause: "v1.38's phone sheet carries its own #0009 (60 %) backdrop; D-055 gives every scrim the one v5 backdrop role, rgb(0 0 0 / 65%).",
      removalTrigger: "permanent",
      state: "tap",
      touch: true,
      part: "::backdrop",
      property: "background-color",
      v138: "rgba(0, 0, 0, 0.6)",
      kit: "rgba(0, 0, 0, 0.65)",
    },
  ],
};
