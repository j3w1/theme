import { createApp, h } from "vue";
import { J3CopyButton, J3Provider } from "../../src/index";

document.getElementById("app")?.setAttribute("hidden", "");
const target = document.body.appendChild(document.createElement("section"));
target.id = "copies";
createApp(() => h(J3Provider, { style: "padding:16px" }, () =>
  [false, true].flatMap(showLabel => [undefined, "copied", "error", "disabled"].map(state =>
    h("div", { style: "padding:8px" }, h(J3CopyButton, {
      id: (showLabel ? "label-" : "icon-") + (state ?? "rest"),
      text: showLabel ? "# Page" : "var(--color-action-bg)",
      label: showLabel ? "Copy page as Markdown" : "Copy token", showLabel,
      disabled: state === "disabled", state: state === "copied" || state === "error" ? state : undefined,
    })),
  )),
)).mount(target);
