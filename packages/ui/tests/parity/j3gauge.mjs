// Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips markerLabel at
// scales 1.15 (+2.09 px), 1.3 (+4.2 px), and 2 (+14 px) and overhangs horizontally at w1024/w412 s2; J3Gauge wraps
// at word boundaries with continuous vertical clearance. Scales 0.8 and 1 and full-danger remain 0 px (220/400 exact);
// exact hosted pins from run 50760192177 cover the 180 s1.15/s1.3/s2 markerLabel captures below (maxChannelDelta 255;
// omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only).
// The fifth state is the live sample in #example: the only wide row v1.38 draws (Analyst A309, #754).
// Its line height comes from v1.38's sample box (A323.1), so it has one entry per part and text size.
// At 412 px that row stacks like the four cards, so its three large text sizes have A123 entries too (A342).
// J3Gauge against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 24 draws four states in #states via state-names.js:139-142:
//   1. Under pace (48%, marker 70 "Limit")
//   2. At pace (71%, marker 71 "Now · day 5 of 7")
//   3. Ahead of pace · gold ⚠ (73%, marker 71, paceWarning "At this pace it runs out Wed 22:00")
//   4. 100% · danger ✕ (100%, marker 85)
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-gauge`;
const kit = "#parity-gauge";

export default {
  id: "j3gauge",
  route: "/components/j3gauge/",
  v138: { hash: "j3gauge" },
  kit: {
    fixture: "/tests/browser/parity-status-charts.ts",
    component: "J3Gauge",
    props: { id: "parity-gauge", max: 100 },
    width: "container",
  },
  // .j3-gauge-mark-cap appears only in the 3 states with markerLabel (absent in full-danger), and parity.mjs
  // requires every listed part to match once in every state; status-charts.spec.mjs measures markerLabel rect,
  // word-boundary wrapping, and RTL positioning directly at 200% text.
  parts: {
    root: ":scope",
    track: ".j3-gauge-track",
  },
  states: {
    "under-pace": {
      inventory: "Under pace",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        label: "Disk storage",
        caption: "Resets monthly",
        value: 48,
        marker: 70,
        markerLabel: "Limit",
      },
    },
    "at-pace": {
      inventory: "At pace",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        label: "Worker quota",
        caption: "Resets Thu 04:00",
        value: 71,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
      },
    },
    "ahead-of-pace": {
      inventory: "Ahead of pace · gold ⚠",
      drive: "rest",
      v138: unit(3),
      kit,
      props: {
        label: "Weekly compute",
        caption: "Resets Thu 04:00",
        value: 73,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
        paceWarning: "At this pace it runs out Wed 22:00",
      },
    },
    "full-danger": {
      inventory: "100% · danger ✕",
      drive: "rest",
      v138: unit(4),
      kit,
      props: {
        label: "Export cap",
        caption: "Limit reached",
        value: 100,
        marker: 85,
      },
    },
    // The live sample (A309): over 440 px wide at the desktop widths, where the four cards above are always narrow.
    "wide-row": {
      inventory: "Live sample · wide row",
      drive: "rest",
      v138: "#example .usage-spec[data-example=J3Gauge] > .j3-gauge",
      kit,
      props: {
        label: "Weekly compute quota",
        caption: "Resets Thu 04:00",
        value: 73,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
        paceWarning: "At this pace it runs out Wed 22:00",
      },
    },
  },
  allow: [
    {
      "id": "a323-wide-row-s0p8-root-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 0.8,
      "part": "root",
      "property": "line-height",
      "v138": "14.4px",
      "kit": "15.36px"
    },
    {
      "id": "a323-wide-row-s0p8-track-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 0.8,
      "part": "track",
      "property": "line-height",
      "v138": "14.4px",
      "kit": "15.36px"
    },
    {
      "id": "a323-wide-row-s1-root-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1,
      "part": "root",
      "property": "line-height",
      "v138": "18px",
      "kit": "19.2px"
    },
    {
      "id": "a323-wide-row-s1-track-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1,
      "part": "track",
      "property": "line-height",
      "v138": "18px",
      "kit": "19.2px"
    },
    {
      "id": "a323-wide-row-s1p15-root-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.15,
      "part": "root",
      "property": "line-height",
      "v138": "20.7px",
      "kit": "22.08px"
    },
    {
      "id": "a323-wide-row-s1p15-track-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.15,
      "part": "track",
      "property": "line-height",
      "v138": "20.7px",
      "kit": "22.08px"
    },
    {
      "id": "a323-wide-row-s1p3-root-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.3,
      "part": "root",
      "property": "line-height",
      "v138": "23.4px",
      "kit": "24.96px"
    },
    {
      "id": "a323-wide-row-s1p3-track-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.3,
      "part": "track",
      "property": "line-height",
      "v138": "23.4px",
      "kit": "24.96px"
    },
    {
      "id": "a323-wide-row-s2-root-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 2,
      "part": "root",
      "property": "line-height",
      "v138": "36px",
      "kit": "38.4px"
    },
    {
      "id": "a323-wide-row-s2-track-line-height",
      "ruling": "Analyst A323.1 (#754, class A131(a) / A313): permanent, wide-row state only. v1.38's sample box sets the line height, not the gauge",
      "cause": "v1.38's live sample box (.usage-spec) passes its 18 px line height down to the gauge; the kit keeps the 19.2 px it also has in the States cards. No text is drawn with it (0 changed pixels, run 51511792280).",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 2,
      "part": "track",
      "property": "line-height",
      "v138": "36px",
      "kit": "38.4px"
    },
    {
      "id": "a123-ahead-of-pace-s1p15-w1440-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.15,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 98.0625,
      "kit": 100.15625
    },
    {
      "id": "a123-ahead-of-pace-s1p15-w1280-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.15,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 98.0625,
      "kit": 100.15625
    },
    {
      "id": "a123-ahead-of-pace-s1p15-w1024-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.15,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 98.0625,
      "kit": 100.15625
    },
    {
      "id": "a123-ahead-of-pace-s1p15-w412-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.15,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 98.0625,
      "kit": 100.15625
    },
    {
      "id": "a123-ahead-of-pace-s1p3-w1440-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.3,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 105.09375,
      "kit": 109.296875
    },
    {
      "id": "a123-ahead-of-pace-s1p3-w1280-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.3,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 105.09375,
      "kit": 109.296875
    },
    {
      "id": "a123-ahead-of-pace-s1p3-w1024-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.3,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 105.09375,
      "kit": 109.296875
    },
    {
      "id": "a123-ahead-of-pace-s1p3-w412-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.3,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 105.09375,
      "kit": 109.296875
    },
    {
      "id": "a123-ahead-of-pace-s2-w412-root-height-touch",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 2,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 170,
      "kit": 184,
      "touch": true
    },
    {
      "id": "a123-ahead-of-pace-s2-w1280-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 2,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 170,
      "kit": 184,
      "touch": false
    },
    {
      "id": "a123-ahead-of-pace-s2-w1440-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 2,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 170,
      "kit": 184,
      "touch": false
    },
    {
      "id": "a123-ahead-of-pace-s2-w412-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 2,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 170,
      "kit": 212,
      "touch": false
    },
    {
      "id": "a123-ahead-of-pace-s2-w1024-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 2,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 170,
      "kit": 212,
      "touch": false
    },
    {
      "id": "a123-at-pace-s1p15-w1440-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.15,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-at-pace-s1p15-w1280-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.15,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-at-pace-s1p15-w1024-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.15,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-at-pace-s1p15-w412-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.15,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-at-pace-s1p3-w1440-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.3,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-at-pace-s1p3-w1280-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.3,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-at-pace-s1p3-w1024-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.3,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-at-pace-s1p3-w412-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.3,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-at-pace-s2-w412-root-height-touch",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 2,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 110,
      "touch": true
    },
    {
      "id": "a123-at-pace-s2-w1280-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 2,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 110,
      "touch": false
    },
    {
      "id": "a123-at-pace-s2-w1440-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 2,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 110,
      "touch": false
    },
    {
      "id": "a123-at-pace-s2-w412-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 2,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 138,
      "touch": false
    },
    {
      "id": "a123-at-pace-s2-w1024-root-height-fine",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 2,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 138,
      "touch": false
    },
    {
      "id": "a123-under-pace-s1p15-w1440-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.15,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-under-pace-s1p15-w1280-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.15,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-under-pace-s1p15-w1024-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.15,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-under-pace-s1p15-w412-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.15,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 69.65625,
      "kit": 71.75
    },
    {
      "id": "a123-under-pace-s1p3-w1440-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.3,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-under-pace-s1p3-w1280-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.3,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-under-pace-s1p3-w1024-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.3,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-under-pace-s1p3-w412-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.3,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 74.296875,
      "kit": 78.5
    },
    {
      "id": "a123-under-pace-s2-w1440-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 2,
      "width": 1440,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 110
    },
    {
      "id": "a123-under-pace-s2-w1280-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 2,
      "width": 1280,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 110
    },
    {
      "id": "a123-under-pace-s2-w1024-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 2,
      "width": 1024,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 110
    },
    {
      "id": "a123-under-pace-s2-w412-root-height",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 2,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 96,
      "kit": 110
    },
    {
      "id": "a123-ahead-of-pace-s1p15-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.15,
      "pixels": {
        "w1440-dpr1-s1.15": {
          "v138Size": "367x106",
          "kitSize": "367x108",
          "v138Sha256": "a8d7c0ee36c4c64ea33da76fb31d69d9a40bec639bfe4c5c678a8b6862b84843",
          "kitSha256": "3f9749e060992616191fd7a9d5b51df93f509dfe0d072e7f8b32785caa0b5455",
          "changed": 734
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "459x133",
          "kitSize": "459x135",
          "v138Sha256": "82f8962c588f4de6c93c848d2e2edded6c5faa3206654b7ae4fbd3e06c49ba50",
          "kitSha256": "f220c4839f26e5b1feb9b7ba827900aa8543dc19779e6b5a0d70e0cc67b8f946",
          "changed": 918
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "551x159",
          "kitSize": "551x162",
          "v138Sha256": "adfa64f060c9e9db2e830ad5a498a322bb86d61991b0e64d53595e5217b473ce",
          "kitSha256": "0b9cc750d2ddbd338748f2e98108382efaddc1b047b13681dd3ef7fb9d589756",
          "changed": 1653
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "734x212",
          "kitSize": "734x216",
          "v138Sha256": "f6330ae26db40851510a8b67cda70ba501886b8a1b92908caa829ef6dc15ee11",
          "kitSha256": "e0ef748c17603dcc76172cff78f77c99865d9387778d00532baca4f90756b679",
          "changed": 2936
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "367x106",
          "kitSize": "367x108",
          "v138Sha256": "a8d7c0ee36c4c64ea33da76fb31d69d9a40bec639bfe4c5c678a8b6862b84843",
          "kitSha256": "3f9749e060992616191fd7a9d5b51df93f509dfe0d072e7f8b32785caa0b5455",
          "changed": 734
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "459x133",
          "kitSize": "459x135",
          "v138Sha256": "82f8962c588f4de6c93c848d2e2edded6c5faa3206654b7ae4fbd3e06c49ba50",
          "kitSha256": "f220c4839f26e5b1feb9b7ba827900aa8543dc19779e6b5a0d70e0cc67b8f946",
          "changed": 918
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "551x159",
          "kitSize": "551x162",
          "v138Sha256": "adfa64f060c9e9db2e830ad5a498a322bb86d61991b0e64d53595e5217b473ce",
          "kitSha256": "0b9cc750d2ddbd338748f2e98108382efaddc1b047b13681dd3ef7fb9d589756",
          "changed": 1653
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "734x212",
          "kitSize": "734x216",
          "v138Sha256": "f6330ae26db40851510a8b67cda70ba501886b8a1b92908caa829ef6dc15ee11",
          "kitSha256": "e0ef748c17603dcc76172cff78f77c99865d9387778d00532baca4f90756b679",
          "changed": 2936
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "357x106",
          "kitSize": "357x108",
          "v138Sha256": "d409f0ecd3889116cc7d08e22a671807a2c96fb9ca464fbb4708c56721e9f62a",
          "kitSha256": "6a82b80321d41386cd62875f41a7397dd6c735bfdf566f11f146198f885e100e",
          "changed": 714
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "446x133",
          "kitSize": "446x135",
          "v138Sha256": "4296ae731728eea53bc134c5d9aad39187a6dacf0c91467c0d9d8cade2ed042a",
          "kitSha256": "da61eedb61d026e60623ab1e4d1c8d46142a4e333b2f7497b7ab174f51587230",
          "changed": 892
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "536x159",
          "kitSize": "536x162",
          "v138Sha256": "0c18ecd7d1c2071ffe36ebbd00b2e843063a9eb8a64da902662459b6cb29514e",
          "kitSha256": "b71b3aeb5448947244540d59f07a0f6d5175dc900fd0a571e8470ee06b1652fc",
          "changed": 1608
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "714x212",
          "kitSize": "714x216",
          "v138Sha256": "23209daf0987519f9c43040e6fd7215eb541ae3fc0e2be22e77c00220978f104",
          "kitSha256": "77ac78a10bb2f7f4cbdc051cb9d13b57292f569694269786c3732b95058c73a5",
          "changed": 2856
        },
        "w412-dpr1-s1.15": {
          "v138Size": "366x106",
          "kitSize": "366x108",
          "v138Sha256": "5fdf35634b3994d463066c0fdcb26358a2175cc01fc9b9378d6cd1ea18452785",
          "kitSha256": "7c9823f2f7031448c63cc529774a9cbf1da87cb3a5ae993fecf8e63c75c63182",
          "changed": 732
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "458x133",
          "kitSize": "458x135",
          "v138Sha256": "4c9dc2336ef4877ecaaff4b5822103e89831650def8c648086eb40d2dc68bf72",
          "kitSha256": "2e97d9115d7e6f456aaad31e788ea6323cc00db1078316d6485e76e98f98d023",
          "changed": 916
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "549x159",
          "kitSize": "549x162",
          "v138Sha256": "bc658bfc15a1639f9fe4def9b60dde60f49ea7afaeaca0cd630effc451596456",
          "kitSha256": "56e251c262a08be3c5895b19602278fa823992fb4c756aa1297a4f54ffa31443",
          "changed": 1647
        },
        "w412-dpr2-s1.15": {
          "v138Size": "732x212",
          "kitSize": "732x216",
          "v138Sha256": "1fe02ad858c40f527e64d567799107ce9ff583f911ece95ba77edf4328c74f4b",
          "kitSha256": "36be80ab7579bbfb68231afba3e921c8b213178ea07af53e8d5a6a687d8f1652",
          "changed": 2928
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x106",
          "kitSize": "370x108",
          "v138Sha256": "ec3a6741e088a6ceb532ca5fd0e0d47a975526e4091a009e6b6979f3587acfe2",
          "kitSha256": "e9015742e07dc41c45578972688198532054fba9dda080df93fbe351f0c83255",
          "changed": 740
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x133",
          "kitSize": "463x135",
          "v138Sha256": "c0852b2e09583371fe0aeda8a5c0104deb7476378a807ea11f32ef03dad138a5",
          "kitSha256": "1f4d6d8c95d0ed43655d9e71f3f1b5c8f106d0bcf6fd4066b2a103b9e7a332f0",
          "changed": 926
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x159",
          "kitSize": "555x162",
          "v138Sha256": "368364721fdab16767c92a117133141111fe66b4f850471c94f29b259298fa2c",
          "kitSha256": "092f887175e69eafae93958a90149f90fa7d7de78e850116d4a7a49709cbe111",
          "changed": 1665
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x212",
          "kitSize": "740x216",
          "v138Sha256": "b84fd9caf50c733862806ea274ea0be4a48fe0579aa933c3fe80d93a3da353fd",
          "kitSha256": "9092f93dcbd83398af208b31a170e9e95228c41bafaec9980905a2b475d45459",
          "changed": 2960
        }
      }
    },
    {
      "id": "a123-ahead-of-pace-s1p3-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 1.3,
      "pixels": {
        "w1440-dpr1-s1.3": {
          "v138Size": "367x113",
          "kitSize": "367x117",
          "v138Sha256": "de78b8e09a8ec67d8e2a00339b41c0ed6ca47551799659d5f2df7b4bd0067bff",
          "kitSha256": "3d3af4a37d45391ef87d66fe85ab696f9fd25c20e198dfc7925ff856d74d3e5b",
          "changed": 1468
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "459x141",
          "kitSize": "459x146",
          "v138Sha256": "055e393aa945cd8a5eea1ea312e299c30604368a4d7b59cacf407a9746e2af10",
          "kitSha256": "0b6e2baca76598d9a13a1249466906c7bcf94ac88b47be1751f5a4b986af9bad",
          "changed": 2295
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "551x170",
          "kitSize": "551x176",
          "v138Sha256": "11afd581d8e5b36e9dd38e210f3737f2f9431bcfd753bc5fe95b574ad7b3cd51",
          "kitSha256": "7f00d1cd57953738f2ccf61158a303267ba47cd6ab6d45e9619fa6f1731fc1e2",
          "changed": 3306
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "734x226",
          "kitSize": "734x234",
          "v138Sha256": "bfd8942462e3ce06ae013c12708b3349e5abd2ce612ca82f24da546c47310068",
          "kitSha256": "62263f4bc03661fdda51ceeff00a025d545ec05a972cbe2c07b8aba2b381c04e",
          "changed": 5872
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "367x113",
          "kitSize": "367x117",
          "v138Sha256": "de78b8e09a8ec67d8e2a00339b41c0ed6ca47551799659d5f2df7b4bd0067bff",
          "kitSha256": "3d3af4a37d45391ef87d66fe85ab696f9fd25c20e198dfc7925ff856d74d3e5b",
          "changed": 1468
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "459x141",
          "kitSize": "459x146",
          "v138Sha256": "055e393aa945cd8a5eea1ea312e299c30604368a4d7b59cacf407a9746e2af10",
          "kitSha256": "0b6e2baca76598d9a13a1249466906c7bcf94ac88b47be1751f5a4b986af9bad",
          "changed": 2295
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "551x170",
          "kitSize": "551x176",
          "v138Sha256": "11afd581d8e5b36e9dd38e210f3737f2f9431bcfd753bc5fe95b574ad7b3cd51",
          "kitSha256": "7f00d1cd57953738f2ccf61158a303267ba47cd6ab6d45e9619fa6f1731fc1e2",
          "changed": 3306
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "734x226",
          "kitSize": "734x234",
          "v138Sha256": "bfd8942462e3ce06ae013c12708b3349e5abd2ce612ca82f24da546c47310068",
          "kitSha256": "62263f4bc03661fdda51ceeff00a025d545ec05a972cbe2c07b8aba2b381c04e",
          "changed": 5872
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "357x113",
          "kitSize": "357x117",
          "v138Sha256": "936672ff14cc0805756964c7405ff95c14a6901e340ab4f6d7df92f8869721aa",
          "kitSha256": "5ff5d6493f20b4a87a940a7da6f7af9ed52480951de3499af21b534e3d84d9a0",
          "changed": 1428
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "446x141",
          "kitSize": "446x146",
          "v138Sha256": "494cdca9cd4758d600d860a311ec6fe40f6da36f7786f957decc355707e38980",
          "kitSha256": "d25ec4b3e64b44afb977deb892a3c6dfafd29fdbb33c0cddbe7398f5af30ecbf",
          "changed": 2230
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "536x170",
          "kitSize": "536x176",
          "v138Sha256": "e099d4f94c0131aee94941465e689788586a9671e9be4a98b067f655c4549be8",
          "kitSha256": "2e88b4ed54825ee0445801594f02411f0d82c923ba6fb68e61efd81a70d22444",
          "changed": 3216
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "714x226",
          "kitSize": "714x234",
          "v138Sha256": "ea399cc0f40d2fccbcf5358c90d5c36ca9332b950343448bd0fa58dfefa71ac0",
          "kitSha256": "b56ef54d829fd54c2ccf17ff8fd5c9d2a34e638c5223504d65178371c03d8f29",
          "changed": 5712
        },
        "w412-dpr1-s1.3": {
          "v138Size": "366x113",
          "kitSize": "366x117",
          "v138Sha256": "33334338904b6a294ba6d448471c4a4a34d824a583fc5434fd04a815fc8575d8",
          "kitSha256": "4978aaaaa152879972e9f4086909393cf8ce15205af9ca7b12472bd7e45c0ecd",
          "changed": 1464
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "458x141",
          "kitSize": "458x146",
          "v138Sha256": "0ba568bc51b0f1c6fe90cf554dd398b15d20c1bde21182b3e383b745a88ed4be",
          "kitSha256": "8ba8ccfc8a08817e1994a879e5bee5de3f64594a29293831cb656900b2504093",
          "changed": 2290
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "549x170",
          "kitSize": "549x176",
          "v138Sha256": "4c2dc55339d2ca18e973c7030d70bb14aa84eaffc0877ae59db70132ca876e3a",
          "kitSha256": "a1b72da81d90eab09b7e5ffc84183948e47a71a5b37b791625e65fcdd9f2952d",
          "changed": 3294
        },
        "w412-dpr2-s1.3": {
          "v138Size": "732x226",
          "kitSize": "732x234",
          "v138Sha256": "1b71b517ab08a40b2ef374f252a4f8fa7ae1a74b7738b8c9f0211320db318657",
          "kitSha256": "bc7724b778abf7ae2661cabdad21dcd9bcec3bdf9e47be47efd0dca62bbe7e0d",
          "changed": 5856
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x113",
          "kitSize": "370x117",
          "v138Sha256": "bf4a63756fc9b80e33ec3ca04f1d2378dd6a80b2d615323e031a9b9c14e86a99",
          "kitSha256": "323a55dda7c841724f1ad4ebe91341236c3567aefda446f6912569fd76ef45d9",
          "changed": 1480
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x141",
          "kitSize": "463x146",
          "v138Sha256": "93ed9f80af29e86d4920010289b57d68c46cc1c8408b4ed77a9bbe0e493709ee",
          "kitSha256": "6dbd715e856b2d508fba43ed8b7389584c71f476c7b0f9b47c8ae52143e9780b",
          "changed": 2315
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x170",
          "kitSize": "555x176",
          "v138Sha256": "efd7adca6e40cc1335aa0303f8d11c4101d23ee2707998891833b63865f8a609",
          "kitSha256": "622b031eab5d01c9aa9dc8b7eed473c2653ca8618e9eecd54ad7e734ad0bc6ca",
          "changed": 3330
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x226",
          "kitSize": "740x234",
          "v138Sha256": "217c50c86b4a639a6348f33b4e5e5b0fdb53a3a0c8c2f27f1f397567d5967c84",
          "kitSha256": "66c5d36de9b7f6c7f65dc9cbba90f9fa27f178186372260ce98ae729128610be",
          "changed": 5920
        }
      }
    },
    {
      "id": "a123-ahead-of-pace-s2-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "ahead-of-pace",
      "scale": 2,
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "367x178",
          "kitSize": "367x192",
          "v138Sha256": "5561adc5e274f1ff5c3cfaf9b9df9115aa12b7b71381304f26c36e762bc93378",
          "kitSha256": "c027efe1aaba4a63e92a3503389deb8cb5ef51035ff8b87b1b3a522bf593f05b",
          "changed": 5138
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "459x223",
          "kitSize": "459x240",
          "v138Sha256": "a21d447faffc9f69129b4877cd51a3003e0da448c0927fc4804fbd37dce32cd9",
          "kitSha256": "f15f21de09ea166790ca995264c1f6c4935dd70479c291511a7065c8b16b306e",
          "changed": 7803
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "551x267",
          "kitSize": "551x288",
          "v138Sha256": "ce00530e7ca46f10b49d61ee0646dc7f3058a30523aaad2ad9d4c5fbb5285e58",
          "kitSha256": "4d58870379a0a0abe0bd6ea53180d11d46082be92891bb93e9b34d856b59a011",
          "changed": 11571
        },
        "w1440-dpr2-s2": {
          "v138Size": "734x356",
          "kitSize": "734x384",
          "v138Sha256": "ca6f76e43757acc4be0e0cf12a6047fbca5865c67e74b229ad25c09d96804539",
          "kitSha256": "e818079768d10ac548e0f0ea2cee2313dc309b9cc1262f4d0754bb06631583b1",
          "changed": 20552
        },
        "w1280-dpr1-s2": {
          "v138Size": "367x178",
          "kitSize": "367x192",
          "v138Sha256": "5561adc5e274f1ff5c3cfaf9b9df9115aa12b7b71381304f26c36e762bc93378",
          "kitSha256": "c027efe1aaba4a63e92a3503389deb8cb5ef51035ff8b87b1b3a522bf593f05b",
          "changed": 5138
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "459x223",
          "kitSize": "459x240",
          "v138Sha256": "a21d447faffc9f69129b4877cd51a3003e0da448c0927fc4804fbd37dce32cd9",
          "kitSha256": "f15f21de09ea166790ca995264c1f6c4935dd70479c291511a7065c8b16b306e",
          "changed": 7803
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "551x267",
          "kitSize": "551x288",
          "v138Sha256": "ce00530e7ca46f10b49d61ee0646dc7f3058a30523aaad2ad9d4c5fbb5285e58",
          "kitSha256": "4d58870379a0a0abe0bd6ea53180d11d46082be92891bb93e9b34d856b59a011",
          "changed": 11571
        },
        "w1280-dpr2-s2": {
          "v138Size": "734x356",
          "kitSize": "734x384",
          "v138Sha256": "ca6f76e43757acc4be0e0cf12a6047fbca5865c67e74b229ad25c09d96804539",
          "kitSha256": "e818079768d10ac548e0f0ea2cee2313dc309b9cc1262f4d0754bb06631583b1",
          "changed": 20552
        },
        "w1024-dpr1-s2": {
          "v138Size": "357x178",
          "kitSize": "357x220",
          "v138Sha256": "88877487ecae6e66bc53730b176fa8665741034011f0efb8aac9aee6b2d46704",
          "kitSha256": "89592073c67962671123f3000276e3796b51a703c3e2162d6111a33d27be2a7b",
          "changed": 16152
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "446x223",
          "kitSize": "446x275",
          "v138Sha256": "eb5c04f79ad94585be75b36326e4374d4a8346deb612554f6bb416a2583cb2f1",
          "kitSha256": "156f5520c368cbbe07da868a66c09dfd3def0d4dfee30f773b6f096f145e5122",
          "changed": 25109
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "536x267",
          "kitSize": "536x330",
          "v138Sha256": "403e24f9333fd32853246700427dc6439eef1b5d6abcb7b0af9004d437461cb7",
          "kitSha256": "d9600df85a8ae03949fabcec30c6df195ad82c86c7386ef4a940fa68fd614bac",
          "changed": 36257
        },
        "w1024-dpr2-s2": {
          "v138Size": "714x356",
          "kitSize": "714x440",
          "v138Sha256": "52c4a9924f386afe464fe309c5aed1e103c000bf104a01a20df1c98ac1b78ba8",
          "kitSha256": "4795d34bc5205fcd276f1353aaf2ac765a10665c00f95622a7966dbf55feced4",
          "changed": 63752
        },
        "w412-dpr1-s2": {
          "v138Size": "366x178",
          "kitSize": "366x220",
          "v138Sha256": "17022bb267193c3c7052cbaf41b06d04a3674caad88f1877ad51abf1d8ac0d2c",
          "kitSha256": "6d3468629192f139587e9c7d01e391a63d9e5fc0962a636efd2c37c9a8d2fe8a",
          "changed": 16530
        },
        "w412-dpr1.25-s2": {
          "v138Size": "458x223",
          "kitSize": "458x275",
          "v138Sha256": "c88d731998525bdf016c3c28dac1e8cf0521382f4fc85c8d803868297bb04422",
          "kitSha256": "20cdaa54ffea73e0bf48e3a538887064939920ec429654b7b9b8cc0d22da9c91",
          "changed": 25733
        },
        "w412-dpr1.5-s2": {
          "v138Size": "549x267",
          "kitSize": "549x330",
          "v138Sha256": "cc420c8799c9b22bd2e06806ffe6ee31225615cc1401670f003ac581952d7d05",
          "kitSha256": "d74ead17e47d4797d1c82d8abb386dc0c8ae2b6e2a4349a1efb40b211000e5fd",
          "changed": 36951
        },
        "w412-dpr2-s2": {
          "v138Size": "732x356",
          "kitSize": "732x440",
          "v138Sha256": "fc45bb80870f79213ee41373ca10e9974b4b95cff596d39b036014799b8c6d0b",
          "kitSha256": "0749e96684cce1f5f48da754e6126f7a45c62e827c81e0db287da8fc1c729da7",
          "changed": 65412
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x178",
          "kitSize": "370x192",
          "v138Sha256": "ac9050f4f81e83d8b16f1b8847ba8e8be1442913dac724cb2adb443197650b15",
          "kitSha256": "d1f7d867c6e8dad72ee505c9876aa3d8016d11050880805634c64537c19b6a3c",
          "changed": 5180
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x223",
          "kitSize": "463x240",
          "v138Sha256": "ab63e8b46cd54ab31530742cfda10e25b68f2927e16a57579f84347cb6afbe89",
          "kitSha256": "418df5914deac6744228042378082f764d2bba0354624419f33ee3ac8c6851df",
          "changed": 7871
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x267",
          "kitSize": "555x288",
          "v138Sha256": "3bfba64ac55775f1fab612d3299998cdfe919d17c8f3692926aca9cb8bc36e28",
          "kitSha256": "7795fff052c457f584d842676c889d8aa9dba5fee630d769415af6eefdc10348",
          "changed": 11655
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x356",
          "kitSize": "740x384",
          "v138Sha256": "cf47929a17998eb56008bdae8157b2df5567b64880621b69b27406ed4a1faa7b",
          "kitSha256": "9a9c3e0bb2dc3046f76355f0dd6d1e44c03832f6a009c9af78e895127182450b",
          "changed": 20720
        }
      }
    },
    {
      "id": "a123-at-pace-s1p15-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.15,
      "pixels": {
        "w1440-dpr1-s1.15": {
          "v138Size": "367x77",
          "kitSize": "367x79",
          "v138Sha256": "c6734c87813fd129b303fbec68c3e199797005489ff77003f29964b8676e3ede",
          "kitSha256": "68cdc7db2a135a2b88f092cd12c9a35f6221594f5e3de6b36dfd4ced81c74d4f",
          "changed": 734
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "459x96",
          "kitSize": "459x99",
          "v138Sha256": "1d3b330aa3c88c1e42981157e8c71d400461f9df7348a9329a85a2b0d4ccaf73",
          "kitSha256": "6eec9c62e1e20e48c6734400f245bdac823fdf85d84e6a4c8b29936687377c4e",
          "changed": 1377
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "551x116",
          "kitSize": "551x119",
          "v138Sha256": "39a37369d03eeea645a80a651e21adbea3352f1ba2983c8269e541e52eb324b4",
          "kitSha256": "87b76a555ea25eee82f3215b124b89634cc3b1cc18d70437e9b29b0ff5f4de0d",
          "changed": 1653
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "734x154",
          "kitSize": "734x158",
          "v138Sha256": "6c7222cf72f70776d2ed0589abb93138dee1213b23f44b8b20a75db63e62b182",
          "kitSha256": "5c6444b833d175a19b5380913dd188ef05a6cc2817f50ef38ae5f3b85ea8c756",
          "changed": 2936
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "367x77",
          "kitSize": "367x79",
          "v138Sha256": "c6734c87813fd129b303fbec68c3e199797005489ff77003f29964b8676e3ede",
          "kitSha256": "68cdc7db2a135a2b88f092cd12c9a35f6221594f5e3de6b36dfd4ced81c74d4f",
          "changed": 734
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "459x96",
          "kitSize": "459x99",
          "v138Sha256": "1d3b330aa3c88c1e42981157e8c71d400461f9df7348a9329a85a2b0d4ccaf73",
          "kitSha256": "6eec9c62e1e20e48c6734400f245bdac823fdf85d84e6a4c8b29936687377c4e",
          "changed": 1377
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "551x116",
          "kitSize": "551x119",
          "v138Sha256": "39a37369d03eeea645a80a651e21adbea3352f1ba2983c8269e541e52eb324b4",
          "kitSha256": "87b76a555ea25eee82f3215b124b89634cc3b1cc18d70437e9b29b0ff5f4de0d",
          "changed": 1653
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "734x154",
          "kitSize": "734x158",
          "v138Sha256": "6c7222cf72f70776d2ed0589abb93138dee1213b23f44b8b20a75db63e62b182",
          "kitSha256": "5c6444b833d175a19b5380913dd188ef05a6cc2817f50ef38ae5f3b85ea8c756",
          "changed": 2936
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "357x77",
          "kitSize": "357x79",
          "v138Sha256": "80016ff2a6961d9d0a36f3fbd1334e1458bf06f6f0b88c7b356de827993be8ff",
          "kitSha256": "2a00e2ec915fa1185b27e7c3e16bc39284d696ca3abaef2bb8e5c9c9595c7ea7",
          "changed": 714
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "446x96",
          "kitSize": "446x99",
          "v138Sha256": "f10344705632a41c054ac86b6bd61adb6ee6de53dd2f74d1a34ad5d8483d6d2a",
          "kitSha256": "9dd5431fbae891239f5bba985230e8a2746a3190cb0e4deb25b76e7e826788ce",
          "changed": 1338
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "536x116",
          "kitSize": "536x119",
          "v138Sha256": "9ae4548c3bd7d6318ac989dc1a9840b16e3277fa31c5d609deb579c079030e35",
          "kitSha256": "816ec4dd172a11c5471a4fff24f39ca7ce076bb902417a12df7f841994655f5b",
          "changed": 1608
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "714x154",
          "kitSize": "714x158",
          "v138Sha256": "29602df0a81cc9043a2babb45ce6da58f81566c2aa43d157b84d476757385cf7",
          "kitSha256": "b3d6949fd9410db707f2060dca9f0216bc21088ebe9990e6f6aa236095cfa2c7",
          "changed": 2856
        },
        "w412-dpr1-s1.15": {
          "v138Size": "366x77",
          "kitSize": "366x79",
          "v138Sha256": "ec2910f724f739db7e1b5b55f09dd8e104f16c332b27f28abd60ab0357581bcd",
          "kitSha256": "6c9ecc28cc183b6e9b6597ba5d3b00e543f91268ae1d47c177350e46d24ff9b9",
          "changed": 732
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "458x96",
          "kitSize": "458x99",
          "v138Sha256": "275c9468530fe3b5b74bdcb9d5d0ee8fbc96b0cea17b78f5b9bb99fd175a4ce7",
          "kitSha256": "b518faefb0438bab646cb0ce2fe6ea25fd0e47ead397f9fb59f536439ae229fc",
          "changed": 1374
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "549x116",
          "kitSize": "549x119",
          "v138Sha256": "efdcff52d4405f6e8bd969f2c6fc561e38b790a8afbbea1946bb7429ad7dc96a",
          "kitSha256": "31e37e93f050b03d62f261e964b223d5ebd7d243c19e0d2be6281103cd9427c5",
          "changed": 1647
        },
        "w412-dpr2-s1.15": {
          "v138Size": "732x154",
          "kitSize": "732x158",
          "v138Sha256": "3e3fbbaa48f344f4cd0904c69f4a2e6099bdec920f248e07156893ffc5aca1ca",
          "kitSha256": "afbe76142d89a46323c41b2816589e99b7fac6dd57b1fe304e5cad1449460009",
          "changed": 2928
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x77",
          "kitSize": "370x79",
          "v138Sha256": "8a306a0851cde618966a6d0211af7d286db53907018d145dac5c582f687bf316",
          "kitSha256": "e2b1d17b358d75c0c889592c1a6cfab90f0d730e019b9c4c4d282a6022c43dcd",
          "changed": 740
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x96",
          "kitSize": "463x99",
          "v138Sha256": "58f38a722d5b84b8d6799ba87a226bdc1704b037d50061b8ec4b741d87b62e08",
          "kitSha256": "2b86197c32f06d689f479f7606fe5dce90c4cf74e5afae3ef4e01dc29e1acb06",
          "changed": 1389
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x116",
          "kitSize": "555x119",
          "v138Sha256": "5508f33dcb974720c333024db7323df0fce068fa64c5c28e4c27778f9209bd77",
          "kitSha256": "cbd8b8fe04eaaf5c097524738812853dbdbc283e4614eee20fa32f7d998f4412",
          "changed": 1665
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x154",
          "kitSize": "740x158",
          "v138Sha256": "d705967326ec245ec22550dc6ae33e292f77c5469eed4d73624715fd0ff777f0",
          "kitSha256": "9318ca00a89a6a9b731f664b02b5a6a23023db3e31aff10dd64f00f2cb3da6ef",
          "changed": 2960
        }
      }
    },
    {
      "id": "a123-at-pace-s1p3-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 1.3,
      "pixels": {
        "w1440-dpr1-s1.3": {
          "v138Size": "367x82",
          "kitSize": "367x86",
          "v138Sha256": "97530bfe944599750ac488e2ae74e511c4fdf7dd35b862f1cec11710cd783b6d",
          "kitSha256": "b85d3604319dfb44b3d6daf2750bacd7a434aa3859ec820143679998b5fe6a80",
          "changed": 1468
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "459x103",
          "kitSize": "459x108",
          "v138Sha256": "d4510595e47bb1aec0e2d433ad8b81d07b4427bf58ac28f47f85bf7ed86c2cd5",
          "kitSha256": "faf4ab5806bdfbd457b00e5774ec995d5b2c649144199d9ad6e030d83f84c5d2",
          "changed": 2295
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "551x123",
          "kitSize": "551x129",
          "v138Sha256": "5ee7bca0aafa13496a4b755c92e5c29b4a42dc0e548b1ea95f1e8ade376a56e4",
          "kitSha256": "4e15a84ae09fc1eb373a396d7afa6d1c061657edae2930c1ea151310848f67a2",
          "changed": 3306
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "734x164",
          "kitSize": "734x172",
          "v138Sha256": "ce14d983034780bab49dbdf11a43088b5a973f8d49510b4f42eb2833ce017c9d",
          "kitSha256": "bedbf3b20831dd5976b928e3c06f533efb321e1e0a2b6844c42324dce33324b0",
          "changed": 5872
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "367x82",
          "kitSize": "367x86",
          "v138Sha256": "97530bfe944599750ac488e2ae74e511c4fdf7dd35b862f1cec11710cd783b6d",
          "kitSha256": "b85d3604319dfb44b3d6daf2750bacd7a434aa3859ec820143679998b5fe6a80",
          "changed": 1468
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "459x103",
          "kitSize": "459x108",
          "v138Sha256": "d4510595e47bb1aec0e2d433ad8b81d07b4427bf58ac28f47f85bf7ed86c2cd5",
          "kitSha256": "faf4ab5806bdfbd457b00e5774ec995d5b2c649144199d9ad6e030d83f84c5d2",
          "changed": 2295
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "551x123",
          "kitSize": "551x129",
          "v138Sha256": "5ee7bca0aafa13496a4b755c92e5c29b4a42dc0e548b1ea95f1e8ade376a56e4",
          "kitSha256": "4e15a84ae09fc1eb373a396d7afa6d1c061657edae2930c1ea151310848f67a2",
          "changed": 3306
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "734x164",
          "kitSize": "734x172",
          "v138Sha256": "ce14d983034780bab49dbdf11a43088b5a973f8d49510b4f42eb2833ce017c9d",
          "kitSha256": "bedbf3b20831dd5976b928e3c06f533efb321e1e0a2b6844c42324dce33324b0",
          "changed": 5872
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "357x82",
          "kitSize": "357x86",
          "v138Sha256": "5d200af1a2d1937e9ef99a5e93a09ef144bb72e4139509b147a299a73a4b3dff",
          "kitSha256": "3463f7a3abd2300c60137a7f761d0e4c0d739c58f5e67ce0539fadf4e6962f01",
          "changed": 1428
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "446x103",
          "kitSize": "446x108",
          "v138Sha256": "453e0b4a818dd4692974da58e1770eba5ff8f4f31afb3983ce87e34993646e38",
          "kitSha256": "95a5a7b8ad027a31956d8f8294baef7d7dbeb64a5c00529f9e7c9afc1c20dc54",
          "changed": 2230
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "536x123",
          "kitSize": "536x129",
          "v138Sha256": "6ebae4e159f9aae53c2472d905bf02185061b2aadc317159b68f5ea360a137a1",
          "kitSha256": "cb944471c4b7c41fe0162cafe75114375668d58879d4bce21526336160ca7967",
          "changed": 3216
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "714x164",
          "kitSize": "714x172",
          "v138Sha256": "30381aaaf264f97e8c241a33b40a6d33973a996d2a749bcfe7d21dab24065d04",
          "kitSha256": "009756046d13ee43b2e6914e8de51829f3b0b84d3a209ac7c81cfc2b4484c4f6",
          "changed": 5712
        },
        "w412-dpr1-s1.3": {
          "v138Size": "366x82",
          "kitSize": "366x86",
          "v138Sha256": "5b232edb2dc8beea6eb7cb1c75120eced5aac995bab2e1fb785036be6c07fa85",
          "kitSha256": "0e19965889a813ae82da58f383abc774f1d50426b8a7df44b84c4c873235c83e",
          "changed": 1464
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "458x103",
          "kitSize": "458x108",
          "v138Sha256": "77bc362c2ea2df1de1a2e976acfa4d2380d3183e19fdf3141a618de376301485",
          "kitSha256": "7dceaf941fa2db859e8fcdb7d5a85bffb4d98da438c8cb03bce2ce81c8d73b9e",
          "changed": 2290
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "549x123",
          "kitSize": "549x129",
          "v138Sha256": "c8d8faa161ffd2ba345085f5ba98ce7926413ab5dca8c230f5bbf2656d9d49ec",
          "kitSha256": "30c767c0cafef891d829af531b8ed0c5b879fdb1f4e45d166c8221e6d88d7d27",
          "changed": 3294
        },
        "w412-dpr2-s1.3": {
          "v138Size": "732x164",
          "kitSize": "732x172",
          "v138Sha256": "23732ba55496c85edc6cd43b776ee21964bfd6024f507ba934d6c43d9ef75cad",
          "kitSha256": "26fb37437016cb25a154454e9b6dab3bddb556ff9a2b51e10a592bfa5016ffb2",
          "changed": 5856
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x82",
          "kitSize": "370x86",
          "v138Sha256": "b888e1110c592cdc6f6d92ca911cab4f9e6f7f13a464332d448445aba8d5fadb",
          "kitSha256": "3e6bbdefd1ea5ff46bdacdf74ffa07604f98c802d6064843e6c2526cd701fa29",
          "changed": 1480
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x103",
          "kitSize": "463x108",
          "v138Sha256": "76473608e60f8570d816e3705e6962107b31d8267818df4662c5d8d6896b92b1",
          "kitSha256": "1651b38abc0319143c3f509234480938bc747643c131fef4f308b1336c50d555",
          "changed": 2315
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x123",
          "kitSize": "555x129",
          "v138Sha256": "476631dbbdbb0c4d4f73a482aae8f24e09be2d7baea9edd1c27db53d87a965e0",
          "kitSha256": "c4dfb444000ab0cc4da131651496b4240914e46cefb69ad5d4ba79234194b391",
          "changed": 3330
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x164",
          "kitSize": "740x172",
          "v138Sha256": "89786fd1a11099af8f71c1be7a3385649b4f1cc3a247239fe4da08337ead8387",
          "kitSha256": "46d723448a7f328b3978e64b623b0ddbb79757b5d4a7e52a74108b811a9dae88",
          "changed": 5920
        }
      }
    },
    {
      "id": "a123-at-pace-s2-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "at-pace",
      "scale": 2,
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "367x104",
          "kitSize": "367x118",
          "v138Sha256": "d774f60220f5beb0590ab76ccdf4d693cce8536dda9b632adea6d2620626f541",
          "kitSha256": "b93673be6d4747bca5763d260b01a1631df689cb4a8dacac791006da126e3359",
          "changed": 5138
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "459x130",
          "kitSize": "459x148",
          "v138Sha256": "12f7425fbc8e1bb0ff4c8d52b28a0d912032bb4fdd450849469caaaeabfe7ee8",
          "kitSha256": "00d54c7a3fc7e0447a59339f2f696f4b949984d56869d692a6abaf61f3938121",
          "changed": 8262
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "551x156",
          "kitSize": "551x177",
          "v138Sha256": "a54c474fea191d980ffeaa70b25540051cf1527e0039f70c16b8078eda74678a",
          "kitSha256": "040b1f4596fa6f3628ca59cdd6493202ace28212843edc2335fa135db3a21942",
          "changed": 11571
        },
        "w1440-dpr2-s2": {
          "v138Size": "734x208",
          "kitSize": "734x236",
          "v138Sha256": "56a8843d3fc10b7ce285b67bfbbfb8fcefe6d5fe5307d1b914e9c020f0deea0f",
          "kitSha256": "ddbc2eae268d9648328b2dc387e5e850fe7ccd3daa321f7ec75afc53f67382e5",
          "changed": 20552
        },
        "w1280-dpr1-s2": {
          "v138Size": "367x104",
          "kitSize": "367x118",
          "v138Sha256": "d774f60220f5beb0590ab76ccdf4d693cce8536dda9b632adea6d2620626f541",
          "kitSha256": "b93673be6d4747bca5763d260b01a1631df689cb4a8dacac791006da126e3359",
          "changed": 5138
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "459x130",
          "kitSize": "459x148",
          "v138Sha256": "12f7425fbc8e1bb0ff4c8d52b28a0d912032bb4fdd450849469caaaeabfe7ee8",
          "kitSha256": "00d54c7a3fc7e0447a59339f2f696f4b949984d56869d692a6abaf61f3938121",
          "changed": 8262
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "551x156",
          "kitSize": "551x177",
          "v138Sha256": "a54c474fea191d980ffeaa70b25540051cf1527e0039f70c16b8078eda74678a",
          "kitSha256": "040b1f4596fa6f3628ca59cdd6493202ace28212843edc2335fa135db3a21942",
          "changed": 11571
        },
        "w1280-dpr2-s2": {
          "v138Size": "734x208",
          "kitSize": "734x236",
          "v138Sha256": "56a8843d3fc10b7ce285b67bfbbfb8fcefe6d5fe5307d1b914e9c020f0deea0f",
          "kitSha256": "ddbc2eae268d9648328b2dc387e5e850fe7ccd3daa321f7ec75afc53f67382e5",
          "changed": 20552
        },
        "w1024-dpr1-s2": {
          "v138Size": "357x104",
          "kitSize": "357x146",
          "v138Sha256": "a316932c8f18a15cfc7946535ea00c16ff234fdae8d05830045c652e18ff1c16",
          "kitSha256": "907eff690c8126fb0ef8c676b3402b552faeb7247174945d31c528223184cd69",
          "changed": 16152
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "446x130",
          "kitSize": "446x183",
          "v138Sha256": "998dd3fcbc8a10cb25811592a5b086ac17292c933f03bb5bdd100b0b3180a1f9",
          "kitSha256": "d3396fc113bba736b4c13d42ebe04017be07342ce0b18af8f489efef27d0a59d",
          "changed": 25439
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "536x156",
          "kitSize": "536x219",
          "v138Sha256": "f1b307f0bf86d83c54eeda7cac9e0c1c4cca55f78f71505e87a35fbce48062ff",
          "kitSha256": "6a5da0591a17ed00015e23e3fc2c626c6b274b8a89c942ffe189bed417b2c332",
          "changed": 36257
        },
        "w1024-dpr2-s2": {
          "v138Size": "714x208",
          "kitSize": "714x292",
          "v138Sha256": "c7152459447fff9f9524bccf86f6e66c1388301130f0bce6a3bf94bafba962a2",
          "kitSha256": "81753d6888e369166040286e9e0ae6c2a31f43bf029cbdddef91516a6843bc58",
          "changed": 63752
        },
        "w412-dpr1-s2": {
          "v138Size": "366x104",
          "kitSize": "366x146",
          "v138Sha256": "3fc1c699e23560952a674ee828da963d9d1a7d070936e66624d9dc948c14f057",
          "kitSha256": "121523b31bec9f21ff0e44f30baf1da4496aa52816a8d826ea7fba46af7ee5fa",
          "changed": 16530
        },
        "w412-dpr1.25-s2": {
          "v138Size": "458x130",
          "kitSize": "458x183",
          "v138Sha256": "d2cdbfc9afbd3dd9a24cc8cfec986923017ab4f2152641be7824ff7ccb832354",
          "kitSha256": "8f998e9439193b975ac2ab718372f1a74c3e8ff6729241dcf637ec67d8043d77",
          "changed": 26075
        },
        "w412-dpr1.5-s2": {
          "v138Size": "549x156",
          "kitSize": "549x219",
          "v138Sha256": "489d784a63dab8ab827c708f3942163e47ea491d1a265798f6d7ecfacbe34db9",
          "kitSha256": "8324182cdd7d27cc2a1b585b3b736a1bd1006a5a1f18697810a73b50d87a13ec",
          "changed": 36951
        },
        "w412-dpr2-s2": {
          "v138Size": "732x208",
          "kitSize": "732x292",
          "v138Sha256": "53dc6f63b15f7dc04b39be6e22c462b8d17fb60ce5e0713d4243000c6082592f",
          "kitSha256": "929a66435f9592962fe252690e2cada497cf8af9f326f7b2a80b0002c004e3a2",
          "changed": 65412
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x104",
          "kitSize": "370x118",
          "v138Sha256": "ddb9e844d60f5fec53f362176c147ff84647c093c35ec495b1cfb79fb8155b01",
          "kitSha256": "e7c640d386b0913a037c01febc275afef1f8bf9d223bd2f0574cb2dd93c9c18c",
          "changed": 5180
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x130",
          "kitSize": "463x148",
          "v138Sha256": "3ca47dbb0e1548c81710376da1ce21f84f60b78758f3d671778e45abe3e99fe5",
          "kitSha256": "fc3e41bd1fc80ff40fc6450a145375ba8b2ad8b6a509ff908d54ea8dd71115f2",
          "changed": 8334
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x156",
          "kitSize": "555x177",
          "v138Sha256": "bae147b5583d4b70681830258c369bc021b5b2ac67e0ac613ec7f5d51e59c1c9",
          "kitSha256": "381858cd26f4082a1733ccbd5e063398fd20131f3fa70486901ddd4a1efd8aa7",
          "changed": 11655
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x208",
          "kitSize": "740x236",
          "v138Sha256": "fdfe0ad150ca4a76a626549e16abc97ea3b7a9bdc6beb4864660b478108a87fa",
          "kitSha256": "3a4114a66385e35069b5bd5521fb47cbc416ec7eecc687fe5c5b2d12c60bb37a",
          "changed": 20720
        }
      }
    },
    {
      "id": "a123-under-pace-s1p15-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.15,
      "pixels": {
        "w1440-dpr1-s1.15": {
          "v138Size": "367x77",
          "kitSize": "367x79",
          "v138Sha256": "1dd7c38beb2c29bb6be3a07b3d99fdeae7652d43fab8e84c1d7e0477fa99fff8",
          "kitSha256": "5c6612505d0873cd741350d95687f9257ccaadbdde605791055798149f43481c",
          "changed": 734
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "459x96",
          "kitSize": "459x99",
          "v138Sha256": "db3d3c62d6857706b4720db58dc9c5132744d3dd9d34d62aee4269a6ef6e678f",
          "kitSha256": "1f1e9d42560065807eadf8d490b5b7ce24ee0879f684529dbb4c406ad6648a71",
          "changed": 1377
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "551x116",
          "kitSize": "551x119",
          "v138Sha256": "8c212b89ff4d0a4e72bda6ed44a708d6c133ec3cf8ec7dbc88e7dce223a57a18",
          "kitSha256": "69e544fa6288d18990df4dc8f002f92b58aeb354b309114eb037ff9c49a3f2ca",
          "changed": 1653
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "734x154",
          "kitSize": "734x158",
          "v138Sha256": "29ff5602dcc4dcbdedccdbf658b8d044fa243c4d56c257278446f042d61cf9d3",
          "kitSha256": "0d9a4b8df5bc8e21347f7053ff66897275b6bfc564942f067ba66bc2ec64d2bf",
          "changed": 2936
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "367x77",
          "kitSize": "367x79",
          "v138Sha256": "1dd7c38beb2c29bb6be3a07b3d99fdeae7652d43fab8e84c1d7e0477fa99fff8",
          "kitSha256": "5c6612505d0873cd741350d95687f9257ccaadbdde605791055798149f43481c",
          "changed": 734
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "459x96",
          "kitSize": "459x99",
          "v138Sha256": "db3d3c62d6857706b4720db58dc9c5132744d3dd9d34d62aee4269a6ef6e678f",
          "kitSha256": "1f1e9d42560065807eadf8d490b5b7ce24ee0879f684529dbb4c406ad6648a71",
          "changed": 1377
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "551x116",
          "kitSize": "551x119",
          "v138Sha256": "8c212b89ff4d0a4e72bda6ed44a708d6c133ec3cf8ec7dbc88e7dce223a57a18",
          "kitSha256": "69e544fa6288d18990df4dc8f002f92b58aeb354b309114eb037ff9c49a3f2ca",
          "changed": 1653
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "734x154",
          "kitSize": "734x158",
          "v138Sha256": "29ff5602dcc4dcbdedccdbf658b8d044fa243c4d56c257278446f042d61cf9d3",
          "kitSha256": "0d9a4b8df5bc8e21347f7053ff66897275b6bfc564942f067ba66bc2ec64d2bf",
          "changed": 2936
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "357x77",
          "kitSize": "357x79",
          "v138Sha256": "6c326936d0f9e170f32763f180ba0153818dbc44f829c95a91048e28dbb5c249",
          "kitSha256": "004dea9ef573cef02629341cb6be470770c04401c04a40da34318b97907304e8",
          "changed": 714
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "446x96",
          "kitSize": "446x99",
          "v138Sha256": "817372229ade6115ffc870299360ce11438915fd3a031ba982d60ccecdce0d99",
          "kitSha256": "94a56be80b55ab09b751ddb3bfafd393eb3af2e6996bc429c89e46659e3963f7",
          "changed": 1338
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "536x116",
          "kitSize": "536x119",
          "v138Sha256": "92e7682db9442ca6d8eca68a2326a7198ac7c8fc2943a17e6340b8c6534ad98d",
          "kitSha256": "101aef27fb1accc7efe841447508f43c46af0b80fc484800448e64b34e775ea4",
          "changed": 1608
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "714x154",
          "kitSize": "714x158",
          "v138Sha256": "710e7b077e96b9984ab510946ee4aceb36034c1bb184a2e87293712567f2d828",
          "kitSha256": "b9f7c96266bc7ba28d92682102ee7387199effd1bf544747c4cc34556fd7522e",
          "changed": 2856
        },
        "w412-dpr1-s1.15": {
          "v138Size": "366x77",
          "kitSize": "366x79",
          "v138Sha256": "2352f8c920f93c1ff4dc467244ff4a3a6b160224bcd7416a2f34985375b2716f",
          "kitSha256": "8c0edd15f2b3d0be4fbc03365e3279ead14b5f519ed64faefaf00516f19222ee",
          "changed": 732
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "458x96",
          "kitSize": "458x99",
          "v138Sha256": "af05f19966c96d11e6d17209d7818aaedbda42cc60df0c5b9644fa498c250036",
          "kitSha256": "af7397fc920cf6df3fea0f599ada4eec2e18777d485b12d350808da45183e775",
          "changed": 1374
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "549x116",
          "kitSize": "549x119",
          "v138Sha256": "509033ba1f105ad9632dcc7b8a00d5b23a818649d712ec2fdac84780671154ac",
          "kitSha256": "beaae20052ba49f7b5224eb6530414019e95a56dc788d39e961d83f076579290",
          "changed": 1647
        },
        "w412-dpr2-s1.15": {
          "v138Size": "732x154",
          "kitSize": "732x158",
          "v138Sha256": "bc04ec2c62ecfdb0925e60a483c9c3417ac63daa721b81f370becae6b7889357",
          "kitSha256": "bdf5e6cc94ad1fb6b82813123b4447fd841168a427961bfb6af4d5b0b2c1a296",
          "changed": 2928
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x77",
          "kitSize": "370x79",
          "v138Sha256": "90303758f81cdbfe816fcd3618ec2f4659f39a8aeb53fdf3e464c07c11ee2a96",
          "kitSha256": "424ce458e45fade1f23d065c3571947d8de0c3f961d52b452316d0acfac1c52c",
          "changed": 740
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x96",
          "kitSize": "463x99",
          "v138Sha256": "aad29facc9bc47cb71eaf82e4bea4154328ba59fde354e99e77707cc8f31eebc",
          "kitSha256": "ce8c395a3c375691029e6025d85aa98c0891c354eff29f31d57f22f6e90e0b55",
          "changed": 1389
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x116",
          "kitSize": "555x119",
          "v138Sha256": "5ea310f69885515a515b6f2545d775e7ae2969133bae572deeaedec0d1bc21e1",
          "kitSha256": "7b52261fb16ba1de2ef814d147ef97545a99b3d87aa2030d9eb12ea47e7eb7fb",
          "changed": 1665
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x154",
          "kitSize": "740x158",
          "v138Sha256": "a2b1032bde10d8880e5177c4cec48be71a4d5e56d5a85c675db0aa31f59e005a",
          "kitSha256": "96a46eb0a49d35439b187a366feb160b399b4ceb5072a0e8da76810a2019a2b6",
          "changed": 2960
        }
      }
    },
    {
      "id": "a123-under-pace-s1p3-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 1.3,
      "pixels": {
        "w1440-dpr1-s1.3": {
          "v138Size": "367x82",
          "kitSize": "367x86",
          "v138Sha256": "98f897c0ea800e1b651eea1c662846659315b02e40ec15a3abcfe2cc1283f848",
          "kitSha256": "22fc38703174da097c1f8d2dfd4f414de446659bae84d8f347b939f94b6d070e",
          "changed": 1468
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "459x103",
          "kitSize": "459x108",
          "v138Sha256": "4d721f858c31fd1bdcbec3fc34b59fcbb72636dea86929bb5469385f9354ca85",
          "kitSha256": "2bd5d8e56229df52ba619552be88c157c84146371c45c796e1bdeb5988f1660b",
          "changed": 2295
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "551x123",
          "kitSize": "551x129",
          "v138Sha256": "857cf2e966961c572d06324776f56bb1547d75f39f6899ff34dd327b41a81110",
          "kitSha256": "a1cde099efafb353042b575140f425cb18edddb1f0fdcb8690287647e916dccf",
          "changed": 3306
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "734x164",
          "kitSize": "734x172",
          "v138Sha256": "60d405e4154f0d02434802e49d322176296cbf5ee19a0555422de820730039f8",
          "kitSha256": "59e2bdac88c710f4d6397b9737a05a117b74bd6e186c140e80965b14e1c68f5d",
          "changed": 5872
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "367x82",
          "kitSize": "367x86",
          "v138Sha256": "98f897c0ea800e1b651eea1c662846659315b02e40ec15a3abcfe2cc1283f848",
          "kitSha256": "22fc38703174da097c1f8d2dfd4f414de446659bae84d8f347b939f94b6d070e",
          "changed": 1468
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "459x103",
          "kitSize": "459x108",
          "v138Sha256": "4d721f858c31fd1bdcbec3fc34b59fcbb72636dea86929bb5469385f9354ca85",
          "kitSha256": "2bd5d8e56229df52ba619552be88c157c84146371c45c796e1bdeb5988f1660b",
          "changed": 2295
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "551x123",
          "kitSize": "551x129",
          "v138Sha256": "857cf2e966961c572d06324776f56bb1547d75f39f6899ff34dd327b41a81110",
          "kitSha256": "a1cde099efafb353042b575140f425cb18edddb1f0fdcb8690287647e916dccf",
          "changed": 3306
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "734x164",
          "kitSize": "734x172",
          "v138Sha256": "60d405e4154f0d02434802e49d322176296cbf5ee19a0555422de820730039f8",
          "kitSha256": "59e2bdac88c710f4d6397b9737a05a117b74bd6e186c140e80965b14e1c68f5d",
          "changed": 5872
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "357x82",
          "kitSize": "357x86",
          "v138Sha256": "e7a2e50b4b2c63aa5002fbd191fbcb2199fd2eddd08ff4d646d2db69b5dfa580",
          "kitSha256": "c7764ecd9938b2762f96b6c8b04994595ee586b6178ad450d737a32093799a82",
          "changed": 1428
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "446x103",
          "kitSize": "446x108",
          "v138Sha256": "567ae1f2fe23d6cbe0c534e06a10f501bde0aa6e1f877a498322a19e9289357b",
          "kitSha256": "79f9474403b76ac20e0733ab017002bfaca023dea2bf84e4dda95b9a1266cf16",
          "changed": 2230
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "536x123",
          "kitSize": "536x129",
          "v138Sha256": "32d895d98c9736b54fcd1b0487c5bad301848f2fb22167be208829dccc4dd473",
          "kitSha256": "4be17d66d55572edec3f39ea605ed254478290449500148b5f8596de3daa6874",
          "changed": 3216
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "714x164",
          "kitSize": "714x172",
          "v138Sha256": "b829d7debff1d0002877db61933bc88d9b7633af4d597cb006197aef583bea56",
          "kitSha256": "62177dcedb2f3a9437f2518e75426bd12ae5a79366edd94b1aa38149b7d43f1b",
          "changed": 5712
        },
        "w412-dpr1-s1.3": {
          "v138Size": "366x82",
          "kitSize": "366x86",
          "v138Sha256": "11d0dd96ef237bbec3b20ad9d964ed03129d6941b1f989c9764f903169210185",
          "kitSha256": "d61c288fe721981612313abac9bdcbc2fc4de27f2dec5c6322d53b7235334eda",
          "changed": 1464
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "458x103",
          "kitSize": "458x108",
          "v138Sha256": "cba6da920e2e01510094a6237582477faeab7d101e194f97061c5984c5e58b24",
          "kitSha256": "2a427b9109e8134b6df8d0dd3321b1b7d3efdb5401fde1a435417f58c8fb702f",
          "changed": 2290
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "549x123",
          "kitSize": "549x129",
          "v138Sha256": "607a303b3c265cb5f470502ec1c97a48a9d5a1cd2c311947f11051b31f8ad209",
          "kitSha256": "01816efcde4478bf242a2c9db6f4b006cb4c348968746c9abbaf2b46b0ef4cc5",
          "changed": 3294
        },
        "w412-dpr2-s1.3": {
          "v138Size": "732x164",
          "kitSize": "732x172",
          "v138Sha256": "d6cff6b53e13d8e885cde90b44dd9848a35f03438d1a18ea37b3fcb8d90410e3",
          "kitSha256": "51316bb53090c30c239350226ed769c6bd002e491ec48dae5a7fe772fdb74702",
          "changed": 5856
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x82",
          "kitSize": "370x86",
          "v138Sha256": "4dfb1bced3371bf2a631cd5dfd71777a278065376474b47d4cb637b7538637f4",
          "kitSha256": "74a9e1cb9b70c0131cd08b6747ab9bf12ec75a41bbd8f391488c83fc24e5597a",
          "changed": 1480
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x103",
          "kitSize": "463x108",
          "v138Sha256": "7a59ad3e74b046c927fb87028841a405f236747e9112a540634c94fb98fb50cc",
          "kitSha256": "09149983790b7e5388efb435fc745905319acdb99f4210755fc791c8b68a95c7",
          "changed": 2315
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x123",
          "kitSize": "555x129",
          "v138Sha256": "0cc6575e9ffa636ceb2361b3cdd6ba3185c02cf2636ae126ff76f4decf70243b",
          "kitSha256": "c351d54bc3209b1600f6f72327df0ad51d527bf7161b45355300c69f967ece94",
          "changed": 3330
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x164",
          "kitSize": "740x172",
          "v138Sha256": "19eba12a4e97aac1a622a58134fb7fb472fd2dd1f7846a871e97954336f480c9",
          "kitSha256": "6b0459343b44c82b07514244851808517fe27c310e51e91d405f6ad388ba72fe",
          "changed": 5920
        }
      }
    },
    {
      "id": "a123-under-pace-s2-pixels",
      "ruling": "Analyst A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): v1.38 fixed padding-bottom: 20px clips and overhangs J3Gauge markerLabel at scales 1.15, 1.3, and 2; kit wraps at word boundaries and reserves continuous vertical clearance (s0.8 and s1 stay 0 px; maxChannelDelta 255 recorded in ruling text, omitted from JSON pin objects because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "under-pace",
      "scale": 2,
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "367x104",
          "kitSize": "367x118",
          "v138Sha256": "8f5ef645035bffdf42dbfb5f2f202ecdd56cb4bc13387ae8f37aa5a51dcd856b",
          "kitSha256": "58634feb44eb89223b7718e02b4437609c4488e05f435f263e53ba2aaa830317",
          "changed": 5138
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "459x130",
          "kitSize": "459x148",
          "v138Sha256": "e0cb35ac2983901e4497de14e10369ec3f83d45769ce2e30974941b0af1fc73c",
          "kitSha256": "7769b0f4d03f497d63377f49d69848c00deb09bff90c5f3e68b0c4f224ea5db6",
          "changed": 8262
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "551x156",
          "kitSize": "551x177",
          "v138Sha256": "f1771576227ef09990605281c4bc6d757f505d48b0b56976f7444f8fc155c026",
          "kitSha256": "1501b17e486035eb75db1c3619ec2ab522c7aef09c745b429b639efa54495c85",
          "changed": 11571
        },
        "w1440-dpr2-s2": {
          "v138Size": "734x208",
          "kitSize": "734x236",
          "v138Sha256": "fea2fd6b43412dd32ad116efd1e627850b5466fb3a56d89238c5b64d4c845b2f",
          "kitSha256": "adfefc1a2fa9583671596075262060504ee78ce609cc57632c97d03fef114efb",
          "changed": 20552
        },
        "w1280-dpr1-s2": {
          "v138Size": "367x104",
          "kitSize": "367x118",
          "v138Sha256": "8f5ef645035bffdf42dbfb5f2f202ecdd56cb4bc13387ae8f37aa5a51dcd856b",
          "kitSha256": "58634feb44eb89223b7718e02b4437609c4488e05f435f263e53ba2aaa830317",
          "changed": 5138
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "459x130",
          "kitSize": "459x148",
          "v138Sha256": "e0cb35ac2983901e4497de14e10369ec3f83d45769ce2e30974941b0af1fc73c",
          "kitSha256": "7769b0f4d03f497d63377f49d69848c00deb09bff90c5f3e68b0c4f224ea5db6",
          "changed": 8262
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "551x156",
          "kitSize": "551x177",
          "v138Sha256": "f1771576227ef09990605281c4bc6d757f505d48b0b56976f7444f8fc155c026",
          "kitSha256": "1501b17e486035eb75db1c3619ec2ab522c7aef09c745b429b639efa54495c85",
          "changed": 11571
        },
        "w1280-dpr2-s2": {
          "v138Size": "734x208",
          "kitSize": "734x236",
          "v138Sha256": "fea2fd6b43412dd32ad116efd1e627850b5466fb3a56d89238c5b64d4c845b2f",
          "kitSha256": "adfefc1a2fa9583671596075262060504ee78ce609cc57632c97d03fef114efb",
          "changed": 20552
        },
        "w1024-dpr1-s2": {
          "v138Size": "357x104",
          "kitSize": "357x118",
          "v138Sha256": "33f18d4f7f71a1344f43e3c6b5f7c93483767cd681ef6807c96e9040904deb9f",
          "kitSha256": "67e0f2b9c386fd490e708296136f0f8b34ceafa6d4699cc34ebab8528cbd8dc6",
          "changed": 4998
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "446x130",
          "kitSize": "446x148",
          "v138Sha256": "422f196ad89739daf6476777a534aee418713d26d6e88556459a95d186f6ea8a",
          "kitSha256": "7b669b8ef887584f5bbf4e8c2457570dcea62600801cf2fa39f329c6ecbd7a75",
          "changed": 8028
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "536x156",
          "kitSize": "536x177",
          "v138Sha256": "4705aa0439b8864a2473f6e5a464feb99027c860ce5cbd20893f51e265e4afca",
          "kitSha256": "99db3f85f9e2eb13fd1d039fe10d21785981c198e4f73fc2808c46ae8ffb8f1e",
          "changed": 11256
        },
        "w1024-dpr2-s2": {
          "v138Size": "714x208",
          "kitSize": "714x236",
          "v138Sha256": "bd86cf7151f98f2a129d94589bfdbffa4ffc53496f3bc3b96ba66e20ca634261",
          "kitSha256": "6f212c27cb1a2c1e912a6d58e1682a931d0ccf0af9a1797a13b2571a4b725b27",
          "changed": 19992
        },
        "w412-dpr1-s2": {
          "v138Size": "366x104",
          "kitSize": "366x118",
          "v138Sha256": "615ae92c1301ca5f04d3e1b86cda9af36a6879bde2a709176f8d7249ba8bc0c6",
          "kitSha256": "ea624b67e70f4225048c1a2d1e5c76999e3b292c3c254ddbea228fad0a043698",
          "changed": 5124
        },
        "w412-dpr1.25-s2": {
          "v138Size": "458x130",
          "kitSize": "458x148",
          "v138Sha256": "4aba986910d376d11b1daf695705b225ada89e5b6660dcb994951fc92c70a5e8",
          "kitSha256": "65585fc364125cb922ebb6c9120da1d4afee0514589bdee26a3aca1f84ba7019",
          "changed": 8244
        },
        "w412-dpr1.5-s2": {
          "v138Size": "549x156",
          "kitSize": "549x177",
          "v138Sha256": "cedc2d62f4acac45c3c4b42cd96094a8cd198492acf73ce6521cbcab761dabed",
          "kitSha256": "2141cea35255f1c924b8a7cd87dd4b777a7a3590aeb23f3b19c59fa080161056",
          "changed": 11529
        },
        "w412-dpr2-s2": {
          "v138Size": "732x208",
          "kitSize": "732x236",
          "v138Sha256": "7486e4d4212f010c480dd31e91918ce06ed5c4b9f18dbcc9b94eb8e5acdd688d",
          "kitSha256": "7ccb6d97bc59e2aadd2fcd755624f97d06b851e8dbd7bb84a7a93c354658552a",
          "changed": 20496
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x104",
          "kitSize": "370x118",
          "v138Sha256": "f030d1b7250f314150f48b24fe4d58fb167eadcebf9dca7f0f4d16e132b29ee1",
          "kitSha256": "7913992c86bf42e8bc4e9eef3ccd102465783cdea020ba241104b8dac13f3211",
          "changed": 5180
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x130",
          "kitSize": "463x148",
          "v138Sha256": "1e99ff6188f155502b2ef74f7eba4afaabdda86e5a5b149016633565338ff10e",
          "kitSha256": "1996e762d3241ed52b92172a4e98a91eb618325edcc76cdb4cb9d9d2449df6db",
          "changed": 8334
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x156",
          "kitSize": "555x177",
          "v138Sha256": "d292fa27b11079cbdc87d9e1f18d504d524b5ef82c2919bcec536f7ba6ab39db",
          "kitSha256": "32bd498cdda5a7459f55deaea3ef5e4d3a220e454cc9eb342eb70c4db49590fa",
          "changed": 11655
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x208",
          "kitSize": "740x236",
          "v138Sha256": "c6271934bdb115167465d55959caf498e3a5bd52e52e1c60e351f0ce766cadd8",
          "kitSha256": "d0be6428a53780600c0395861e09543fabe8015953325bc822338223907b6a58",
          "changed": 20720
        }
      }
    },
    {
      "id": "a123-wide-row-s1p15-w412-root-height",
      "ruling": "Analyst A342, A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): at 412 px v1.38's live sample stacks like the narrow cards, and its fixed padding-bottom: 20px clips J3Gauge markerLabel at scales 1.15, 1.3, and 2; the kit reserves the room. Values from hosted run 51511792280",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.15,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 98.0625,
      "kit": 100.15625
    },
    {
      "id": "a123-wide-row-s1p15-w412-pixels",
      "ruling": "Analyst A342, A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): at 412 px v1.38's live sample stacks like the narrow cards, and its fixed padding-bottom: 20px clips J3Gauge markerLabel at scales 1.15, 1.3, and 2; the kit reserves the room. Values from hosted run 51511792280",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.15,
      "pixels": {
        "w412-dpr1-s1.15": {
          "v138Size": "374x106",
          "kitSize": "374x108",
          "v138Sha256": "3c54c50e31072e193f9c8be3cca932de2d03e09001c1a0ad25adf6787400dbbe",
          "kitSha256": "e2c6d16feced9f2ea90a22b621f797e6d56c9736606952c87d1cf3b12047a71f",
          "changed": 748
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "468x133",
          "kitSize": "468x135",
          "v138Sha256": "deaae3d21d338754c383c99824ad58c6d22ee1c130fa82e404aa0f0eed317f33",
          "kitSha256": "870722ea6c2f421b7f2bd2525953bb66e1abf649b0afa43c81f209cfdbc8516e",
          "changed": 936
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "561x159",
          "kitSize": "561x162",
          "v138Sha256": "4398110755b73677daccd33a886e4f50b5167ff4338d2de3f5e5c3a6888e9270",
          "kitSha256": "3ddb42e7217a946f7222a8ab2e11764070aa7d50b611be6deb4e3d51b5114faf",
          "changed": 1683
        },
        "w412-dpr2-s1.15": {
          "v138Size": "748x212",
          "kitSize": "748x216",
          "v138Sha256": "b343f60abdf26d45d9f733140e5f549bf227f4ce575256c63211b9a361015a13",
          "kitSha256": "0053f75e9dc1ca7fd79b553acec332ade394bad4e7c5ce07dca4ab64aed519e4",
          "changed": 2992
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x106",
          "kitSize": "370x108",
          "v138Sha256": "0cdb0dec60a1d937fe7d2caf7c85377ff97a760beb186bc01264164be51da658",
          "kitSha256": "c1a10a5c082f35c6589cb1dfe397a3c91d3984293747ccdc68e5ee27ef0fe6a3",
          "changed": 740
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x133",
          "kitSize": "463x135",
          "v138Sha256": "9df426c0e6e48ed9a0ad4813155393134852a2f795e999146f4c94c5d7c8d016",
          "kitSha256": "5760055189776953eba7601ec9e84df64041bf7e9db4bd5ec37b533c29e81b32",
          "changed": 926
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x159",
          "kitSize": "555x162",
          "v138Sha256": "e6ef1daf9bff3034ff7082e77906326a5f4d67f95d224be362145ac119dd0e94",
          "kitSha256": "86b2ab92beb03f5220e1d2be24bfc564e286fcf15665d42815f03025901ed133",
          "changed": 1665
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x212",
          "kitSize": "740x216",
          "v138Sha256": "f9fc560b439e126d9151f0023645036f901eb4438bfa0bdbe04421adcebb5234",
          "kitSha256": "ff41fb9b56dea07dd139be1d4a52e0bc008ec5e5dfd7cde7c7f71b7e98cadd8c",
          "changed": 2960
        }
      }
    },
    {
      "id": "a123-wide-row-s1p3-w412-root-height",
      "ruling": "Analyst A342, A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): at 412 px v1.38's live sample stacks like the narrow cards, and its fixed padding-bottom: 20px clips J3Gauge markerLabel at scales 1.15, 1.3, and 2; the kit reserves the room. Values from hosted run 51511792280",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.3,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 105.09375,
      "kit": 109.296875
    },
    {
      "id": "a123-wide-row-s1p3-w412-pixels",
      "ruling": "Analyst A342, A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): at 412 px v1.38's live sample stacks like the narrow cards, and its fixed padding-bottom: 20px clips J3Gauge markerLabel at scales 1.15, 1.3, and 2; the kit reserves the room. Values from hosted run 51511792280",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 1.3,
      "pixels": {
        "w412-dpr1-s1.3": {
          "v138Size": "374x113",
          "kitSize": "374x117",
          "v138Sha256": "3bb6c6f4f61723cff90be3b7f8b8582a1db38abbac3d6fb22d1852e25f9a5e56",
          "kitSha256": "48ee2f8765a4ee8a972dede01c03f453c95caeedf3e8cc817deb4496237ab80e",
          "changed": 1496
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "468x141",
          "kitSize": "468x146",
          "v138Sha256": "d64c537f38b59c4389a7b9f21b2ca7086d960834e9224332a31383452072e2eb",
          "kitSha256": "771504c853c646cfcbf199b6d28954ba79e3cd9231d9b71a36d477b5eb8195f8",
          "changed": 2340
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "561x170",
          "kitSize": "561x176",
          "v138Sha256": "f8b49de9030a4500ebf47b3e5e3265bf58d0185a936f5d879492c2e2e6873730",
          "kitSha256": "a6ef4c73b6fd4d36455147eaa5fcee9acd7f1719e8f054786af18256f8d793f5",
          "changed": 3366
        },
        "w412-dpr2-s1.3": {
          "v138Size": "748x226",
          "kitSize": "748x234",
          "v138Sha256": "45452511043a428643f6fa2575eb14ab39c32de59da7286be040da866fd56119",
          "kitSha256": "7f71f7601b89be18e7aaa56d63e5b620e6c6ea025cecefc3910532edadf712e1",
          "changed": 5984
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x113",
          "kitSize": "370x117",
          "v138Sha256": "45932c34d42f9bb038fc3796b34ea1dac1200f703c9e41c518f5e3b3c6236d55",
          "kitSha256": "0616b60c1a951c171c462cfd64a5b99cb013612cb7bcc0c17b1d511a52b21c7b",
          "changed": 1480
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x141",
          "kitSize": "463x146",
          "v138Sha256": "9903e63c1b1a4f09ae59a2b9c36c0e2d4e752fba4080e875b94902d7fb704729",
          "kitSha256": "023c52dc69da77a76fd24e448c796af57d12eca14d2abf07e27f2eb2f579f232",
          "changed": 2315
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x170",
          "kitSize": "555x176",
          "v138Sha256": "4438357057b1fbe4236f011ed6b00d40a6a0611e00c360c0d8f146009346cf3b",
          "kitSha256": "4da795b8e3f05dd379a105a39e9a538e864494d35776faf46c7330c7eb0b047e",
          "changed": 3330
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x226",
          "kitSize": "740x234",
          "v138Sha256": "bfdcdd318d8991491997d2c665fec803d8b3ba107922eaeefe9f8bd521d18e93",
          "kitSha256": "610ee4c134fcd0d1b271f3be365026f497b1527652b3d1fa6b21786401b7310f",
          "changed": 5920
        }
      }
    },
    {
      "id": "a123-wide-row-s2-w412-root-height",
      "ruling": "Analyst A342, A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): at 412 px v1.38's live sample stacks like the narrow cards, and its fixed padding-bottom: 20px clips J3Gauge markerLabel at scales 1.15, 1.3, and 2; the kit reserves the room. Values from hosted run 51511792280",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 2,
      "width": 412,
      "part": "root",
      "property": "height",
      "v138": 170,
      "kit": 184
    },
    {
      "id": "a123-wide-row-s2-w412-pixels",
      "ruling": "Analyst A342, A123 (permanent, A87(2) / WCAG 1.4.4 / frame rule): at 412 px v1.38's live sample stacks like the narrow cards, and its fixed padding-bottom: 20px clips J3Gauge markerLabel at scales 1.15, 1.3, and 2; the kit reserves the room. Values from hosted run 51511792280",
      "cause": "A123: v1.38 clips the marker label at larger text; kit wraps and clears (1.4.4, frame rule)",
      "removalTrigger": "permanent",
      "state": "wide-row",
      "scale": 2,
      "pixels": {
        "w412-dpr1-s2": {
          "v138Size": "374x178",
          "kitSize": "374x192",
          "v138Sha256": "3a287e3ff5dd34eff48cdaa49d864ae6356e7aa82ddba2e74487d93c55daba53",
          "kitSha256": "cb9ada4d033b3764f8f73b9d623d1e29ca520090813701fdc9393e2825e0e9da",
          "changed": 5236
        },
        "w412-dpr1.25-s2": {
          "v138Size": "468x223",
          "kitSize": "468x240",
          "v138Sha256": "7697ff69a39cab535cd6ba22d74b79dd07e9d338ed034225b5a86258539c974e",
          "kitSha256": "132c2c493556e028bc3268afbead44b6dbd1a7f7aa2d76f6dc47c368379e8cf2",
          "changed": 7956
        },
        "w412-dpr1.5-s2": {
          "v138Size": "561x267",
          "kitSize": "561x288",
          "v138Sha256": "5d4a6d1ff2c2ba327b02ef25a296d55329ec7541c73b539eed376486e7df98f5",
          "kitSha256": "72c508a4b129f5570afd4911c59e2569cbdcd72b118c4be1fb2b2fad91cf1dc2",
          "changed": 11781
        },
        "w412-dpr2-s2": {
          "v138Size": "748x356",
          "kitSize": "748x384",
          "v138Sha256": "70bc166919796af23f75fb2efa90f7c7bdcce1983341f788b06ba94ea662641b",
          "kitSha256": "fdb54bf8e91056cb5107944cfb62e674861f61b5c1f512382682d66577a4ab20",
          "changed": 20944
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x178",
          "kitSize": "370x192",
          "v138Sha256": "8766aa9c51e3375f6d8cfbc1d43338abf1bc6b802bfc99f09b0e0845b9c00c56",
          "kitSha256": "1286be67aabdf0483e5b9206314160e804fb63f05641558664dc49578e53e3bf",
          "changed": 5180
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x223",
          "kitSize": "463x240",
          "v138Sha256": "82a6dd157df368a4d1b856b27c8589b496a6144d5e9954717dbd0e40a1d4acee",
          "kitSha256": "4e013b48e37d321df85594f1c442f0e8cfff5fd598cc60437f9c4868a3050a77",
          "changed": 7871
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x267",
          "kitSize": "555x288",
          "v138Sha256": "adcd696d815d0c01591e66ddd98d63b72c019c7071d640a22dd7b80822c5fe1b",
          "kitSha256": "669e72a7e145091a91f6e5fc294f3f9e4cc4043ee273dcf5fe5c94076c937349",
          "changed": 11655
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x356",
          "kitSize": "740x384",
          "v138Sha256": "eb6ef5a91f8aa6cdff9da349f6f504c5c9893b9d60e7974dc05c3ed6183711fe",
          "kitSha256": "22d1d498df42078c773079bc548012722fee59462485e6410ed68952370eda79",
          "changed": 20720
        }
      }
    }
  ],
};
