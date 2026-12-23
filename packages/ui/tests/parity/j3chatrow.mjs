// J3ChatRow against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C4 row 1 draws all 7 conversation row states in #states.
const A82 = "Analyst A82 / A113.3 (.j3-prose line-height leak, permanent)";
const A82_CAUSE = "The v1.38 docs article (.j3-prose, line-height 1.6) sets the specimen root's line-height; the component keeps the 18 px UI line height. Value only: the entry allows no pixels.";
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
    // Its centred initials carry the docs-prose line height (A222).
    avatar: ":is(.j3-chat-avatar, .j3-chat-row-avatar)",
    // The time, or the archived row's count, which the docs page's ".j3-prose small" rule makes smaller.
    trailing: ":is(.j3-chat-time, .j3-chat-row-time, .j3-chat-archived-count, .j3-chat-row-archived-count)",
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
  allow: [
    { id: "a82-root-line-height-s0-8", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a82-root-line-height-s1", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a82-root-line-height-s1-15", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a82-root-line-height-s1-3", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a82-root-line-height-s2", ruling: A82, cause: A82_CAUSE, removalTrigger: "permanent", scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
  ],
};
