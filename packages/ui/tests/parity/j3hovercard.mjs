// J3HoverCard against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// v1.38 #j3hovercard renders the live catalog example in #example, #examples and #states: a closed
// .j3-hovercard-wrap containing .j3-hovercard-trigger > a[href="#tokens"] ("--accent"). At rest the
// trigger wrapper and its reading-link anchor are compared directly; under keyboard focus (drive: "focus"
// on the link part) both builds open the top-layer dialog anchored below the trigger. Full open-card
// geometry, desktop hover/focus/Escape and coarse-pointer bottom-sheet persistence are covered in
// packages/ui/tests/browser/hovercard.spec.mjs.
const exampleWrap = "#example .usage-spec[data-example=J3HoverCard] > .j3-hovercard-wrap";
const kit = "#parity-hovercard";

export default {
  id: "j3hovercard",
  route: "/components/j3hovercard/",
  v138: { hash: "j3hovercard" },
  kit: {
    fixture: "/tests/browser/parity-hovercard.ts",
    component: "J3HoverCard",
    props: { id: "parity-hovercard", label: "Token accent" },
  },
  parts: {
    root: ":scope",
    trigger: ":scope > .j3-hovercard-trigger",
    link: ":scope > .j3-hovercard-trigger > a",
  },
  states: {
    rest: { inventory: "Rest (closed trigger)", drive: "rest", v138: exampleWrap, kit },
    focus: { inventory: "Focused trigger (opens hover card)", drive: "focus", target: "link", v138: exampleWrap, kit },
  },
  allow: [],
};
