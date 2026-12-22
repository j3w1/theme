// J3RemoteFrame against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 10: the five states of #states, in page order. The parts are named by position because the two
// sides use different class names; the overlay's own values are checked in remote-frame.spec.mjs.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-remote`;
const kit = "#parity-at > .j3-remote-frame";

// v1.38's specimen picture (chat-i6.js:234, remoteScreens.phone), byte for byte.
const phoneScreen = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="270" height="585" viewBox="0 0 270 585">' +
  '<rect width="270" height="585" fill="#0d0707"/><text x="20" y="40" fill="#f4eeee" font-family="monospace" font-size="14">10:42</text>' +
  [0, 1, 2, 3, 4, 5].map((i) =>
    `<circle cx="38" cy="${100 + i * 62}" r="20" fill="#241414"/><rect x="70" y="${88 + i * 62}" width="${120 - i * 9}" height="9" rx="3" fill="#f4eeee" opacity=".85"/><rect x="70" y="${104 + i * 62}" width="${160 - i * 13}" height="7" rx="3" fill="#e99499" opacity=".7"/>`).join("") +
  '<rect x="200" y="505" width="50" height="50" rx="14" fill="#7d1310"/><path d="M225 518v24 M213 530h24" stroke="#fff" stroke-width="3"/>' +
  "</svg>");

export default {
  id: "j3remoteframe",
  route: "/components/j3remoteframe/",
  v138: { hash: "j3remoteframe" },
  kit: {
    fixture: "/tests/browser/parity-remote-frame.ts",
    component: "J3RemoteFrame",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    bar: ":scope > :nth-child(1)",
    title: ":scope > :nth-child(1) > :nth-child(1)",
    label: ":scope > :nth-child(1) > :nth-child(1) > strong",
    stats: ":scope > :nth-child(1) > :nth-child(2)",
    tools: ":scope > :nth-child(1) > :nth-child(3)",
    stage: ":scope > :nth-child(2)",
    device: ":scope > :nth-child(2) > :nth-child(1)",
    screen: ":scope > :nth-child(2) > :nth-child(1) > :last-child",
  },
  states: {
    connected: {
      inventory: "Connected · good · 42 ms",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { device: "phone", state: "connected", label: "Pixel 8", src: phoneScreen, quality: "good", latency: 42 },
    },
    connecting: {
      inventory: "Connecting",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { device: "phone", state: "connecting", label: "Store tablet", step: "Waiting for the device" },
    },
    lost: {
      inventory: "Connection lost",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { device: "phone", state: "lost", label: "Cayma phone", src: phoneScreen, reason: "No frames for 12 s" },
    },
    paused: {
      inventory: "Paused",
      drive: "rest",
      v138: unit(4),
      kit,
      props: { device: "phone", state: "paused", label: "Pixel 8", src: phoneScreen, quality: "fair", latency: 120 },
    },
    // A174: v1.38's overlay state class 'off' collides with its global disabled rule (html:352, 355, 357), so an
    // enabled Connect button is drawn as disabled. Mockup leak, like A18 B2; decision 66 keeps that look for disabled controls.
    disconnected: {
      inventory: "Disconnected",
      drive: "rest",
      v138: unit(5),
      kit,
      props: { state: "disconnected", label: "Office PC", device: "desktop" },
      parts: {
        chip: ":scope > :nth-child(1) > :nth-child(1) > :first-child",
        overlay: ":is(.j3-remote-overlay, .j3-remote-frame-overlay)",
        connect: ":is(.j3-remote-overlay, .j3-remote-frame-overlay) button",
      },
    },
  },
  allow: [],
};
