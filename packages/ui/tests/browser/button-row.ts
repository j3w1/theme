import { createApp, h, reactive } from "vue";
import UI, { J3Button, J3Cluster, J3NumberField } from "../../src/index";

// Rows for the row look (A18 B1): a row container, a wrapping row, a button alone on its line, buttons stacked on
// separate lines, two plain inline buttons side by side, and a row whose only peer goes away.
const state = reactive({ peer: true });
(window as unknown as { rowState: typeof state }).rowState = state;

const target = document.body.appendChild(document.createElement("section"));
target.id = "rows";
target.style.cssText = "display: grid; gap: 24px; justify-items: start; padding: 24px";
document.getElementById("app")?.setAttribute("hidden", "");
createApp(() => [
  h(J3Cluster, { id: "row-cluster" }, () => [
    h(J3Button, { id: "row-secondary", icon: "save" }, () => "Save"),
    h(J3Button, { id: "row-tertiary", variant: "tertiary", icon: "download" }, () => "Export"),
    h(J3Button, { id: "row-primary", variant: "primary", icon: "save" }, () => "Publish"),
    h(J3Button, { id: "row-danger", variant: "danger", icon: "trash" }, () => "Delete"),
  ]),
  h("div", { id: "row-wrap-box", style: "width: 70px" }, [
    h(J3Cluster, { id: "row-wrap" }, () => [
      h(J3Button, { id: "wrap-first" }, () => "First"),
      h(J3Button, { id: "wrap-second" }, () => "Second"),
      h(J3Button, { id: "wrap-third" }, () => "Third"),
    ]),
  ]),
  h("div", { id: "alone" }, [h(J3Button, { id: "alone-button", icon: "save" }, () => "Alone")]),
  // The field's own minus and plus are part of the field, not neighbours of the button.
  h(J3Cluster, { id: "row-field", align: "end" }, () => [
    h(J3NumberField, { modelValue: 4, label: "Workers", min: 1, max: 12 }),
    h(J3Button, { id: "beside-field" }, () => "Review count"),
  ]),
  h("div", { id: "stacked", style: "display: grid; gap: 8px; justify-items: start" }, [
    h(J3Button, { id: "stacked-first" }, () => "Above"),
    h(J3Button, { id: "stacked-second" }, () => "Below"),
  ]),
  h("div", { id: "inline" }, [
    h(J3Button, { id: "inline-first", variant: "tertiary" }, () => "Left"),
    " ",
    h("a", { href: "#inline" }, "Right"),
  ]),
  h(J3Cluster, { id: "row-shrinks" }, () => [
    h(J3Button, { id: "shrinks-stays" }, () => "Stays"),
    state.peer ? h(J3Button, { id: "shrinks-goes" }, () => "Goes") : null,
  ]),
  // v1.38's Busy row (#examples): the four levels busy in one cluster, so each keeps the row look while busy.
  h(J3Cluster, { id: "row-busy" }, () => [
    h(J3Button, { id: "busy-row-primary", variant: "primary", loading: true }, () => "Saving"),
    h(J3Button, { id: "busy-row-secondary", variant: "secondary", loading: true }, () => "Loading"),
    h(J3Button, { id: "busy-row-tertiary", variant: "tertiary", loading: true }, () => "Cancelling"),
    h(J3Button, { id: "busy-row-danger", variant: "danger", loading: true }, () => "Deleting"),
  ]),
]).use(UI).mount(target);
