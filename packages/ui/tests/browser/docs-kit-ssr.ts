import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, { J3Prose, J3Provider } from "../../src/index";
import {
  J3ApiTable,
  J3Callout,
  J3DocsLayout,
  J3DocsOutline,
  J3DosAndDonts,
  J3Pager,
} from "../../src/docs";

export function createDocsKitSsrApp() {
  const app = createSSRApp({
    render: () =>
      h(J3Provider, null, () =>
        h("main", { id: "docs-kit-ssr" }, [
          h(J3DocsLayout, { wide: true }, {
            navigation: () => "Portlight",
            default: () =>
              h(J3Prose, { as: "section" }, () => [
                h("h4", "First shipment"),
                h("p", "Choose a departure port."),
              ]),
            outline: () =>
              h(J3DocsOutline, {
                items: [
                  { id: "usage", text: "Usage" },
                  { id: "api", text: "API" },
                ],
                active: "usage",
                prefix: "ssr-",
              }),
          }),
          h(J3ApiTable, {
            name: "Shipment",
            rows: [["reference", "string", "Public shipment reference."]],
          }),
          h(J3DosAndDonts, {
            good: "Give a precise ETA and the time of the last update.",
            bad: "Avoid reporting an estimate as a confirmed arrival.",
          }),
          h(J3Callout, { kind: "tip", title: "Track a shipment", text: "Pin the container." }),
          h(J3Pager, {
            previous: { label: "Getting started", id: "build-docs-getting-started" },
            next: { label: "Reference", id: "build-docs-reference" },
          }),
        ]),
      ),
  });
  app.use(UI);
  return app;
}

document.getElementById("app")?.setAttribute("hidden", "");
const host = document.body.appendChild(document.createElement("section"));
host.innerHTML = await renderToString(createDocsKitSsrApp());
const serverRoot = host.querySelector("#docs-kit-ssr");
export function hydrate() {
  createDocsKitSsrApp().mount(host);
  return serverRoot !== null && serverRoot === host.querySelector("#docs-kit-ssr");
}
