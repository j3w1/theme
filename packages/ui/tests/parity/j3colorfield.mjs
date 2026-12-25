// J3ColorField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 22 draws Default, Invalid hex and Disabled (38%) in the States card: "Accent" with
// value "#f73f35" (Default/Disabled) or "#F00" (Invalid hex). Ruling A15: hover and focus are driven
// by real input on the live Default specimen, and Disabled hover checks A18 B2 under a real pointer.
// Ruling A73.3: kit.width "container" mirrors each .state-render cell's content width so narrow
// viewports and scale 2 wrap identically.
// Ruling A94 (A67/A79 class): 21 desktop dpr=1 s=2 captures across the 7 checked-swatch states are
// permanently pinned with both image SHAs (values and rects equal; w412-dpr1-s2 stays at 0 px).
// Ruling A97 (A88/#451 + A47.2): on pinned docs-site-v1.38.html, #j3colorfield statically renders only
// Default, Invalid hex and Disabled (38%) in #states and three default examples. The live open picker
// popover (SV pad, hint, Hue, Opacity, picker Hex) is reported apart as "not compared yet: tool limit (#451)"
// and verified against values measured directly in Chromium on the pinned v1.38 page in
// packages/ui/tests/browser/color-field.spec.mjs (rerun by #451). swatchesOnly and the closed-field #rrggbbaa
// alpha output are never rendered on pinned v1.38 (#j3colorfield) and are reported apart as
// "no v1.38 reference" (A47.2), built only from the approved v5 roles and sizes the measured states use.
const unit = (n) => `#states .state-unit:nth-child(${n}) > .state-render > .j3-color`;
const kit = '[data-j3-cmp="J3ColorField"]:has(#parity-color-field)';

const A94_CAUSE =
  "A94: glyph raster phase of the 16 px check icon; v1.38's docs .state-render sits at a 0.125 px offset (A15 page layout), the kit at a whole pixel";

export default {
  id: "j3colorfield",
  route: "/components/j3colorfield/",
  v138: { hash: "j3colorfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3ColorField",
    props: { id: "parity-color-field", label: "Accent", modelValue: "#f73f35" },
    width: "container",
  },
  parts: {
    root: ":scope",
    label: ":scope label",
    box: ":scope .input-box, :scope .j3-text-field-box",
    preview: ":scope .j3-color-preview, :scope .j3-color-field-preview",
    // The kit also holds an aria-hidden input with its form value.
    control: ":scope input:not([aria-hidden])",
    trigger: ":scope button.j3-open-picker, :scope button.j3-color-field-open",
    swatches: ':scope [role="radiogroup"]',
    swatch1: ':scope [role="radiogroup"] > :nth-child(1) > button[role="radio"]',
    swatch6: ':scope [role="radiogroup"] > :nth-child(6) > button[role="radio"]',
  },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Hover (Default input box)", drive: "hover", target: "control", v138: unit(1), kit },
    "trigger-hover": { inventory: "Hover (Default picker button)", drive: "hover", target: "trigger", v138: unit(1), kit },
    focus: { inventory: "Focus (Default input)", drive: "focus", target: "control", v138: unit(1), kit },
    "trigger-focus": { inventory: "Focus (Default picker button)", drive: "focus", target: "trigger", v138: unit(1), kit },
    invalid: { inventory: "Invalid hex", drive: "rest", v138: unit(2), kit, props: { modelValue: "#F00" } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
    "disabled-hover": {
      inventory: "Disabled (38%)",
      drive: "hover",
      target: "box",
      v138: unit(3),
      kit,
      props: { disabled: true },
    },
  },
  allow: [
      {
          "id": "a94-rest-swatch1-check-dpr1-s2",
          "ruling": "Analyst A94 (A61.1/A67/A79): exact per-capture permanent pins for 3 desktop dpr=1 s=2 rest captures (22 interior AA px, maxChannelDelta <= 19) on swatch1 16 px check icon with equal values and rects; w412-dpr1-s2 stays at 0 px",
          cause: A94_CAUSE,
          "removalTrigger": "permanent",
          "state": "rest",
          "dpr": 1,
          "scale": 2,
          "touch": false,
          "count": 3,
          "pixels": {
              "w1440-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "3b37bc15d0bdd522085155b3809fa73025194012deb3ab315c49045ebc7a6544",
                  "kitSha256": "2e0083fca20d83afa86de96c3522192a4a4d1088270dc8a2ef8a5b73cfef21ee",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1280-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "721b1c177c3bfedbbb8e11f6ddb1a9975d3ff25805afcc757d4f5fbfde325249",
                  "kitSha256": "e1c01f09b9ec978987635214d5515f8d5fbfbb02bdeb297d66727d01641d319c",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1024-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "3b37bc15d0bdd522085155b3809fa73025194012deb3ab315c49045ebc7a6544",
                  "kitSha256": "2e0083fca20d83afa86de96c3522192a4a4d1088270dc8a2ef8a5b73cfef21ee",
                  "changed": 22,
                  "maxChannelDelta": 19
              }
          }
      },
      {
          "id": "a94-hover-swatch1-check-dpr1-s2",
          "ruling": "Analyst A94 (A61.1/A67/A79): exact per-capture permanent pins for 3 desktop dpr=1 s=2 hover captures (22 interior AA px, maxChannelDelta <= 19) on swatch1 16 px check icon with equal values and rects; w412-dpr1-s2 stays at 0 px",
          cause: A94_CAUSE,
          "removalTrigger": "permanent",
          "state": "hover",
          "dpr": 1,
          "scale": 2,
          "touch": false,
          "count": 3,
          "pixels": {
              "w1440-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "d02586cef3bcce65dc8ea6dc375ab6609310986d3852e8473b299d052d79a9a9",
                  "kitSha256": "d4ef29272c40fbee347a691072fe31196c4ec2295f870eda7b6a3c3beb62ac8a",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1280-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "302ec10624b4a307829deabbba5a02eeefaaeaee66a58be9f6cd882ad16cb556",
                  "kitSha256": "fe2bd6b6b821ef16e7418c48ca03b07b9477b95794622ebc87f8839011aa8cbc",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1024-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "d02586cef3bcce65dc8ea6dc375ab6609310986d3852e8473b299d052d79a9a9",
                  "kitSha256": "d4ef29272c40fbee347a691072fe31196c4ec2295f870eda7b6a3c3beb62ac8a",
                  "changed": 22,
                  "maxChannelDelta": 19
              }
          }
      },
      {
          "id": "a94-trigger-hover-swatch1-check-dpr1-s2",
          "ruling": "Analyst A94 (A61.1/A67/A79): exact per-capture permanent pins for 3 desktop dpr=1 s=2 trigger-hover captures (22 interior AA px, maxChannelDelta <= 19) on swatch1 16 px check icon with equal values and rects; w412-dpr1-s2 stays at 0 px",
          cause: A94_CAUSE,
          "removalTrigger": "permanent",
          "state": "trigger-hover",
          "dpr": 1,
          "scale": 2,
          "touch": false,
          "count": 3,
          "pixels": {
              "w1440-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "74cad97b10bf35b97b57c664ec7de622bb682347927922fd84c4195d5efa3463",
                  "kitSha256": "3c012676eabffdcc926474944a6b60cac0015d8cd509d0b52410a55a77591e0a",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1280-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "a16a1420e8fc4c8cd30668bfc35b8be9407646c8196d12e96a0bcc3d78c7bd6b",
                  "kitSha256": "c948cf15b2a368f9c08dffd1c64338cba362c9fad569ddf03b0a230180aa9993",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1024-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "74cad97b10bf35b97b57c664ec7de622bb682347927922fd84c4195d5efa3463",
                  "kitSha256": "3c012676eabffdcc926474944a6b60cac0015d8cd509d0b52410a55a77591e0a",
                  "changed": 22,
                  "maxChannelDelta": 19
              }
          }
      },
      {
          "id": "a94-focus-swatch1-check-dpr1-s2",
          "ruling": "Analyst A94 (A61.1/A67/A79): exact per-capture permanent pins for 3 desktop dpr=1 s=2 focus captures (22 interior AA px, maxChannelDelta <= 19) on swatch1 16 px check icon with equal values and rects; w412-dpr1-s2 stays at 0 px",
          cause: A94_CAUSE,
          "removalTrigger": "permanent",
          "state": "focus",
          "dpr": 1,
          "scale": 2,
          "touch": false,
          "count": 3,
          "pixels": {
              "w1440-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "6dbe492097f69cd8944698046700e05b1937a72357de37a581b450efa228f993",
                  "kitSha256": "1e006887a0867df387a7eb47c7cae7d05e647ebfad2137b420e7f1198a6744bb",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1280-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "d88ec738154e4a773052a9cbb719756547b611cbee242e23bf1686ac4e8303f3",
                  "kitSha256": "0edff6c2d043f8c8e5922dc98929e018ffc6eb08134e205072aea64c7484fed5",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1024-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "6dbe492097f69cd8944698046700e05b1937a72357de37a581b450efa228f993",
                  "kitSha256": "1e006887a0867df387a7eb47c7cae7d05e647ebfad2137b420e7f1198a6744bb",
                  "changed": 22,
                  "maxChannelDelta": 19
              }
          }
      },
      {
          "id": "a94-trigger-focus-swatch1-check-dpr1-s2",
          "ruling": "Analyst A94 (A61.1/A67/A79): exact per-capture permanent pins for 3 desktop dpr=1 s=2 trigger-focus captures (22 interior AA px, maxChannelDelta <= 19) on swatch1 16 px check icon with equal values and rects; w412-dpr1-s2 stays at 0 px",
          cause: A94_CAUSE,
          "removalTrigger": "permanent",
          "state": "trigger-focus",
          "dpr": 1,
          "scale": 2,
          "touch": false,
          "count": 3,
          "pixels": {
              "w1440-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "bccc14e37b72ed2bcdcc1d5cb64cf0a99118db896cd894d736e4fa498b199903",
                  "kitSha256": "5cc0d7d8ec7cf9134d1d700d12a752391507da87920d57de23cec1056be5e901",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1280-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "04bdc43268ef4218800f395acee81e37525072492a009af34d1dafc8f15a7eb1",
                  "kitSha256": "499b60a5883cc0887f68f5631cc63f04726ac2857f553f0fa6f89e3d9fb1fef6",
                  "changed": 22,
                  "maxChannelDelta": 19
              },
              "w1024-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "bccc14e37b72ed2bcdcc1d5cb64cf0a99118db896cd894d736e4fa498b199903",
                  "kitSha256": "5cc0d7d8ec7cf9134d1d700d12a752391507da87920d57de23cec1056be5e901",
                  "changed": 22,
                  "maxChannelDelta": 19
              }
          }
      },
      {
          "id": "a94-disabled-swatch1-check-dpr1-s2",
          "ruling": "Analyst A94 (A61.1/A67/A79): exact per-capture permanent pins for 3 desktop dpr=1 s=2 disabled captures (18 interior AA px, maxChannelDelta <= 8) on swatch1 16 px check icon with equal values and rects; w412-dpr1-s2 stays at 0 px",
          cause: A94_CAUSE,
          "removalTrigger": "permanent",
          "state": "disabled",
          "dpr": 1,
          "scale": 2,
          "touch": false,
          "count": 3,
          "pixels": {
              "w1440-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "812caa6e07cb31fed16a5bc440ed935269e596886738ec3ca7d3070cb7bebc0c",
                  "kitSha256": "fdeaa15eabec9566dd6885b3eea0e27a1ad1ca3b25ffb2d3128db262a2898245",
                  "changed": 18,
                  "maxChannelDelta": 8
              },
              "w1280-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "812caa6e07cb31fed16a5bc440ed935269e596886738ec3ca7d3070cb7bebc0c",
                  "kitSha256": "fdeaa15eabec9566dd6885b3eea0e27a1ad1ca3b25ffb2d3128db262a2898245",
                  "changed": 18,
                  "maxChannelDelta": 8
              },
              "w1024-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "812caa6e07cb31fed16a5bc440ed935269e596886738ec3ca7d3070cb7bebc0c",
                  "kitSha256": "fdeaa15eabec9566dd6885b3eea0e27a1ad1ca3b25ffb2d3128db262a2898245",
                  "changed": 18,
                  "maxChannelDelta": 8
              }
          }
      },
      {
          "id": "a94-disabled-hover-swatch1-check-dpr1-s2",
          "ruling": "Analyst A94 (A61.1/A67/A79): exact per-capture permanent pins for 3 desktop dpr=1 s=2 disabled-hover captures (18 interior AA px, maxChannelDelta <= 8) on swatch1 16 px check icon with equal values and rects; w412-dpr1-s2 stays at 0 px",
          cause: A94_CAUSE,
          "removalTrigger": "permanent",
          "state": "disabled-hover",
          "dpr": 1,
          "scale": 2,
          "touch": false,
          "count": 3,
          "pixels": {
              "w1440-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "812caa6e07cb31fed16a5bc440ed935269e596886738ec3ca7d3070cb7bebc0c",
                  "kitSha256": "fdeaa15eabec9566dd6885b3eea0e27a1ad1ca3b25ffb2d3128db262a2898245",
                  "changed": 18,
                  "maxChannelDelta": 8
              },
              "w1280-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "812caa6e07cb31fed16a5bc440ed935269e596886738ec3ca7d3070cb7bebc0c",
                  "kitSha256": "fdeaa15eabec9566dd6885b3eea0e27a1ad1ca3b25ffb2d3128db262a2898245",
                  "changed": 18,
                  "maxChannelDelta": 8
              },
              "w1024-dpr1-s2": {
                  "v138Size": "228x114",
                  "kitSize": "228x114",
                  "v138Sha256": "812caa6e07cb31fed16a5bc440ed935269e596886738ec3ca7d3070cb7bebc0c",
                  "kitSha256": "fdeaa15eabec9566dd6885b3eea0e27a1ad1ca3b25ffb2d3128db262a2898245",
                  "changed": 18,
                  "maxChannelDelta": 8
              }
          }
      }
  ],
};
