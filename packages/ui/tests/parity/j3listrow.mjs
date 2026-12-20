// J3ListRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 7: rest, hover (#0d0707 lift), and keyboard focus on the real #example J3ListRow specimen.
//
// Ruling (Analyst A47): standalone J3ListRow `selected` (`active`) has no `#j3listrow` specimen in docs-site-v1.38.html
// (the in-list `#j3list` specimen is tracked in follow-up issue #363). Standalone `selected` (`active`) is verified
// against the v1.38 CSS cascade in unit tests (packages/ui/tests/lists.test.ts) and Chromium Playwright specs
// (packages/ui/tests/browser/lists.spec.mjs).
//
// Analyst A59(b) (interim, removal trigger j3w1/theme#354): 207/216 captures pass at 0 changed px and all 216/216 have
// bit-identical computed values and rects. The 9 w1440/1280/1600-dpr1.5-s2 captures carry interim exact pins until #354
// snaps both sides to the whole-device-pixel grid.
const placementRuling = "Analyst A59(b) (interim, removal trigger j3w1/theme#354): v1.38 specimen lands off device-pixel grid (dy 0.421875 at DPR 1.5 s2) with bit-identical values and rects";
const v138Row = "#example .usage-spec[data-example=J3ListRow] > .j3-data-row";
const kitRow = "#parity-listrow";

export default {
  id: "j3listrow",
  route: "/components/j3listrow/",
  v138: { hash: "j3listrow" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3ListRow",
    props: {
      id: "parity-listrow",
      title: "Order R14",
      meta: "18 labels · Today",
      value: "$84",
      interactive: true,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ".j3-row-content > strong",
    meta: ".j3-row-content > small",
    end: ".j3-end",
    action: ".j3-row-action",
  },
  states: {
    rest: { inventory: "rest", drive: "rest", v138: v138Row, kit: kitRow },
    hover: { inventory: "hover", drive: "hover", target: "action", v138: v138Row, kit: kitRow },
    focus: { inventory: "keyboard focus", drive: "focus", target: "action", v138: v138Row, kit: kitRow },
  },
  allow: [
    {
      ruling: placementRuling,
      state: "rest",
      dpr: 1.5,
      scale: 2,
      pixels: {
        "w1440-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"c7d10e1f2f3f588c0fcd8cc339e79677ea3973798a9d5e098e2c8843081c0185","kitSha256":"488c6327fe5805dea0b909b45281e6547ece1c8451ad11d5b17469341adbfb9d","changed":3953},
        "w1280-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"c7d10e1f2f3f588c0fcd8cc339e79677ea3973798a9d5e098e2c8843081c0185","kitSha256":"488c6327fe5805dea0b909b45281e6547ece1c8451ad11d5b17469341adbfb9d","changed":3953},
        "w1600-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"c7d10e1f2f3f588c0fcd8cc339e79677ea3973798a9d5e098e2c8843081c0185","kitSha256":"488c6327fe5805dea0b909b45281e6547ece1c8451ad11d5b17469341adbfb9d","changed":3953},
      },
    },
    {
      ruling: placementRuling,
      state: "hover",
      dpr: 1.5,
      scale: 2,
      pixels: {
        "w1440-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"2b0c89fa531dc60bb5028cbb4a4bceb08536f60421e4fca36a58a1d361e5719a","kitSha256":"300c674886cfe55ec74821c2956a94bd28c0d71a65e2878941c6d2bbd3ee833e","changed":5037},
        "w1280-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"2b0c89fa531dc60bb5028cbb4a4bceb08536f60421e4fca36a58a1d361e5719a","kitSha256":"300c674886cfe55ec74821c2956a94bd28c0d71a65e2878941c6d2bbd3ee833e","changed":5037},
        "w1600-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"2b0c89fa531dc60bb5028cbb4a4bceb08536f60421e4fca36a58a1d361e5719a","kitSha256":"300c674886cfe55ec74821c2956a94bd28c0d71a65e2878941c6d2bbd3ee833e","changed":5037},
      },
    },
    {
      ruling: placementRuling,
      state: "focus",
      dpr: 1.5,
      scale: 2,
      pixels: {
        "w1440-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"8df1db9d4869fe5912f2fa9679974df3226212543398ff993c32a12eda44cab3","kitSha256":"e9dbdf89b4e670c0f1aa950320e50cd5b5b3a60b5d847e4a18f744e1422c501a","changed":8389},
        "w1280-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"8df1db9d4869fe5912f2fa9679974df3226212543398ff993c32a12eda44cab3","kitSha256":"e9dbdf89b4e670c0f1aa950320e50cd5b5b3a60b5d847e4a18f744e1422c501a","changed":8389},
        "w1600-dpr1.5-s2": {"v138Size":"1113x128","kitSize":"1113x128","v138Sha256":"8df1db9d4869fe5912f2fa9679974df3226212543398ff993c32a12eda44cab3","kitSha256":"e9dbdf89b4e670c0f1aa950320e50cd5b5b3a60b5d847e4a18f744e1422c501a","changed":8389},
      },
    },
  ],
};
