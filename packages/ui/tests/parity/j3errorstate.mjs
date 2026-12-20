// J3ErrorState against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 35 lists two states in the States card: Block (details closed) and Inline one-line.
// Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways with 32 ch measure (v1.38 html:4491
// targeted .j3-error:not(.inline) while the docs demo rendered .j3-notice.error). Inline one-line passes 4/4 (0 px).
const A35 = "Analyst A35 / decision 287: non-inline J3ErrorState is centred both ways (32 ch measure); v1.38 html:4491 missed .j3-notice.error";
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-notice.error`;
const kit = "#parity-errorstate";

export default {
  id: "j3errorstate",
  route: "/components/j3errorstate/",
  v138: { hash: "j3errorstate" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3ErrorState",
    props: { id: "parity-errorstate" },
    width: "container",
  },
  parts: {
    root: ":scope",
    icon: "svg",
    retry: "button:first-of-type",
  },
  states: {
    block: {
      inventory: "Block (details closed)",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "Request failed", message: "Check the connection.", details: "504 Gateway Timeout", retry: true },
    },
    inline: {
      inventory: "Inline one-line",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { title: "Could not load metrics", inline: true, retry: true },
    },
  },
  allow: [
    { ruling: A35, state: "block", part: "root", property: "height", v138: 98, kit: 122 },
    {
      ruling: A35,
      state: "block",
      pixels: {
        "w1440-dpr1-s1": { v138Size: "367x106", kitSize: "367x130", v138Sha256: "3789471fb499c2e77328da7db2cba4f49cbbbc0bd4e9c4ac2b85d03ff54b6a44", kitSha256: "0ff1d9e8d491f0ef987a525a07944658a88c22c4db972bd89b2d9b3d9b0d9a21", changed: 15250 },
        "w1280-dpr1-s1": { v138Size: "367x106", kitSize: "367x130", v138Sha256: "3789471fb499c2e77328da7db2cba4f49cbbbc0bd4e9c4ac2b85d03ff54b6a44", kitSha256: "0ff1d9e8d491f0ef987a525a07944658a88c22c4db972bd89b2d9b3d9b0d9a21", changed: 15250 },
        "w1024-dpr1-s1": { v138Size: "357x106", kitSize: "357x130", v138Sha256: "1a493ea627a257eb6ff8d911a65fc1df02a9220753bad6d106d8ac6908dbf868", kitSha256: "075238b191bb53ee81e901e7240086a92f27fc2c32cebee88c08a22e5b7ba949", changed: 15014 },
        "w412-dpr1-s1": { v138Size: "366x106", kitSize: "366x130", v138Sha256: "6560156f4217e4b0142aee6cbfeb3297706e8ae6ff089293f06ea7213bd1a7cc", kitSha256: "07300815afbfe4d7f13ee5323dcb15f8a829c03b2cee901e79518307b36b9c53", changed: 15237 },
      },
    },
  ],
};
