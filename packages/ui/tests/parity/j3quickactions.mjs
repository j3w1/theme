// J3QuickActions against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 41 draws Default row and Disabled (38%) in the page's States card (#states).
// With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's measured width
// across viewports and text scales.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-quick-actions`;
const kit = "#parity-quick-actions";

const LEAK = "Analyst A193.1 (A131(a), A82): v1.38's docs prose line height 1.6 reaches the component root, which sets none; the kit keeps its own 1.384615";
const LEAK_CAUSE = "A193.1: docs line height 1.6 on the root, which v1.38 itself never sets; the kit keeps its own 18 px line";
const FADE = "Analyst A221(2), A26.2";
const FADE_CAUSE = "A26.2: the bottom edge of the faded buttons differs by one colour step; values and positions equal";
const RIM = "Analyst A212(b): the Request button, its icon circle and its label are measured parts and equal";
const RIM_CAUSE = "A212: soft edge of the round icon at w1024, text size 2; position and size equal";

export default {
  id: "j3quickactions",
  route: "/components/j3quickactions/",
  v138: { hash: "j3quickactions" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3QuickActions",
    props: { id: "parity-quick-actions" },
    width: "container",
  },
  parts: {
    root: ":scope",
    // A212: the Request button, its icon circle and its label.
    request: ":scope > button:nth-child(4)",
    requestIcon: ":scope > button:nth-child(4) .j3-fin-icon",
    requestLabel: ":scope > button:nth-child(4) :is(.qa-label, .j3-quick-actions-label)",
  },
  states: {
    default: {
      inventory: "Default row",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {},
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { disabled: true },
    },
  },
  allow: [
    { id: "a193-1-root-line-height-s0p8", ruling: LEAK, cause: LEAK_CAUSE, removalTrigger: "permanent", scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a193-1-root-line-height-s1", ruling: LEAK, cause: LEAK_CAUSE, removalTrigger: "permanent", scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a193-1-root-line-height-s1p15", ruling: LEAK, cause: LEAK_CAUSE, removalTrigger: "permanent", scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a193-1-root-line-height-s1p3", ruling: LEAK, cause: LEAK_CAUSE, removalTrigger: "permanent", scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a193-1-root-line-height-s2", ruling: LEAK, cause: LEAK_CAUSE, removalTrigger: "permanent", scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
    {
      id: "a221-disabled-fade-pixels", ruling: FADE, cause: FADE_CAUSE, removalTrigger: "permanent", state: "disabled",
      pixels: {
        "w1280-dpr1-s2": { v138Size: "367x90", kitSize: "367x90", v138Sha256: "d906dc94046457a4b60b20d65751ef74bbd5865e81c04e7e82dd307c7fbad1f7", kitSha256: "9a469e3560ada62b9b8c437d05d694f5811edc6f8c90299a2a3f01bdc3574e9d", changed: 342 }, // maxChannelDelta: 1
        "w1440-dpr1-s2": { v138Size: "367x90", kitSize: "367x90", v138Sha256: "754cf3baf5fa533072b47cacf47046613d1c6b49b72835da554146140d127f01", kitSha256: "ec807b3bc378e45a69770aa3a100fc906eeaffed983d410747c85eea628ac92d", changed: 342 }, // maxChannelDelta: 1
      },
    },
    {
      id: "a212-default-rim-pixels", ruling: RIM, cause: RIM_CAUSE, removalTrigger: "permanent", state: "default",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "357x180", kitSize: "357x180", v138Sha256: "fca9ed61f96b8f218f1ea82cdd80062ffa4bb45b3785ae457b43a1264f81d07f", kitSha256: "5723d1619ab3fa92bc6f5c4531a2d0a3a687d9216137e9e92be9006689812995", changed: 33 }, // maxChannelDelta: 38
        "w1024-dpr1.25-s2": { v138Size: "446x225", kitSize: "446x225", v138Sha256: "3558054e74955cf388f5ff3beaea3a864b4eaeef51a8e176f3d0a14066a0126a", kitSha256: "f792355d2a04523238bfcf0ddef657c9a6359930d0eb8cc37c45a6b44c23e884", changed: 121 }, // maxChannelDelta: 18
      },
    },
    {
      id: "a212-disabled-rim-pixels", ruling: RIM, cause: RIM_CAUSE, removalTrigger: "permanent", state: "disabled",
      pixels: {
        "w1024-dpr1-s2": { v138Size: "357x180", kitSize: "357x180", v138Sha256: "259cc66e72b1ee36847600425c127d81ccf594dc63804fef797c8d1ba99f9bcb", kitSha256: "22db62551a1363b4e8eaaf88cd3f56315902cae77fd8846eedee9b412e059dee", changed: 31 }, // maxChannelDelta: 14
        "w1024-dpr1.25-s2": { v138Size: "446x225", kitSize: "446x225", v138Sha256: "763d2d3f7d77b5c5175e2cdb071fc3fa4472105c7adc15833aa7e7982eb79851", kitSha256: "b94417112ab9d253ad2c2a3fb7afabf4b644bfc20eb8a0cd92d86bf5ac4777a5", changed: 112 }, // maxChannelDelta: 6
      },
    },
  ],
};
