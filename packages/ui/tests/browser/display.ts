import { createApp, h } from "vue";
import UI, { J3Kbd, J3Match, J3Provider, J3Status } from "../../src/index";

const target = document.body.appendChild(document.createElement("section"));
target.id = "display";
const text = "Café delivery · Lima";
createApp(() => [
  h("p", { id: "keys" }, [
    "Press ",
    h(J3Kbd, { id: "kbd" }, () => "K"),
    h(J3Kbd, { id: "kbd-pressed", pressed: true }, () => "Shift"),
    h(J3Kbd, { id: "kbd-lit", variant: "lit" }, () => "Esc"),
    h(J3Kbd, { id: "kbd-lit-pressed", variant: "lit", pressed: true }, () => "Tab"),
  ]),
  h("p", { id: "matches" }, [
    h(J3Match, { id: "match-two", text, query: "cafe lim" }),
    h(J3Match, { id: "match-none", text, query: "Cusco" }),
    h(J3Match, { id: "match-empty", text, query: "" }),
  ]),
  h("p", { id: "statuses" }, [
    "Courier is ",
    h(J3Status, { id: "status-inline", state: "ok", variant: "plain" }),
    " today. ",
    h(J3Status, { id: "status-tinted", state: "working" }),
    h(J3Status, { id: "status-live", label: "online", live: true }),
    h(J3Status, { id: "status-boxed", state: "failed", boxed: true }),
    h(J3Status, { id: "status-solid", state: "waiting", variant: "solid", count: 3 }),
    h(J3Status, { id: "status-needs-you", state: "needs-you" }),
    h(J3Status, { id: "status-review", state: "review" }),
    h(J3Status, { id: "status-merged", state: "merged" }),
    h(J3Status, { id: "status-merged-solid", state: "merged", variant: "solid" }),
    h(J3Status, { id: "status-queued", state: "queued" }),
    h(J3Status, { id: "status-queued-solid", state: "queued", variant: "solid" }),
    h(J3Status, { id: "status-sm", state: "info", size: "sm" }),
    ...["online", "away", "busy", "offline"].map(label => h(J3Status, { id: "presence-" + label, label })),
  ]),
  h("div", { id: "narrow", style: "width: 40px" }, [h(J3Status, { id: "status-narrow", state: "waiting" })]),
  h(J3Provider, { id: "still", motion: "reduce" }, () => [
    h(J3Kbd, { id: "kbd-still", pressed: true }, () => "Alt"),
    h(J3Kbd, { id: "kbd-lit-still", variant: "lit", pressed: true }, () => "Fn"),
    h(J3Status, { id: "status-still", label: "online", live: true }),
    h(J3Status, { id: "status-working-still", state: "working" }),
  ]),
]).use(UI).mount(target);
