// J3ChatRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C4 row 1 draws all 7 conversation row states in #states.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-chatrow`;

export default {
  id: "j3chatrow",
  route: "/components/j3chatrow/",
  v138: { hash: "j3chatrow" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3ChatRow",
    props: { id: "parity-chatrow" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    unread: {
      inventory: "Unread · count · pinned",
      drive: "rest",
      v138: unit(1),
      kit: "#parity-chatrow",
      props: {
        name: "Lin · Yiwu supplier",
        time: "10:31",
        preview: "今天可以发货。",
        unread: true,
        count: 2,
        pinned: true,
      },
    },
    "own-read": {
      inventory: "Read · own message ✓✓",
      drive: "rest",
      v138: unit(2),
      kit: "#parity-chatrow",
      props: {
        name: "Tienda Cayma",
        time: "09:58",
        own: true,
        delivery: "read",
        preview: "Llegan el lunes.",
      },
    },
    "muted-media": {
      inventory: "Muted group · sender · media",
      drive: "rest",
      v138: unit(3),
      kit: "#parity-chatrow",
      props: {
        name: "Warehouse team",
        time: "09:12",
        sender: "Luis",
        media: "photo",
        muted: true,
        unread: true,
        count: 5,
      },
    },
    typing: {
      inventory: "Typing",
      drive: "rest",
      v138: unit(4),
      kit: "#parity-chatrow",
      props: {
        name: "Customs broker",
        time: "09:40",
        typing: true,
      },
    },
    selected: {
      inventory: "Selected",
      drive: "rest",
      v138: unit(5),
      kit: "#parity-chatrow",
      props: {
        name: "Pedidos Arequipa",
        time: "10:42",
        preview: "Las cajas ya están rotuladas.",
        selected: true,
      },
    },
    archived: {
      inventory: "Archived row",
      drive: "rest",
      v138: unit(6),
      kit: "#parity-chatrow",
      props: {
        archived: true,
        name: "Archived",
        unread: true,
        count: 6,
      },
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: unit(7),
      kit: "#parity-chatrow",
      props: {
        name: "Closed chat",
        time: "Mon",
        preview: "This chat is read-only.",
        disabled: true,
      },
    },
  },
  allow: [],
};
