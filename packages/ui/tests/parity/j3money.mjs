// J3Money against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 37 draws Inflow (mint + sign), Outflow (danger + sign), Zero / neutral and Disabled (38%) in the
// page's States card (#states). With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's
// measured width so all four states compare at their exact v1.38 layout width across viewports and text scales.
// Analyst A42 / D-048: outflow decimals (.j3-money[data-money="out"] .j3-money-dec) use 77% mix (#b9575c, 4.58:1 on
// canvas) instead of v1.38's 75% (#b4555a, 4.39:1) to meet the 4.5:1 ordinary-text floor; inflow, zero, and disabled
// remain 0 changed px.
const A42 = "Analyst A42 / D-048: outflow decimals use 77% mix (#b9575c, 4.58:1) instead of v1.38 75% (#b4555a, 4.39:1) to clear 4.5:1 text contrast";
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-money`;
const kit = "#parity-money";

export default {
  id: "j3money",
  route: "/components/j3money/",
  v138: { hash: "j3money" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Money",
    props: { id: "parity-money", signed: true },
    width: "container",
  },
  parts: { root: ":scope" },
  states: {
    inflow: { inventory: "Inflow (mint + sign)", drive: "rest", v138: unit(1), kit, props: { amount: 1240 } },
    outflow: { inventory: "Outflow (danger + sign)", drive: "rest", v138: unit(2), kit, props: { amount: -318.5 } },
    zero: { inventory: "Zero / neutral", drive: "rest", v138: unit(3), kit, props: { amount: 0 } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(4), kit, props: { amount: 120, disabled: true } },
  },
  allow: [
    {
      id: "a42-outflow-decimal-pixels",
      ruling: A42,
      cause: "Outflow decimals use 77% colour mix (#b9575c, 4.58:1) instead of v1.38's 75% (#b4555a, 4.39:1) to meet the 4.5:1 text contrast floor (D-048).",
      removalTrigger: "permanent",
      state: "outflow",
      pixels: {
        "w1440-dpr1-s1": { v138Size: "242x28", kitSize: "242x28", v138Sha256: "bcba1a9c0014953332aa7db819de0b139a5671363eba62a900e3904a44abf2e3", kitSha256: "7558b2ec83c7e746dc28532358adb5a906a613f434220233677d16545a7b6616", changed: 84 },
        "w1280-dpr1-s1": { v138Size: "242x28", kitSize: "242x28", v138Sha256: "bcba1a9c0014953332aa7db819de0b139a5671363eba62a900e3904a44abf2e3", kitSha256: "7558b2ec83c7e746dc28532358adb5a906a613f434220233677d16545a7b6616", changed: 84 },
        "w1024-dpr1-s1": { v138Size: "235x28", kitSize: "235x28", v138Sha256: "a3f6e87c4528c5def350a697cea00f2364ee6b9d9eaa27d24734d40886b03596", kitSha256: "b429a0338ade4363d8ea276c17403ec2489d274ed893d70081e14a51e8eb9589", changed: 84 },
        "w412-dpr1-s1": { v138Size: "366x28", kitSize: "366x28", v138Sha256: "390627f7bbde9b9f88f08b3937da06946c5f66af430d28ba984fdd8c41b34549", kitSha256: "4204a807b336aa08c29fcd21e424462c4992e0fcac57d749acb625002fa2fc53", changed: 84 },
      },
    },
  ],
};
