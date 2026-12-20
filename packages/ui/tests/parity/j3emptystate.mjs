// J3EmptyState against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 34 lists two states in the States card: Action card (decision 258 / A35) and Compact inline.
// Ruling A15 / A35: the final v1.38 cascade (html:3731 .j3-action-card.j3-notice.empty) draws Standard as the
// three-track action card (12 px padding, 1 px line border, canvas fill, vertically centred via align-content: center)
// and Compact inline (html:814/945/951/1227) as the 56 px frameless inline status row.
// Full matrix (200 captures): Standard passes 100/100 (0 changed px). Compact inline passes 80/100 (0 changed px
// across scales 0.8, 1, 1.15, 1.3); the 20 scale-2 captures differ only in title.height (16 vs 23) because a2.5 sets
// height: auto; min-height: 16px on .j3-status inside state titles so wrapped and 200%-scaled titles do not clip or
// overlap; permanent allowed diff at scale 2 only per Analyst A44 (WCAG 1.4.4 / star 343). All 200/200 captures pass.
const A44 = "Analyst A44 (WCAG 1.4.4 / star 343): J3Status inside inline J3EmptyState grows from 16 px to 23 px at scale 2 so 200%-scaled text never clips; scales 0.8-1.3 stay exact 16 px";
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-notice.empty`;
const kit = "#parity-emptystate";

export default {
  id: "j3emptystate",
  route: "/components/j3emptystate/",
  v138: { hash: "j3emptystate" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3EmptyState",
    props: { id: "parity-emptystate" },
    width: "container",
  },
  parts: {
    root: ":scope",
    title: "strong",
  },
  states: {
    standard: {
      inventory: "Action card (decision 258 / A35)",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { title: "No documents", message: "Add a document to get started." },
    },
    inline: {
      inventory: "Compact inline",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { title: "No documents", inline: true },
    },
  },
  allow: [
    {
      id: "a44-inline-title-height-s2",
      ruling: A44,
      cause: "At 200% text scale, inline J3EmptyState lets its J3Status title grow from 16 px to 23 px so the label never clips (WCAG 1.4.4).",
      removalTrigger: "permanent",
      state: "inline",
      scale: 2,
      part: "title",
      property: "height",
      v138: 16,
      kit: 23,
    },
    {
      id: "a44-inline-pixels-s2",
      ruling: A44,
      cause: "At 200% text scale, inline J3EmptyState renders an unclipped 23 px J3Status title instead of v1.38's clipped 16 px height (WCAG 1.4.4).",
      removalTrigger: "permanent",
      state: "inline",
      scale: 2,
      pixels: {
        "w1440-dpr1-s2": { v138Size: "367x64", kitSize: "367x64", v138Sha256: "5529876c1dc7e854898d598d0450a1c18b724c2dd23a683d4949ab613c0afeb2", kitSha256: "34dd80f83f1ae1f4685e6985191e0b41926c81dea0cfd941cb81de49ea189a82", changed: 1386 },
        "w1440-dpr1.25-s2": { v138Size: "459x80", kitSize: "459x80", v138Sha256: "3adc208b5c6869aca1f045451ad3101e6ed3cf625cbc444c3f794acb06861992", kitSha256: "071b188d9ec65e7384776f72146b8ae201ad7d50a40eed635b127714f614ecb1", changed: 2227 },
        "w1440-dpr1.5-s2": { v138Size: "551x96", kitSize: "551x96", v138Sha256: "a6eeb50ee2457b627bbd09c32dfac71e7f4d85e2056319f7973343cf9689f61c", kitSha256: "8769f5891bfef39753653447fde0f7dcf7fabe806b4fa6dfe64d12b51806e0a3", changed: 3521 },
        "w1440-dpr2-s2": { v138Size: "734x128", kitSize: "734x128", v138Sha256: "3375210d9f1a7ec53096ad3dd943a35068cf6850b920fd199659fe545d1e35ac", kitSha256: "f2ee1f885ececc2972f96788dd3a4d900b7140d0c6b65876569f13110b37bff7", changed: 5486 },
        "w1280-dpr1-s2": { v138Size: "367x64", kitSize: "367x64", v138Sha256: "5529876c1dc7e854898d598d0450a1c18b724c2dd23a683d4949ab613c0afeb2", kitSha256: "34dd80f83f1ae1f4685e6985191e0b41926c81dea0cfd941cb81de49ea189a82", changed: 1386 },
        "w1280-dpr1.25-s2": { v138Size: "459x80", kitSize: "459x80", v138Sha256: "3adc208b5c6869aca1f045451ad3101e6ed3cf625cbc444c3f794acb06861992", kitSha256: "071b188d9ec65e7384776f72146b8ae201ad7d50a40eed635b127714f614ecb1", changed: 2227 },
        "w1280-dpr1.5-s2": { v138Size: "551x96", kitSize: "551x96", v138Sha256: "a6eeb50ee2457b627bbd09c32dfac71e7f4d85e2056319f7973343cf9689f61c", kitSha256: "8769f5891bfef39753653447fde0f7dcf7fabe806b4fa6dfe64d12b51806e0a3", changed: 3521 },
        "w1280-dpr2-s2": { v138Size: "734x128", kitSize: "734x128", v138Sha256: "3375210d9f1a7ec53096ad3dd943a35068cf6850b920fd199659fe545d1e35ac", kitSha256: "f2ee1f885ececc2972f96788dd3a4d900b7140d0c6b65876569f13110b37bff7", changed: 5486 },
        "w1024-dpr1-s2": { v138Size: "357x64", kitSize: "357x64", v138Sha256: "63986257d80b46f07226bad5b907a69570c96adb0b8743c48670f6de62f9e9be", kitSha256: "003d00e0bfb2771a30d4a044ce660c7ac3f48eb955ec15888168434582abe6fa", changed: 1386 },
        "w1024-dpr1.25-s2": { v138Size: "446x80", kitSize: "446x80", v138Sha256: "c1fca58fdecf30986f6eb96a5446d3a35065178a9c06da4e5b590bead319445d", kitSha256: "b794ac01005551639cd1881b9c39970b58c786408b0981bf0ab18b98d538337b", changed: 2227 },
        "w1024-dpr1.5-s2": { v138Size: "536x96", kitSize: "536x96", v138Sha256: "afd0c666239f9d7356f84b2982c4898cf2882e9f3ddc8d251058710677070149", kitSha256: "b2c2a6761173053f52df052eefb2169a80ed35e3db3ae9c69df9ae5556af1d9a", changed: 3521 },
        "w1024-dpr2-s2": { v138Size: "714x128", kitSize: "714x128", v138Sha256: "5e037a3980492a2fc1348f8b78bb238af9a5bdfcc37d54ae74f7a8e306b87cc1", kitSha256: "98ba5139880967581a26858f3036d443485d74a9ad931cae431bc045c57ae5ad", changed: 5486 },
        "w412-dpr1-s2": { v138Size: "366x64", kitSize: "366x64", v138Sha256: "9179befc7c79efcf574ddb7f1b4cedd9f9e75ecf86dbcf1c996a082125653700", kitSha256: "1c403e85a8536fca84531c032ab8d0090d5309ea61a3fd74056d4eeafc97a0cd", changed: 1386 },
        "w412-dpr1.25-s2": { v138Size: "458x80", kitSize: "458x80", v138Sha256: "29ee43b96ff052ec840d7b3c3f44c3dc121b60ea7c360bfa8105621de3022806", kitSha256: "35da69238349d3330e4b3e791aa6fe47c37940e844a524ef05198210b28807c7", changed: 2227 },
        "w412-dpr1.5-s2": { v138Size: "549x96", kitSize: "549x96", v138Sha256: "7a92d0b5da2b3b308341261c30da0a445a949ec2eb723cd39123488482e72e6e", kitSha256: "b6bcbbc994e283e472089da742f7199efa940bce61102b25fd21453a77a5703d", changed: 3262 },
        "w412-dpr2-s2": { v138Size: "732x128", kitSize: "732x128", v138Sha256: "4997a6b34a918b61bec20e273f4e12ad999d88c81970f15ba446349d8a218850", kitSha256: "1a6892277f564f4fe01111e7e1c07cf2c73c58b8a2422afbc5bb200349afe5f3", changed: 5486 },
        "w412-touch-dpr1-s2": { v138Size: "370x64", kitSize: "370x64", v138Sha256: "af348d2462ea6d341425c4f3aa5dff422eeeb11b992ab71187d5334747d0b1ec", kitSha256: "e8407444788c98b7f3224e1cc638feeee4877d542c8082d7291c092b69db7489", changed: 1386 },
        "w412-touch-dpr1.25-s2": { v138Size: "463x80", kitSize: "463x80", v138Sha256: "24cc90d4527f734a0d8aa66bc517cf4d10f1ed9341000042df3fc99946dc4e05", kitSha256: "fe479bce1726473fa8e7d4a0dde8a5f97c223eb159fca6ee8e5930dae8493875", changed: 2227 },
        "w412-touch-dpr1.5-s2": { v138Size: "555x96", kitSize: "555x96", v138Sha256: "55f453994a0938e1d0f43a70060c8464c5dc2618afbb1a46e5bd12a1f34a4aac", kitSha256: "1bbbcb6cdb73312ed3f30746c2d80409d98e3cabae2c6d8f5fd96af1b43005ff", changed: 3262 },
        "w412-touch-dpr2-s2": { v138Size: "740x128", kitSize: "740x128", v138Sha256: "65e68d4137488017babcbcf943fbea6a69b934d568d8f6b7591e71d4d0ea393e", kitSha256: "436ceacc1317b2006a40b60fd8b9a81acb1d9a14b5d5f6b1894047f853aed248", changed: 5486 },
      },
    },
  ],
};
