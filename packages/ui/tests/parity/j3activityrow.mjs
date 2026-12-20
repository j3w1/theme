// J3ActivityRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 8: rest state of the real #example J3ActivityRow specimen (failed state with Retry button).
//
// Reuse rule: J3ActivityRow reuses shipped C0 J3Status without restyling it. C0 J3Status's glyph computes 0.015625 px
// (1/64 px) narrower than v1.38's glyph, producing a 0.015625 px width offset on title/meta and 26 changed pixels
// strictly inside the 8x8 px J3Status glyph box (x: 18..26, y: 21..29, max delta 7); J3ActivityRow itself has 0 diff.
const v138Row = "#example .usage-spec[data-example=J3ActivityRow] > .j3-data-row";
const kitRow = "#pl-activity-failed";
const statusGlyphRuling = "C0 J3Status reuse without restyling: 0.015625 px (1/64 px) glyph width difference strictly inside shipped J3Status";

export default {
  id: "j3activityrow",
  route: "/components/j3activityrow/",
  v138: { hash: "j3activityrow" },
  kit: {
    fixture: "/tests/browser/parity-lists.ts",
    component: "J3ActivityRow",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    title: ".j3-row-content > strong",
    meta: ".j3-row-content > small",
    end: ".j3-end",
    time: ".j3-end > small",
    actions: ".j3-row-actions",
  },
  states: {
    rest: { inventory: "rest", drive: "rest", v138: v138Row, kit: kitRow },
  },
  allow: [
    { ruling: statusGlyphRuling, state: "rest", width: 1440, part: "title", property: "width", v138: 540, kit: 540.015625 },
    { ruling: statusGlyphRuling, state: "rest", width: 1440, part: "meta", property: "width", v138: 540, kit: 540.015625 },
    { ruling: statusGlyphRuling, state: "rest", width: 1280, part: "title", property: "width", v138: 540, kit: 540.015625 },
    { ruling: statusGlyphRuling, state: "rest", width: 1280, part: "meta", property: "width", v138: 540, kit: 540.015625 },
    { ruling: statusGlyphRuling, state: "rest", width: 1024, part: "title", property: "width", v138: 520, kit: 520.015625 },
    { ruling: statusGlyphRuling, state: "rest", width: 1024, part: "meta", property: "width", v138: 520, kit: 520.015625 },
    { ruling: statusGlyphRuling, state: "rest", width: 412, part: "title", property: "width", v138: 172, kit: 172.015625 },
    { ruling: statusGlyphRuling, state: "rest", width: 412, part: "meta", property: "width", v138: 172, kit: 172.015625 },
    {
      ruling: statusGlyphRuling,
      state: "rest",
      pixels: {
        "w1440-dpr1-s1": {
          v138Size: "742x52",
          kitSize: "742x52",
          v138Sha256: "072af26ac178bed84dd9471e7ec34f408db5045c94cbdf98dcb601f65f397e50",
          kitSha256: "70883717d27ba83431670f42b4bc1755d0e710f704695ac9783f964642624891",
          changed: 26,
        },
        "w1280-dpr1-s1": {
          v138Size: "742x52",
          kitSize: "742x52",
          v138Sha256: "072af26ac178bed84dd9471e7ec34f408db5045c94cbdf98dcb601f65f397e50",
          kitSha256: "70883717d27ba83431670f42b4bc1755d0e710f704695ac9783f964642624891",
          changed: 26,
        },
        "w1024-dpr1-s1": {
          v138Size: "722x52",
          kitSize: "722x52",
          v138Sha256: "80db919cb9bac2ae59a3bab9a35b6d60b7c1cfb5175aeb07ff6776d98ef82cb8",
          kitSha256: "eb5bb69ba057ca78fb289ff7577c47ca5d6ad17ab28b8830443521a09b264b84",
          changed: 26,
        },
        "w412-dpr1-s1": {
          v138Size: "374x52",
          kitSize: "374x52",
          v138Sha256: "ca75b11fcb2e7b13bdd7250f4e77a371f243c0acd510a268563331e4381c12de",
          kitSha256: "72771bff239e5a6e8630189859ff78149955cf1d9d3caa157b00a7cf1e5285ab",
          changed: 26,
        },
      },
    },
  ],
};
