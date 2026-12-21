// J3DescriptionList against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 9 draws Default (selectable="all" on hashes) and Loading skeleton in the page's States card (#states),
// plus the clean 4-row #example specimen without docs-page state classes (120/120 at 0 changed px).
// - Analyst A53 permanent allowances recorded below for #states unit 1 (.dl-v119 docs-only green, html:6413, A15)
//   and #states unit 2 (prose line-height 20.8 px vs J3Provider 18 px, A25 / D-061 / A50.1, 0 changed px). 360/360 pass.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > :first-child`;
const example = "#example .usage-spec[data-example=J3DescriptionList] > .j3-facts";
const kit = "#parity-description-list";

export default {
  id: "j3descriptionlist",
  route: "/components/j3descriptionlist/",
  v138: { hash: "j3descriptionlist" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3DescriptionList",
    props: { id: "parity-description-list" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    example: {
      inventory: 'Default (selectable="all" on hashes): #example',
      drive: "rest",
      v138: example,
      kit,
      props: {
        items: {
          Package: "@j3w1/ui · 5.0.0 proposal",
          Tarball: "j3w1-ui-5.0.0.tgz",
          Format: "Vue 3.5 components",
          Dependencies: "Vue ^3.5 peer",
        },
        selectable: "all",
      },
    },
    default: {
      inventory: 'Default (selectable="all" on hashes)',
      drive: "rest",
      v138: unit(1),
      kit,
      props: { items: { Commit: "cd721daf", Status: "✓ verified" }, selectable: "all" },
    },
    loading: {
      inventory: "Loading skeleton",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { loading: true },
    },
  },
  allow: [
    {
      "id": "a53-loading-line-height-s0-8",
      "ruling": "Analyst A53 (permanent, A25 / D-061 / A50.1): v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (0 changed px)",
      "cause": "v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (A25 / D-061 / A50.1) with 0 changed pixels.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "16.64px",
      "kit": "14.4px",
      "scale": 0.8
    },
    {
      "id": "a53-loading-line-height-s1",
      "ruling": "Analyst A53 (permanent, A25 / D-061 / A50.1): v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (0 changed px)",
      "cause": "v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (A25 / D-061 / A50.1) with 0 changed pixels.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "20.8px",
      "kit": "18px",
      "scale": 1
    },
    {
      "id": "a53-loading-line-height-s1-15",
      "ruling": "Analyst A53 (permanent, A25 / D-061 / A50.1): v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (0 changed px)",
      "cause": "v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (A25 / D-061 / A50.1) with 0 changed pixels.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "23.92px",
      "kit": "20.7px",
      "scale": 1.15
    },
    {
      "id": "a53-loading-line-height-s1-3",
      "ruling": "Analyst A53 (permanent, A25 / D-061 / A50.1): v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (0 changed px)",
      "cause": "v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (A25 / D-061 / A50.1) with 0 changed pixels.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "27.04px",
      "kit": "23.4px",
      "scale": 1.3
    },
    {
      "id": "a53-loading-line-height-s2",
      "ruling": "Analyst A53 (permanent, A25 / D-061 / A50.1): v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (0 changed px)",
      "cause": "v1.38 #states loading skeleton inherits docs prose line-height (20.8 px) vs J3Provider 18 px (A25 / D-061 / A50.1) with 0 changed pixels.",
      "removalTrigger": "permanent",
      "state": "loading",
      "part": "root",
      "property": "line-height",
      "v138": "41.6px",
      "kit": "36px",
      "scale": 2
    },
    {
      "id": "a53-default-pixels",
      "ruling": "Analyst A53 (permanent, A15): v1.38 #states unit 1 adds docs-only .dl-v119 green on \"✓ verified\" (html:6413); component cascade uses var(--color-v5-text) (verified 0 px on #example)",
      "cause": "v1.38 #states unit 1 adds docs-only .dl-v119 green on verified text (html:6413); component cascade uses color.v5.text (0 px on #example).",
      "removalTrigger": "permanent",
      "state": "default",
      "pixels": {
        "w1440-dpr1-s0.8": {
          "v138Size": "367x66",
          "kitSize": "367x66",
          "v138Sha256": "24e2765800c08084ce9c765ef9e54b6f555ad9b53ff02704913e6c048ebc9a4f",
          "kitSha256": "2d61e19831a20166f9205bccaef83896916b86414b88606a9a10288a2c0f2bc7",
          "changed": 196,
          "maxChannelDelta": 103
        },
        "w1440-dpr1-s1": {
          "v138Size": "367x74",
          "kitSize": "367x74",
          "v138Sha256": "f1536333cbfd4e2b539a1d99a60dd5bfcc3e1194ee62a1c05f293914bb3c15a9",
          "kitSha256": "23138847c80977979e73e59561dd02bfe84ac6423406c09eaaa296a789e41989",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w1440-dpr1-s1.15": {
          "v138Size": "367x79",
          "kitSize": "367x79",
          "v138Sha256": "6005d18e711acf2d3f3669dad135fa24f3aa37a8f32195652cd3a5bf2e11289f",
          "kitSha256": "ac4ca7a2e55314b7030743b6dea4986f558d54e4e453d1592529b86d07fb8d03",
          "changed": 328,
          "maxChannelDelta": 103
        },
        "w1440-dpr1-s1.3": {
          "v138Size": "367x84",
          "kitSize": "367x84",
          "v138Sha256": "ebf223996f916c93691ac5e1ff0b82c59bbe0ba7921cfee81c06d8b01a1b00e1",
          "kitSha256": "a6867c6e4670289402b9e7c966941d602f7a436c9df7958184f0a27797bae67d",
          "changed": 402,
          "maxChannelDelta": 103
        },
        "w1440-dpr1-s2": {
          "v138Size": "367x110",
          "kitSize": "367x110",
          "v138Sha256": "c1fb8eca45f85da66e8553c8564f0be9029fcc94c015649d64c1a8d163677717",
          "kitSha256": "f2720d0234315c7cdce649276862f6acc3016524fc0e7e5db879f9d9a078f8b7",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.25-s0.8": {
          "v138Size": "459x83",
          "kitSize": "459x83",
          "v138Sha256": "80ab6f7819daef05d3c82496b661c8e931d98bdbfd5757efd539f43e4fcf9a18",
          "kitSha256": "1e73d4403d7b60811bdb34860c9325f172813673b9075b6454257770ae388135",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.25-s1": {
          "v138Size": "459x93",
          "kitSize": "459x93",
          "v138Sha256": "c3c24437d223ad830adf05c12f9e967652b8ba0714a6e50e9aff95d1daff164b",
          "kitSha256": "d60615c7005d4a45888723a6c0eb5b2e65202dd708740139a9eab2d07f2ba19a",
          "changed": 394,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.25-s1.15": {
          "v138Size": "459x99",
          "kitSize": "459x99",
          "v138Sha256": "58904ad4ceed12b34de9327a33ad27e3ffbb4bca8441d1acb44a6b6889a8e4e9",
          "kitSha256": "eba0b5ccc1e714677712f0ca899e482309d42112f3f4a183311585f4ff1bab03",
          "changed": 471,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.25-s1.3": {
          "v138Size": "459x105",
          "kitSize": "459x105",
          "v138Sha256": "6e71e712e3933944446bf51e2128f12eb7577dd2317edfed05b3a1fdde3f76b1",
          "kitSha256": "f3e4a386e29d4590e8d3cc736ef56d88fe6be4641a2e1e180e30aef132da083b",
          "changed": 584,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.25-s2": {
          "v138Size": "459x138",
          "kitSize": "459x138",
          "v138Sha256": "2fe004ea7580185210425521123698117056801289b283c64c4ccc62590b7de8",
          "kitSha256": "014408bfe6ae8b5cf69ab7923e47d1e86962514641d20252e221417bf52482f1",
          "changed": 1202,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.5-s0.8": {
          "v138Size": "551x99",
          "kitSize": "551x99",
          "v138Sha256": "a4b64f976307bea8916e3cd9f1ce7e134dfd532080e274a05af8a0c3ee2d240a",
          "kitSha256": "077d8c69f95c79794cf4f8c95f738f5d3d39057c788f60a40b08d1135ef449a6",
          "changed": 331,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.5-s1": {
          "v138Size": "551x111",
          "kitSize": "551x111",
          "v138Sha256": "4e492b5da05a6a8d89edb11e8ac93e71451828a0c8d3dd6c33df752ba387a2d7",
          "kitSha256": "ebfdb980e0bf7eef8f133dafd253d358421db5f315481881364b27a4c2dc8959",
          "changed": 501,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.5-s1.15": {
          "v138Size": "551x119",
          "kitSize": "551x119",
          "v138Sha256": "eee0e50a202ff72b019b3c1f7c75c9715dbf7ad3348f1c439d0af8f5b90209ca",
          "kitSha256": "60eff85dd769c7c8e9d2bec7681bbe4556623197600fc9c09cf19c9e2545dd67",
          "changed": 635,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.5-s1.3": {
          "v138Size": "551x126",
          "kitSize": "551x126",
          "v138Sha256": "ab288b2fb8105cecf64ab755850b5a86812956f3ea157391fb8178f880a0e217",
          "kitSha256": "cd4b93340a9ccdb3142ba36be1ff0c6b81bc84facc8bd03869d7afe85d0b384b",
          "changed": 731,
          "maxChannelDelta": 103
        },
        "w1440-dpr1.5-s2": {
          "v138Size": "551x165",
          "kitSize": "551x165",
          "v138Sha256": "314a9a2ac6fb642f6efd1f2ed77a95e61940207fb12743e0a6701fc96f647e77",
          "kitSha256": "0809bbdfb939f01b1784366657beeb6c6f885228522bed932e40a53622a5907d",
          "changed": 1583,
          "maxChannelDelta": 103
        },
        "w1440-dpr2-s0.8": {
          "v138Size": "734x132",
          "kitSize": "734x132",
          "v138Sha256": "f7a004e41f77431d52db3a9267dbf7b1b3b974ac467bb95e7de9771a719189f7",
          "kitSha256": "0bcac63d84ac0784ed069f6b7676cdcc71ccd127132abee24396d58abdb8ce52",
          "changed": 570,
          "maxChannelDelta": 103
        },
        "w1440-dpr2-s1": {
          "v138Size": "734x148",
          "kitSize": "734x148",
          "v138Sha256": "cc982707ec7f47eafb8a859590b8d4a91134e27455ddd51b67f1e592c2410a4e",
          "kitSha256": "54b03fc03e094e3e7a44fdbe8d0397293b91e9185be3ec8c81df74b5b9817036",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w1440-dpr2-s1.15": {
          "v138Size": "734x158",
          "kitSize": "734x158",
          "v138Sha256": "d8662688e7f315a03e557786573a5bacd3474204f1de4a95ffcb2cdb7884e659",
          "kitSha256": "6705365cd642535a57646cb276c3e2ca451a6f283a073f9566ebd67c6360e47a",
          "changed": 1056,
          "maxChannelDelta": 103
        },
        "w1440-dpr2-s1.3": {
          "v138Size": "734x168",
          "kitSize": "734x168",
          "v138Sha256": "a8dcba2399c0df376972887df3ffde8ebbd0d76cb64bce2be1e06edae0ed7a4e",
          "kitSha256": "b2235c164b5f2697c53166a123fd76852c4c58f3657831edc747f421a1844e0d",
          "changed": 1255,
          "maxChannelDelta": 103
        },
        "w1440-dpr2-s2": {
          "v138Size": "734x220",
          "kitSize": "734x220",
          "v138Sha256": "0b44bc014cbc5ead47d5b206956b29418fe78a4c64da6db07b1d6b4c9231f360",
          "kitSha256": "d196f51a38d99752e75ad15466dbe1ae4c40a70f3477dd1952162ed1b00fdd3a",
          "changed": 2682,
          "maxChannelDelta": 103
        },
        "w1280-dpr1-s0.8": {
          "v138Size": "367x66",
          "kitSize": "367x66",
          "v138Sha256": "24e2765800c08084ce9c765ef9e54b6f555ad9b53ff02704913e6c048ebc9a4f",
          "kitSha256": "2d61e19831a20166f9205bccaef83896916b86414b88606a9a10288a2c0f2bc7",
          "changed": 196,
          "maxChannelDelta": 103
        },
        "w1280-dpr1-s1": {
          "v138Size": "367x74",
          "kitSize": "367x74",
          "v138Sha256": "f1536333cbfd4e2b539a1d99a60dd5bfcc3e1194ee62a1c05f293914bb3c15a9",
          "kitSha256": "23138847c80977979e73e59561dd02bfe84ac6423406c09eaaa296a789e41989",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w1280-dpr1-s1.15": {
          "v138Size": "367x79",
          "kitSize": "367x79",
          "v138Sha256": "6005d18e711acf2d3f3669dad135fa24f3aa37a8f32195652cd3a5bf2e11289f",
          "kitSha256": "ac4ca7a2e55314b7030743b6dea4986f558d54e4e453d1592529b86d07fb8d03",
          "changed": 328,
          "maxChannelDelta": 103
        },
        "w1280-dpr1-s1.3": {
          "v138Size": "367x84",
          "kitSize": "367x84",
          "v138Sha256": "ebf223996f916c93691ac5e1ff0b82c59bbe0ba7921cfee81c06d8b01a1b00e1",
          "kitSha256": "a6867c6e4670289402b9e7c966941d602f7a436c9df7958184f0a27797bae67d",
          "changed": 402,
          "maxChannelDelta": 103
        },
        "w1280-dpr1-s2": {
          "v138Size": "367x110",
          "kitSize": "367x110",
          "v138Sha256": "c1fb8eca45f85da66e8553c8564f0be9029fcc94c015649d64c1a8d163677717",
          "kitSha256": "f2720d0234315c7cdce649276862f6acc3016524fc0e7e5db879f9d9a078f8b7",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.25-s0.8": {
          "v138Size": "459x83",
          "kitSize": "459x83",
          "v138Sha256": "80ab6f7819daef05d3c82496b661c8e931d98bdbfd5757efd539f43e4fcf9a18",
          "kitSha256": "1e73d4403d7b60811bdb34860c9325f172813673b9075b6454257770ae388135",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.25-s1": {
          "v138Size": "459x93",
          "kitSize": "459x93",
          "v138Sha256": "c3c24437d223ad830adf05c12f9e967652b8ba0714a6e50e9aff95d1daff164b",
          "kitSha256": "d60615c7005d4a45888723a6c0eb5b2e65202dd708740139a9eab2d07f2ba19a",
          "changed": 394,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.25-s1.15": {
          "v138Size": "459x99",
          "kitSize": "459x99",
          "v138Sha256": "58904ad4ceed12b34de9327a33ad27e3ffbb4bca8441d1acb44a6b6889a8e4e9",
          "kitSha256": "eba0b5ccc1e714677712f0ca899e482309d42112f3f4a183311585f4ff1bab03",
          "changed": 471,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.25-s1.3": {
          "v138Size": "459x105",
          "kitSize": "459x105",
          "v138Sha256": "6e71e712e3933944446bf51e2128f12eb7577dd2317edfed05b3a1fdde3f76b1",
          "kitSha256": "f3e4a386e29d4590e8d3cc736ef56d88fe6be4641a2e1e180e30aef132da083b",
          "changed": 584,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.25-s2": {
          "v138Size": "459x138",
          "kitSize": "459x138",
          "v138Sha256": "2fe004ea7580185210425521123698117056801289b283c64c4ccc62590b7de8",
          "kitSha256": "014408bfe6ae8b5cf69ab7923e47d1e86962514641d20252e221417bf52482f1",
          "changed": 1202,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.5-s0.8": {
          "v138Size": "551x99",
          "kitSize": "551x99",
          "v138Sha256": "a4b64f976307bea8916e3cd9f1ce7e134dfd532080e274a05af8a0c3ee2d240a",
          "kitSha256": "077d8c69f95c79794cf4f8c95f738f5d3d39057c788f60a40b08d1135ef449a6",
          "changed": 331,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.5-s1": {
          "v138Size": "551x111",
          "kitSize": "551x111",
          "v138Sha256": "4e492b5da05a6a8d89edb11e8ac93e71451828a0c8d3dd6c33df752ba387a2d7",
          "kitSha256": "ebfdb980e0bf7eef8f133dafd253d358421db5f315481881364b27a4c2dc8959",
          "changed": 501,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.5-s1.15": {
          "v138Size": "551x119",
          "kitSize": "551x119",
          "v138Sha256": "eee0e50a202ff72b019b3c1f7c75c9715dbf7ad3348f1c439d0af8f5b90209ca",
          "kitSha256": "60eff85dd769c7c8e9d2bec7681bbe4556623197600fc9c09cf19c9e2545dd67",
          "changed": 635,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.5-s1.3": {
          "v138Size": "551x126",
          "kitSize": "551x126",
          "v138Sha256": "ab288b2fb8105cecf64ab755850b5a86812956f3ea157391fb8178f880a0e217",
          "kitSha256": "cd4b93340a9ccdb3142ba36be1ff0c6b81bc84facc8bd03869d7afe85d0b384b",
          "changed": 731,
          "maxChannelDelta": 103
        },
        "w1280-dpr1.5-s2": {
          "v138Size": "551x165",
          "kitSize": "551x165",
          "v138Sha256": "314a9a2ac6fb642f6efd1f2ed77a95e61940207fb12743e0a6701fc96f647e77",
          "kitSha256": "0809bbdfb939f01b1784366657beeb6c6f885228522bed932e40a53622a5907d",
          "changed": 1583,
          "maxChannelDelta": 103
        },
        "w1280-dpr2-s0.8": {
          "v138Size": "734x132",
          "kitSize": "734x132",
          "v138Sha256": "f7a004e41f77431d52db3a9267dbf7b1b3b974ac467bb95e7de9771a719189f7",
          "kitSha256": "0bcac63d84ac0784ed069f6b7676cdcc71ccd127132abee24396d58abdb8ce52",
          "changed": 570,
          "maxChannelDelta": 103
        },
        "w1280-dpr2-s1": {
          "v138Size": "734x148",
          "kitSize": "734x148",
          "v138Sha256": "cc982707ec7f47eafb8a859590b8d4a91134e27455ddd51b67f1e592c2410a4e",
          "kitSha256": "54b03fc03e094e3e7a44fdbe8d0397293b91e9185be3ec8c81df74b5b9817036",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w1280-dpr2-s1.15": {
          "v138Size": "734x158",
          "kitSize": "734x158",
          "v138Sha256": "d8662688e7f315a03e557786573a5bacd3474204f1de4a95ffcb2cdb7884e659",
          "kitSha256": "6705365cd642535a57646cb276c3e2ca451a6f283a073f9566ebd67c6360e47a",
          "changed": 1056,
          "maxChannelDelta": 103
        },
        "w1280-dpr2-s1.3": {
          "v138Size": "734x168",
          "kitSize": "734x168",
          "v138Sha256": "a8dcba2399c0df376972887df3ffde8ebbd0d76cb64bce2be1e06edae0ed7a4e",
          "kitSha256": "b2235c164b5f2697c53166a123fd76852c4c58f3657831edc747f421a1844e0d",
          "changed": 1255,
          "maxChannelDelta": 103
        },
        "w1280-dpr2-s2": {
          "v138Size": "734x220",
          "kitSize": "734x220",
          "v138Sha256": "0b44bc014cbc5ead47d5b206956b29418fe78a4c64da6db07b1d6b4c9231f360",
          "kitSha256": "d196f51a38d99752e75ad15466dbe1ae4c40a70f3477dd1952162ed1b00fdd3a",
          "changed": 2682,
          "maxChannelDelta": 103
        },
        "w1024-dpr1-s0.8": {
          "v138Size": "357x66",
          "kitSize": "357x66",
          "v138Sha256": "2acc27b72cccecf50e0604968398c23bbbf25af72fdea345f8812f35bbcecd1d",
          "kitSha256": "33b1b60292fe11425be24abe2813e41e0571e6e03482827e309e2e50e040b9f2",
          "changed": 198,
          "maxChannelDelta": 103
        },
        "w1024-dpr1-s1": {
          "v138Size": "357x74",
          "kitSize": "357x74",
          "v138Sha256": "f5bd21c7659a27aa80103f78c9e6d66797aff41d0d5d3b9e0ee50ea17123710a",
          "kitSha256": "28f74380fb97c2997984336c60dd9920540902559d547c31765b445d7a14f1c3",
          "changed": 271,
          "maxChannelDelta": 103
        },
        "w1024-dpr1-s1.15": {
          "v138Size": "357x79",
          "kitSize": "357x79",
          "v138Sha256": "5d614326187846e3d506e56d1f40e053e67f506cd13c05b479dc97c847fe3e9f",
          "kitSha256": "1f9891c93ea417b089fec411c159558bd37c63d12eee2bdc2715aa3a13f912fa",
          "changed": 327,
          "maxChannelDelta": 103
        },
        "w1024-dpr1-s1.3": {
          "v138Size": "357x84",
          "kitSize": "357x84",
          "v138Sha256": "1285dc2a584a8798cd4bd5d213be253e22940222c8017337b71212fdca58be6d",
          "kitSha256": "ac3eca8afd989848cac1ae21e53a26ee3506565b33b277dbf704ce3eec9360d5",
          "changed": 400,
          "maxChannelDelta": 103
        },
        "w1024-dpr1-s2": {
          "v138Size": "357x110",
          "kitSize": "357x110",
          "v138Sha256": "544c415d5eeb0b9deca47394b72e47df6b157e1838e81197cd565dec865c63c3",
          "kitSha256": "16293b9af8a977494b0236a409d1d3043801e4bb4e344eea25de137a18d7928e",
          "changed": 817,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.25-s0.8": {
          "v138Size": "446x83",
          "kitSize": "446x83",
          "v138Sha256": "86d9eb0625325ef4788e21cb2ba28ed8b2d57bc8dd3ec678b2985d273a7e6590",
          "kitSha256": "cd3175984805de350e1fb5fb4f4400f388999218396950eb735d42999e98dcc7",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.25-s1": {
          "v138Size": "446x93",
          "kitSize": "446x93",
          "v138Sha256": "7a8b60c30c57bd8546132057c5a73254a1a01881df70a44a1856365ae3037d60",
          "kitSha256": "b5cb54bc81154d0f95090192ce840942f29b0d9fcd27d65288f12b34acb3b046",
          "changed": 394,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.25-s1.15": {
          "v138Size": "446x99",
          "kitSize": "446x99",
          "v138Sha256": "9f3c932f30a3737fc5a8057cd2d1735578fefc9389d4ddc11831ebf2904a9fd8",
          "kitSha256": "2670d38aa1908a924da77d8b2e64525df3a9392e3f92706ab3910c15e6515981",
          "changed": 471,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.25-s1.3": {
          "v138Size": "446x105",
          "kitSize": "446x105",
          "v138Sha256": "734d8a54ecf6a42401c23dd5a3bd2885766d589818352e4151d92a590ec71f17",
          "kitSha256": "90b96eb91d77821064a6a5178ebeef0be03e5beb6e4d9f188bb6217c7f32372a",
          "changed": 584,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.25-s2": {
          "v138Size": "446x138",
          "kitSize": "446x138",
          "v138Sha256": "f1636588a39d842e82382b4532644cbbbf23d977b8c26485f6bc8cb04ac163a3",
          "kitSha256": "66e1e5ceb6c402588b7ac3fc3c29ce9bd6a0440882e1b1ee4878b433f4358977",
          "changed": 1202,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.5-s0.8": {
          "v138Size": "536x99",
          "kitSize": "536x99",
          "v138Sha256": "d3ae3bea1f8bff9c0c8f815cf52c4293388978bc275f081ef01a4eb88620b848",
          "kitSha256": "db69c742a5319de2060c311634ebb5cba88c663c1cccba7a86837a998d98bfd8",
          "changed": 332,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.5-s1": {
          "v138Size": "536x111",
          "kitSize": "536x111",
          "v138Sha256": "32209a0fd0b95278fe4baee3ce25dc33fdd4c6318038de45a1147b35ede27f12",
          "kitSha256": "60a0133c51bdbf149228b0af76cfc07ba5966d28b314e16f5b7029d5389410fe",
          "changed": 499,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.5-s1.15": {
          "v138Size": "536x119",
          "kitSize": "536x119",
          "v138Sha256": "1eee156dbda63f9acd0e244a102542907a941dab65ae2c8b127defd4220e087e",
          "kitSha256": "767fd6f951c8832b2c585cde22a97d89b94ccdb6d4c4fd222936146ca8b309c8",
          "changed": 637,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.5-s1.3": {
          "v138Size": "536x126",
          "kitSize": "536x126",
          "v138Sha256": "56cd5a61b56f88993a696e65c0f25a0cd0a2258485ffd7fda0ee37fff1f24dd2",
          "kitSha256": "be3aabc72ce91c1c9a9d4e2c1582573dbed8523108c1901b5432f3ea607f3935",
          "changed": 735,
          "maxChannelDelta": 103
        },
        "w1024-dpr1.5-s2": {
          "v138Size": "536x165",
          "kitSize": "536x165",
          "v138Sha256": "89ebec716ceb4e380aca0de7d55ec143c08252ba1b02dd81aca92613f48f04f1",
          "kitSha256": "9889a800a32da717bdd26cd195db443cb02c53b4ca87c2dc3f07b581f37b23f7",
          "changed": 1587,
          "maxChannelDelta": 103
        },
        "w1024-dpr2-s0.8": {
          "v138Size": "714x132",
          "kitSize": "714x132",
          "v138Sha256": "b5e7d815064b3e13753825c412d272aacf485d72b64ea7a2f88b5b0d914c2f8d",
          "kitSha256": "974683c172f1f20141cb77fe187b8ceb8f565e44e393edff0b976c6e14be63a0",
          "changed": 572,
          "maxChannelDelta": 103
        },
        "w1024-dpr2-s1": {
          "v138Size": "714x148",
          "kitSize": "714x148",
          "v138Sha256": "f71cff3b15f334129391ad1fd3ebe79835f13d65b3d4fce7e3272ae41decb76a",
          "kitSha256": "62bbcec2c9c46e421122162178fab35d12914488c64b7c79bba61bd052b079a6",
          "changed": 816,
          "maxChannelDelta": 103
        },
        "w1024-dpr2-s1.15": {
          "v138Size": "714x158",
          "kitSize": "714x158",
          "v138Sha256": "4aaf706c43f89a6dd028097906b1be2d99ad7b6440fbd4f74befa557293629c1",
          "kitSha256": "35a4e4d261705368931d53e467c87ecd79a83346098ce97c2e44dbcf3e0cfa98",
          "changed": 1054,
          "maxChannelDelta": 103
        },
        "w1024-dpr2-s1.3": {
          "v138Size": "714x168",
          "kitSize": "714x168",
          "v138Sha256": "be382388e16a62fb5df7c5f195a256bc17835da51c79da0e3403ab0d674356c0",
          "kitSha256": "6fe3c6f1e47a90f7fea73140477a6e988cdb9df013731457a96c917ee9dbe2fc",
          "changed": 1252,
          "maxChannelDelta": 103
        },
        "w1024-dpr2-s2": {
          "v138Size": "714x220",
          "kitSize": "714x220",
          "v138Sha256": "e8fd584d8b0375533f1b7ef0ede9473ddc4857008b7ad33257745b4ea7ba4995",
          "kitSha256": "1d5d20f47e6fcb78435fdd483b7746f90525d8dae78d2e56481cda7de5fee5c3",
          "changed": 2690,
          "maxChannelDelta": 103
        },
        "w412-dpr1-s0.8": {
          "v138Size": "366x66",
          "kitSize": "366x66",
          "v138Sha256": "43724559525798982fcc31e737ce8f5f1e08b9e470b363d7b2f057c6dc253cb9",
          "kitSha256": "70ce98f2a0b4c5512af06387bcf319667e0f05245450f4666c881099731806a3",
          "changed": 198,
          "maxChannelDelta": 103
        },
        "w412-dpr1-s1": {
          "v138Size": "366x74",
          "kitSize": "366x74",
          "v138Sha256": "8497005ad1029838ec0bfddbbb00dd9eab9eb00ab00cf7ea3b0406804524a770",
          "kitSha256": "a8c7094c5eb02ef0e2b5867936c847be3c3dadaf3c1d1a4d0bea0c2468462f72",
          "changed": 271,
          "maxChannelDelta": 103
        },
        "w412-dpr1-s1.15": {
          "v138Size": "366x79",
          "kitSize": "366x79",
          "v138Sha256": "4ef7cdc6e306a7fde3230c275c9f452a95ea5245f8ac38332f445ba41f4c39eb",
          "kitSha256": "30b47c85ad3e5cd7973b2aa01a1d86b004b084f5fcbaf9e46672fb705676b092",
          "changed": 327,
          "maxChannelDelta": 103
        },
        "w412-dpr1-s1.3": {
          "v138Size": "366x84",
          "kitSize": "366x84",
          "v138Sha256": "30e797ee607dd240d1e3b6befd51a8556323a4592f0a38aa950e6b39ce5a389b",
          "kitSha256": "c5e7cd587347df716edb7e71d362e9fc11bbb5fc186055c1e9f4972fc85cccdf",
          "changed": 400,
          "maxChannelDelta": 103
        },
        "w412-dpr1-s2": {
          "v138Size": "366x110",
          "kitSize": "366x110",
          "v138Sha256": "bc3596833196f4d91fc52d21cf808f69f4a655993a02ccece14e77046d61c399",
          "kitSha256": "a7dcff56040a88ebcf9404a7d312c4b4d8c448233df50f358d273fe962b14bb1",
          "changed": 817,
          "maxChannelDelta": 103
        },
        "w412-dpr1.25-s0.8": {
          "v138Size": "458x83",
          "kitSize": "458x83",
          "v138Sha256": "2c6c0ca47b8d983c278bc8b465525e1d7e21ccd334326986727347890185f14b",
          "kitSha256": "4a75487556a82d2739a4e15c5b120516950d94f21841b8329eac087f30454c93",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w412-dpr1.25-s1": {
          "v138Size": "458x93",
          "kitSize": "458x93",
          "v138Sha256": "188190f7d742d4ad2c1288de230902d02fc7269b0eb00448ac894121868b469e",
          "kitSha256": "258f17ae7d098e974b01361280a3c2656316b6cc31a4016db832fedd2a233ee1",
          "changed": 390,
          "maxChannelDelta": 103
        },
        "w412-dpr1.25-s1.15": {
          "v138Size": "458x99",
          "kitSize": "458x99",
          "v138Sha256": "a1f04687b71d3f4a266f5b5346e777584e8b9c6d082e18854e10125cad8b7815",
          "kitSha256": "0ee3af53d2b32ab5e9c2620f86fbf6fa6dabda0bc6b883a243e8620b4ce06e1f",
          "changed": 472,
          "maxChannelDelta": 103
        },
        "w412-dpr1.25-s1.3": {
          "v138Size": "458x105",
          "kitSize": "458x105",
          "v138Sha256": "7d4acf41403d65aedf6ce58ff7570d1eb506741dfbead84bc8826456fa587b8b",
          "kitSha256": "35b3877ddd432bc707c93fadc3792895fad7eda705a1a345bf66388283a03657",
          "changed": 583,
          "maxChannelDelta": 103
        },
        "w412-dpr1.25-s2": {
          "v138Size": "458x138",
          "kitSize": "458x138",
          "v138Sha256": "603e0f87e4625dcd0be9a949a7befaeee8c6167e33954fb7ae5724c8bbbfe496",
          "kitSha256": "a09b967afe053442a6f01d42a525c03b6a1b636503cb4775071e86fb82da77e2",
          "changed": 1203,
          "maxChannelDelta": 103
        },
        "w412-dpr1.5-s0.8": {
          "v138Size": "549x99",
          "kitSize": "549x99",
          "v138Sha256": "9b9338b1691f85a3adc45ca370b670467a3a21411141f91e8fe09496cf6f69af",
          "kitSha256": "769ac31f8033a38dbe5f15d65ffbec00d808a93d32157e98533834913d4bac9f",
          "changed": 333,
          "maxChannelDelta": 103
        },
        "w412-dpr1.5-s1": {
          "v138Size": "549x111",
          "kitSize": "549x111",
          "v138Sha256": "6452f7c247d034be8dfe3bc6abd31afca954a5b021f82d5a0494f5faa32349a2",
          "kitSha256": "c5701e38e44eb139f59ed9a683a708ebb00f484896c3e72955e8f6fb5b4a14ab",
          "changed": 503,
          "maxChannelDelta": 103
        },
        "w412-dpr1.5-s1.15": {
          "v138Size": "549x119",
          "kitSize": "549x119",
          "v138Sha256": "4ddb43cf05c56d747098a70da9d721ebda751d00f314bc9a0659de62b0931c9b",
          "kitSha256": "8366d8b5cdb2ed6c7e129c99e44eea77768bbb19fa85fe736e8ca8e7e8cc037d",
          "changed": 635,
          "maxChannelDelta": 103
        },
        "w412-dpr1.5-s1.3": {
          "v138Size": "549x126",
          "kitSize": "549x126",
          "v138Sha256": "e34c4e9d78a81b4d4dba7e375526e31011df9017777ec2b9a7826927853aeafa",
          "kitSha256": "496311ea2a018a2b9468bb907ec8263c9ab168b1a6761cca0cdfa0730a774b5c",
          "changed": 735,
          "maxChannelDelta": 103
        },
        "w412-dpr1.5-s2": {
          "v138Size": "549x165",
          "kitSize": "549x165",
          "v138Sha256": "efcb542a4866ed4bdcceb08de0a887afaf6af3c7154161d62d13c6b3acee9a25",
          "kitSha256": "6ee14661cdfb1e0898dc3fef5892ef328f429b2adc4372647f86b9e9c5016ad9",
          "changed": 1589,
          "maxChannelDelta": 103
        },
        "w412-dpr2-s0.8": {
          "v138Size": "732x132",
          "kitSize": "732x132",
          "v138Sha256": "0b8a9794d2ab76ca31158bd606316e4ab26c20a7b59d976364c195d6197d8c09",
          "kitSha256": "b3e09bc6d644f4920e96c9aa4abfbe285997fa61138ad5ae4f9026414768948c",
          "changed": 570,
          "maxChannelDelta": 103
        },
        "w412-dpr2-s1": {
          "v138Size": "732x148",
          "kitSize": "732x148",
          "v138Sha256": "dbf1daf75add0f634f14c257c1f35ddead995fe8b000fb466673791deb0a2c0f",
          "kitSha256": "2b4df8c668cdbc37762052ff57ab1d80e5e7c363f5890bd240d7b67c66a4cfbb",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w412-dpr2-s1.15": {
          "v138Size": "732x158",
          "kitSize": "732x158",
          "v138Sha256": "ccdcbda4ce07e85fe0f341115ba1ad425054de1e8af4825f71c9ef922680b5a7",
          "kitSha256": "b59d2e0ec0c11d07fe5fc3b1ef1d2d68de40808729bd7d0adeab42201c2966ee",
          "changed": 1057,
          "maxChannelDelta": 103
        },
        "w412-dpr2-s1.3": {
          "v138Size": "732x168",
          "kitSize": "732x168",
          "v138Sha256": "f35aa041e901ac7d83443a82f1aac93e13af1c03e7ededaec8a7d67a5248d874",
          "kitSha256": "b79831aa21b7db75ddb81ae4b1a32269cc277b72ec925bfd131c278481e6cb24",
          "changed": 1257,
          "maxChannelDelta": 103
        },
        "w412-dpr2-s2": {
          "v138Size": "732x220",
          "kitSize": "732x220",
          "v138Sha256": "aa76f0756678f952deb917499568ecb87ed05640d43eaac08a1f5a56c8dab9e8",
          "kitSha256": "856a295fea6b6dbcff0d7a3021ec4224c4d5be98ebb2346bbd4b2fe5c7d64a08",
          "changed": 2687,
          "maxChannelDelta": 103
        },
        "w1600-dpr1-s0.8": {
          "v138Size": "367x66",
          "kitSize": "367x66",
          "v138Sha256": "24e2765800c08084ce9c765ef9e54b6f555ad9b53ff02704913e6c048ebc9a4f",
          "kitSha256": "2d61e19831a20166f9205bccaef83896916b86414b88606a9a10288a2c0f2bc7",
          "changed": 196,
          "maxChannelDelta": 103
        },
        "w1600-dpr1-s1": {
          "v138Size": "367x74",
          "kitSize": "367x74",
          "v138Sha256": "f1536333cbfd4e2b539a1d99a60dd5bfcc3e1194ee62a1c05f293914bb3c15a9",
          "kitSha256": "23138847c80977979e73e59561dd02bfe84ac6423406c09eaaa296a789e41989",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w1600-dpr1-s1.15": {
          "v138Size": "367x79",
          "kitSize": "367x79",
          "v138Sha256": "6005d18e711acf2d3f3669dad135fa24f3aa37a8f32195652cd3a5bf2e11289f",
          "kitSha256": "ac4ca7a2e55314b7030743b6dea4986f558d54e4e453d1592529b86d07fb8d03",
          "changed": 328,
          "maxChannelDelta": 103
        },
        "w1600-dpr1-s1.3": {
          "v138Size": "367x84",
          "kitSize": "367x84",
          "v138Sha256": "ebf223996f916c93691ac5e1ff0b82c59bbe0ba7921cfee81c06d8b01a1b00e1",
          "kitSha256": "a6867c6e4670289402b9e7c966941d602f7a436c9df7958184f0a27797bae67d",
          "changed": 402,
          "maxChannelDelta": 103
        },
        "w1600-dpr1-s2": {
          "v138Size": "367x110",
          "kitSize": "367x110",
          "v138Sha256": "c1fb8eca45f85da66e8553c8564f0be9029fcc94c015649d64c1a8d163677717",
          "kitSha256": "f2720d0234315c7cdce649276862f6acc3016524fc0e7e5db879f9d9a078f8b7",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.25-s0.8": {
          "v138Size": "459x83",
          "kitSize": "459x83",
          "v138Sha256": "80ab6f7819daef05d3c82496b661c8e931d98bdbfd5757efd539f43e4fcf9a18",
          "kitSha256": "1e73d4403d7b60811bdb34860c9325f172813673b9075b6454257770ae388135",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.25-s1": {
          "v138Size": "459x93",
          "kitSize": "459x93",
          "v138Sha256": "c3c24437d223ad830adf05c12f9e967652b8ba0714a6e50e9aff95d1daff164b",
          "kitSha256": "d60615c7005d4a45888723a6c0eb5b2e65202dd708740139a9eab2d07f2ba19a",
          "changed": 394,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.25-s1.15": {
          "v138Size": "459x99",
          "kitSize": "459x99",
          "v138Sha256": "58904ad4ceed12b34de9327a33ad27e3ffbb4bca8441d1acb44a6b6889a8e4e9",
          "kitSha256": "eba0b5ccc1e714677712f0ca899e482309d42112f3f4a183311585f4ff1bab03",
          "changed": 471,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.25-s1.3": {
          "v138Size": "459x105",
          "kitSize": "459x105",
          "v138Sha256": "6e71e712e3933944446bf51e2128f12eb7577dd2317edfed05b3a1fdde3f76b1",
          "kitSha256": "f3e4a386e29d4590e8d3cc736ef56d88fe6be4641a2e1e180e30aef132da083b",
          "changed": 584,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.25-s2": {
          "v138Size": "459x138",
          "kitSize": "459x138",
          "v138Sha256": "2fe004ea7580185210425521123698117056801289b283c64c4ccc62590b7de8",
          "kitSha256": "014408bfe6ae8b5cf69ab7923e47d1e86962514641d20252e221417bf52482f1",
          "changed": 1202,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.5-s0.8": {
          "v138Size": "551x99",
          "kitSize": "551x99",
          "v138Sha256": "a4b64f976307bea8916e3cd9f1ce7e134dfd532080e274a05af8a0c3ee2d240a",
          "kitSha256": "077d8c69f95c79794cf4f8c95f738f5d3d39057c788f60a40b08d1135ef449a6",
          "changed": 331,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.5-s1": {
          "v138Size": "551x111",
          "kitSize": "551x111",
          "v138Sha256": "4e492b5da05a6a8d89edb11e8ac93e71451828a0c8d3dd6c33df752ba387a2d7",
          "kitSha256": "ebfdb980e0bf7eef8f133dafd253d358421db5f315481881364b27a4c2dc8959",
          "changed": 501,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.5-s1.15": {
          "v138Size": "551x119",
          "kitSize": "551x119",
          "v138Sha256": "eee0e50a202ff72b019b3c1f7c75c9715dbf7ad3348f1c439d0af8f5b90209ca",
          "kitSha256": "60eff85dd769c7c8e9d2bec7681bbe4556623197600fc9c09cf19c9e2545dd67",
          "changed": 635,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.5-s1.3": {
          "v138Size": "551x126",
          "kitSize": "551x126",
          "v138Sha256": "ab288b2fb8105cecf64ab755850b5a86812956f3ea157391fb8178f880a0e217",
          "kitSha256": "cd4b93340a9ccdb3142ba36be1ff0c6b81bc84facc8bd03869d7afe85d0b384b",
          "changed": 731,
          "maxChannelDelta": 103
        },
        "w1600-dpr1.5-s2": {
          "v138Size": "551x165",
          "kitSize": "551x165",
          "v138Sha256": "314a9a2ac6fb642f6efd1f2ed77a95e61940207fb12743e0a6701fc96f647e77",
          "kitSha256": "0809bbdfb939f01b1784366657beeb6c6f885228522bed932e40a53622a5907d",
          "changed": 1583,
          "maxChannelDelta": 103
        },
        "w1600-dpr2-s0.8": {
          "v138Size": "734x132",
          "kitSize": "734x132",
          "v138Sha256": "f7a004e41f77431d52db3a9267dbf7b1b3b974ac467bb95e7de9771a719189f7",
          "kitSha256": "0bcac63d84ac0784ed069f6b7676cdcc71ccd127132abee24396d58abdb8ce52",
          "changed": 570,
          "maxChannelDelta": 103
        },
        "w1600-dpr2-s1": {
          "v138Size": "734x148",
          "kitSize": "734x148",
          "v138Sha256": "cc982707ec7f47eafb8a859590b8d4a91134e27455ddd51b67f1e592c2410a4e",
          "kitSha256": "54b03fc03e094e3e7a44fdbe8d0397293b91e9185be3ec8c81df74b5b9817036",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w1600-dpr2-s1.15": {
          "v138Size": "734x158",
          "kitSize": "734x158",
          "v138Sha256": "d8662688e7f315a03e557786573a5bacd3474204f1de4a95ffcb2cdb7884e659",
          "kitSha256": "6705365cd642535a57646cb276c3e2ca451a6f283a073f9566ebd67c6360e47a",
          "changed": 1056,
          "maxChannelDelta": 103
        },
        "w1600-dpr2-s1.3": {
          "v138Size": "734x168",
          "kitSize": "734x168",
          "v138Sha256": "a8dcba2399c0df376972887df3ffde8ebbd0d76cb64bce2be1e06edae0ed7a4e",
          "kitSha256": "b2235c164b5f2697c53166a123fd76852c4c58f3657831edc747f421a1844e0d",
          "changed": 1255,
          "maxChannelDelta": 103
        },
        "w1600-dpr2-s2": {
          "v138Size": "734x220",
          "kitSize": "734x220",
          "v138Sha256": "0b44bc014cbc5ead47d5b206956b29418fe78a4c64da6db07b1d6b4c9231f360",
          "kitSha256": "d196f51a38d99752e75ad15466dbe1ae4c40a70f3477dd1952162ed1b00fdd3a",
          "changed": 2682,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1-s0.8": {
          "v138Size": "370x66",
          "kitSize": "370x66",
          "v138Sha256": "bcfc44c359af91ac08ebe997f2acc69f702e17a6160580742c234300d7a777c8",
          "kitSha256": "515b134439412e3b74375b822573ad030fce56b959404ba564cce0a11af5cb44",
          "changed": 196,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1-s1": {
          "v138Size": "370x74",
          "kitSize": "370x74",
          "v138Sha256": "2e059e3061ab2187ede113e79410cf5f48c976941959529b93dc2079c02adf7b",
          "kitSha256": "9610cb2f2d867a41436543460093f59b11dd4c2842324470d2bfff1039607140",
          "changed": 268,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1-s1.15": {
          "v138Size": "370x79",
          "kitSize": "370x79",
          "v138Sha256": "f0a64e4c4af62d00972d51b76e360948541454af0968c46bfda3bc13b1f18efb",
          "kitSha256": "3190c2d2365013eea1735f9dd0d570a0218b2f0b2265691c16312293057c6650",
          "changed": 328,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1-s1.3": {
          "v138Size": "370x84",
          "kitSize": "370x84",
          "v138Sha256": "f030be7a98b8b8cb7e22775953fbcf684b56f5c04b105e99c138e007e725287e",
          "kitSha256": "a9c35dffd14238a45c9ddd73a0eaaed1433ab0cb88c13f90095bbe52e9a60108",
          "changed": 402,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1-s2": {
          "v138Size": "370x110",
          "kitSize": "370x110",
          "v138Sha256": "9f20e465008e78fd25977df410e2c8b25b631cd8a76c9deb3012679876242c3a",
          "kitSha256": "54f84a1e307e1a77d446a314198275892f4874df580887af72279b75a144c748",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.25-s0.8": {
          "v138Size": "463x83",
          "kitSize": "463x83",
          "v138Sha256": "34fb53c114a3babc412c6959f4ee7ae216e057b2fe3a7c0eeb4fa827acd21814",
          "kitSha256": "e3c7ba8461e7c0d08400164f013b117fe8a13dca1bd2c687b5ac4a9a0366c5b5",
          "changed": 269,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.25-s1": {
          "v138Size": "463x93",
          "kitSize": "463x93",
          "v138Sha256": "0b1fb961904ae488b8c95b449b4a5802c920b63c2ac868efc66fb5025c7620bd",
          "kitSha256": "fc811e0c27081721ef62ae7e33e4d2f30a97580aeac1b1fa9e99d178dc2b735a",
          "changed": 394,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.25-s1.15": {
          "v138Size": "463x99",
          "kitSize": "463x99",
          "v138Sha256": "a971473897fb2917fb8ea6952687825a274b173cc5837e4951b28f01b5eca5fa",
          "kitSha256": "fee8576dadbf43242aeae2ad894c7db76d3c63bd313c441b2cea5cad289cecda",
          "changed": 470,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.25-s1.3": {
          "v138Size": "463x105",
          "kitSize": "463x105",
          "v138Sha256": "e08e8d750a0589a410c72a5a993a77ecf29f6caf8674c5817e75879fdde53bc6",
          "kitSha256": "3e78fed5df106d8731c98a64131b3f66397c444d2d05af463a42ed27d125545e",
          "changed": 586,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.25-s2": {
          "v138Size": "463x138",
          "kitSize": "463x138",
          "v138Sha256": "d2f7b7582ba2d1485373d2142187fa5baf268947a33aac8e9b43e52e233ffb48",
          "kitSha256": "0cd6d149005f33095b9ebfc23ff2b43233724a30d7d34d28ea5f2a389823a161",
          "changed": 1209,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.5-s0.8": {
          "v138Size": "555x99",
          "kitSize": "555x99",
          "v138Sha256": "e5e3b6d6e3c4997cdcfdd456e25abfac56916ae49196e3b4dee04eb01bd989e7",
          "kitSha256": "44419e054349fe7ed2a00578c87f2c9936f7cd41f2e9e2b0fb9db7d32df94231",
          "changed": 333,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.5-s1": {
          "v138Size": "555x111",
          "kitSize": "555x111",
          "v138Sha256": "d31f6336081ff228bbbc18282afcefbadef4f36b89c37bb133daf1674ac8151b",
          "kitSha256": "299e333053bf001b56668241b0f1e791336c190a0bd928fe39704eed153f21d6",
          "changed": 503,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.5-s1.15": {
          "v138Size": "555x119",
          "kitSize": "555x119",
          "v138Sha256": "3ee0e937b3217820a7a46162c032c6d79de19492de2a8cc3e5f34f2efdacc750",
          "kitSha256": "22cafeabf36119706a609c028621db3a3afec69ac95ee8493a2e726acc68e2ff",
          "changed": 635,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.5-s1.3": {
          "v138Size": "555x126",
          "kitSize": "555x126",
          "v138Sha256": "997d5d82a117668e8a0037e145e676011943e65784ccee348a1eeea812ff0dea",
          "kitSha256": "6e0224b7a647b01df5905e08b4ed8a13f288a2cc6bb30883357dd95e8002121a",
          "changed": 735,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr1.5-s2": {
          "v138Size": "555x165",
          "kitSize": "555x165",
          "v138Sha256": "65d44ebf49cc54ac7bef03bad515d5c76eff89102c2540a04d96072a5ce930d0",
          "kitSha256": "99a7af99a6dfd6360fd5443b938d3b5d2c417ba0cc2ae0293b325b3f4663acb0",
          "changed": 1589,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr2-s0.8": {
          "v138Size": "740x132",
          "kitSize": "740x132",
          "v138Sha256": "1862920191d5e65fd832bb3a99912e90ce4b25fa557d491e362eb59f1b029e90",
          "kitSha256": "1336a70e8495fd6d81581d2af376c140c24a43a88fbf6e05aba0aa205a316b46",
          "changed": 570,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr2-s1": {
          "v138Size": "740x148",
          "kitSize": "740x148",
          "v138Sha256": "cbcf2cab3920f5eb5722c62cf5d4794c528c499fda3b8743ec3874012780c3d0",
          "kitSha256": "cf93725a9ed54e8c631d3f6aad5b81e1a890256256a46760d31f5c23dc4a8e7c",
          "changed": 814,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr2-s1.15": {
          "v138Size": "740x158",
          "kitSize": "740x158",
          "v138Sha256": "4379e93072251da8c06e134bb2b06ea5caa2840e725e11467349e846f76d8a7a",
          "kitSha256": "e19b8742c2568fd207797f5e94772ce7f91e55318b80305cdb68407347a92e33",
          "changed": 1056,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr2-s1.3": {
          "v138Size": "740x168",
          "kitSize": "740x168",
          "v138Sha256": "b2104aaf350d61b1fd10d678b8c54aefd50e0462a76e29ca30a81436dc7c90a3",
          "kitSha256": "05a2b557522dde624b06b3c1b629f859c0e4b7ea03a6c47b97d421568bbf64a2",
          "changed": 1255,
          "maxChannelDelta": 103
        },
        "w412-touch-dpr2-s2": {
          "v138Size": "740x220",
          "kitSize": "740x220",
          "v138Sha256": "5b45a6c33f1735a3afaaa2790217534d6817d4cdfeb32551d9ae5fb41dea8140",
          "kitSha256": "e21b9ecc2f66088f504012ecb9fd582d6394017022fcb4f7459a575968810d75",
          "changed": 2682,
          "maxChannelDelta": 103
        }
      }
    }
  ],
};
