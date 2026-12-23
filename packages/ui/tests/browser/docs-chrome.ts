import { createApp, h } from "vue";
import UI, { J3AppBar, J3Icon, J3Provider } from "../../src/index";
import { J3VersionSwitch } from "../../src/docs";

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.id = "docs-chrome-fixture";

const options = [
  { id: "current", label: "5.0.0", checked: true },
  { id: "previous", label: "4.0.0" },
];

createApp(() =>
  h(J3Provider, null, () => [
    h(J3AppBar, { brand: "Portlight" }, {
      actions: () => h(J3VersionSwitch, { id: "dc-version-bar", label: "5.0.0", options }),
    }),
    h(J3VersionSwitch, { id: "dc-version-page", label: "5.0.0", options }),
    h(J3Icon, { id: "dc-steps", name: "steps" }),
    h(J3Icon, { id: "dc-layers", name: "layers" }),
  ]),
)
  .use(UI)
  .mount(host);
