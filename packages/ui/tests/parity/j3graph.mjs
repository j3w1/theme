// J3Graph against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 20 renders via #states .usage-spec[data-example=J3Graph] > .j3-stack > .j3-stack
// (Usage.vue:490-496: groupedNodes, teams, groupedLinks, modelValue="plan", height=520, graphLegend).
// Parity runs with reducedMotion="reduce", so live comet animation on the "Draft" link is deterministically paused on both sides.
// Analyst A120 + A124 + A126: permanent allowances from hosted parity runs 50770055080 (AWS) and 50773437808 (Azure) cover:
// - A120: edge-hot focus background (#140a0a -> color.v5.selected #140808, maxChannelDelta 2 across 74 captures, 6 on 2 DPR-1 AA pixels);
// - A124(1): w412 s1 +2.3359375 px horizontal shift (v1.38 graph.js:460 keeps stale pre-font fitPlane width on 8 captures/state);
// - A124(2): s2 200% text routing stubs on 12 desktop captures/state (v1.38 routing.js emits 7/12 px stubs below its 16 px rule; w412-touch s2 stays 0 px); the 4 w412-fine s2 captures/state have their own pins (A344, A358, A359, A392, A397);
// - A124(3) / A59(b): 2 DPR-1 default captures (w412-dpr1-s1.3, w412-touch-dpr1-s2) with 6 antialiased pixels on the 9x9 Working J3Status SVG under v1.38 div.usage-spec subpixel dy.
const v138 = "#states .usage-spec[data-example=J3Graph] > .j3-stack > .j3-stack";
const kit = "#pg-graph";

export default {
  id: "j3graph",
  route: "/components/j3graph/",
  v138: { hash: "j3graph" },
  kit: {
    fixture: "/tests/browser/parity-graph.ts",
    component: "J3Graph",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    viewport: ".j3-graph",
    edge: '.j3-graph svg > g[tabindex="0"]:first-of-type',
    endpointBody: ".j3-graph button:nth-of-type(2) .j3-node-body, .j3-graph button:nth-of-type(2) .j3-node-chip-body",
  },
  states: {
    default: {
      inventory: "Default",
      drive: "rest",
      v138,
      kit,
    },
    "edge-hot": {
      inventory: "Default (edge hot on focus)",
      drive: "focus",
      target: "edge",
      v138,
      kit,
    },
  },
  allow: [
    {
      "id": "a120-edge-hot-endpoint-bg",
      "ruling": "Analyst A120: map .j3-node.is-edge-hot .j3-node-body fill to color.v5.selected",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "part": "endpointBody",
      "property": "background-color",
      "v138": "rgb(20, 10, 10)",
      "kit": "rgb(20, 8, 8)"
    },
    {
      "id": "a124-a59b-default-w412-dpr1-working-glyph",
      "ruling": "Analyst A124 / A126 / A59(b) (permanent, A115 class): v1.38 div.usage-spec subpixel dy shift (A15) produces 6 antialiased pixels on the identical 9x9 Working J3Status SVG path at DPR 1 w412 (0 px at DPR 1.25/1.5/2; A126 byRunnerClass pins AWS 50770055080 vs Azure 50773437808; re-check on #451)",
      "cause": "A124 / A126: v1.38 div.usage-spec subpixel dy shift (A15) on identical 9x9 Working J3Status SVG at DPR 1 w412 (AWS 50770055080 and Azure 50773437808)",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 412,
      "dpr": 1,
      "pixels": {
        "w412-dpr1-s1.3": {
          "v138Size": "370x700",
          "kitSize": "370x700",
          "v138Sha256": "aca69a1694320de20c2d914ad03a2d7d66004530347c6a7503711b792f97b5dc",
          "kitSha256": "42f011323dd873d5bf34e31cea1fa9dae64b0c835ec30997329b251c65625f56",
          "changed": 6,
          "maxChannelDelta": 13
        },
        "w412-touch-dpr1-s2": {
          "byRunnerClass": {
            "aws": {
              "v138Size": "374x731",
              "kitSize": "374x731",
              "v138Sha256": "b9ecc3deb7286e45c5a16d7fda6427d07c962e51b7565b81ce559cf95d42dfd7",
              "kitSha256": "be78b375a5f16281d820aff1e8fd3ef9c8b0cb0ac31eacd711b1733651e2fcf3",
              "changed": 6,
              "maxChannelDelta": 12
            },
            "azure": {
              "passAtZero": true
            }
          }
        },
        "w412-touch-dpr1-s1.3": {
          "byRunnerClass": {
            "aws": {
              "passAtZero": true
            },
            "azure": {
              "v138Size": "374x700",
              "kitSize": "374x700",
              "v138Sha256": "05911795464732050e5c82bb630bbd05efc9a7b0857211fe365b229d18261c43",
              "kitSha256": "36caecc7fe6088fb1d98d5e3ba8c3e496030d803995d2bb1d8bf7493cae929ea",
              "changed": 6,
              "maxChannelDelta": 13
            }
          }
        }
      }
    },
    {
      "id": "a124-default-w412-s1-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 graph.js:460 returns early on document.fonts.ready when sizes=[73,73,73] look unchanged, leaving 'Draft' at pre-font fallback width 25.65625 px (x_min=-44.828125) vs kit loaded Hack Nerd Font Bold 35 px (x_min=-49.5, exact delta +2.3359375 px) on the 8 w412 s1 captures per state",
      "cause": "A124: v1.38 graph.js:460 keeps the pre-font fitPlane width",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 412,
      "scale": 1,
      "pixels": {
        "w412-dpr1-s1": {
          "v138Size": "370x700",
          "kitSize": "370x700",
          "v138Sha256": "78a0b3247a60fa6174d254db1a66bccc8bea0216e070f0f3b76d899b29b5b056",
          "kitSha256": "31f3e5d8887198fada1f8b6952145d11bf37b039be53987fc97498b54f7f73f0",
          "changed": 17935
        },
        "w412-dpr1.25-s1": {
          "v138Size": "463x875",
          "kitSize": "463x875",
          "v138Sha256": "680199a3d8c63127ba00e0259b65981906da9f99c10f40bb8b57c486e130deaf",
          "kitSha256": "0985d7052c69eaeaf15ffca88464aa2eaba13c3327356b19687b95cb21d92401",
          "changed": 26410
        },
        "w412-dpr1.5-s1": {
          "v138Size": "555x1050",
          "kitSize": "555x1050",
          "v138Sha256": "5a6e0e840970fcc665f569aea6e6957358438a4a6e0df757f1179562d54b55b9",
          "kitSha256": "1ab5b0a4d36c9a842e3117c26cfcab4d50331e45f36e79f6edd519e85e781c25",
          "changed": 35355
        },
        "w412-dpr2-s1": {
          "v138Size": "740x1400",
          "kitSize": "740x1400",
          "v138Sha256": "ad180ebc2fafffd2d1b0bb61b920694dca23b75c870fcdeb26b0924dde443400",
          "kitSha256": "51686152b35dc49cf2c32c114e704e22b3b94933fc93c9315674ed6049b7a89d",
          "changed": 56711
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "374x700",
          "kitSize": "374x700",
          "v138Sha256": "4ff27908b440993355cc3f0a3c29389b3d53308339c4851865579f1a8cdd741e",
          "kitSha256": "3d94798b53f651d06cdbe1bfc9e86658ae112d6de67b0d0fe6c40955195ad169",
          "changed": 17936
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "468x875",
          "kitSize": "468x875",
          "v138Sha256": "057d11b927dff466d21b1040a6b1070c1a66f799b96ac2ad34e1e438d7c5bf3c",
          "kitSha256": "d135360f7452161f4a942bc5fc8b17793adea7d6a2138342368c48b2aaa2c48b",
          "changed": 26360
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "561x1050",
          "kitSize": "561x1050",
          "v138Sha256": "2e30a62bbe9be58483bee4eabb7e86e3fd0caf8eb50acf9314edf9c79c7a5cec",
          "kitSha256": "2885e04c7877230b4c7eb434674ba617fbef21683b919c7a5514e2cfba77c66a",
          "changed": 35355
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "748x1400",
          "kitSize": "748x1400",
          "v138Sha256": "86b30a84b4453b4b5d7eceb1f31c2be6399f9c82591df415d12333e1257c72e9",
          "kitSha256": "3020864ae632f4d621420dca070e25f4c6acf665eb4f8f3c216ef6968ed60c69",
          "changed": 56710
        }
      }
    },
    {
      "id": "a124-edge-hot-w412-s1-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 graph.js:460 returns early on document.fonts.ready when sizes=[73,73,73] look unchanged, leaving 'Draft' at pre-font fallback width 25.65625 px (x_min=-44.828125) vs kit loaded Hack Nerd Font Bold 35 px (x_min=-49.5, exact delta +2.3359375 px) on the 8 w412 s1 captures per state (A126 byRunnerClass pins AWS 50770055080 vs Azure 50773437808 on DPR 1)",
      "cause": "A124: v1.38 graph.js:460 keeps the pre-font fitPlane width (A126: AWS 50770055080 vs Azure 50773437808 on DPR 1)",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "scale": 1,
      "pixels": {
        "w412-dpr1-s1": {
          "byRunnerClass": {
            "aws": {
              "v138Size": "370x700",
              "kitSize": "370x700",
              "v138Sha256": "65929ce299f7a7b33d7f246d6f0565555271e9cf0837a4f4becb0e3058bbbcb1",
              "kitSha256": "a4bdb35c1876e7c9254f7feb805303d937c15e1cd3b5a8b3e807f0696e0f89bf",
              "changed": 45622
            },
            "azure": {
              "v138Size": "370x700",
              "kitSize": "370x700",
              "v138Sha256": "65929ce299f7a7b33d7f246d6f0565555271e9cf0837a4f4becb0e3058bbbcb1",
              "kitSha256": "392a1329ecc0a511c1e9062369d347fbca5b00957c57b568a2f5ffbca63dfdea",
              "changed": 45622
            }
          }
        },
        "w412-dpr1.25-s1": {
          "v138Size": "463x875",
          "kitSize": "463x875",
          "v138Sha256": "cbf08fdbdf5eb98268de5d94464e628931b8df3b01288c08c72fe2376bb73db3",
          "kitSha256": "7435be11e3ebaf21cc3fbe474013266dec4d3453aad8220eae3eb53068cd06d2",
          "changed": 70005
        },
        "w412-dpr1.5-s1": {
          "v138Size": "555x1050",
          "kitSize": "555x1050",
          "v138Sha256": "a4aa93812e6a448cc9061214fb4c751200b1a79c514251d334c382c49c954fd4",
          "kitSha256": "1ca1a3682f111de0d1684f7112ef5f903a00f1cd260c4133283b20b4d7637323",
          "changed": 98796
        },
        "w412-dpr2-s1": {
          "v138Size": "740x1400",
          "kitSize": "740x1400",
          "v138Sha256": "e04aab2bc91db7924095aa84f687520d76937bdebcce5b9b3130a7bd730e688f",
          "kitSha256": "dd309796b53d529f669a8bec93a725bb783048ff83ed84f454c5bf0e61036b5b",
          "changed": 169448
        },
        "w412-touch-dpr1-s1": {
          "byRunnerClass": {
            "aws": {
              "v138Size": "374x700",
              "kitSize": "374x700",
              "v138Sha256": "ed560213ccb9853eb8efbcc475e671bc866837c60b671256d42c0e42aca088a2",
              "kitSha256": "0e4c3ef4e5d8414e3f1b557b8fc492bd3f4f035643b565f7626e65dc891b5a4e",
              "changed": 45622
            },
            "azure": {
              "v138Size": "374x700",
              "kitSize": "374x700",
              "v138Sha256": "13e66503192190e5198509f1fc97f4945249d635bac9bba3b42071bb88532423",
              "kitSha256": "5c1b9db44161b5795045c9a1374f4b5ef836a24dc736b17359bf639d94cf2f01",
              "changed": 45622
            }
          }
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "468x875",
          "kitSize": "468x875",
          "v138Sha256": "861bcc26c073e94b4fd4975ebba217165498a275962946a81ced811a5f6e3b15",
          "kitSha256": "27c82715bd183e7399a5cee191e945716b5595d0e4cb16eb6726c1ab25c52c30",
          "changed": 69927
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "561x1050",
          "kitSize": "561x1050",
          "v138Sha256": "3ee4fc6e34c5a08eeb93663b58fd17fae97847bbc6db1bd85b0404d4ce261bd9",
          "kitSha256": "ca1d81b543d06f425eba74828135f8567450237e6798660a86e26b0aa005ecb9",
          "changed": 98796
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "748x1400",
          "kitSize": "748x1400",
          "v138Sha256": "27bae04301b0841c670bfefb29349ae670d00b9e2ab12b8c6dacff9d88054d96",
          "kitSha256": "e3aed58bbe388f21398125aed8d1188053501bfa91e19e15f74a92f673f8a8ba",
          "changed": 169447
        }
      }
    },
    {
      "id": "a124-default-s2-w412-fine-edge-height",
      "ruling": "Analyst A124 + A344 + A358 + A359 + A392 + A397 (permanent): v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left. Equal bytes in hosted runs 51566536988 and 51568046193",
      "cause": "A124 + A344 + A392: v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 168.13336181640625,
      "kit": 21.01666259765625
    },
    {
      "id": "a124-default-s2-w412-fine-edge-width",
      "ruling": "Analyst A124 + A344 + A358 + A359 + A392 + A397 (permanent): v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left. Equal bytes in hosted runs 51566536988 and 51568046193",
      "cause": "A124 + A344 + A392: v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 52.541664123535156,
      "kit": 63.858306884765625
    },
    {
      "id": "a124-default-s2-w1024-fine-edge-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 48.6986083984375,
      "kit": 22.086029052734375
    },
    {
      "id": "a124-default-s2-w1024-fine-edge-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 267.84246826171875,
      "kit": 91.741943359375
    },
    {
      "id": "a124-default-s2-w1024-fine-endpoint-body-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "height",
      "v138": 238.623291015625,
      "kit": 249.741943359375
    },
    {
      "id": "a124-default-s2-w1024-fine-endpoint-body-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "width",
      "v138": 181.8082275390625,
      "kit": 190.27960205078125
    },
    {
      "id": "a124-default-s2-w1280-fine-edge-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 48.6986083984375,
      "kit": 22.086029052734375
    },
    {
      "id": "a124-default-s2-w1280-fine-edge-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 267.84246826171875,
      "kit": 91.741943359375
    },
    {
      "id": "a124-default-s2-w1280-fine-endpoint-body-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "height",
      "v138": 238.623291015625,
      "kit": 249.741943359375
    },
    {
      "id": "a124-default-s2-w1280-fine-endpoint-body-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "width",
      "v138": 181.8082275390625,
      "kit": 190.27960205078125
    },
    {
      "id": "a124-default-s2-w1440-fine-edge-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 48.6986083984375,
      "kit": 22.086029052734375
    },
    {
      "id": "a124-default-s2-w1440-fine-edge-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 267.84246826171875,
      "kit": 91.741943359375
    },
    {
      "id": "a124-default-s2-w1440-fine-endpoint-body-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "height",
      "v138": 238.623291015625,
      "kit": 249.741943359375
    },
    {
      "id": "a124-default-s2-w1440-fine-endpoint-body-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "width",
      "v138": 181.8082275390625,
      "kit": 190.27960205078125
    },
    {
      "id": "a124-default-s2-w412-fine-pixels",
      "ruling": "Analyst A124 + A344 + A358 + A359 + A392 + A397 (permanent): v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left. Equal bytes in hosted runs 51566536988 and 51568046193",
      "cause": "A124 + A344 + A392: v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 412,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w412-dpr1-s2": {
          "v138Size": "370x731",
          "kitSize": "370x731",
          "v138Sha256": "24145df62471d0c666da1864c2ffb3c650dcbbfafeec2ca02e6a2c23bde03ce0",
          "kitSha256": "8f78306d2cf32a146bb30220db6c7a9ca1bbd3fb769f2e091bf058efca90f242",
          "changed": 33561
        },
        "w412-dpr1.25-s2": {
          "v138Size": "463x914",
          "kitSize": "463x914",
          "v138Sha256": "6cf6b9c2d0655446fac2b86b129256e4995627e3ebcbe6531681981d419da400",
          "kitSha256": "511582e9b042262fa47970262f00128a8dc440f0173b7e1dfed8014e71f0c96b",
          "changed": 48749
        },
        "w412-dpr1.5-s2": {
          "v138Size": "555x1097",
          "kitSize": "555x1097",
          "v138Sha256": "9c4b0823b5bb4d4300fcd27d5cde04473e9697d6d51a28322a1704598d0b02d6",
          "kitSha256": "cc52c47369408f2b2800f54a5b43b790ce9b15790011714caa822bb5c44c7542",
          "changed": 67514
        },
        "w412-dpr2-s2": {
          "v138Size": "740x1462",
          "kitSize": "740x1462",
          "v138Sha256": "fd50f2f41e92357edcbf16fa3f9712be7381ad7eda17955c33a686bed1fbf9b6",
          "kitSha256": "170fbd332d37835c4b6a7702ec24a4c0d99bb609715ae4fe8072bf7eee9fef03",
          "changed": 114579
        }
      }
    },
    {
      "id": "a124-default-s2-w1024-fine-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w1024-dpr1-s2": {
          "v138Size": "722x599",
          "kitSize": "722x599",
          "v138Sha256": "a14350a8cf675f59fcb82b37b385bf32e49e10d0adc1d96b4bbd098f1559b426",
          "kitSha256": "b0b2c3d411a7de4571756a53e6549a0d77250acc8317d4219a1341151593aa59",
          "changed": 49816
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "903x749",
          "kitSize": "903x749",
          "v138Sha256": "1d68b06b4a932f3e4860ce6512871ca3690b87472dfb10994fc6212fef81be67",
          "kitSha256": "5d66d43da48f0e1ebd5a58c6bad3f27ba0a0281631d9df1427edbae04766adcd",
          "changed": 72906
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1083x899",
          "kitSize": "1083x899",
          "v138Sha256": "5c7686a1390bdda9a3f15afc478bbc879586a97457457118b9239315c6e79ce1",
          "kitSha256": "3709a5c275841fec69649e48392003d90d9797272c065a2e0cd96bd0f50dfc62",
          "changed": 100577
        },
        "w1024-dpr2-s2": {
          "v138Size": "1444x1198",
          "kitSize": "1444x1198",
          "v138Sha256": "6fee7ce8e3ef9d8ff52f4a73d7f444c6318a157047d5b64905b7791df9a0b371",
          "kitSha256": "b400e49ca3274b22163bc6627e238dff6bdb3853f5195f5bbcc19a09e232ab44",
          "changed": 171121
        }
      }
    },
    {
      "id": "a124-default-s2-w1280-fine-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w1280-dpr1-s2": {
          "v138Size": "742x599",
          "kitSize": "742x599",
          "v138Sha256": "9b4621b6a349217a935c5c77dad130da9617fe0de49573c7bf5d59d5066f1d17",
          "kitSha256": "50ce0cab93976e815783e6c33eb8d5e87e9bc3dedb8aa08a70131d9e8f800bb2",
          "changed": 49815
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "928x749",
          "kitSize": "928x749",
          "v138Sha256": "df058e59ea45c8c138f8e56dcd442c52a782fd690b1033dfb32655a25238dd25",
          "kitSha256": "a39ddcbf4536c8d6357749b9fc04ab6d47fc5bf72f35a031837d3701ef2d3f54",
          "changed": 72397
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1113x899",
          "kitSize": "1113x899",
          "v138Sha256": "a8c1b99adb9fe1fef536756c89f4e0f9746884c4317e592953bfce68fb81d24d",
          "kitSha256": "c7e506638e97a5b5253bbcc6c6a8c352960edf248b22fbc2e32553e271a49b89",
          "changed": 100577
        },
        "w1280-dpr2-s2": {
          "v138Size": "1484x1198",
          "kitSize": "1484x1198",
          "v138Sha256": "93a1beb86b370b19441b1049b093fdba41bc1dcb46db25fa91927f5dbd9f6f12",
          "kitSha256": "d1d8c32fb3902593d31a89f9620af8db51191092745c4b8b3bc0edbaa26e3560",
          "changed": 171119
        }
      }
    },
    {
      "id": "a124-default-s2-w1440-fine-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "default",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "742x599",
          "kitSize": "742x599",
          "v138Sha256": "11b4286b639691172825b3d7b5f298892ff3ef8814d8fcf4fca2deff72b0d198",
          "kitSha256": "75dd7d4e7458c0dd7312140dc76bc28de930ba62d753ccf8197b9b44c423add4",
          "changed": 49816
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "928x749",
          "kitSize": "928x749",
          "v138Sha256": "51cb610ceb58326e1eefd7b1a1dd4292ede275caa4297d89c15c4eba2e477ed5",
          "kitSha256": "0fe25e6e22794d6e3a663271d07556fe273fe96c5cccfa4d2ebda83700200451",
          "changed": 72397
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1113x899",
          "kitSize": "1113x899",
          "v138Sha256": "5fff974086d242fdc5fe2b2d8bf271dfd72888438a664f3abada9765fedb29af",
          "kitSha256": "f550e99e350f283acac4a42240b6436d8b525691151c11c72cb1a5a5638d2dcd",
          "changed": 100577
        },
        "w1440-dpr2-s2": {
          "v138Size": "1484x1198",
          "kitSize": "1484x1198",
          "v138Sha256": "59f134e92c6fedaf187393b3d70c7b1626e5f70e7d4d0a2c2b3fda28d96e7b11",
          "kitSha256": "a0117fab88f5c7fb8e9b27d3781704d5a9566358f289ba7aa4fa6c50dac7bb1f",
          "changed": 171118
        }
      }
    },
    {
      "id": "a124-edge-hot-s2-w412-fine-edge-height",
      "ruling": "Analyst A124 + A344 + A358 + A359 + A392 + A397 (permanent): v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left. Equal bytes in hosted runs 51566536988 and 51568046193",
      "cause": "A124 + A344 + A392: v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 168.13336181640625,
      "kit": 21.01666259765625
    },
    {
      "id": "a124-edge-hot-s2-w412-fine-edge-width",
      "ruling": "Analyst A124 + A344 + A358 + A359 + A392 + A397 (permanent): v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left. Equal bytes in hosted runs 51566536988 and 51568046193",
      "cause": "A124 + A344 + A392: v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 52.541664123535156,
      "kit": 63.858306884765625
    },
    {
      "id": "a124-edge-hot-s2-w1024-fine-edge-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 48.6986083984375,
      "kit": 22.086029052734375
    },
    {
      "id": "a124-edge-hot-s2-w1024-fine-edge-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 267.84246826171875,
      "kit": 91.741943359375
    },
    {
      "id": "a124-edge-hot-s2-w1024-fine-endpoint-body-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "height",
      "v138": 238.623291015625,
      "kit": 249.741943359375
    },
    {
      "id": "a124-edge-hot-s2-w1024-fine-endpoint-body-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "width",
      "v138": 181.8082275390625,
      "kit": 190.27960205078125
    },
    {
      "id": "a124-edge-hot-s2-w1280-fine-edge-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 48.6986083984375,
      "kit": 22.086029052734375
    },
    {
      "id": "a124-edge-hot-s2-w1280-fine-edge-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 267.84246826171875,
      "kit": 91.741943359375
    },
    {
      "id": "a124-edge-hot-s2-w1280-fine-endpoint-body-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "height",
      "v138": 238.623291015625,
      "kit": 249.741943359375
    },
    {
      "id": "a124-edge-hot-s2-w1280-fine-endpoint-body-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "width",
      "v138": 181.8082275390625,
      "kit": 190.27960205078125
    },
    {
      "id": "a124-edge-hot-s2-w1440-fine-edge-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "height",
      "v138": 48.6986083984375,
      "kit": 22.086029052734375
    },
    {
      "id": "a124-edge-hot-s2-w1440-fine-edge-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "edge",
      "property": "width",
      "v138": 267.84246826171875,
      "kit": 91.741943359375
    },
    {
      "id": "a124-edge-hot-s2-w1440-fine-endpoint-body-height",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "height",
      "v138": 238.623291015625,
      "kit": 249.741943359375
    },
    {
      "id": "a124-edge-hot-s2-w1440-fine-endpoint-body-width",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "part": "endpointBody",
      "property": "width",
      "v138": 181.8082275390625,
      "kit": 190.27960205078125
    },
    {
      "id": "a124-edge-hot-s2-w412-fine-pixels",
      "ruling": "Analyst A124 + A344 + A358 + A359 + A392 + A397 (permanent): v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left. Equal bytes in hosted runs 51566536988 and 51568046193",
      "cause": "A124 + A344 + A392: v1.38 routes the lines differently at 412 px and 200 % text and leaves out the Review link, which the kit draws; the first line, which this test measures and highlights, is therefore another one; A392: the Review line keeps 6 px from its own frame, so its label sits further out and the drawing is centred about 5 px further left",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w412-dpr1-s2": {
          "v138Size": "370x731",
          "kitSize": "370x731",
          "v138Sha256": "e2756e65dc0b6368d476465ffa4a325732ce3bfb0d814f27ff38263c321d3d58",
          "kitSha256": "f009c26c2e2e197a96c8898682e07c3425186b448374e74e9b17fad9ad2efb14",
          "changed": 110913
        },
        "w412-dpr1.25-s2": {
          "v138Size": "463x914",
          "kitSize": "463x914",
          "v138Sha256": "93f9fd41c4b00d0a79d5b369cd7e458780683dcb67cda05c36298621b251cb41",
          "kitSha256": "c20d58cd1db536dc82debe0c47e302de51f776d7db25ecbb9b131ecf7340e5c5",
          "changed": 170683
        },
        "w412-dpr1.5-s2": {
          "v138Size": "555x1097",
          "kitSize": "555x1097",
          "v138Sha256": "4b5e3d47fc44efa27fe55ea35d6261b5bf04b84454314f8f490fe2a25f36b1d1",
          "kitSha256": "9c7e90741a6268d0a106e9bd08aec71f872b9823a1f144814d8b229eb0d7ed22",
          "changed": 245230
        },
        "w412-dpr2-s2": {
          "v138Size": "740x1462",
          "kitSize": "740x1462",
          "v138Sha256": "d3e2531ddea6cdf685c80d89e6edcd96616c9867472b89ddb7eba3530b2ecc3b",
          "kitSha256": "f84fdb88627b08993d312a581e036790b3a5203bbeb2e8d4d6b08cc56e583f8d",
          "changed": 432223
        }
      }
    },
    {
      "id": "a124-edge-hot-s2-w1024-fine-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w1024-dpr1-s2": {
          "v138Size": "722x599",
          "kitSize": "722x599",
          "v138Sha256": "210fc2455a0f16c14c4a8e424928a7c0ce7075984d2a0cbeaa424e91f7d774e3",
          "kitSha256": "fe257510240d1bc3073cf33d2d78fd5043f261a383b1348e36f904f65ce122ff",
          "changed": 104083
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "903x749",
          "kitSize": "903x749",
          "v138Sha256": "5be3f52a609d1ae1843fbe3fe7f7913517d5786a62abb38d35b704a1546a100a",
          "kitSha256": "c825496f4488d96817ecdc36907c1360865cb65f452607810da0aa552c514677",
          "changed": 159878
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "1083x899",
          "kitSize": "1083x899",
          "v138Sha256": "14dc9d3f4ce5b17a40cb1365b8b79161d018f542438d4aa7ab9e6291ee25df00",
          "kitSha256": "ffedc38d0a3cafec187e94a4f69df8f282cade405938ba8dc8c12ec10f30bb9e",
          "changed": 227065
        },
        "w1024-dpr2-s2": {
          "v138Size": "1444x1198",
          "kitSize": "1444x1198",
          "v138Sha256": "0da9b71ed7378ee397d2aec6285aab1a355ac56edb7ea1f49bbe5daa31e92917",
          "kitSha256": "06b6ed9faec3db60cbd6bda4e4dee837d5514af30cdac7416aa5e84bb2ba8448",
          "changed": 395795
        }
      }
    },
    {
      "id": "a124-edge-hot-s2-w1280-fine-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w1280-dpr1-s2": {
          "v138Size": "742x599",
          "kitSize": "742x599",
          "v138Sha256": "8bcd11aa146906235ff5986fc2d82d7e4be2f7cf4555ec9f745399919f2aedb5",
          "kitSha256": "0c522454e53b32f2ac1fadc2c027147208e34fa6ae018ea11b2754f17245d13c",
          "changed": 104082
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "928x749",
          "kitSize": "928x749",
          "v138Sha256": "8d2d433ef513bd4415ca1767aeb38436c2725a50c4e6a9f25868fa9ea1994489",
          "kitSha256": "8d869202cc08073829d784ec2d9500096155cecf0b2ef33f7d297dcf19c1d940",
          "changed": 159440
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "1113x899",
          "kitSize": "1113x899",
          "v138Sha256": "c087e759c6754b4867a94002f54b2aa71183255f572638addc44a6763d7578f0",
          "kitSha256": "a3b22dbeb247cd366ee7175767fbf980d7e5812b05bb61dfc507f69d3504d7c9",
          "changed": 227065
        },
        "w1280-dpr2-s2": {
          "v138Size": "1484x1198",
          "kitSize": "1484x1198",
          "v138Sha256": "2a09b9478110a5c2cce88ae0a9050f5a0978a7f06ea07f2dafe62aa6db4d2754",
          "kitSha256": "7f07715863304cfe93afccf6df8ace3c24e76928e096422858bfb53c4bb2e2c5",
          "changed": 395794
        }
      }
    },
    {
      "id": "a124-edge-hot-s2-w1440-fine-pixels",
      "ruling": "Analyst A124 (permanent, A87(2) class): v1.38 routing.js A* pruning/fallbacks emit 7 px and 12 px stubs violating its own >=16 px final run rule at 200% text on 12 desktop + 4 w412-fine s2 captures per state (w412-touch s2 matches at 0 px)",
      "cause": "A124: v1.38 routing.js emits stubs under its 16 px final run at 200% text",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "touch": false,
      "scale": 2,
      "pixels": {
        "w1440-dpr1-s2": {
          "v138Size": "742x599",
          "kitSize": "742x599",
          "v138Sha256": "48ea52f6efebefac17768959158c5d313d6c1a0efed838bd6e31b52db31b5335",
          "kitSha256": "442e98940a4038a5bd8a66b5bb2b46e107f3ced626a0d02330fe0d6db20de3a1",
          "changed": 104083
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "928x749",
          "kitSize": "928x749",
          "v138Sha256": "c57208f00b60ddf420645f2a10c141175705b85468563323deb9a4cec6d155e2",
          "kitSha256": "23fe65d24c128c686ba5f946a957e6f2bde0713c290e0d01771ee6d6be189f6b",
          "changed": 159440
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "1113x899",
          "kitSize": "1113x899",
          "v138Sha256": "5068a2e4e3842cbcce47ef404c104d5dd48b07f8ce632f294e65f867fef863f1",
          "kitSha256": "95728f5764412953ee2ea37cbcb1285007b67f946cb47db503896b517febd4a4",
          "changed": 227065
        },
        "w1440-dpr2-s2": {
          "v138Size": "1484x1198",
          "kitSize": "1484x1198",
          "v138Sha256": "3630aed470e0abbb078cba160a9b7b3af777d0140597d15f67d6bb717fdf6e72",
          "kitSha256": "84714cd76670162a19d951ad801ed04f394f82878707ab03e776800e6808cd94",
          "changed": 395795
        }
      }
    },
    {
      "id": "a120-edge-hot-s0p8-w412-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "scale": 0.8,
      "pixels": {
        "w412-dpr1-s0.8": {
          "v138Size": "370x700",
          "kitSize": "370x700",
          "v138Sha256": "d59d7d1ec0d066eaa3180d9c3d68bf7c383a01ae57b2189aad751eb197a2d448",
          "kitSha256": "d17441a51f4b841a1f8cc4a89b20233bd9c79663b217ff51fc1f1c3b716f5f36",
          "changed": 26262
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "463x875",
          "kitSize": "463x875",
          "v138Sha256": "3998e262b8ce762e7c18dde8d3859a0bc85eaae5ab49ca60767096c405500dcd",
          "kitSha256": "f5f5a4e35e003567adbd540d67e3a08e5076806d118857f6579df51c119f31d2",
          "changed": 41289
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "555x1050",
          "kitSize": "555x1050",
          "v138Sha256": "a244b6091edd4e5c8c52da1c9202ebde71e8c4bd14542445a7529fdc38a823d2",
          "kitSha256": "f9aad45c5c037ca1b18704331bdd44406d9d188745b6af7cd2f9dbe15dfa522f",
          "changed": 59166
        },
        "w412-dpr2-s0.8": {
          "v138Size": "740x1400",
          "kitSize": "740x1400",
          "v138Sha256": "a5fba0c8d7aed0bd33d3bf7a1f4a5f83cbc9ddc9c61b46810c220bc58715fb82",
          "kitSha256": "6bdf56460f0cefd947620a64f5df099d107a6178d00727568706869d9e5e0b0e",
          "changed": 106233
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "374x700",
          "kitSize": "374x700",
          "v138Sha256": "391eccd5c4e35c9e3d5ba5d0146229f0b47191300dd1fa80f0b75f2a26f469c5",
          "kitSha256": "6820f8a1579bc2c38ad047b3836a5ebec17620b7eff2da8ccc7997bb52a0bfc3",
          "changed": 26262
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "468x875",
          "kitSize": "468x875",
          "v138Sha256": "58a2efa762350f1982b6a79f9757474da348fa1230d8a9c97c7e24454de78ac5",
          "kitSha256": "5453b336cecf00238771e8f0dd346f7541463a702e9706db728e69ae6ddc6d4e",
          "changed": 41576
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "561x1050",
          "kitSize": "561x1050",
          "v138Sha256": "47eeef5056d0eb42c5d22eae3e16b73811499dc0c4a04e2095ce3fd43b6c9735",
          "kitSha256": "bdfbacf1e8700e7dd3654ff5beee6847634aa90b7ea184c8179e132a6b0cfb57",
          "changed": 59166
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "748x1400",
          "kitSize": "748x1400",
          "v138Sha256": "0dd394aa544b68510a007b71e0041278bf385531047a58cf3b8dea7e66444710",
          "kitSha256": "48c535ac040117f1dfe1208b62094258a4ee2a6685239ee87cba2c02ee1b308a",
          "changed": 106233
        }
      }
    },
    {
      "id": "a120-edge-hot-s0p8-w1024-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "scale": 0.8,
      "pixels": {
        "w1024-dpr1-s0.8": {
          "v138Size": "722x592",
          "kitSize": "722x592",
          "v138Sha256": "19625242731e61926338b2de75f1afe4c8421c4609d327684bfdcaccd289eb59",
          "kitSha256": "9295c986a2922aad51e8e04355c5e857bcd575f698514a42e4d73292f1bffa1d",
          "changed": 26275
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "903x740",
          "kitSize": "903x740",
          "v138Sha256": "84bf8753031512fc326f367726e0ae591020676a912822271b5ec50f4cbee53b",
          "kitSha256": "04debc96279d5ce01b514a1b9231096f2eb9aa94f33581e1f48105687fcbb8cd",
          "changed": 40231
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "1083x888",
          "kitSize": "1083x888",
          "v138Sha256": "da241be73a39f475901706eb77b699ed1aca3a6d8091557c6ae31717115f7d59",
          "kitSha256": "46dd929b2590a8b8c7a9fd3653bea422bfd7c3355faca74f72eb76d89927bcd3",
          "changed": 58795
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "1444x1184",
          "kitSize": "1444x1184",
          "v138Sha256": "2bf41814fc1fa9c366368746148b57bf164023a0ca22a2c154a66df712b0dc66",
          "kitSha256": "b1e7dfa7d947c4a875f7b54b190462b42211d8c0014caf822e72324adadffa35",
          "changed": 104464
        }
      }
    },
    {
      "id": "a120-edge-hot-s0p8-w1280-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "scale": 0.8,
      "pixels": {
        "w1280-dpr1-s0.8": {
          "v138Size": "742x592",
          "kitSize": "742x592",
          "v138Sha256": "86cc551ee60b2c465db8afc9f3de0293837e569bb7cf4a265acd72be3d5181c1",
          "kitSha256": "eb761e453bf7ef9cc0324c90d0acbbb12b5a1ea9239918b6efa50c68dcfdecce",
          "changed": 26275
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "95d7e4e827fe389c0d467a509c836db56c5c05cefe7484f0b43d732cce7f022d",
          "kitSha256": "42209e801217305837504718525a04b77020963b40e26e703c06485165cdd3e3",
          "changed": 40223
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "348118ee337b1c836f751309fdd8077559fdd57830618fc52e0cfb5bdf34f25a",
          "kitSha256": "2fe48c740d7c12375d060f53b761f0ccda3737edfc87e3931bf1721cc876ed8b",
          "changed": 58795
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "c4e90112817474d3df563a8fc87c4162fcab576a01ae0acc680c87fa5cf2f0d9",
          "kitSha256": "b2a969f6832ccd5f2c701fa3ece3ebbea4023e7b1cb925c1dc462e90ccff0a9e",
          "changed": 104464
        }
      }
    },
    {
      "id": "a120-edge-hot-s0p8-w1440-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "scale": 0.8,
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "742x592",
          "kitSize": "742x592",
          "v138Sha256": "86cc551ee60b2c465db8afc9f3de0293837e569bb7cf4a265acd72be3d5181c1",
          "kitSha256": "eb761e453bf7ef9cc0324c90d0acbbb12b5a1ea9239918b6efa50c68dcfdecce",
          "changed": 26275
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "f7af5050bd57d22ed9f7dd487550cbcce8f619af59a34626db8ff313281c03ed",
          "kitSha256": "349a4eb978ce57ee96d6714c93f05b9528b23a037968264ee279e0e418af953a",
          "changed": 40224
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "2250ef8996e3f06ffc24876b8d0441efb5a20b0ad39d05f8b4e360be3675b68b",
          "kitSha256": "4a80038750dfa897dbcd2f0f58596aee57d8687d229fc0fb5c7f0cbf06839511",
          "changed": 58795
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "3af8e84b2bbae137ccff710d5accf4db1dc0ae848b82a8def1666025b1d4b7d8",
          "kitSha256": "cc9d39160f4304073df85acd8566a8525a0af5fa1df427c6094c68552aed203c",
          "changed": 104464
        }
      }
    },
    {
      "id": "a120-edge-hot-s1-w1024-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only) (A126 byRunnerClass pins AWS 50770055080 vs Azure 50773437808 on DPR 1)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected (A126: AWS 50770055080 vs Azure 50773437808 on DPR 1)",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "scale": 1,
      "pixels": {
        "w1024-dpr1-s1": {
          "byRunnerClass": {
            "aws": {
              "v138Size": "722x592",
              "kitSize": "722x592",
              "v138Sha256": "97af1a62ec95a50f662b2e7d3cd409e5d1a3e747ce88e0ab8171b582e57bb21d",
              "kitSha256": "d47274bf6bcea8f54bf1cd49d9094dd41777c781143ae8e1f2734b6ce8dccc1c",
              "changed": 30285
            },
            "azure": {
              "v138Size": "722x592",
              "kitSize": "722x592",
              "v138Sha256": "4d51a44ad6108637815c3f959f18489e4ba6ff9181e23aaea0518eea57169a4a",
              "kitSha256": "d47274bf6bcea8f54bf1cd49d9094dd41777c781143ae8e1f2734b6ce8dccc1c",
              "changed": 30283
            }
          }
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "903x740",
          "kitSize": "903x740",
          "v138Sha256": "7e6a5fd4fcd6796baf97cbd37f6307274b4d9510b9beacefa6a6667762348c6d",
          "kitSha256": "2c6ed2fe37edd26ae082cb3913cac5776b659f82d3c80989c074fdff4eb71a7e",
          "changed": 47120
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "1083x888",
          "kitSize": "1083x888",
          "v138Sha256": "a5af3c3116e8838a39bb14ac6d6b13b5dc07c0c74c9c231bb261d87054aa24a4",
          "kitSha256": "9c8f61c8b8824a957b331998d568880c4421e42588f1aab892c4bc65eafb06d5",
          "changed": 68398
        },
        "w1024-dpr2-s1": {
          "v138Size": "1444x1184",
          "kitSize": "1444x1184",
          "v138Sha256": "c02bfe9ef3b0416a58f12efc6d0d094bbb56f5814723a6dd93c4a3e9d0ffa3d4",
          "kitSha256": "f313d42ef8c60cf23074299cef1b2e045843afcd512f0438ca942c590c349959",
          "changed": 119980
        }
      }
    },
    {
      "id": "a120-edge-hot-s1-w1280-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only) (A126 byRunnerClass pins AWS 50770055080 vs Azure 50773437808 on DPR 1)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected (A126: AWS 50770055080 vs Azure 50773437808 on DPR 1)",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "scale": 1,
      "pixels": {
        "w1280-dpr1-s1": {
          "byRunnerClass": {
            "aws": {
              "v138Size": "742x592",
              "kitSize": "742x592",
              "v138Sha256": "58508f299918e571158899e6faaa42ed9e469bc6ef65a5a1205d1d26a68e782b",
              "kitSha256": "06b3655473864c7afbdcb9f859dff2fca6dde060fc74d76bfced4f239b046e1f",
              "changed": 30285
            },
            "azure": {
              "v138Size": "742x592",
              "kitSize": "742x592",
              "v138Sha256": "58508f299918e571158899e6faaa42ed9e469bc6ef65a5a1205d1d26a68e782b",
              "kitSha256": "3f1d7a80f51714fedc5081f367dae863a852912af7faa984e5e575010cf863ea",
              "changed": 30283
            }
          }
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "91b53215568277221f6d71212cc5fd2854d334252b28018e73d1f1d2ee6a7a09",
          "kitSha256": "efb8ea78e620a402080313097f48de604fd78a93c36bd9813894ba9d63ce4d85",
          "changed": 47129
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "bcb2f406efc233b93e7569ed04ec990d25797ece49026434be14fe13b11d370a",
          "kitSha256": "0e6460f0a4c881037c2e625b68c65274dbb303bf442d4ca4bda4d412969a6827",
          "changed": 68398
        },
        "w1280-dpr2-s1": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "6c24ca3c62ba5e3fd9b3d845c697a7ac295f0be6fc32ff4aac0c8f3fa57ae203",
          "kitSha256": "236a922b2141b257f3d8af9df34d3e8e56fc2adf0976a37897b2eea176428200",
          "changed": 119980
        }
      }
    },
    {
      "id": "a120-edge-hot-s1-w1440-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "scale": 1,
      "pixels": {
        "w1440-dpr1-s1": {
          "v138Size": "742x592",
          "kitSize": "742x592",
          "v138Sha256": "00b75a88ce83adf0f769645bc4330bb91f15aa0a81a6acf6942d6cbce2f78b1b",
          "kitSha256": "ddd43e283308b8128b1e88f28e55bf512cf3d7b4d5979c9f395b2a0b1773137b",
          "changed": 30283
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "28e349eae68d037a73d5b66d4189f613f6e7dfdd4f7234d4ad8b37eddd755610",
          "kitSha256": "1378790431614308752027ff94967b88d34f0215fdff964149eb36180659befd",
          "changed": 47131
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "23bbdd75d96bfc27cbc2eb6e25680c3547ca98a69f2d6c6585cd7d4f9c3f4a04",
          "kitSha256": "c7556727dd65fe8952bdc2a0497d99f5966c1d80e72dcbc04b64f2997a7b917d",
          "changed": 68398
        },
        "w1440-dpr2-s1": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "08f8cebdf37443f04e12d224210f5f47800530669486b08c60eeda039a497241",
          "kitSha256": "4bbaf65119ae078183a76946304d2d735fa7a40ee3fc5c3af2a0d9a050552259",
          "changed": 119973
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p15-w412-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "scale": 1.15,
      "pixels": {
        "w412-dpr1-s1.15": {
          "v138Size": "370x700",
          "kitSize": "370x700",
          "v138Sha256": "68d0fd1fe3bcecab3f409fe3cc4f701236b451368b159206a7cb0df1ea3f212f",
          "kitSha256": "0d1189576e573a9f4ccaaeb4c1c0668ecc3bd2d9f60c0eedd4e64e99a988f10e",
          "changed": 33788
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "463x875",
          "kitSize": "463x875",
          "v138Sha256": "edbab6999531401b5277c0231342bad374c3328ae6d815062d3c678e4db60680",
          "kitSha256": "b27365ec6a4b864e3ac62fc9ef6b816b6f25ddbb7a4384ec72f81ee29a415090",
          "changed": 51565
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "555x1050",
          "kitSize": "555x1050",
          "v138Sha256": "efefa445033a143b6a8a8fbd072c41d3f96fe61ee0785abfcbb649a1624b1faf",
          "kitSha256": "a5e57cb091d6cfc8b5b8b97aa2204a7c76802aefb84a1cafb7e0fab58ba54dd8",
          "changed": 74912
        },
        "w412-dpr2-s1.15": {
          "v138Size": "740x1400",
          "kitSize": "740x1400",
          "v138Sha256": "3ea77e024ea27a5c75e7990c3ba88f0223ea0375078048ceccd304f3fbd2fd00",
          "kitSha256": "e6d45969140422274c57e87b8ab108c45b4463de1c8e11e5d2afee56ff0bde4e",
          "changed": 132230
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "374x700",
          "kitSize": "374x700",
          "v138Sha256": "5e5c9499cf95660650f355a3060276c94f34ae16a86c249f8cf3a6f38c44e95e",
          "kitSha256": "4e39c96384699d82ea90ae07f999b28ae4c5c5169c935448d9262165e70abf37",
          "changed": 33788
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "468x875",
          "kitSize": "468x875",
          "v138Sha256": "6e16643218e83382e787c5c5052ee2e3014669e7bd6f8d517cb2029ac61cd5db",
          "kitSha256": "4e9bbd2486ed42cc99c688413c8d98109c14f2d2b0cc1876314145f730c0a5e3",
          "changed": 51576
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "561x1050",
          "kitSize": "561x1050",
          "v138Sha256": "4273891a1d482dab3ae3fe9386341990d36644b1718d1da9ad4d6026a7463b01",
          "kitSha256": "94fa976909ef06f95c23ccfdbcaf50c1ae00b701896d7d7e259dd6c3c43e064f",
          "changed": 74912
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "748x1400",
          "kitSize": "748x1400",
          "v138Sha256": "cc4919faab1bdd51d3eafa3a2986edaf434beeb894c6b3cdc2a6fc005aacdfd2",
          "kitSha256": "8cdfe36aea88cbd34f09034168631f06a76633b82b5f2a15ef9f04e0a20f03b8",
          "changed": 132229
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p15-w1024-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "scale": 1.15,
      "pixels": {
        "w1024-dpr1-s1.15": {
          "v138Size": "722x592",
          "kitSize": "722x592",
          "v138Sha256": "46c43808b8f7b20ac8e878055351d6bdbe0c084b3bed1099abf5a5ffad9b4be4",
          "kitSha256": "bd8feadddb92c2a83ddc0f99d6e551112409ec6b453391b728f750d9b5975cd8",
          "changed": 33861
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "903x740",
          "kitSize": "903x740",
          "v138Sha256": "d1f2556a1b0d1ac9439668f03ffa4c560d162092fb51711b9ab2a9d4345bbaf6",
          "kitSha256": "baf315032b4ef43890d208c695c5b81c5c6daac36943876146c815c918296af5",
          "changed": 52127
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "1083x888",
          "kitSize": "1083x888",
          "v138Sha256": "1e78ed2002e8923116936c7afa253f98cf0a26c8e41c4dec63e95f1b23c25e6a",
          "kitSha256": "8b1de9043456349f0caa98b5f4db89ad1d2f74e01a7a9c4379fbdd8f3345676f",
          "changed": 74543
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "1444x1184",
          "kitSize": "1444x1184",
          "v138Sha256": "4464782cd6ff0a68179b73c42a3d119d80884f5e507c8f52acb72d13e98dbf3a",
          "kitSha256": "1d09b0a2866a8892be98b9421e9f0aa2700028c68c49657dbb6e6493ccfe30a9",
          "changed": 132521
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p15-w1280-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "scale": 1.15,
      "pixels": {
        "w1280-dpr1-s1.15": {
          "v138Size": "742x592",
          "kitSize": "742x592",
          "v138Sha256": "e48b8e3c141c471574b64cb2af0289937a9f95e7efbee76a4ed94ee270507fa1",
          "kitSha256": "1a9c264c5f871b46bd857de96ec7403aeee47d2df87cad4b3322c650092bff5c",
          "changed": 33862
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "8ef6b660df53663ba1b363127344bbfeb4c0bc300547a69b605502538b58d325",
          "kitSha256": "8f8ed5c1f108b6a69e9890ec0dce5efef84620148d1c10fea90af45266f2d09e",
          "changed": 52138
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "98e68470489f60cce52d4ff6919743b3a1b6711533651a69aba0161c1143647d",
          "kitSha256": "dc7d78ca552c227f4c04de5549bf57dac582f3a3c5e70cac722dedea4852af23",
          "changed": 74543
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "3eb949e53eb006d9bea93e0e967d25357cd0dad88e7c9b69a7810a9abfb031dd",
          "kitSha256": "e5ac3c25979a7ece76da6b312f78f5f278fcf48f962af3d6ba3f6a404c3f6860",
          "changed": 132521
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p15-w1440-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "scale": 1.15,
      "pixels": {
        "w1440-dpr1-s1.15": {
          "v138Size": "742x592",
          "kitSize": "742x592",
          "v138Sha256": "e48b8e3c141c471574b64cb2af0289937a9f95e7efbee76a4ed94ee270507fa1",
          "kitSha256": "1a9c264c5f871b46bd857de96ec7403aeee47d2df87cad4b3322c650092bff5c",
          "changed": 33862
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "0a1a0a376c7c96a95965d617bda29034402ba2cc3fdaf876a0ec465e7fc8b56f",
          "kitSha256": "05bd440c5046c827f1ed44fe28e97ef8ba6b4d3d70b347199264ed2f77ce8344",
          "changed": 52136
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "938ea23163167f40e91d2591b27e95b54724dd1ce89fe71c4928d3d43308c3ec",
          "kitSha256": "6cc9581cedb65d1b49a3183cbafa47ed2770f6eec8633cf72d7b81a931dce8d1",
          "changed": 74543
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "03bb8c5f362bbc010a905b1b9b9dafc019ef153a398e6567cd98a7eedf6838c7",
          "kitSha256": "95b1b275338239b0bb2d82ab45182d73ac8d4de5342f3cc6d5c23f71ea094af3",
          "changed": 132521
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p3-w412-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "scale": 1.3,
      "pixels": {
        "w412-dpr1-s1.3": {
          "v138Size": "370x700",
          "kitSize": "370x700",
          "v138Sha256": "fcb55c524a6cb4ffc5c671f0d6aae9d164c4ec31d395a36a3a6c3c6529e13ee7",
          "kitSha256": "6e250cf40de063ffc223d97d266485237677a0530a28f0e8e7f261967e3c8afb",
          "changed": 45727
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "463x875",
          "kitSize": "463x875",
          "v138Sha256": "20b679825ab078470cb609f3e9509a6b195be71fa634adef4a5dcff534f1b7d2",
          "kitSha256": "71f4ee0d40185a6b63bc4a5c51e217bcd2c67cc437ae7bd7933f438b0d2e7b4f",
          "changed": 72364
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "555x1050",
          "kitSize": "555x1050",
          "v138Sha256": "9521b1bae6d7d1f91593acef3ee82544cd81bb9768bbcbb2509bdd350ef6794c",
          "kitSha256": "fa8bc0774a19030be42b7cdde45b9154e73a918b850a47cc0f8277fa0ec52e89",
          "changed": 103688
        },
        "w412-dpr2-s1.3": {
          "v138Size": "740x1400",
          "kitSize": "740x1400",
          "v138Sha256": "7f5bffe83282ecab00815633561fd21ab8caf293d95c0261a417bbba4ec8a6c7",
          "kitSha256": "b36b88119f76a51917a38a29349efd3093545b289acf0fb2ef0d09e40517dc42",
          "changed": 183013
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "374x700",
          "kitSize": "374x700",
          "v138Sha256": "ecca68bfec3322cdc4f7bcc129428c8e90a9d75ae4e5a243f07ed56b0312a914",
          "kitSha256": "1c176c883e0bdd7210fb956ede19ef0f428c54130ed602fc22c188bc940eb094",
          "changed": 45727
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "468x875",
          "kitSize": "468x875",
          "v138Sha256": "2b89fb5d5f0d05f29120f4743c3c7f43437a91939df51e0e9c7a053535e0394e",
          "kitSha256": "643bf19a13a650cf21436d25d0d5414097e1830373db4f2905a40890c97518e3",
          "changed": 71993
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "561x1050",
          "kitSize": "561x1050",
          "v138Sha256": "c90e3dc0ee744e11a15bb7f758dfc564d312a79b9fda1a6bf4fd04c1bb07a92a",
          "kitSha256": "6ff27e375387385a2f9d14865ce5fb45e4209634b17860aa0d04b252df805057",
          "changed": 103688
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "748x1400",
          "kitSize": "748x1400",
          "v138Sha256": "7f9ca88cd426543f5b15046b295b14821221c5f3672bfd2177e6a05713b9d8ab",
          "kitSha256": "d4c48b24ae018c0202e9d68168847a7a827c625436aa37d61ce473580ddbe682",
          "changed": 183064
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p3-w1024-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1024,
      "scale": 1.3,
      "pixels": {
        "w1024-dpr1-s1.3": {
          "v138Size": "722x592",
          "kitSize": "722x592",
          "v138Sha256": "fec2ea4cb8aed5a64c17590abc268e6782440305054d81aa1bec4641386d976a",
          "kitSha256": "2c83adebea903bd938e459cc322169710c699fa4e1221374abc9a90dc9bcce4d",
          "changed": 45831
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "903x740",
          "kitSize": "903x740",
          "v138Sha256": "668754705780dd69af4e94bf6094af3671e5ac76739436b22b6f01272c843005",
          "kitSha256": "1052b0fdacbbe3301c9d5666f2ce0843563e3d4f48d5d1fc7244e4bb37c8a893",
          "changed": 72520
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "1083x888",
          "kitSize": "1083x888",
          "v138Sha256": "2d329e1e18bcb8bc81a397f53dfc7a5546fb8a7c51fc6c4a8c25fd87e2a0380a",
          "kitSha256": "6ef4595d82aa84594972a94e98520264969f91090fd88d196c97435de11f85a8",
          "changed": 103829
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "1444x1184",
          "kitSize": "1444x1184",
          "v138Sha256": "0360234832bb92f173c7a640664ce76b9003852b146d3761be88635ff4ab7f2f",
          "kitSha256": "650cd3d9237dcecf7357dac8ee32c46416595b11cae3d60c0d54a4ff57f1af4a",
          "changed": 182877
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p3-w1280-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1280,
      "scale": 1.3,
      "pixels": {
        "w1280-dpr1-s1.3": {
          "v138Size": "742x592",
          "kitSize": "742x592",
          "v138Sha256": "af84b2924668f607642a369b044a738d93e5b78b0d2f92fd45a4f3488365f432",
          "kitSha256": "fe1f70d501968d370b1ba4a17767ff8e5c98c1444ac430e42a3900cfeac76f75",
          "changed": 45831
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "03317c7f8461e9dc638a13a581e21803ee1f27cf502309a62a163ecd86c24cd2",
          "kitSha256": "f78a57befda9cd06db25b2a5c885987c15d29515e84c194cd6e719f7aae71c5b",
          "changed": 72531
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "0fc41158f75faeafcf20516c37b61998e268385512ff55ffc354f81390a2145f",
          "kitSha256": "fcc3543a5b5ce7ababf4e5305cb8c93e2aed6e0df0e8f381b7fc285fd8765478",
          "changed": 103829
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "e7ef616bb7d27aecf39580532c5247e506e43a43ffbf4350beef4caad11063db",
          "kitSha256": "496516b30f6ec78c3e05eeb666f4a3483bafd0ec4148ef8e230623e36ebaa6ef",
          "changed": 182874
        }
      }
    },
    {
      "id": "a120-edge-hot-s1p3-w1440-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 1440,
      "scale": 1.3,
      "pixels": {
        "w1440-dpr1-s1.3": {
          "v138Size": "742x592",
          "kitSize": "742x592",
          "v138Sha256": "af84b2924668f607642a369b044a738d93e5b78b0d2f92fd45a4f3488365f432",
          "kitSha256": "fe1f70d501968d370b1ba4a17767ff8e5c98c1444ac430e42a3900cfeac76f75",
          "changed": 45831
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "928x740",
          "kitSize": "928x740",
          "v138Sha256": "ad51c7354813ad08b49a502dfa095a1ea0de642a6d5f7fa1274f2ae33c32bf3b",
          "kitSha256": "998249bcf0cbf49fe7c8a2bf00d7a452f6c87aef72f5d759de74e8ad32c902cf",
          "changed": 72532
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "1113x888",
          "kitSize": "1113x888",
          "v138Sha256": "29688cd5e5549dde03114b6ebfcc4c4453a14f173ac128457a01de166673dc56",
          "kitSha256": "87b4c49349b5d22af77a73b147f5071154193e247eb7b50768e684cb5b1a3da4",
          "changed": 103829
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "1484x1184",
          "kitSize": "1484x1184",
          "v138Sha256": "e73793383321510ccf31bcfee74b729e345f17511583523297039a617a6fb949",
          "kitSha256": "f206b3e9049532cbb0efa0b85e6f2d4ba0e63d9c4c5f0339af6e06263fb71a5a",
          "changed": 182874
        }
      }
    },
    {
      "id": "a120-edge-hot-s2-w412-pixels",
      "ruling": "Analyst A120 + A124 (permanent): map .j3-node.is-edge-hot .j3-node-body fill #140a0a to color.v5.selected #140808 (maxChannelDelta 2 across 74 non-A124 captures, 6 on 2 DPR-1 AA pixels at w1280/w1024 s1; omitted from JSON pins because parity-lib maxChannelDelta is B6 equal-values only)",
      "cause": "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      "removalTrigger": "permanent",
      "state": "edge-hot",
      "width": 412,
      "scale": 2,
      "pixels": {
        "w412-touch-dpr1-s2": {
          "v138Size": "374x731",
          "kitSize": "374x731",
          "v138Sha256": "aba5c8168436d3a1dba8cf9b959fc75024fd99bf00eb207874d5b0065dfca5b5",
          "kitSha256": "6530c8f329f5aade580960db2472009a8a3151b03040d7a347f8d130b3949853",
          "changed": 50773
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "468x914",
          "kitSize": "468x914",
          "v138Sha256": "858d42426d1c1679f8c65c357069915b66f9f0826f338b9a5b19ce7d05f6ea7f",
          "kitSha256": "324f7161fe27cc76eb9cf454272eec9ca6bbd7b94930492de40e10dfecbc6032",
          "changed": 80126
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "561x1097",
          "kitSize": "561x1097",
          "v138Sha256": "8c403b8de53bfee6b83b9c354927c2cf09c96528f4e5038a4e8694c838fd45dd",
          "kitSha256": "e3eeae4b94aad71249f5d49d562055d87e42cd8b6122301bfd9a624a76dfb115",
          "changed": 113364
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "748x1462",
          "kitSize": "748x1462",
          "v138Sha256": "9a4e59d3f1f2686831a85a11b862c9abfad5f08f85dc09ddd911265c1b6e495f",
          "kitSha256": "2044f3721d85f0c2edec611196efb9aed63da7966a0dd658c35d793d3963ee46",
          "changed": 202200
        }
      },
      "touch": true
    }
  ],
};
