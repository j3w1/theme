// J3HoverCard against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// v1.38 #j3hovercard renders one live example: a closed .j3-hovercard-wrap holding .j3-hovercard-trigger >
// a[href="#tokens"] ("--accent"), whose card is a child of the wrapper once open.
//
// - rest: the closed trigger, crop and values.
// - focus: real keyboard focus opens the card on both sides. The card must exist while the wrapper has focus, or its
//   parts match nothing and the capture fails. A fine pointer compares the anchored card's box, frame, colours and type
//   by value (the crop is the wrapper: the tool needs its root before the input that opens the card). A coarse pointer
//   opens the sheet, which moves focus to Close, so the link part is Close there. The crop is then the trigger under
//   the scrim, so its pixels carry the D-055 dim and are not expected to be equal; the values are.
// - tap: v138Open taps the live v1.38 trigger and the crop is the open sheet. The tool then blurs it on both sides, so
//   a sheet that did not stay open fails. The sheet needs a coarse pointer. A finger or pen press opens the card pinned
//   on any screen (v1.38 hovercard.js), anchored on a fine one; this state does not capture that, because v138Open
//   clicks with the mouse there and a mouse click follows v1.38's link.
//
// Expected differences, to be pinned from hosted runs under their rulings: the scrim is color.v5.backdrop (65 %) where
// v1.38 dims at 60 % (D-055, A12). Hover-open (300 ms) has no state here: the tool measures right after the pointer
// move. It draws the same card as focus, and tests/browser/hovercard.spec.mjs covers its timing.
const exampleWrap = "#example .usage-spec[data-example=J3HoverCard] > .j3-hovercard-wrap";
const kit = "#parity-hovercard";
const closed = ":scope:not(:has(> .j3-hovercard)):not(:focus-within) > .j3-hovercard-trigger";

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
  // One set of parts serves every state, and each must match exactly once: a part of the card reads the trigger while
  // the card is closed and unfocused, and the tap state's root is the card itself.
  parts: {
    root: ":scope",
    trigger: ":scope > .j3-hovercard-trigger, :scope.j3-hovercard > :is(.hover-scroll, .j3-hovercard-scroll)",
    link: ":scope:not(:has(> .j3-hovercard:is(.sheet, [data-sheet]))) > .j3-hovercard-trigger > a, :scope .j3-hovercard-sheet-head button",
    card: `:scope > .j3-hovercard, ${closed}, :scope.j3-hovercard > .j3-hovercard-sheet-head`,
    title: `:scope .j3-stack > :first-child, ${closed}`,
    text: `:scope .j3-stack > :last-child, ${closed}`,
  },
  states: {
    rest: { inventory: "Rest (closed trigger)", drive: "rest", v138: exampleWrap, kit },
    focus: { inventory: "Focused trigger (opens hover card)", drive: "focus", target: "link", v138: exampleWrap, kit },
    tap: {
      inventory: "Tapped trigger (phone bottom sheet, stays open)",
      drive: "rest",
      v138: `${exampleWrap} > .j3-hovercard.sheet:popover-open`,
      v138Open: { trigger: `${exampleWrap} > .j3-hovercard-trigger > a`, whenHidden: true },
      kit: `${kit} > .j3-hovercard[data-sheet]:popover-open`,
      props: { tap: true },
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
    {
      id: "a210-tap-fractional-top-not-compared-yet",
      kind: "not-comparable",
      reason: "not comparable: not compared yet, the A168 crop refuses a sheet with a fractional top edge (A210), follow-up #577",
      ruling: "Analyst A210 (A168): #577 extends the sheet crop to a fractional top edge; until then these 12 captures are listed and never passed",
      cause: "At text scales 0.8, 1.15 and 1.3 the sheet is 94.8, 107.4 and 112.8 px high, so its top edge is not a whole pixel; scales 1 and 2 are compared.",
      removalTrigger: 577,
      scope: { states: ["tap"], widths: [412], scales: [0.8, 1.15, 1.3], touch: [true] },
    },
    {
      id: "a210-focus-touch-not-compared-yet",
      kind: "not-comparable",
      reason: "not comparable: not compared yet, focus on a phone crops only the page behind the sheet (A210), follow-up #577",
      ruling: "Analyst A210 (A191): focus becomes fine only in #577; until then these 20 captures are listed and never passed",
      cause: "Focus opens the phone sheet, so the crop is the trigger behind the scrim (page context). The tap state compares that sheet, and hovercard.spec.mjs checks that focus opens the same one.",
      removalTrigger: 577,
      scope: { states: ["focus"], widths: [412], touch: [true] },
    },
    {
      id: "a191-tap-fine-pointer-not-compared-yet",
      kind: "not-comparable",
      reason: "not comparable: not compared yet, the tool cannot tap v1.38's link trigger on a fine pointer (A191), follow-up #577",
      ruling: "Analyst A191 (A182): tap becomes touch only and a fine-pointer tap-anchored state compares the open anchored card; #391 may merge before that tool change",
      cause: "v138Open clicks with the mouse on fine pointers and v1.38's trigger is a real link, so the page navigates instead of opening the card. #577 adds the touch opener and pointer-limited states before the 5.0.0 tag; until then the focus state compares the anchored card's values, not its pixels.",
      removalTrigger: 577,
      scope: { states: ["tap"], touch: [false] },
    },
  ],
};
